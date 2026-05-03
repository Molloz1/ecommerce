"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Loader2, MapPin, CreditCard } from "lucide-react";
import { placeOrder } from "@/app/checkout/actions";
import { toast } from "sonner";

interface CheckoutFormProps {
  buyerId: string;
  cartId: string;
  items: any[];
  total: number;
  subtotal: number;
  shipping: number;
  tax: number;
}

export function CheckoutForm({ buyerId, cartId, items, total, subtotal, shipping, tax }: CheckoutFormProps) {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);

    try {
      await placeOrder({
        buyerId,
        cartId,
        items,
        subtotal,
        shipping,
        tax,
        total,
        shippingAddress: {
          line1: formData.get("line1") as string,
          line2: formData.get("line2") as string,
          city: formData.get("city") as string,
          country: formData.get("country") as string,
          postalCode: formData.get("postalCode") as string,
        },
        notes: formData.get("notes") as string,
      });
    } catch (err: any) {
      toast.error(err.message ?? "Failed to place order");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Shipping address */}
      <Card className="border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="size-4" /> Shipping Address
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="line1">Address line 1 *</Label>
            <Input id="line1" name="line1" placeholder="123 Main Street" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="line2">Address line 2</Label>
            <Input id="line2" name="line2" placeholder="Apartment, suite, etc." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="city">City *</Label>
              <Input id="city" name="city" placeholder="Kampala" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="postalCode">Postal code</Label>
              <Input id="postalCode" name="postalCode" placeholder="00000" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="country">Country *</Label>
            <Input id="country" name="country" placeholder="Uganda" required />
          </div>
        </CardContent>
      </Card>

      {/* Notes */}
      <Card className="border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Order Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Input name="notes" placeholder="Special instructions (optional)" />
        </CardContent>
      </Card>

      {/* Payment */}
      <Card className="border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="size-4" /> Payment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
            You'll be redirected to Stripe to complete your payment securely.
          </div>
        </CardContent>
      </Card>

      <Button type="submit" disabled={loading} className="w-full" size="lg">
        {loading ? (
          <><Loader2 className="size-4 animate-spin mr-2" /> Placing order...</>
        ) : (
          `Place Order · $${total.toFixed(2)}`
        )}
      </Button>
    </form>
  );
}
