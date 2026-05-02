import { notFound } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { db } from "@/db"
import { product } from "@/dbs/schema/products"
import { supplier } from "@/dbs/schema/suppliers"
import { review } from "@/dbs/schema/reviews"
import { buyer } from "@/dbs/schema/buyers"
import { user } from "@/dbs/schema/auth-schema"
import { eq, desc } from "drizzle-orm"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Star, BadgeCheck, Package, ShieldCheck, ArrowLeft } from "lucide-react"
import { AddToCartButton } from "../_components/add-to-cart-button"
import { ReviewsList } from "../_components/reviews-list"


export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const [productData] = await db
    .select({
      id: product.id,
      supplierId: product.supplierId,
      name: product.name,
      description: product.description,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      stock: product.stock,
      sku: product.sku,
      category: product.category,
      tags: product.tags,
      images: product.images,
      thumbnailUrl: product.thumbnailUrl,
      rating: product.rating,
      totalReviews: product.totalReviews,
      isActive: product.isActive,
      isFeatured: product.isFeatured,
      weight: product.weight,
      createdAt: product.createdAt,
      supplierStoreName: supplier.storeName,
      supplierDescription: supplier.storeDescription,
      supplierIsVerified: supplier.isVerified,
      supplierRating: supplier.rating,
      supplierId2: supplier.id,
    })
    .from(product)
    .leftJoin(supplier, eq(product.supplierId, supplier.id))
    .where(eq(product.id, id))
    .limit(1)

  if (!productData || !productData.isActive) notFound()

  const reviews = await db
    .select({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      title: review.title,
      isVerifiedPurchase: review.isVerifiedPurchase,
      helpfulCount: review.helpfulCount,
      createdAt: review.createdAt,
      buyerName: user.name,
      buyerImage: user.image,
    })
    .from(review)
    .leftJoin(buyer, eq(review.buyerId, buyer.id))
    .leftJoin(user, eq(buyer.userId, user.id))
    .where(eq(review.productId, id))
    .orderBy(desc(review.createdAt))
    .limit(20)

  const allImages = [
    ...(productData.thumbnailUrl ? [productData.thumbnailUrl] : []),
    ...(productData.images ?? []).filter((img) => img !== productData.thumbnailUrl),
  ]

  const hasDiscount =
    productData.compareAtPrice &&
    parseFloat(productData.compareAtPrice) > parseFloat(productData.price)

  const discountPercent = hasDiscount
    ? Math.round(
        ((parseFloat(productData.compareAtPrice!) - parseFloat(productData.price)) /
          parseFloat(productData.compareAtPrice!)) *
          100
      )
    : 0

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <Link href="/products" className="hover:text-foreground flex items-center gap-1">
          <ArrowLeft className="size-3.5" /> Products
        </Link>
        {productData.category && (
          <>
            <span>/</span>
            <Link href={`/products?category=${productData.category}`} className="hover:text-foreground capitalize">
              {productData.category}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-foreground truncate max-w-48">{productData.name}</span>
      </div>

      <div className="grid md:grid-cols-2 gap-10 mb-12">
        {/* Images */}
        <div className="space-y-3">
          <div className="relative aspect-square rounded-xl overflow-hidden bg-muted border">
            {allImages.length > 0 ? (
              <Image
                src={allImages[0]}
                alt={productData.name}
                fill
                className="object-cover"
                priority
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl text-muted-foreground">
                🛍️
              </div>
            )}
            {hasDiscount && (
              <Badge className="absolute top-3 left-3 bg-destructive text-destructive-foreground">
                -{discountPercent}% OFF
              </Badge>
            )}
          </div>
          {allImages.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {allImages.slice(1, 5).map((img, i) => (
                <div key={i} className="relative aspect-square rounded-lg overflow-hidden bg-muted border">
                  <Image src={img} alt={`${productData.name} ${i + 2}`} fill className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col gap-4">
          {productData.category && (
            <Badge variant="outline" className="w-fit capitalize">
              {productData.category}
            </Badge>
          )}

          <h1 className="text-3xl font-bold leading-tight">{productData.name}</h1>

          {/* Rating */}
          {productData.totalReviews > 0 && (
            <div className="flex items-center gap-2">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`size-4 ${star <= Math.round(productData.rating ?? 0) ? "fill-primary text-primary" : "text-muted-foreground"}`}
                  />
                ))}
              </div>
              <span className="text-sm font-medium">{(productData.rating ?? 0).toFixed(1)}</span>
              <span className="text-sm text-muted-foreground">({productData.totalReviews} reviews)</span>
            </div>
          )}

          {/* Price */}
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-bold">${parseFloat(productData.price).toFixed(2)}</span>
            {hasDiscount && (
              <span className="text-lg text-muted-foreground line-through">
                ${parseFloat(productData.compareAtPrice!).toFixed(2)}
              </span>
            )}
          </div>

          <Separator />

          {/* Description */}
          {productData.description && (
            <p className="text-muted-foreground leading-relaxed">{productData.description}</p>
          )}

          {/* Tags */}
          {productData.tags && productData.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {productData.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          {/* Stock */}
          <div className="flex items-center gap-2 text-sm">
            <Package className="size-4 text-muted-foreground" />
            {productData.stock > 0 ? (
              <span className="text-green-600 dark:text-green-400 font-medium">
                {productData.stock} in stock
              </span>
            ) : (
              <span className="text-destructive font-medium">Out of stock</span>
            )}
          </div>

          {/* Add to Cart */}
          <AddToCartButton
            productId={productData.id}
            stock={productData.stock}
            price={productData.price}
          />

          <Separator />

          {/* Supplier */}
          {productData.supplierStoreName && (
            <div className="rounded-lg border p-4 bg-muted/30">
              <p className="text-xs text-muted-foreground mb-1">Sold by</p>
              <div className="flex items-center gap-2">
                <Link
                  href={`/suppliers/${productData.supplierId2}`}
                  className="font-medium hover:text-primary transition-colors"
                >
                  {productData.supplierStoreName}
                </Link>
                {productData.supplierIsVerified && (
                  <BadgeCheck className="size-4 text-primary" />
                )}
              </div>
              {productData.supplierRating != null && productData.supplierRating > 0 && (
                <div className="flex items-center gap-1 mt-1">
                  <Star className="size-3 fill-primary text-primary" />
                  <span className="text-xs">{productData.supplierRating.toFixed(1)} seller rating</span>
                </div>
              )}
            </div>
          )}

          {/* Trust */}
          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-primary" />
              Secure checkout
            </div>
            <div className="flex items-center gap-1.5">
              <Package className="size-4 text-primary" />
              Easy returns
            </div>
          </div>
        </div>
      </div>

      <Separator className="mb-10" />

      {/* Reviews */}
      <ReviewsList reviews={reviews} productId={productData.id} totalReviews={productData.totalReviews} rating={productData.rating ?? 0} />
    </div>
  )
}