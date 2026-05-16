"use client"

import { useState } from "react"
import { useOnboarding } from "./onboarding-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ArrowLeft } from "lucide-react"
import { CURRENCIES } from "@/types/onboarding"

export function LocationStep() {
  const { state, setLocation, nextStep, prevStep } = useOnboarding()
  const [city, setCity] = useState(state.location.city)
  const [country, setCountry] = useState(state.location.country)
  const [currencyCode, setCurrencyCode] = useState(state.location.currencyCode || "UGX")

  const selectedCurrency = CURRENCIES.find((c) => c.code === currencyCode)

  const handleNext = () => {
    setLocation({
      city,
      country,
      currencyCode,
      currencyName: selectedCurrency?.name ?? currencyCode,
    })
    nextStep()
  }

  const isValid = city.trim() && country.trim() && currencyCode

  return (
    <div className="flex flex-col gap-6">
      <div>
        <button onClick={prevStep} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="size-3.5" /> Back
        </button>
        <h2 className="text-xl font-semibold">Where are you based?</h2>
        <p className="text-sm text-muted-foreground mt-1">We use this for shipping and payments</p>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="city">City *</Label>
            <Input
              id="city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Kampala"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="country">Country *</Label>
            <Input
              id="country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Uganda"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Currency *</Label>
          <Select value={currencyCode} onValueChange={setCurrencyCode}>
            <SelectTrigger>
              <SelectValue placeholder="Select currency" />
            </SelectTrigger>
            <SelectContent className="max-h-60">
              {CURRENCIES.map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={handleNext} disabled={!isValid} className="w-full">
        Continue
      </Button>
    </div>
  )
}
