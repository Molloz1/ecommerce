import { db } from "@/db";
import { order, orderItem, product, buyer, payment } from "@/dbs/schema";
import { eq, and } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/shared/navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Package, Truck, CheckCircle, Clock, X, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ProductImage } from "@/components/shared/product-image";
import { requireAuth } from "@/lib/auth-session";
import { getUserPreferredCurrency } from "@/lib/user-currency";
import { formatUserPriceWithNote } from "@/lib/display-currency";
import {
  rollupOrderStatus,
  formatShippingAddress,
  syncOrderStatusFromItems,
} from "@/lib/order-fulfillment";
import { OrderItemStatusBadge } from "@/components/orders/order-item-status";

const STATUS_ICONS: Record<string, typeof Clock> = {
  pending: Clock,
  confirmed: CheckCircle,
  processing: Package,
  shipped: Truck,
  delivered: CheckCircle,
  cancelled: X,
};

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  confirmed: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  processing: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  shipped: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  delivered: "bg-green-500/10 text-green-600 border-green-500/20",
  cancelled: "bg-red-500/10 text-red-600 border-red-500/20",
};

function PriceLine({
  amount,
  currency,
  userCurrency,
}: {
  amount: number | string;
  currency: string;
  userCurrency: string;
}) {
  const { display, note } = formatUserPriceWithNote(amount, currency, userCurrency);
  return (
    <span className="text-right">
      <span>{display}</span>
      {note && (
        <span className="block text-[10px] text-muted-foreground font-normal">
          {note}
        </span>
      )}
    </span>
  );
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireAuth(`/orders/${id}`);

  const [buyerProfile] = await db
    .select({ id: buyer.id })
    .from(buyer)
    .where(eq(buyer.userId, session.user.id))
    .limit(1);

  if (!buyerProfile) notFound();

  const [orderData] = await db
    .select()
    .from(order)
    .where(and(eq(order.id, id), eq(order.buyerId, buyerProfile.id)))
    .limit(1);

  if (!orderData) notFound();

  await syncOrderStatusFromItems(id);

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
    .where(eq(orderItem.orderId, id));

  const payments = await db
    .select()
    .from(payment)
    .where(eq(payment.orderId, id));

  const userCurrency = await getUserPreferredCurrency(session.user.id);
  const currency = orderData.currency ?? "USD";
  const displayStatus = rollupOrderStatus(
    items.map((i) => i.status),
    orderData.status
  );
  const StatusIcon = STATUS_ICONS[displayStatus] ?? Clock;
  const addressText = formatShippingAddress(orderData.shippingAddress);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        userName={session?.user?.name ?? undefined}
        userImage={session?.user?.image ?? null}
      />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-3 mb-8">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/orders"><ArrowLeft className="size-4" /></Link>
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">Order #{id.slice(0, 8).toUpperCase()}</h1>
            <p className="text-sm text-muted-foreground">
              Placed on {new Date(orderData.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card className="border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <CardTitle className="text-base">Items</CardTitle>
                  <Badge
                    variant="outline"
                    className={cn("capitalize", statusColors[displayStatus] ?? "")}
                  >
                    <StatusIcon className="size-3 mr-1" />
                    {displayStatus}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {items.map((item, i) => {
                  const unit = formatUserPriceWithNote(
                    parseFloat(item.unitPrice),
                    currency,
                    userCurrency
                  );
                  return (
                    <div key={item.id}>
                      <div className="flex gap-3">
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                          <ProductImage src={item.thumbnailUrl} alt={item.productName ?? ""} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-sm">{item.productName}</p>
                            <OrderItemStatusBadge status={item.status ?? "pending"} />
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Qty: {item.quantity} × {unit.display}
                          </p>
                          {item.trackingNumber && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Tracking: <span className="font-mono">{item.trackingNumber}</span>
                            </p>
                          )}
                          {item.shippedAt && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Shipped {new Date(item.shippedAt).toLocaleDateString()}
                            </p>
                          )}
                          {item.deliveredAt && (
                            <p className="text-xs text-green-600 mt-0.5 font-medium">
                              Delivered {new Date(item.deliveredAt).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <PriceLine
                          amount={parseFloat(item.totalPrice)}
                          currency={currency}
                          userCurrency={userCurrency}
                        />
                      </div>
                      {i < items.length - 1 && <Separator className="mt-4" />}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {addressText && (
              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Shipping Address</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm whitespace-pre-line">{addressText}</p>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-4">
            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Order Total</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Prices in {userCurrency}
                  {currency.toUpperCase() !== userCurrency.toUpperCase() &&
                    ` (converted from ${currency.toUpperCase()})`}
                </p>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <PriceLine amount={orderData.subtotal} currency={currency} userCurrency={userCurrency} />
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <PriceLine amount={orderData.shippingCost ?? "0"} currency={currency} userCurrency={userCurrency} />
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <PriceLine amount={orderData.taxAmount ?? "0"} currency={currency} userCurrency={userCurrency} />
                </div>
                {parseFloat(orderData.discountAmount ?? "0") > 0 && (
                  <div className="flex justify-between text-primary">
                    <span>Discount</span>
                    <span>
                      -
                      {
                        formatUserPriceWithNote(
                          orderData.discountAmount!,
                          currency,
                          userCurrency
                        ).display
                      }
                    </span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <PriceLine amount={orderData.totalAmount} currency={currency} userCurrency={userCurrency} />
                </div>
              </CardContent>
            </Card>

            {payments.length > 0 && (
              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Payment</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1 text-sm">
                  {payments.map((p) => (
                    <div key={p.id} className="flex justify-between">
                      <span className="text-muted-foreground capitalize">{p.method ?? "stripe"}</span>
                      <Badge variant="outline" className="text-xs capitalize">{p.status}</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
