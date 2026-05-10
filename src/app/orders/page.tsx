import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import { order, orderItem, product, buyer, payment } from "@/dbs/schema"
import { eq, and } from "drizzle-orm"
import { notFound, redirect } from "next/navigation"
import { Navbar } from "@/components/shared/navbar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Package, Truck, CheckCircle, Clock,
  X, ArrowLeft, MapPin,
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { formatPrice } from "@/lib/currency"
import { RefreshButton } from "@/components/orders/refresh-button"

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  pending:    { label: "Pending",    color: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20", icon: Clock },
  confirmed:  { label: "Confirmed",  color: "bg-blue-500/10 text-blue-600 border-blue-500/20",      icon: CheckCircle },
  processing: { label: "Processing", color: "bg-blue-500/10 text-blue-600 border-blue-500/20",      icon: Package },
  shipped:    { label: "Shipped",    color: "bg-purple-500/10 text-purple-600 border-purple-500/20", icon: Truck },
  delivered:  { label: "Delivered",  color: "bg-green-500/10 text-green-600 border-green-500/20",   icon: CheckCircle },
  cancelled:  { label: "Cancelled",  color: "bg-red-500/10 text-red-600 border-red-500/20",         icon: X },
  refunded:   { label: "Refunded",   color: "bg-muted text-muted-foreground border-border",          icon: Clock },
}

// Progress steps shown at the top of the order
const PROGRESS_STEPS = ["confirmed", "processing", "shipped", "delivered"]

