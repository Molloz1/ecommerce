import { ShoppingCart } from "lucide-react"
import { cn } from "@/lib/utils"

interface ProductImageProps {
  src: string | null | undefined
  alt: string
  className?: string
  iconClassName?: string
}

/** Renders product thumbnails including /api/images/{id} URLs from Postgres. */
export function ProductImage({
  src,
  alt,
  className,
  iconClassName,
}: ProductImageProps) {
  if (!src) {
    return (
      <div
        className={cn(
          "w-full h-full flex items-center justify-center bg-muted text-muted-foreground/30",
          className
        )}
      >
        <ShoppingCart className={cn("size-12", iconClassName)} />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className={cn("w-full h-full object-cover", className)}
    />
  )
}
