import { notFound, redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import { supplier } from "@/dbs/schema/suppliers"
import { product } from "@/dbs/schema/products"
import { eq, and } from "drizzle-orm"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { ProductForm } from "../_components/product-form"

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  const [supplierRecord] = await db
    .select()
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1)

  if (!supplierRecord) redirect("/onboarding")

  const [productData] = await db
    .select()
    .from(product)
    .where(and(eq(product.id, id), eq(product.supplierId, supplierRecord.id)))
    .limit(1)

  if (!productData) notFound()

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <Button variant="ghost" size="sm" asChild className="mb-6">
        <Link href="/supplier/products">
          <ArrowLeft className="mr-2 size-4" /> Back to products
        </Link>
      </Button>

      <div className="mb-8">
        <h1 className="text-2xl font-bold">Edit Product</h1>
        <p className="text-muted-foreground text-sm truncate">{productData.name}</p>
      </div>

      <ProductForm
        mode="edit"
        product={{
          id: productData.id,
          supplierId: productData.supplierId,
          name: productData.name,
          description: productData.description,
          price: productData.price,
          compareAtPrice: productData.compareAtPrice,
          stock: productData.stock,
          sku: productData.sku,
          category: productData.category as any,
          tags: productData.tags,
          images: productData.images,
          thumbnailUrl: productData.thumbnailUrl,
          isActive: productData.isActive,
          isFeatured: productData.isFeatured,
          rating: productData.rating ?? 0,
          totalReviews: productData.totalReviews ?? 0,
          weight: productData.weight,
          createdAt: productData.createdAt,
          updatedAt: productData.updatedAt,
        }}
      />
    </div>
  )
}