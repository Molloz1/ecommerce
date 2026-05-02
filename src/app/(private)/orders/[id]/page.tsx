import { notFound, redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import { order, orderItem } from "@/dbs/schema/orders"
import { buyer } from "@/dbs/schema/buyers"
import { product } from "@/dbs/schema/products"
import { payment } from "@/dbs/schema/payments"
import { eq, and } from "drizzle-orm"
import Link from "next/link"
import Image from "next/image"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ArrowLeft, Package, MapPin, CreditCard } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import type { OrderStatus } from "@/types/onboarding"

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  processing: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
  shipped: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  delivered: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  refunded: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
}

const STATUS_STEPS: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered"]

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  const [buyerRecord] = await db
    .select()
    .from(buyer)
    .where(eq(buyer.userId, session.user.id))
    .limit(1)

  if (!buyerRecord) notFound()

  const [orderData] = await db
    .select()
    .from(order)
    .where(and(eq(order.id, id), eq(order.buyerId, buyerRecord.id)))
    .limit(1)

  if (!orderData) notFound()

  const items = await db
    .select({
      id: orderItem.id,
      quantity: orderItem.quantity,
      unitPrice: orderItem.unitPrice,
      totalPrice: orderItem.totalPrice,
      status: orderItem.status,
      trackingNumber: orderItem.trackingNumber,
      productSnapshot: orderItem.productSnapshot,
      productId: orderItem.productId,
      productName: product.name,
      productThumbnail: product.thumbnailUrl,
    })
    .from(orderItem)
    .leftJoin(product, eq(orderItem.productId, product.id))
    .where(eq(orderItem.orderId, id))

  const payments = await db
    .select()
    .from(payment)
    .where(eq(payment.orderId, id))

  const shippingAddr = orderData.shippingAddress as any

  const currentStepIndex = STATUS_STEPS.indexOf(orderData.status as OrderStatus)

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      {/* Back */}
      <Button variant="ghost" size="sm" asChild className="mb-6">
        <Link href="/orders">
          <ArrowLeft className="mr-2 size-4" /> Back to orders
        </Link>
      </Button>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold">
            Order #{orderData.id.slice(0, 8).toUpperCase()}
          </h1>
          <p className="text-sm text-muted-foreground">
            Placed {format(new Date(orderData.createdAt), "PPP")}
          </p>
        </div>
        <Badge
          variant="outline"
          className={cn("capitalize border-0 text-sm", STATUS_STYLES[orderData.status])}
        >
          {orderData.status}
        </Badge>
      </div>

      {/* Progress */}
      {!["cancelled", "refunded"].includes(orderData.status) && (
        <div className="mb-8 p-4 border rounded-xl bg-card">
          <div className="flex justify-between">
            {STATUS_STEPS.map((step, i) => (
              <div key={step} className="flex flex-col items-center gap-1.5 flex-1">
                <div
                  className={cn(
                    "size-8 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-colors",
                    i <= currentStepIndex
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground"
                  )}
                >
                  {i < currentStepIndex ? "✓" : i + 1}
                </div>
                <span className={cn("text-xs capitalize text-center", i <= currentStepIndex ? "text-foreground font-medium" : "text-muted-foreground")}>
                  {step}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4">
        {/* Items */}
        <div className="border rounded-xl bg-card overflow-hidden">
          <div className="p-4 border-b flex items-center gap-2">
            <Package className="size-4" />
            <h2 className="font-semibold text-sm">Items ({items.length})</h2>
          </div>
          <div className="divide-y">
            {items.map((item) => {
              const snapshot = item.productSnapshot as any
              const thumbnail = item.productThumbnail ?? snapshot?.images?.[0]
              return (
                <div key={item.id} className="flex gap-3 p-4">
                  <div className="relative size-16 rounded-lg overflow-hidden bg-muted shrink-0">
                    {thumbnail ? (
                      <Image src={thumbnail} alt={item.productName ?? ""} fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl">🛍️</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{item.productName ?? snapshot?.name}</p>
                    <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                    {item.trackingNumber && (
                      <p className="text-xs text-primary">Tracking: {item.trackingNumber}</p>
                    )}
                  </div>
                  <p className="text-sm font-semibold shrink-0">
                    ${parseFloat(item.totalPrice).toFixed(2)}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Shipping Address */}
        {shippingAddr && (
          <div className="border rounded-xl bg-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <MapPin className="size-4" />
              <h2 className="font-semibold text-sm">Shipping Address</h2>
            </div>
            <p className="text-sm text-muted-foreground">
              {shippingAddr.line1}{shippingAddr.line2 ? `, ${shippingAddr.line2}` : ""}<br />
              {shippingAddr.city}, {shippingAddr.state} {shippingAddr.postalCode}<br />
              {shippingAddr.country}
            </p>
          </div>
        )}

        {/* Payment Summary */}
        <div className="border rounded-xl bg-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <CreditCard className="size-4" />
            <h2 className="font-semibold text-sm">Payment Summary</h2>
          </div>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>${parseFloat(orderData.subtotal).toFixed(2)}</span>
            </div>
            {parseFloat(orderData.shippingCost ?? "0") > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span>${parseFloat(orderData.shippingCost!).toFixed(2)}</span>
              </div>
            )}
            {parseFloat(orderData.taxAmount ?? "0") > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax</span>
                <span>${parseFloat(orderData.taxAmount!).toFixed(2)}</span>
              </div>
            )}
            {parseFloat(orderData.discountAmount ?? "0") > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span>
                <span>-${parseFloat(orderData.discountAmount!).toFixed(2)}</span>
              </div>
            )}
            <Separator className="my-1" />
            <div className="flex justify-between font-bold text-base">
              <span>Total</span>
              <span>${parseFloat(orderData.totalAmount).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}