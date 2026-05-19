"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, MapPin, CreditCard, ShieldCheck, AlertCircle } from "lucide-react"
import { formatPrice } from "@/lib/currency"

interface CheckoutFormProps {
  buyerId: string
  cartId: string
  items: any[]
  total: number
  subtotal: number
  shipping: number
  tax: number
  currency?: string
  minimumError?: string | null
}

export function CheckoutForm({
  buyerId, cartId, items, total, subtotal, shipping, tax,
  currency = "USD",
  minimumError,
}: CheckoutFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    const fd = new FormData(e.currentTarget)

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingAddress: {
            line1: fd.get("line1") as string,
            line2: (fd.get("line2") as string) || undefined,
            city: fd.get("city") as string,
            country: fd.get("country") as string,
            postalCode: (fd.get("postalCode") as string) || undefined,
          },
          notes: (fd.get("notes") as string) || undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok || !data.url) {
        // Show the server error message inline — not a toast — so the user
        // can read it without the page navigating away.
        setError(data.error ?? "Failed to create checkout session")
        setLoading(false)
        return
      }

      // Navigate to Stripe. window.location avoids router caching issues.
      window.location.href = data.url
    } catch (err: any) {
      setError(err.message ?? "Something went wrong. Please try again.")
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

      {/* Payment */}
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="size-4" /> Payment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
            You'll be taken to Stripe's secure checkout page to complete payment.
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary shrink-0" />
            256-bit SSL encryption · Powered by Stripe
          </div>
        </CardContent>
      </Card>

      {/* Inline error — shown when API returns an error (e.g. minimum amount) */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3">
          <AlertCircle className="size-4 text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-destructive leading-snug">{error}</p>
        </div>
      )}

      {minimumError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3">
          <AlertCircle className="size-4 text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-destructive leading-snug">{minimumError}</p>
        </div>
      )}

      <Button type="submit" disabled={loading || !!minimumError} className="w-full" size="lg">
        {loading ? (
          <><Loader2 className="size-4 animate-spin mr-2" />Opening Stripe checkout…</>
        ) : (
          <>Continue to Payment · {formatPrice(total, currency)}</>
        )}
      </Button>
    </form>
  )
}
