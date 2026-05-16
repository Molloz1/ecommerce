"use client"

import Link from "next/link"
import Image from "next/image"
import { ShoppingCart, Star, BadgeCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { Product } from "@/types/onboarding"


interface ProductCardProps {
  product: Product & {
    supplierStoreName?: string | null
    supplierIsVerified?: boolean | null
    supplierRating?: number | null
  }
  className?: string
}

export function ProductCard({ product, className }: ProductCardProps) {
  const hasDiscount =
    product.compareAtPrice &&
    parseFloat(product.compareAtPrice) > parseFloat(product.price)

  const discountPercent = hasDiscount
    ? Math.round(
        ((parseFloat(product.compareAtPrice!) - parseFloat(product.price)) /
          parseFloat(product.compareAtPrice!)) *
          100
      )
    : 0

  const thumbnail =
    product.thumbnailUrl ||
    (product.images && product.images.length > 0 ? product.images[0] : null)

  const storeName =
    product.supplier?.storeName ?? (product as any).supplierStoreName
  const isVerified =
    product.supplier?.isVerified ?? (product as any).supplierIsVerified

  return (
    <div
      className={cn(
        "group rounded-xl border bg-card overflow-hidden hover:shadow-md hover:border-primary/30 transition-all duration-200 flex flex-col",
        className
      )}
    >
      {/* Image */}
      <Link href={`/products/${product.id}`} className="relative block aspect-square bg-muted overflow-hidden">
        {thumbnail ? (
          <Image
            src={thumbnail}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-4xl">
            🛍️
          </div>
        )}
        {hasDiscount && (
          <Badge className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-xs">
            -{discountPercent}%
          </Badge>
        )}
        {product.isFeatured && (
          <Badge className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs">
            Featured
          </Badge>
        )}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
            <span className="text-sm font-medium text-muted-foreground">Out of stock</span>
          </div>
        )}
      </Link>

      {/* Info */}
      <div className="p-3 flex flex-col gap-2 flex-1">
        {storeName && (
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground truncate">{storeName}</span>
            {isVerified && <BadgeCheck className="size-3 text-primary shrink-0" />}
          </div>
        )}

        <Link href={`/products/${product.id}`}>
          <h3 className="text-sm font-medium leading-tight line-clamp-2 hover:text-primary transition-colors">
            {product.name}
          </h3>
        </Link>

        {/* Rating */}
        {product.totalReviews > 0 && (
          <div className="flex items-center gap-1">
            <Star className="size-3 fill-primary text-primary" />
            <span className="text-xs font-medium">{product.rating.toFixed(1)}</span>
            <span className="text-xs text-muted-foreground">({product.totalReviews})</span>
          </div>
        )}

        {/* Price */}
        <div className="flex items-center gap-2 mt-auto">
          <span className="text-base font-bold text-foreground">
            ${parseFloat(product.price).toFixed(2)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-muted-foreground line-through">
              ${parseFloat(product.compareAtPrice!).toFixed(2)}
            </span>
          )}
        </div>

        <Button
          size="sm"
          className="w-full mt-1"
          disabled={product.stock === 0}
          variant={product.stock === 0 ? "outline" : "default"}
        >
          <ShoppingCart className="size-3.5 mr-1.5" />
          {product.stock === 0 ? "Out of stock" : "Add to cart"}
        </Button>
      </div>
    </div>
  )
}