import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import {
  supplier, orderItem, order,
  product, buyer, user, payment,
} from "@/dbs/schema"
import { eq, desc } from "drizzle-orm"
import { redirect } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ShoppingBag, CreditCard } from "lucide-react"
import { UpdateOrderStatusButton } from "@/components/dashboard/update-order-status-button"
import { formatPrice } from "@/lib/currency"
import { cn } from "@/lib/utils"

const ITEM_STATUS_COLOR: Record<string, string> = {
  pending:    "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  confirmed:  "bg-blue-500/10 text-blue-600 border-blue-500/20",
  processing: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  shipped:    "bg-purple-500/10 text-purple-600 border-purple-500/20",
  delivered:  "bg-green-500/10 text-green-600 border-green-500/20",
  cancelled:  "bg-red-500/10 text-red-600 border-red-500/20",
}

const PAYMENT_STATUS_COLOR: Record<string, string> = {
  pending:   "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  succeeded: "bg-green-500/10 text-green-600 border-green-500/20",
  failed:    "bg-red-500/10 text-red-600 border-red-500/20",
}

export default async function DashboardOrdersPage() {
  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null)
  if (!session) redirect("/signin")

  const [supplierProfile] = await db
    .select({ id: supplier.id, currency: supplier.currency })
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1)

  if (!supplierProfile) redirect("/onboarding")

  const currency = supplierProfile.currency ?? "USD"

  // All order items that belong to this supplier's products
  const items = await db
    .select({
      itemId:        orderItem.id,
      quantity:      orderItem.quantity,
      unitPrice:     orderItem.unitPrice,
      totalPrice:    orderItem.totalPrice,
      supplierEarnings: orderItem.supplierEarnings,
      itemStatus:    orderItem.status,
      trackingNumber: orderItem.trackingNumber,
      shippedAt:     orderItem.shippedAt,
      deliveredAt:   orderItem.deliveredAt,
      orderId:       order.id,
      orderStatus:   order.status,
      orderCurrency: order.currency,
      orderCreatedAt: order.createdAt,
      productName:   product.name,
      thumbnailUrl:  product.thumbnailUrl,
      buyerName:     user.name,
      buyerEmail:    user.email,
    })
    .from(orderItem)
    .innerJoin(order,   eq(orderItem.orderId,    order.id))
    .innerJoin(product, eq(orderItem.productId,  product.id))
    .innerJoin(buyer,   eq(order.buyerId,        buyer.id))
    .innerJoin(user,    eq(buyer.userId,         user.id))
    .where(eq(product.supplierId, supplierProfile.id))
    .orderBy(desc(order.createdAt))

  // Fetch payment status for each unique order
  const orderIds = [...new Set(items.map((i) => i.orderId))]
  const paymentMap = new Map<string, string>()

  for (const oid of orderIds) {
    const [pmt] = await db
      .select({ status: payment.status, amount: payment.amount })
      .from(payment)
      .where(eq(payment.orderId, oid))
      .orderBy(desc(payment.createdAt))
      .limit(1)
    if (pmt) paymentMap.set(oid, pmt.status)
  }

  const totalEarnings = items.reduce(
    (s, i) => s + parseFloat(i.supplierEarnings ?? i.totalPrice ?? "0"),
    0
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Orders</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {items.length} item{items.length !== 1 ? "s" : ""} to fulfil ·
            Total earnings:{" "}
            <span className="text-primary font-semibold">
              {formatPrice(totalEarnings, currency)}
            </span>
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-border rounded-xl">
          <ShoppingBag className="size-12 text-muted-foreground/20 mb-4" />
          <h2 className="text-lg font-medium mb-1">No orders yet</h2>
          <p className="text-sm text-muted-foreground">
            Orders will appear here once customers buy your products and
            complete payment.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const paymentStatus = paymentMap.get(item.orderId) ?? "pending"
            const earnings = parseFloat(
              item.supplierEarnings ?? item.totalPrice ?? "0"
            )
            const itemCurrency = item.orderCurrency ?? currency

            return (
              <Card key={item.itemId} className="border-border">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">

                    {/* Thumbnail */}
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0 mt-0.5">
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-muted" />
                      )}
                    </div>

                    {/* Main info */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-sm truncate">
                          {item.productName}
                        </p>
                        {/* Fulfilment status */}
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs capitalize",
                            ITEM_STATUS_COLOR[item.itemStatus ?? ""] ?? ""
                          )}
                        >
                          {item.itemStatus ?? "pending"}
                        </Badge>
                        {/* Payment status */}
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs capitalize flex items-center gap-1",
                            PAYMENT_STATUS_COLOR[paymentStatus] ?? "text-muted-foreground"
                          )}
                        >
                          <CreditCard className="size-2.5" />
                          {paymentStatus}
                        </Badge>
                      </div>

                      <p className="text-xs text-muted-foreground">
                        Qty {item.quantity} ·{" "}
                        {formatPrice(parseFloat(item.unitPrice ?? "0"), itemCurrency)} each ·
                        Buyer: <span className="text-foreground">{item.buyerName}</span>
                      </p>

                      <p className="text-xs text-muted-foreground">
                        Order #{item.orderId.slice(0, 8).toUpperCase()} ·{" "}
                        {new Date(item.orderCreatedAt).toLocaleDateString()}
                        {item.shippedAt && (
                          <> · Shipped: {new Date(item.shippedAt).toLocaleDateString()}</>
                        )}
                        {item.deliveredAt && (
                          <> · Delivered: {new Date(item.deliveredAt).toLocaleDateString()}</>
                        )}
                      </p>

                      {item.trackingNumber && (
                        <p className="text-xs text-muted-foreground">
                          Tracking:{" "}
                          <span className="font-mono">{item.trackingNumber}</span>
                        </p>
                      )}
                    </div>

                    {/* Right side: earnings + status control */}
                    <div className="flex flex-col items-end gap-2 flex-shrink-0">
                      <p className="font-semibold text-sm text-primary">
                        {formatPrice(earnings, itemCurrency)}
                        <span className="text-xs font-normal text-muted-foreground ml-1">
                          (your cut)
                        </span>
                      </p>
                      <UpdateOrderStatusButton
                        orderItemId={item.itemId}
                        currentStatus={item.itemStatus ?? "pending"}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
