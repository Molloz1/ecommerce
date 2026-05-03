"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { clearCart } from "@/app/cart/actions";
import { toast } from "sonner";
import { Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

interface CartSummaryProps {
  subtotal: number;
  cartId?: string;
  itemCount: number;
}

export function CartSummary({ subtotal, cartId, itemCount }: CartSummaryProps) {
  const [clearing, setClearing] = useState(false);
  const router = useRouter();
  const shipping = subtotal > 100 ? 0 : 9.99;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  const handleClear = async () => {
    if (!cartId) return;
    setClearing(true);
    try {
      await clearCart(cartId);
      toast.success("Cart cleared");
    } finally {
      setClearing(false);
    }
  };

  return (
    <Card className="border-border sticky top-20">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Order Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal ({itemCount} items)</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Shipping</span>
            <span>{shipping === 0 ? <span className="text-primary">Free</span> : `$${shipping.toFixed(2)}`}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tax (8%)</span>
            <span>${tax.toFixed(2)}</span>
          </div>
        </div>

        <Separator />

        <div className="flex justify-between font-semibold">
          <span>Total</span>
          <span>${total.toFixed(2)}</span>
        </div>

        {subtotal > 0 && subtotal < 100 && (
          <p className="text-xs text-muted-foreground">
            Add ${(100 - subtotal).toFixed(2)} more for free shipping
          </p>
        )}

        <Button
          className="w-full"
          size="lg"
          onClick={() => router.push("/checkout")}
        >
          Proceed to Checkout
        </Button>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5 text-primary" />
          <span>Secure checkout powered by Stripe</span>
        </div>

        {cartId && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-muted-foreground hover:text-destructive"
            onClick={handleClear}
            disabled={clearing}
          >
            {clearing ? <Loader2 className="size-3.5 animate-spin mr-1.5" /> : <Trash2 className="size-3.5 mr-1.5" />}
            Clear cart
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
