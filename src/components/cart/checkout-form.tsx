"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, MapPin, CreditCard, ShieldCheck } from "lucide-react"
// ✅ FIX: import startStripeCheckout — this creates a Stripe Checkout Session
// and redirects the user to Stripe's hosted page. The old placeOrder wrote
// directly to the DB which bypassed payment entirely.
import { startStripeCheckout } from "@/app/checkout/actions"
import { toast } from "sonner"

interface CheckoutFormProps {
  buyerId: string
  cartId: string
  items: any[]
  total: number
  subtotal: number
  shipping: number
  tax: number
}

export function CheckoutForm({
  buyerId, cartId, items, total, subtotal, shipping, tax,
}: CheckoutFormProps) {
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    const fd = new FormData(e.currentTarget)

    try {
      // startStripeCheckout calls redirect() internally → this throw is expected
      await startStripeCheckout({
        shippingAddress: {
          line1: fd.get("line1") as string,
          line2: (fd.get("line2") as string) || undefined,
          city: fd.get("city") as string,
          country: fd.get("country") as string,
          postalCode: (fd.get("postalCode") as string) || undefined,
        },
        notes: (fd.get("notes") as string) || undefined,
      })
    } catch (err: any) {
      // Next.js redirect() throws a special NEXT_REDIRECT error — don't show it
      if (err?.message?.includes("NEXT_REDIRECT")) return
      toast.error(err.message ?? "Failed to start checkout")
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* Shipping address */}
      <Card className="border-border">
        <CardHeader className="pb-3">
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
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Order Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Input name="notes" placeholder="Special instructions (optional)" />
        </CardContent>
      </Card>

      {/* Payment info */}
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="size-4" /> Payment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
            You'll be redirected to Stripe's secure checkout page to complete payment.
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary shrink-0" />
            Encrypted by Stripe · Your card details never touch our servers
          </div>
        </CardContent>
      </Card>

      <Button type="submit" disabled={loading} className="w-full" size="lg">
        {loading ? (
          <><Loader2 className="size-4 animate-spin mr-2" /> Redirecting to Stripe…</>
        ) : (
          <>Continue to Payment · ${total.toFixed(2)}</>
        )}
      </Button>
    </form>
  )
}
