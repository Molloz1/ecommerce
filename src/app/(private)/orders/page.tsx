import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import { order, orderItem } from "@/dbs/schema/orders"
import { buyer } from "@/dbs/schema/buyers"
import { eq, desc } from "drizzle-orm"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Package, ChevronRight } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { cn } from "@/lib/utils"
import { OrderStatus } from "@/types/onboarding"


const STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  processing: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
  shipped: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  delivered: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  refunded: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
}

export default async function OrdersPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  const [buyerRecord] = await db
    .select()
    .from(buyer)
    .where(eq(buyer.userId, session.user.id))
    .limit(1)

  const orders = buyerRecord
    ? await db
        .select()
        .from(order)
        .where(eq(order.buyerId, buyerRecord.id))
        .orderBy(desc(order.createdAt))
    : []

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">My Orders</h1>
          <p className="text-sm text-muted-foreground">{orders.length} orders</p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="size-20 rounded-full bg-muted flex items-center justify-center mb-4">
            <Package className="size-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-1">No orders yet</h3>
          <p className="text-muted-foreground text-sm mb-6">Start shopping to see your orders here</p>
          <Button asChild>
            <Link href="/products">Browse Products</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link
              key={o.id}
              href={`/orders/${o.id}`}
              className="flex items-center justify-between p-4 border rounded-xl bg-card hover:border-primary/30 hover:shadow-sm transition-all group"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    #{o.id.slice(0, 8).toUpperCase()}
                  </span>
                  <Badge
                    variant="outline"
                    className={cn("text-xs capitalize border-0", STATUS_STYLES[o.status])}
                  >
                    {o.status}
                  </Badge>
                </div>
                <p className="font-semibold">${parseFloat(o.totalAmount).toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(o.createdAt), { addSuffix: true })}
                </p>
              </div>
              <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}