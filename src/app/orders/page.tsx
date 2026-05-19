import { db } from "@/db"
import { order, orderItem, product, buyer, payment } from "@/dbs/schema"
import { eq, desc, sql } from "drizzle-orm"
import { redirect } from "next/navigation"
import { Navbar } from "@/components/shared/navbar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ShoppingBag, ChevronRight } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { requireAuth } from "@/lib/auth-session"
import { ProductImage } from "@/components/shared/product-image"
import { getUserPreferredCurrency } from "@/lib/user-currency"
import { formatUserPriceWithNote } from "@/lib/display-currency"
import { rollupOrderStatus } from "@/lib/order-fulfillment"

const STATUS_COLOR: Record<string, string> = {
  pending: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  confirmed: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  processing: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  shipped: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  delivered: "bg-green-500/10 text-green-600 border-green-500/20",
  cancelled: "bg-red-500/10 text-red-600 border-red-500/20",
  refunded: "bg-muted text-muted-foreground border-border",
}

export default async function OrdersPage() {
  const session = await requireAuth("/orders")

  const [buyerProfile] = await db
    .select({ id: buyer.id })
    .from(buyer)
    .where(eq(buyer.userId, session.user.id))
    .limit(1)

  if (!buyerProfile) redirect("/onboarding")

  const userCurrency = await getUserPreferredCurrency(session.user.id)

  const orders = await db
    .select({
      id: order.id,
      status: order.status,
      totalAmount: order.totalAmount,
      currency: order.currency,
      createdAt: order.createdAt,
      itemCount: sql<number>`count(${orderItem.id})::int`,
    })
    .from(order)
    .leftJoin(orderItem, eq(orderItem.orderId, order.id))
    .where(eq(order.buyerId, buyerProfile.id))
    .groupBy(order.id)
    .orderBy(desc(order.createdAt))

  const paymentMap = new Map<string, string>()
  const itemStatusMap = new Map<string, string[]>()

  for (const o of orders) {
    const [pmt] = await db
      .select({ status: payment.status })
      .from(payment)
      .where(eq(payment.orderId, o.id))
      .orderBy(desc(payment.createdAt))
      .limit(1)
    if (pmt) paymentMap.set(o.id, pmt.status)

    const itemRows = await db
      .select({ status: orderItem.status })
      .from(orderItem)
      .where(eq(orderItem.orderId, o.id))
    itemStatusMap.set(o.id, itemRows.map((r) => r.status ?? "pending"))
  }

  const previewByOrder = new Map<string, { name: string | null; thumbnailUrl: string | null }>()
  for (const o of orders) {
    const [first] = await db
      .select({
        productName: product.name,
        thumbnailUrl: product.thumbnailUrl,
      })
      .from(orderItem)
      .leftJoin(product, eq(orderItem.productId, product.id))
      .where(eq(orderItem.orderId, o.id))
      .limit(1)
    if (first) previewByOrder.set(o.id, { name: first.productName, thumbnailUrl: first.thumbnailUrl })
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        userName={session.user.name ?? undefined}
        userImage={session.user.image ?? null}
      />

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold">My Orders</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track and view your purchase history · prices in {userCurrency}
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-border rounded-xl">
            <ShoppingBag className="size-12 text-muted-foreground/20 mb-4" />
            <h2 className="text-lg font-medium mb-1">No orders yet</h2>
            <p className="text-sm text-muted-foreground mb-6">
              When you buy something, it will show up here.
            </p>
            <Button asChild>
              <Link href="/marketplace">Browse marketplace</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => {
              const currency = o.currency ?? "USD"
              const paymentStatus = paymentMap.get(o.id) ?? "pending"
              const preview = previewByOrder.get(o.id)
              const displayStatus = rollupOrderStatus(
                itemStatusMap.get(o.id) ?? [],
                o.status
              )
              const total = formatUserPriceWithNote(
                o.totalAmount,
                currency,
                userCurrency
              )

              return (
                <Link key={o.id} href={`/orders/${o.id}`}>
                  <Card className="border-border hover:border-primary/30 transition-colors">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-muted shrink-0">
                        <ProductImage
                          src={preview?.thumbnailUrl}
                          alt={preview?.name ?? "Product"}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-sm">
                            Order #{o.id.slice(0, 8).toUpperCase()}
                          </p>
                          <Badge
                            variant="outline"
                            className={cn("text-xs capitalize", STATUS_COLOR[displayStatus] ?? "")}
                          >
                            {displayStatus}
                          </Badge>
                          <Badge variant="outline" className="text-xs capitalize">
                            {paymentStatus}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(o.createdAt).toLocaleDateString()} ·{" "}
                          {o.itemCount ?? 0} item{(o.itemCount ?? 0) !== 1 ? "s" : ""}
                          {preview?.name && <> · {preview.name}</>}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 text-right">
                        <div>
                          <p className="font-semibold text-sm">{total.display}</p>
                          {total.note && (
                            <p className="text-[10px] text-muted-foreground">{total.note}</p>
                          )}
                        </div>
                        <ChevronRight className="size-4 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
