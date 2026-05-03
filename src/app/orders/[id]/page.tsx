import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { order, orderItem, product, buyer, payment } from "@/dbs/schema";
import { eq, and } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/shared/navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Package, Truck, CheckCircle, Clock, X, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const STATUS_ICONS: Record<string, any> = {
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

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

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

  const items = await db
    .select({
      id: orderItem.id,
      quantity: orderItem.quantity,
      unitPrice: orderItem.unitPrice,
      totalPrice: orderItem.totalPrice,
      status: orderItem.status,
      trackingNumber: orderItem.trackingNumber,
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

  const StatusIcon = STATUS_ICONS[orderData.status] ?? Clock;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        userName={session?.user?.name ?? undefined}
        userImage={session?.user?.image ?? null}
      />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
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
          {/* Items */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Items</CardTitle>
                  <Badge
                    variant="outline"
                    className={cn("capitalize", statusColors[orderData.status] ?? "")}
                  >
                    <StatusIcon className="size-3 mr-1" />
                    {orderData.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {items.map((item, i) => (
                  <div key={item.id}>
                    <div className="flex gap-3">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                        {item.thumbnailUrl ? (
                          <img src={item.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-muted" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-sm">{item.productName}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Qty: {item.quantity} × ${parseFloat(item.unitPrice).toFixed(2)}</p>
                        {item.trackingNumber && (
                          <p className="text-xs text-muted-foreground mt-0.5">Tracking: {item.trackingNumber}</p>
                        )}
                      </div>
                      <p className="font-semibold text-sm">${parseFloat(item.totalPrice).toFixed(2)}</p>
                    </div>
                    {i < items.length - 1 && <Separator className="mt-4" />}
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Shipping */}
            {orderData.shippingAddress && (
              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Shipping Address</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {JSON.stringify(orderData.shippingAddress)}
                  </p>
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
                  <span>${parseFloat(orderData.subtotal).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>${parseFloat(orderData.shippingCost ?? "0").toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span>${parseFloat(orderData.taxAmount ?? "0").toFixed(2)}</span>
                </div>
                {parseFloat(orderData.discountAmount ?? "0") > 0 && (
                  <div className="flex justify-between text-primary">
                    <span>Discount</span>
                    <span>-${parseFloat(orderData.discountAmount!).toFixed(2)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span>${parseFloat(orderData.totalAmount).toFixed(2)} {orderData.currency}</span>
                </div>
              </CardContent>
            </Card>

            {/* Payment */}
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