function StatusProgress({ status }: { status: string }) {
  const currentIdx = PROGRESS_STEPS.indexOf(status)
  const isCancelled = status === "cancelled" || status === "refunded"

  if (isCancelled) return null

  return (
    <div className="flex items-center gap-0">
      {PROGRESS_STEPS.map((step, i) => {
        const done = i <= currentIdx
        const active = i === currentIdx
        const cfg = STATUS_CONFIG[step]
        const Icon = cfg.icon

        return (
          <div key={step} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1.5">
              <div className={cn(
                "size-8 rounded-full flex items-center justify-center border-2 transition-all",
                done
                  ? "bg-primary border-primary text-primary-foreground"
                  : "bg-muted border-border text-muted-foreground"
              )}>
                <Icon className="size-3.5" />
              </div>
              <span className={cn(
                "text-[10px] font-medium",
                done ? "text-primary" : "text-muted-foreground"
              )}>
                {cfg.label}
              </span>
            </div>
            {i < PROGRESS_STEPS.length - 1 && (
              <div className={cn(
                "flex-1 h-0.5 mx-1 mb-5 rounded-full transition-all",
                i < currentIdx ? "bg-primary" : "bg-border"
              )} />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null)
  if (!session) redirect("/signin")

  const [buyerProfile] = await db
    .select({ id: buyer.id })
    .from(buyer)
    .where(eq(buyer.userId, session.user.id))
    .limit(1)

  if (!buyerProfile) notFound()

  const [orderData] = await db
    .select()
    .from(order)
    .where(and(eq(order.id, id), eq(order.buyerId, buyerProfile.id)))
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
      shippedAt: orderItem.shippedAt,
      deliveredAt: orderItem.deliveredAt,
      productName: product.name,
      thumbnailUrl: product.thumbnailUrl,
      productId: product.id,
    })
    .from(orderItem)
    .leftJoin(product, eq(orderItem.productId, product.id))
    .where(eq(orderItem.orderId, id))

  const payments = await db
    .select()
    .from(payment)
    .where(eq(payment.orderId, id))

  const currency = orderData.currency ?? "USD"
  const statusCfg = STATUS_CONFIG[orderData.status] ?? STATUS_CONFIG.pending

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        userName={session?.user?.name ?? undefined}
        userImage={session?.user?.image ?? null}
      />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/orders"><ArrowLeft className="size-4" /></Link>
            </Button>
            <div>
              <h1 className="text-2xl font-semibold">
                Order #{id.slice(0, 8).toUpperCase()}
              </h1>
              <p className="text-sm text-muted-foreground">
                Placed {new Date(orderData.createdAt).toLocaleDateString("en-US", {
                  year: "numeric", month: "long", day: "numeric",
                })}
              </p>
            </div>
          </div>
          {/* Refresh pulls latest status from DB without a full page reload */}
          <RefreshButton />
        </div>

        {/* Status progress bar */}
        <Card className="border-border mb-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-medium text-sm">Order Status</h2>
              <Badge variant="outline" className={cn("capitalize text-xs", statusCfg.color)}>
                {statusCfg.label}
              </Badge>
            </div>
            <StatusProgress status={orderData.status} />
            {orderData.cancelReason && (
              <p className="text-sm text-muted-foreground mt-3 flex items-center gap-1.5">
                <X className="size-3.5 text-destructive" />
                Reason: {orderData.cancelReason}
              </p>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Items */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Items ({items.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {items.map((item, i) => (
                  <div key={item.id}>
                    <div className="flex gap-3">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                        {item.thumbnailUrl
                          ? <img src={item.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                          : <div className="w-full h-full bg-muted" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm leading-snug">{item.productName}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Qty {item.quantity} × {formatPrice(parseFloat(item.unitPrice), currency)}
                        </p>
                        {item.trackingNumber && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Tracking: <span className="font-mono">{item.trackingNumber}</span>
                          </p>
                        )}
                        {item.shippedAt && (
                          <p className="text-xs text-muted-foreground">
                            Shipped: {new Date(item.shippedAt).toLocaleDateString()}
                          </p>
                        )}
                        {item.deliveredAt && (
                          <p className="text-xs text-green-600">
                            Delivered: {new Date(item.deliveredAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-semibold text-sm">
                          {formatPrice(parseFloat(item.totalPrice), currency)}
                        </p>
                        <Badge
                          variant="outline"
                          className={cn("text-xs mt-1 capitalize",
                            STATUS_CONFIG[item.status ?? ""]?.color ?? ""
                          )}
                        >
                          {item.status ?? "pending"}
                        </Badge>
                      </div>
                    </div>
                    {i < items.length - 1 && <Separator className="mt-4" />}
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Shipping address */}
            {orderData.shippingAddress && (
              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <MapPin className="size-4" /> Shipping Address
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const addr = orderData.shippingAddress as any
                    return (
                      <div className="text-sm text-muted-foreground space-y-0.5">
                        {addr.line1 && <p>{addr.line1}</p>}
                        {addr.line2 && <p>{addr.line2}</p>}
                        <p>{[addr.city, addr.postalCode].filter(Boolean).join(", ")}</p>
                        {addr.country && <p>{addr.country}</p>}
                      </div>
                    )
                  })()}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Summary */}
          <div className="space-y-4">
            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Order Total</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatPrice(parseFloat(orderData.subtotal), currency)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>{formatPrice(parseFloat(orderData.shippingCost ?? "0"), currency)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span>{formatPrice(parseFloat(orderData.taxAmount ?? "0"), currency)}</span>
                </div>
                {parseFloat(orderData.discountAmount ?? "0") > 0 && (
                  <div className="flex justify-between text-primary">
                    <span>Discount</span>
                    <span>-{formatPrice(parseFloat(orderData.discountAmount!), currency)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span>{formatPrice(parseFloat(orderData.totalAmount), currency)}</span>
                </div>
              </CardContent>
            </Card>

            {/* Payment */}
            {payments.length > 0 && (
              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Payment</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {payments.map(p => (
                    <div key={p.id} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground capitalize">{p.method ?? "stripe"}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {formatPrice(parseFloat(p.amount), p.currency ?? currency)}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn("text-xs capitalize",
                            p.status === "succeeded"
                              ? "text-green-600 border-green-500/20 bg-green-500/10"
                              : "text-muted-foreground"
                          )}
                        >
                          {p.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
