import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import { order } from "@/dbs/schema/orders"
import { buyer } from "@/dbs/schema/buyers"
import { review } from "@/dbs/schema/reviews"
import { eq, count, desc } from "drizzle-orm"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ShoppingBag, Star, ShoppingCart, Package, ArrowRight } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import type { OrderStatus } from "@/types/onboarding"
import { cn } from "@/lib/utils"

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  processing: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
  shipped: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  delivered: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  refunded: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
}

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  const [buyerRecord] = await db
    .select()
    .from(buyer)
    .where(eq(buyer.userId, session.user.id))
    .limit(1)

  const recentOrders = buyerRecord
    ? await db
        .select()
        .from(order)
        .where(eq(order.buyerId, buyerRecord.id))
        .orderBy(desc(order.createdAt))
        .limit(5)
    : []

  const [orderCount] = buyerRecord
    ? await db.select({ count: count() }).from(order).where(eq(order.buyerId, buyerRecord.id))
    : [{ count: 0 }]

  const [reviewCount] = buyerRecord
    ? await db.select({ count: count() }).from(review).where(eq(review.buyerId, buyerRecord.id))
    : [{ count: 0 }]

  const totalSpent = recentOrders.reduce(
    (sum, o) => sum + parseFloat(o.totalAmount),
    0
  )

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold">
          Welcome back, {session.user.name?.split(" ")[0] ?? "there"} 👋
        </h1>
        <p className="text-muted-foreground text-sm">Here&apos;s a summary of your activity</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { icon: ShoppingBag, label: "Total Orders", value: orderCount.count, href: "/orders" },
          { icon: Package, label: "Active Orders", value: recentOrders.filter(o => !["delivered", "cancelled", "refunded"].includes(o.status)).length, href: "/orders" },
          { icon: Star, label: "Reviews", value: reviewCount.count, href: "/orders" },
          { icon: ShoppingCart, label: "Total Spent", value: `$${totalSpent.toFixed(2)}`, href: "/orders" },
        ].map(({ icon: Icon, label, value, href }) => (
          <Card key={label} className="hover:border-primary/30 transition-colors">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="size-8 rounded-md bg-primary/10 flex items-center justify-center">
                  <Icon className="size-4 text-primary" />
                </div>
              </div>
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid sm:grid-cols-3 gap-3 mb-8">
        <Button variant="outline" className="h-auto p-4 flex flex-col items-start gap-1" asChild>
          <Link href="/products">
            <ShoppingCart className="size-5 text-primary" />
            <span className="font-medium">Browse Products</span>
            <span className="text-xs text-muted-foreground">Discover new arrivals</span>
          </Link>
        </Button>
        <Button variant="outline" className="h-auto p-4 flex flex-col items-start gap-1" asChild>
          <Link href="/orders">
            <Package className="size-5 text-primary" />
            <span className="font-medium">Track Orders</span>
            <span className="text-xs text-muted-foreground">See your order status</span>
          </Link>
        </Button>
        <Button variant="outline" className="h-auto p-4 flex flex-col items-start gap-1" asChild>
          <Link href="/supplier/dashboard">
            <Star className="size-5 text-primary" />
            <span className="font-medium">Start Selling</span>
            <span className="text-xs text-muted-foreground">Open your store</span>
          </Link>
        </Button>
      </div>

      {/* Recent Orders */}
      <Card>
        <CardHeader className="flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">Recent Orders</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/orders">View all <ArrowRight className="ml-1 size-3.5" /></Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {recentOrders.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              No orders yet
            </div>
          ) : (
            <div className="divide-y">
              {recentOrders.map((o) => (
                <Link
                  key={o.id}
                  href={`/orders/${o.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium">#{o.id.slice(0, 8).toUpperCase()}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(o.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge
                      variant="outline"
                      className={cn("text-xs capitalize border-0", STATUS_STYLES[o.status])}
                    >
                      {o.status}
                    </Badge>
                    <span className="text-sm font-semibold">${parseFloat(o.totalAmount).toFixed(2)}</span>
                    <ArrowRight className="size-3.5 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}