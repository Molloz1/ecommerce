"use client"

import { useOnboarding } from "./onboarding-context"
import { Button } from "@/components/ui/button"
import { ShoppingBag, Store } from "lucide-react"
import { cn } from "@/lib/utils"
import { UserType } from "@/types/onboarding"

export function RoleStep() {
  const { state, setUserType, nextStep } = useOnboarding()

  const roles: { type: UserType; label: string; description: string; icon: React.ElementType }[] = [
    {
      type: "buyer",
      label: "Buyer",
      description: "Browse and purchase products from suppliers",
      icon: ShoppingBag,
    },
    {
      type: "supplier",
      label: "Seller",
      description: "List and sell products to customers",
      icon: Store,
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <h2 className="text-xl font-semibold">How will you use e-shope?</h2>
        <p className="text-sm text-muted-foreground mt-1">Choose your role to get started</p>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {roles.map(({ type, label, description, icon: Icon }) => (
          <button
            key={type}
            onClick={() => setUserType(type)}
            className={cn(
              "flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all",
              state.userType === type
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/40 hover:bg-accent/30"
            )}
          >
            <div className={cn(
              "size-10 rounded-lg flex items-center justify-center shrink-0",
              state.userType === type ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}>
              <Icon className="size-5" />
            </div>
            <div>
              <p className="font-medium">{label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
            </div>
          </button>
        ))}
      </div>

      <Button
        onClick={nextStep}
        disabled={!state.userType}
        className="w-full"
      >
        Continue
      </Button>
    </div>
  )
}
