import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import { supplier } from "@/dbs/schema/suppliers"
import { product } from "@/dbs/schema/products"
import { eq, desc } from "drizzle-orm"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Star, Package } from "lucide-react"
import { ProductActionsMenu } from "./_components/product-actions-menu"

export default async function SupplierProductsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  const [supplierRecord] = await db
    .select()
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1)

  if (!supplierRecord) redirect("/onboarding")

  const products = await db
    .select()
    .from(product)
    .where(eq(product.supplierId, supplierRecord.id))
    .orderBy(desc(product.createdAt))

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">My Products</h1>
          <p className="text-sm text-muted-foreground">{products.length} products listed</p>
        </div>
        <Button asChild>
          <Link href="/supplier/products/new">
            <Plus className="mr-2 size-4" /> Add Product
          </Link>
        </Button>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-20 border rounded-xl bg-muted/20">
          <Package className="size-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold mb-1">No products yet</h3>
          <p className="text-sm text-muted-foreground mb-6">Add your first product to start selling</p>
          <Button asChild>
            <Link href="/supplier/products/new">
              <Plus className="mr-2 size-4" /> Add Product
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {products.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-4 p-4 border rounded-xl bg-card hover:border-primary/20 transition-colors"
            >
              {/* Thumbnail */}
              <div className="size-14 rounded-lg bg-muted shrink-0 overflow-hidden flex items-center justify-center text-xl">
                {p.thumbnailUrl ? (
                  <img src={p.thumbnailUrl} alt={p.name} className="object-cover w-full h-full" />
                ) : "🛍️"}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium text-sm truncate">{p.name}</h3>
                  {p.isFeatured && (
                    <Badge variant="outline" className="text-xs gap-1 py-0">
                      <Star className="size-3" /> Featured
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="text-sm font-semibold">${parseFloat(p.price).toFixed(2)}</span>
                  <span className="text-xs text-muted-foreground">{p.stock} in stock</span>
                  {p.category && (
                    <span className="text-xs text-muted-foreground capitalize">{p.category}</span>
                  )}
                </div>
              </div>

              {/* Status + Actions */}
              <div className="flex items-center gap-3 shrink-0">
                <Badge variant={p.isActive ? "default" : "secondary"} className="text-xs">
                  {p.isActive ? "Active" : "Inactive"}
                </Badge>
                <ProductActionsMenu productId={p.id} isActive={p.isActive} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}