import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { supplier, orderItem, order, product, buyer, user } from "@/dbs/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingBag, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { UpdateOrderStatusButton } from "@/components/dashboard/update-order-status-button";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  confirmed: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  processing: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  shipped: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  delivered: "bg-green-500/10 text-green-600 border-green-500/20",
  cancelled: "bg-red-500/10 text-red-600 border-red-500/20",
};

export default async function DashboardOrdersPage() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  const [supplierProfile] = await db
    .select({ id: supplier.id })
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1);

  if (!supplierProfile) redirect("/onboarding");

  const items = await db
    .select({
      itemId: orderItem.id,
      quantity: orderItem.quantity,
      unitPrice: orderItem.unitPrice,
      totalPrice: orderItem.totalPrice,
      itemStatus: orderItem.status,
      trackingNumber: orderItem.trackingNumber,
      shippedAt: orderItem.shippedAt,
      deliveredAt: orderItem.deliveredAt,
      orderId: order.id,
      orderStatus: order.status,
      orderCreatedAt: order.createdAt,
      productName: product.name,
      thumbnailUrl: product.thumbnailUrl,
      buyerName: user.name,
      buyerEmail: user.email,
    })
    .from(orderItem)
    .innerJoin(order, eq(orderItem.orderId, order.id))
    .innerJoin(product, eq(orderItem.productId, product.id))
    .innerJoin(buyer, eq(order.buyerId, buyer.id))
    .innerJoin(user, eq(buyer.userId, user.id))
    .where(eq(product.supplierId, supplierProfile.id))
    .orderBy(desc(order.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Orders</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{items.length} order item{items.length !== 1 ? "s" : ""} to fulfil</p>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-border rounded-xl">
          <ShoppingBag className="size-12 text-muted-foreground/20 mb-4" />
          <h2 className="text-lg font-medium mb-1">No orders yet</h2>
          <p className="text-sm text-muted-foreground">Orders will appear here once customers buy your products</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.itemId} className="border-border">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                    {item.thumbnailUrl ? (
                      <img src={item.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-muted" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm truncate">{item.productName}</p>
                      <Badge
                        variant="outline"
                        className={cn("text-xs capitalize", statusColors[item.itemStatus ?? ""] ?? "")}
                      >
                        {item.itemStatus ?? "pending"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Qty {item.quantity} · ${parseFloat(item.totalPrice).toFixed(2)} · {item.buyerName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Order #{item.orderId.slice(0, 8).toUpperCase()} · {new Date(item.orderCreatedAt).toLocaleDateString()}
                    </p>
                  </div>

                  <UpdateOrderStatusButton
                    orderItemId={item.itemId}
                    currentStatus={item.itemStatus ?? "pending"}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
