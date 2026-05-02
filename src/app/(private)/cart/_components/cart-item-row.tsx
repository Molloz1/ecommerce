"use client"

import Image from "next/image"
import Link from "next/link"
import { Plus, Minus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { updateCartItemQuantity, removeCartItem } from "../_actions/cart-actions"
import { useTransition } from "react"

interface CartItemData {
  id: string
  cartId: string
  productId: string
  quantity: number
  unitPrice: string | null
  productName: string | null
  productPrice: string | null
  productStock: number | null
  productThumbnail: string | null
  productImages: string[] | null
  productIsActive: boolean | null
  supplierStoreName: string | null
}

export function CartItemRow({ item }: { item: CartItemData }) {
  const [isPending, startTransition] = useTransition()

  const price = parseFloat(item.unitPrice ?? item.productPrice ?? "0")
  const thumbnail =
    item.productThumbnail ?? (item.productImages?.[0] ?? null)

  function handleQuantityChange(newQty: number) {
    startTransition(async () => {
      try {
        await updateCartItemQuantity(item.id, newQty)
      } catch {
        toast.error("Failed to update quantity")
      }
    })
  }

  function handleRemove() {
    startTransition(async () => {
      try {
        await removeCartItem(item.id)
        toast.success("Item removed")
      } catch {
        toast.error("Failed to remove item")
      }
    })
  }

  return (
    <div className="flex gap-4 p-4 border rounded-xl bg-card">
      {/* Thumbnail */}
      <Link href={`/products/${item.productId}`} className="relative size-20 shrink-0 rounded-lg overflow-hidden bg-muted">
        {thumbnail ? (
          <Image src={thumbnail} alt={item.productName ?? ""} fill className="object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-2xl">🛍️</div>
        )}
      </Link>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <Link href={`/products/${item.productId}`}>
          <h3 className="font-medium text-sm line-clamp-2 hover:text-primary transition-colors">
            {item.productName}
          </h3>
        </Link>
        {item.supplierStoreName && (
          <p className="text-xs text-muted-foreground mt-0.5">{item.supplierStoreName}</p>
        )}

        <div className="flex items-center justify-between mt-3">
          {/* Quantity */}
          <div className="flex items-center border rounded-lg overflow-hidden">
            <Button
              variant="ghost"
              size="icon"
              className="size-7 rounded-none"
              disabled={isPending}
              onClick={() => handleQuantityChange(item.quantity - 1)}
            >
              <Minus className="size-3" />
            </Button>
            <span className="w-9 text-center text-sm font-medium">{item.quantity}</span>
            <Button
              variant="ghost"
              size="icon"
              className="size-7 rounded-none"
              disabled={isPending || item.quantity >= (item.productStock ?? 0)}
              onClick={() => handleQuantityChange(item.quantity + 1)}
            >
              <Plus className="size-3" />
            </Button>
          </div>

          {/* Price + Remove */}
          <div className="flex items-center gap-3">
            <span className="font-semibold text-sm">
              ${(price * item.quantity).toFixed(2)}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-muted-foreground hover:text-destructive"
              disabled={isPending}
              onClick={handleRemove}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}