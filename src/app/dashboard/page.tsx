import { requireAuth } from "@/lib/auth-session";
import { db } from "@/db";
import { supplier, product, orderItem, supplierPayout, payment } from "@/dbs/schema";
import { eq, count, desc, and } from "drizzle-orm";
import { formatPrice } from "@/lib/currency";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Package, TrendingUp, DollarSign, ShoppingBag, Plus, ArrowRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await requireAuth("/dashboard");

  const [supplierProfile] = await db
    .select()
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1);

  if (!supplierProfile) redirect("/onboarding");

  // Stats
  const [productStats] = await db
    .select({ total: count() })
    .from(product)
    .where(eq(product.supplierId, supplierProfile.id));

  const [activeProductStats] = await db
    .select({ total: count() })
    .from(product)
    .where(
      and(
        eq(product.supplierId, supplierProfile.id),
        eq(product.isActive, true),
      ),
    );

  const currency = supplierProfile.currency ?? "USD";

  // Total earnings from paid orders only
  const supplierOrderItems = await db
    .select({
      orderId: orderItem.orderId,
      supplierEarnings: orderItem.supplierEarnings,
      totalPrice: orderItem.totalPrice,
    })
    .from(orderItem)
    .innerJoin(product, eq(orderItem.productId, product.id))
    .where(eq(product.supplierId, supplierProfile.id));

  const orderIds = [...new Set(supplierOrderItems.map((i) => i.orderId))];
  const paidOrderIds = new Set<string>();

  for (const oid of orderIds) {
    const [pmt] = await db
      .select({ status: payment.status })
      .from(payment)
      .where(eq(payment.orderId, oid))
      .orderBy(desc(payment.createdAt))
      .limit(1);
    if (pmt?.status === "succeeded") paidOrderIds.add(oid);
  }

  const totalPaidEarnings = supplierOrderItems
    .filter((i) => paidOrderIds.has(i.orderId))
    .reduce(
      (sum, i) =>
        sum + parseFloat(i.supplierEarnings ?? i.totalPrice ?? "0"),
      0,
    );

  // Recent products
  const recentProducts = await db
    .select({
      id: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
      isActive: product.isActive,
      category: product.category,
      thumbnailUrl: product.thumbnailUrl,
    })
    .from(product)
    .where(eq(product.supplierId, supplierProfile.id))
    .orderBy(desc(product.createdAt))
    .limit(5);

  // Recent payouts
  const recentPayouts = await db
    .select()
    .from(supplierPayout)
    .where(eq(supplierPayout.supplierId, supplierProfile.id))
    .orderBy(desc(supplierPayout.createdAt))
    .limit(5);

  const pendingPayoutTotal = recentPayouts
    .filter((p) => p.status === "pending")
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);

  const stats = [
    {
      label: "Total Products",
      value: productStats?.total ?? 0,
      icon: Package,
      description: "Listed in marketplace",
    },
    {
      label: "Store Rating",
      value: (supplierProfile.rating ?? 0).toFixed(1),
      icon: TrendingUp,
      description: `${supplierProfile.totalReviews ?? 0} reviews`,
    },
    {
      label: "Total Earnings",
      value: formatPrice(totalPaidEarnings, currency),
      icon: DollarSign,
      description: "From paid orders",
    },
    {
      label: "Pending Payouts",
      value: formatPrice(pendingPayoutTotal, currency),
      icon: ShoppingBag,
      description: `${recentPayouts.filter((p) => p.status === "pending").length} awaiting transfer`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome back{supplierProfile.storeName ? `, ${supplierProfile.storeName}` : ""}
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">Here's what's happening with your store</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/products/new">
            <Plus className="size-4 mr-2" /> Add Product
          </Link>
        </Button>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, description }) => (
          <Card key={label} className="border-border">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="text-2xl font-bold mt-1">{value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
                </div>
                <div className="size-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Icon className="size-4 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Products */}
      <Card className="border-border">
        <CardHeader className="flex-row items-center justify-between pb-4">
          <CardTitle className="text-base">Recent Products</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/products" className="gap-1">
              View all <ArrowRight className="size-3" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentProducts.length === 0 ? (
            <div className="text-center py-8">
              <Package className="size-10 text-muted-foreground/20 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No products yet</p>
              <Button asChild size="sm" className="mt-4">
                <Link href="/dashboard/products/new">Add your first product</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentProducts.map((p) => (
                <Link
                  key={p.id}
                  href={`/dashboard/products/${p.id}`}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-md overflow-hidden bg-muted flex-shrink-0">
                    {p.thumbnailUrl ? (
                      <img src={p.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-muted flex items-center justify-center">
                        <Package className="size-4 text-muted-foreground/40" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{p.category ?? "—"}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-semibold">{formatPrice(p.price, currency)}</p>
                    <p className="text-xs text-muted-foreground">{p.stock} in stock</p>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn("text-xs ml-2", p.isActive ? "text-green-600 border-green-500/20 bg-green-500/10" : "text-muted-foreground")}
                  >
                    {p.isActive ? "Active" : "Inactive"}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
