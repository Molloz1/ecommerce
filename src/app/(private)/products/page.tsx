import { Suspense } from "react"
import { db } from "@/db"
import { product } from "@/dbs/schema/products"
import { supplier } from "@/dbs/schema/suppliers"
import { eq, and, ilike, desc, gte, lte, SQL } from "drizzle-orm"
import { ProductCard } from "@/components/products/product-card"
import { ProductFilters } from "./_components/product-filters"

import { Skeleton } from "@/components/ui/skeleton"
import { ProductsHeader } from "./_components/products-header"

interface SearchParams {
  category?: string
  search?: string
  minPrice?: string
  maxPrice?: string
  sort?: string
  featured?: string
}

async function getProducts(params: SearchParams) {
  const conditions: SQL[] = [eq(product.isActive, true)]

  if (params.category) {
    conditions.push(eq(product.category, params.category as any))
  }
  if (params.featured === "true") {
    conditions.push(eq(product.isFeatured, true))
  }
  if (params.search) {
    conditions.push(ilike(product.name, `%${params.search}%`))
  }
  if (params.minPrice) {
    conditions.push(gte(product.price, params.minPrice))
  }
  if (params.maxPrice) {
    conditions.push(lte(product.price, params.maxPrice))
  }

  try {
    return await db
      .select({
        id: product.id,
        supplierId: product.supplierId,
        name: product.name,
        description: product.description,
        price: product.price,
        compareAtPrice: product.compareAtPrice,
        stock: product.stock,
        category: product.category,
        images: product.images,
        thumbnailUrl: product.thumbnailUrl,
        rating: product.rating,
        totalReviews: product.totalReviews,
        isActive: product.isActive,
        isFeatured: product.isFeatured,
        createdAt: product.createdAt,
        supplierStoreName: supplier.storeName,
        supplierIsVerified: supplier.isVerified,
        supplierRating: supplier.rating,
      })
      .from(product)
      .leftJoin(supplier, eq(product.supplierId, supplier.id))
      .where(and(...conditions))
      .orderBy(desc(product.createdAt))
  } catch {
    return []
  }
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const products = await getProducts(params)

  return (
    <div className="container mx-auto px-4 py-8">
      <ProductsHeader count={products.length} params={params} />

      <div className="flex gap-8 mt-6">
        {/* Filters Sidebar */}
        <aside className="hidden lg:block w-60 shrink-0">
          <ProductFilters currentParams={params} />
        </aside>

        {/* Product Grid */}
        <div className="flex-1">
          {products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <span className="text-5xl mb-4">🔍</span>
              <h3 className="text-lg font-semibold">No products found</h3>
              <p className="text-muted-foreground text-sm mt-1">
                Try adjusting your filters or search terms
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  product={{
                    ...p,
                    tags: null,
                    sku: null,
                    weight: null,
                    // dimensions: null,
                    // stripeProductId: null,
                    // stripePriceId: null,
                    updatedAt: null,
                    supplier: p.supplierStoreName
                      ? {
                          storeName: p.supplierStoreName,
                          rating: p.supplierRating ?? 0,
                          isVerified: p.supplierIsVerified ?? false,
                        }
                      : undefined,
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}