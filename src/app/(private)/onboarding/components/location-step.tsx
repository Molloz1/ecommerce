"use client"

import { useState } from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"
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
import { useOnboarding } from "./onboarding-context"
import { CURRENCIES } from "@/types/onboarding"

export function LocationStep() {
  const { state, setLocation, nextStep, prevStep } = useOnboarding()

  const [city, setCity] = useState(state.location.city)
  const [country, setCountry] = useState(state.location.country)
  const [currencyCode, setCurrencyCode] = useState(state.location.currencyCode)

  const isValid = city.trim().length > 0 && country.trim().length > 0 && currencyCode.length > 0

  const handleContinue = () => {
    if (!isValid) return
    const currency = CURRENCIES.find((c) => c.code === currencyCode)
    setLocation({
      city: city.trim(),
      country: country.trim(),
      currencyCode,
      currencyName: currency?.name ?? "",
    })
    nextStep()
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Where are you based?</h2>
        <p className="text-sm text-muted-foreground mt-1">
          We'll use this to configure your regional settings and default currency.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="city">
              City <span className="text-destructive">*</span>
            </Label>
            <Input
              id="city"
              placeholder="e.g. Kampala"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="country">
              Country <span className="text-destructive">*</span>
            </Label>
            <Input
              id="country"
              placeholder="e.g. Uganda"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="currency">
            Currency <span className="text-destructive">*</span>
          </Label>
          <Select value={currencyCode} onValueChange={setCurrencyCode}>
            <SelectTrigger id="currency">
              <SelectValue placeholder="Select a currency…" />
            </SelectTrigger>
            <SelectContent>
              {CURRENCIES.map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  <span className="font-medium">{c.code}</span>
                  <span className="text-muted-foreground ml-2">— {c.name}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant="outline" onClick={prevStep} className="w-24">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <Button className="flex-1" disabled={!isValid} onClick={handleContinue}>
          Complete setup <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}