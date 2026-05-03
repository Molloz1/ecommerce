import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { supplier, product, supplierPayout, review } from "@/dbs/schema";
import { eq, desc, count, avg } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Star, DollarSign, Package, BarChart3 } from "lucide-react";

export default async function AnalyticsPage() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  const [supplierProfile] = await db
    .select()
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1);

  if (!supplierProfile) redirect("/onboarding");

  const products = await db
    .select({
      id: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
      rating: product.rating,
      totalReviews: product.totalReviews,
      isActive: product.isActive,
    })
    .from(product)
    .where(eq(product.supplierId, supplierProfile.id))
    .orderBy(desc(product.totalReviews));

  const payouts = await db
    .select()
    .from(supplierPayout)
    .where(eq(supplierPayout.supplierId, supplierProfile.id))
    .orderBy(desc(supplierPayout.createdAt));

  const reviews = await db
    .select({ rating: review.rating, productId: review.productId })
    .from(review)
    .innerJoin(product, eq(review.productId, product.id))
    .where(eq(product.supplierId, supplierProfile.id));

  const totalEarnings = payouts.reduce((s, p) => s + parseFloat(p.amount), 0);
  const pendingEarnings = payouts.filter((p) => p.status === "pending").reduce((s, p) => s + parseFloat(p.amount), 0);
  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / totalReviews : 0;

  const statCards = [
    { label: "Total Earnings", value: `$${totalEarnings.toFixed(2)}`, icon: DollarSign, sub: "All time" },
    { label: "Pending Earnings", value: `$${pendingEarnings.toFixed(2)}`, icon: TrendingUp, sub: "Awaiting payout" },
    { label: "Total Products", value: products.length, icon: Package, sub: `${products.filter((p) => p.isActive).length} active` },
    { label: "Avg Rating", value: avgRating.toFixed(1), icon: Star, sub: `${totalReviews} reviews` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Store performance overview</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, sub }) => (
          <Card key={label} className="border-border">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="text-2xl font-bold mt-1">{value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
                </div>
                <div className="size-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Icon className="size-4 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Product performance */}
      <Card className="border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="size-4" /> Product Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          {products.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No products yet</p>
          ) : (
            <div className="space-y-3">
              {products.slice(0, 10).map((p) => (
                <div key={p.id} className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      {!p.isActive && <Badge variant="secondary" className="text-xs">Inactive</Badge>}
                    </div>
                    <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                      <span>${parseFloat(p.price).toFixed(2)}</span>
                      <span>{p.stock} in stock</span>
                      {(p.totalReviews ?? 0) > 0 && (
                        <span className="flex items-center gap-0.5">
                          <Star className="size-2.5 fill-primary text-primary" />
                          {(p.rating ?? 0).toFixed(1)} ({p.totalReviews})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payout history */}
      <Card className="border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <DollarSign className="size-4" /> Payout History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {payouts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No payouts yet</p>
          ) : (
            <div className="space-y-2">
              {payouts.slice(0, 10).map((payout) => (
                <div key={payout.id} className="flex items-center justify-between py-2 text-sm">
                  <div>
                    <p className="font-medium">${parseFloat(payout.amount).toFixed(2)} {payout.currency}</p>
                    <p className="text-xs text-muted-foreground">
                      {payout.createdAt ? new Date(payout.createdAt).toLocaleDateString() : "—"}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      payout.status === "succeeded" ? "text-green-600 border-green-500/20 bg-green-500/10" :
                      payout.status === "pending" ? "bg-yellow-500/10 text-yellow-600 border-yellow-500/20" :
                      "text-muted-foreground"
                    }
                  >
                    {payout.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
