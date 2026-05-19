import { db } from "@/db";
import { product, supplier, review, buyer, user } from "@/dbs/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Star, Package, Store, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { ProductImages } from "@/components/marketplace/product-images";
import { ReviewList } from "@/components/marketplace/review-list";
import Link from "next/link";
import { formatConvertedPrice } from "@/lib/exchange-rates";
import { getUserPreferredCurrency } from "@/lib/user-currency";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [productData] = await db
    .select({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      images: product.images,
      thumbnailUrl: product.thumbnailUrl,
      rating: product.rating,
      totalReviews: product.totalReviews,
      category: product.category,
      stock: product.stock,
      tags: product.tags,
      weight: product.weight,
      isActive: product.isActive,
      supplierId: product.supplierId,
      storeName: supplier.storeName,
      storeDescription: supplier.storeDescription,
      supplierRating: supplier.rating,
      currency: supplier.currency,
    })
    .from(product)
    .leftJoin(supplier, eq(product.supplierId, supplier.id))
    .where(eq(product.id, id))
    .limit(1);

  if (!productData || !productData.isActive) {
    notFound();
  }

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
    })
    .from(review)
    .leftJoin(buyer, eq(review.buyerId, buyer.id))
    .leftJoin(user, eq(buyer.userId, user.id))
    .where(eq(review.productId, id))
    .limit(20);

  const productCurrency = productData.currency ?? "USD";
  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null);
  const displayCurrency = session?.user
    ? await getUserPreferredCurrency(session.user.id)
    : productCurrency;

  const hasDiscount =
    productData.compareAtPrice &&
    parseFloat(productData.compareAtPrice) > parseFloat(productData.price);

  const allImages = [
    ...(productData.thumbnailUrl ? [productData.thumbnailUrl] : []),
    ...(productData.images ?? []),
  ].filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
        <Link href="/marketplace" className="hover:text-foreground transition-colors">Shop</Link>
        <ChevronRight className="size-3" />
        {productData.category && (
          <>
            <Link href={`/marketplace?category=${productData.category}`} className="hover:text-foreground transition-colors capitalize">
              {productData.category}
            </Link>
            <ChevronRight className="size-3" />
          </>
        )}
        <span className="text-foreground font-medium line-clamp-1">{productData.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Images */}
        <ProductImages images={allImages} productName={productData.name} />

        {/* Info */}
        <div className="space-y-6">
          {/* Category & Tags */}
          <div className="flex flex-wrap gap-2">
            {productData.category && (
              <Badge variant="secondary" className="capitalize">{productData.category}</Badge>
            )}
            {productData.tags?.map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
            ))}
          </div>

          {/* Name */}
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{productData.name}</h1>
            {productData.storeName && (
              <div className="flex items-center gap-1.5 mt-2 text-sm text-muted-foreground">
                <Store className="size-3.5" />
                <span>by <span className="text-foreground font-medium">{productData.storeName}</span></span>
              </div>
            )}
          </div>

          {/* Rating */}
          {(productData.totalReviews ?? 0) > 0 && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`size-4 ${star <= Math.round(productData.rating ?? 0) ? "fill-primary text-primary" : "text-muted-foreground/30"}`}
                  />
                ))}
              </div>
              <span className="font-medium">{(productData.rating ?? 0).toFixed(1)}</span>
              <span className="text-muted-foreground text-sm">({productData.totalReviews} reviews)</span>
            </div>
          )}

          {/* Price */}
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold">
              {formatConvertedPrice(productData.price, productCurrency, displayCurrency)}
            </span>
            {displayCurrency !== productCurrency && (
              <span className="text-xs text-muted-foreground">
                Listed in {productCurrency}
              </span>
            )}
            {hasDiscount && (
              <span className="text-lg text-muted-foreground line-through">
                {formatConvertedPrice(productData.compareAtPrice!, productCurrency, displayCurrency)}
              </span>
            )}
            {hasDiscount && (
              <Badge className="text-sm">
                {Math.round((1 - parseFloat(productData.price) / parseFloat(productData.compareAtPrice!)) * 100)}% OFF
              </Badge>
            )}
          </div>

          {/* Stock */}
          <div className="flex items-center gap-2 text-sm">
            <Package className="size-4 text-muted-foreground" />
            {productData.stock > 0 ? (
              <span className={productData.stock < 10 ? "text-orange-500" : "text-muted-foreground"}>
                {productData.stock < 10 ? `Only ${productData.stock} left` : `${productData.stock} in stock`}
              </span>
            ) : (
              <span className="text-destructive">Out of stock</span>
            )}
          </div>

          {/* Add to cart */}
          <AddToCartButton
            productId={productData.id}
            disabled={productData.stock === 0}
            className="w-full"
            size="lg"
          />

          <Separator />

          {/* Description */}
          {productData.description && (
            <div>
              <h2 className="font-semibold mb-2">Description</h2>
              <p className="text-muted-foreground leading-relaxed text-sm">{productData.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      {reviews.length > 0 && (
        <div className="mt-16">
          <Separator className="mb-10" />
          <ReviewList reviews={reviews} productRating={productData.rating ?? 0} totalReviews={productData.totalReviews ?? 0} />
        </div>
      )}
    </div>
  );
}
