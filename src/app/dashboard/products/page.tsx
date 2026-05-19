import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { supplier, product } from "@/dbs/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Package, Edit, Eye } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatPrice, meetsStripeMinimumForPrice } from "@/lib/currency";
import { DeleteProductButton } from "@/components/dashboard/delete-product-button";

export default async function ProductsPage() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  const [supplierProfile] = await db
    .select({ id: supplier.id, currency: supplier.currency })
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1);

  const currency = supplierProfile?.currency ?? "USD";

  if (!supplierProfile) redirect("/onboarding");

  const products = await db
    .select()
    .from(product)
    .where(eq(product.supplierId, supplierProfile.id))
    .orderBy(desc(product.createdAt));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Products</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {products.length} product{products.length !== 1 ? "s" : ""} · prices in {currency}
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/products/new">
            <Plus className="size-4 mr-2" /> Add Product
          </Link>
        </Button>
      </div>

      {products.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-border rounded-xl">
          <Package className="size-12 text-muted-foreground/20 mb-4" />
          <h2 className="text-lg font-medium mb-1">No products yet</h2>
          <p className="text-sm text-muted-foreground mb-4">Add your first product to start selling</p>
          <Button asChild>
            <Link href="/dashboard/products/new"><Plus className="size-4 mr-2" /> Add Product</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-3">
          {products.map((p) => (
            <Card key={p.id} className="border-border hover:border-primary/20 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                    {p.thumbnailUrl ? (
                      <img src={p.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="size-5 text-muted-foreground/30" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-sm truncate">{p.name}</p>
                      <Badge
                        variant="outline"
                        className={cn("text-xs", p.isActive ? "text-green-600 border-green-500/20 bg-green-500/10" : "text-muted-foreground")}
                      >
                        {p.isActive ? "Active" : "Inactive"}
                      </Badge>
                      {p.isFeatured && (
                        <Badge className="text-xs">Featured</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                      <span className="capitalize">{p.category ?? "—"}</span>
                      <span>{p.stock} in stock</span>
                      {(p.totalReviews ?? 0) > 0 && (
                        <span>★ {(p.rating ?? 0).toFixed(1)} ({p.totalReviews})</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="text-right">
                      <p className="font-semibold">{formatPrice(p.price, currency)}</p>
                      {!meetsStripeMinimumForPrice(p.price, currency) && (
                        <p className="text-[10px] text-destructive">Below checkout minimum</p>
                      )}
                    </div>
                    <Button variant="ghost" size="icon" className="size-8" asChild>
                      <Link href={`/marketplace/${p.id}`}><Eye className="size-3.5" /></Link>
                    </Button>
                    <Button variant="ghost" size="icon" className="size-8" asChild>
                      <Link href={`/dashboard/products/${p.id}`}><Edit className="size-3.5" /></Link>
                    </Button>
                    <DeleteProductButton productId={p.id} productName={p.name} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
