"use client"

import { useState } from "react"
import { ArrowRight, ShoppingCart, Package } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useOnboarding } from "./onboarding-context"
import { UserType } from "@/types/onboarding"

export function RoleStep() {
  const { state, setUserType, nextStep } = useOnboarding()
  const [selected, setSelected] = useState<UserType | null>(state.userType)

  const handleSelect = (value: string) => {
    setSelected(value as UserType)
  }

  const handleContinue = () => {
    if (!selected) return
    setUserType(selected)
    nextStep()
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">What best describes you?</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Choose how you'll be using the platform. This shapes your experience.
        </p>
      </div>

      <RadioGroup value={selected ?? ""} onValueChange={handleSelect} className="flex flex-col gap-3">
        <FieldLabel htmlFor="buyer" className="cursor-pointer">
          <Field
            orientation="horizontal"
            className={`rounded-xl border p-4 transition-all ${
              selected === "buyer"
                ? "border-foreground bg-muted/40"
                : "border-border hover:border-foreground/30 hover:bg-muted/20"
            }`}
          >
            <RadioGroupItem value="buyer" id="buyer" />
            <FieldContent>
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-muted-foreground" />
                <FieldTitle className="text-base font-semibold">Buyer</FieldTitle>
              </div>
              <FieldDescription className="mt-0.5">
                Browse an online store, add items to a cart, and complete the checkout process.
              </FieldDescription>
            </FieldContent>
          </Field>
        </FieldLabel>

        <FieldLabel htmlFor="supplier" className="cursor-pointer">
          <Field
            orientation="horizontal"
            className={`rounded-xl border p-4 transition-all ${
              selected === "supplier"
                ? "border-foreground bg-muted/40"
                : "border-border hover:border-foreground/30 hover:bg-muted/20"
            }`}
          >
            <RadioGroupItem value="supplier" id="supplier" />
            <FieldContent>
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-muted-foreground" />
                <FieldTitle className="text-base font-semibold">Supplier</FieldTitle>
              </div>
              <FieldDescription className="mt-0.5">
                Provide products, materials, or services as the primary source of inventory for stores.
              </FieldDescription>
            </FieldContent>
          </Field>
        </FieldLabel>
      </RadioGroup>

      <Button
        className="w-full"
        disabled={!selected}
        onClick={handleContinue}
      >
        Continue <ArrowRight className="w-4 h-4" />
      </Button>
    </div>
  )
}