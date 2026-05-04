import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import { order, buyer } from "@/dbs/schema"
import { eq } from "drizzle-orm"
import { redirect } from "next/navigation"
import { CheckCircle, Package, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Navbar } from "@/components/shared/navbar"
import Link from "next/link"

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>
}) {
  const { session_id } = await searchParams
  if (!session_id) redirect("/marketplace")

  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null)
  if (!session) redirect("/signin")

  // Get the order linked to this Stripe session
  const [orderData] = await db
    .select({ id: order.id, totalAmount: order.totalAmount, status: order.status })
    .from(order)
    .where(eq(order.stripeSessionId, session_id))
    .limit(1)

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        userName={session.user.name ?? undefined}
        userImage={session.user.image ?? null}
      />
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center space-y-6">
          {/* Icon */}
          <div className="flex justify-center">
            <div className="size-20 rounded-full bg-primary/10 flex items-center justify-center">
              <CheckCircle className="size-10 text-primary" />
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-semibold">Payment successful!</h1>
            <p className="text-muted-foreground">
              Your order has been confirmed and will be processed shortly.
            </p>
          </div>

          {orderData && (
            <Card className="border-border text-left">
              <CardContent className="p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Order ID</span>
                  <span className="font-mono font-medium">#{orderData.id.slice(0, 8).toUpperCase()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Amount paid</span>
                  <span className="font-semibold">${parseFloat(orderData.totalAmount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Status</span>
                  <span className="capitalize text-primary font-medium">{orderData.status}</span>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex flex-col gap-3">
            {orderData && (
              <Button asChild>
                <Link href={`/orders/${orderData.id}`}>
                  <Package className="size-4 mr-2" /> View Order
                </Link>
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link href="/marketplace">
                Continue Shopping <ArrowRight className="size-4 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
