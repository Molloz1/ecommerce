"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { ArrowRight, Tag } from "lucide-react"
import { toast } from "sonner"
import { clearCart } from "../_actions/cart-actions"

interface Props {
  cartId: string
  subtotal: number
  discount: number
  shipping: number
  tax: number
  total: number
  couponCode?: string | null
}

export function CartSummary({ cartId, subtotal, discount, shipping, tax, total, couponCode }: Props) {
  const [coupon, setCoupon] = useState(couponCode ?? "")
  const [isPending, startTransition] = useTransition()

  return (
    <div className="border rounded-xl bg-card p-5 h-fit space-y-4 sticky top-24">
      <h2 className="font-semibold text-base">Order Summary</h2>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-green-600 dark:text-green-400">
            <span>Discount</span>
            <span>-${discount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-muted-foreground">Shipping</span>
          <span>{shipping === 0 ? <span className="text-green-600 dark:text-green-400">Free</span> : `$${shipping.toFixed(2)}`}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Tax (8%)</span>
          <span>${tax.toFixed(2)}</span>
        </div>
      </div>

      <Separator />

      <div className="flex justify-between font-bold text-base">
        <span>Total</span>
        <span>${total.toFixed(2)}</span>
      </div>

      {shipping > 0 && (
        <p className="text-xs text-muted-foreground">
          Add ${(50 - subtotal).toFixed(2)} more for free shipping
        </p>
      )}

      {/* Coupon */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Tag className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            placeholder="Coupon code"
            className="pl-8 h-9 text-sm"
            value={coupon}
            onChange={(e) => setCoupon(e.target.value)}
          />
        </div>
        <Button variant="outline" size="sm" className="shrink-0" onClick={() => toast.info("Coupon feature coming soon")}>
          Apply
        </Button>
      </div>

      <Button className="w-full" size="lg" asChild>
        <Link href="/checkout">
          Proceed to Checkout <ArrowRight className="ml-2 size-4" />
        </Link>
      </Button>

      <Button
        variant="ghost"
        size="sm"
        className="w-full text-muted-foreground text-xs"
        disabled={isPending}
        onClick={() => {
          startTransition(async () => {
            await clearCart(cartId)
            toast.success("Cart cleared")
          })
        }}
      >
        Clear cart
      </Button>
    </div>
  )
}