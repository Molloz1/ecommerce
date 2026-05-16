import Link from "next/link";
import { Star, ShoppingCart } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    description: string | null;
    price: string;
    compareAtPrice: string | null;
    thumbnailUrl: string | null;
    images: string[] | null;
    rating: number | null;
    totalReviews: number | null;
    category: string | null;
    stock: number;
    supplierId: string;
    storeName: string | null;
  };
}

export function ProductCard({ product }: ProductCardProps) {
  const imageUrl = product.thumbnailUrl ?? product.images?.[0] ?? null;
  const hasDiscount =
    product.compareAtPrice &&
    parseFloat(product.compareAtPrice) > parseFloat(product.price);
  const discountPct = hasDiscount
    ? Math.round(
        (1 - parseFloat(product.price) / parseFloat(product.compareAtPrice!)) * 100
      )
    : 0;

  return (
    <Card className="group overflow-hidden border-border hover:border-primary/30 transition-all duration-200 hover:shadow-md">
      {/* Image */}
      <div className="relative aspect-square bg-muted overflow-hidden">
        <Link href={`/marketplace/${product.id}`}>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
              <ShoppingCart className="size-12" />
            </div>
          )}
        </Link>

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {hasDiscount && (
            <Badge className="text-xs px-1.5 py-0.5">-{discountPct}%</Badge>
          )}
          {product.stock === 0 && (
            <Badge variant="secondary" className="text-xs px-1.5 py-0.5">Out of stock</Badge>
          )}
        </div>
      </div>

      <CardContent className="p-4">
        {/* Category */}
        {product.category && (
          <span className="text-xs text-muted-foreground capitalize">{product.category}</span>
        )}

        {/* Name */}
        <Link href={`/marketplace/${product.id}`}>
          <h3 className="font-medium text-sm leading-snug mt-0.5 mb-1 line-clamp-2 hover:text-primary transition-colors">
            {product.name}
          </h3>
        </Link>

        {/* Store */}
        {product.storeName && (
          <p className="text-xs text-muted-foreground mb-2">{product.storeName}</p>
        )}

        {/* Rating */}
        {(product.totalReviews ?? 0) > 0 && (
          <div className="flex items-center gap-1 mb-2">
            <Star className="size-3 fill-primary text-primary" />
            <span className="text-xs font-medium">{(product.rating ?? 0).toFixed(1)}</span>
            <span className="text-xs text-muted-foreground">({product.totalReviews})</span>
          </div>
        )}

        {/* Price + Add to cart */}
        <div className="flex items-center justify-between mt-auto">
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-foreground">
              ${parseFloat(product.price).toFixed(2)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-muted-foreground line-through">
                ${parseFloat(product.compareAtPrice!).toFixed(2)}
              </span>
            )}
          </div>
          <AddToCartButton
            productId={product.id}
            disabled={product.stock === 0}
            size="sm"
            variant="outline"
          />
        </div>
      </CardContent>
    </Card>
  );
}
