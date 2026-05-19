"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { clearCart } from "@/app/cart/actions";
import { toast } from "sonner";
import { Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { formatUserPriceWithNote } from "@/lib/display-currency";
import { estimateShipping, estimateTax } from "@/lib/cart-totals";
import { roundMajorAmount } from "@/lib/currency";

interface CartSummaryProps {
  subtotal: number;
  currency?: string;
  viewerCurrency?: string;
  cartId?: string;
  itemCount: number;
}

function line(
  amount: number,
  from: string,
  to: string
) {
  return formatUserPriceWithNote(amount, from, to);
}

export function CartSummary({
  subtotal,
  currency = "USD",
  viewerCurrency = currency,
  cartId,
  itemCount,
}: CartSummaryProps) {
  const [clearing, setClearing] = useState(false);
  const router = useRouter();
  const code = currency.toLowerCase();
  const shipping = roundMajorAmount(estimateShipping(subtotal, code), code);
  const tax = roundMajorAmount(estimateTax(subtotal), code);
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
            <span>{line(subtotal, currency, viewerCurrency).display}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Shipping</span>
            <span>
              {shipping === 0 ? (
                <span className="text-primary">Free</span>
              ) : (
                line(shipping, currency, viewerCurrency).display
              )}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tax (8%)</span>
            <span>{line(tax, currency, viewerCurrency).display}</span>
          </div>
        </div>

        <Separator />

        <div className="flex justify-between font-semibold">
          <span>Total</span>
          <span>{line(total, currency, viewerCurrency).display}</span>
        </div>

        {viewerCurrency.toUpperCase() !== currency.toUpperCase() && (
          <p className="text-xs text-muted-foreground">
            You will be charged in {currency.toUpperCase()} at checkout.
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
