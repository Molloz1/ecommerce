"use client"

import { useState } from "react"
import { ShoppingCart, Plus, Minus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { addToCart } from "../actions/cart-actions"


interface Props {
  productId: string
  stock: number
  price: string
}

export function AddToCartButton({ productId, stock, price }: Props) {
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(false)

  async function handleAddToCart() {
    setLoading(true)
    try {
      await addToCart(productId, quantity)
      toast.success(`Added ${quantity} item${quantity > 1 ? "s" : ""} to cart`)
    } catch (err: any) {
      toast.error(err.message ?? "Failed to add to cart")
    } finally {
      setLoading(false)
    }
  }

  if (stock === 0) {
    return (
      <Button disabled className="w-full" variant="outline">
        Out of stock
      </Button>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center border rounded-lg overflow-hidden">
          <Button
            variant="ghost"
            size="icon"
            className="size-10 rounded-none"
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
          >
            <Minus className="size-3.5" />
          </Button>
          <span className="w-12 text-center text-sm font-medium">{quantity}</span>
          <Button
            variant="ghost"
            size="icon"
            className="size-10 rounded-none"
            onClick={() => setQuantity(Math.min(stock, quantity + 1))}
          >
            <Plus className="size-3.5" />
          </Button>
        </div>
        <span className="text-sm text-muted-foreground">
          Total: ${(parseFloat(price) * quantity).toFixed(2)}
        </span>
      </div>
      <Button
        size="lg"
        className="w-full"
        onClick={handleAddToCart}
        disabled={loading}
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <span className="size-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
            Adding...
          </span>
        ) : (
          <>
            <ShoppingCart className="mr-2 size-4" /> Add to Cart
          </>
        )}
      </Button>
    </div>
  )
}