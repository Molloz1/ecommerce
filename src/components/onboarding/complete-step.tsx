"use client"

import { useState } from "react"
import { useOnboarding } from "./onboarding-context"
import { Button } from "@/components/ui/button"
import { completeOnboarding } from "@/app/onboarding/action"
import { Loader2, CheckCircle, MapPin, Store, ShoppingBag } from "lucide-react"
import { toast } from "sonner"

export function CompleteStep() {
  const { state } = useOnboarding()
  const [loading, setLoading] = useState(false)

  const handleComplete = async () => {
    setLoading(true)
    try {
      await completeOnboarding(state)
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong")
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center">
        <CheckCircle className="size-8 text-primary" />
      </div>

      <div>
        <h2 className="text-xl font-semibold">You're all set!</h2>
        <p className="text-sm text-muted-foreground mt-1">Here's a summary of your setup</p>
      </div>

      <div className="w-full space-y-2 text-left">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/30">
          {state.userType === "supplier" ? (
            <Store className="size-4 text-muted-foreground shrink-0" />
          ) : (
            <ShoppingBag className="size-4 text-muted-foreground shrink-0" />
          )}
          <div>
            <p className="text-xs text-muted-foreground">Role</p>
            <p className="text-sm font-medium capitalize">{state.userType === "supplier" ? "Seller" : "Buyer"}</p>
          </div>
        </div>

        {state.userType === "supplier" && state.organization.name && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/30">
            <Store className="size-4 text-muted-foreground shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground">Store</p>
              <p className="text-sm font-medium">{state.organization.name}</p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/30">
          <MapPin className="size-4 text-muted-foreground shrink-0" />
          <div>
            <p className="text-xs text-muted-foreground">Location</p>
            <p className="text-sm font-medium">{state.location.city}, {state.location.country} · {state.location.currencyCode}</p>
          </div>
        </div>
      </div>

      <Button onClick={handleComplete} disabled={loading} className="w-full" size="lg">
        {loading ? (
          <><Loader2 className="size-4 animate-spin mr-2" /> Setting up your account...</>
        ) : (
          "Go to " + (state.userType === "supplier" ? "Dashboard" : "Marketplace")
        )}
      </Button>
    </div>
  )
}
