"use client"

import { useState } from "react"
import { useOnboarding } from "./onboarding-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ArrowLeft } from "lucide-react"

export function OrganizationStep() {
  const { state, setOrganization, nextStep, prevStep } = useOnboarding()
  const [name, setName] = useState(state.organization.name)
  const [description, setDescription] = useState(state.organization.description)

  const handleNext = () => {
    setOrganization({ name, description })
    nextStep()
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <button onClick={prevStep} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="size-3.5" /> Back
        </button>
        <h2 className="text-xl font-semibold">Set up your store</h2>
        <p className="text-sm text-muted-foreground mt-1">Tell buyers about your business</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="storeName">Store name *</Label>
          <Input
            id="storeName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tech Gadgets UG"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="storeDesc">Description <span className="text-muted-foreground text-xs">(optional)</span></Label>
          <Textarea
            id="storeDesc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What do you sell?"
            rows={3}
          />
        </div>
      </div>

      <Button onClick={handleNext} disabled={!name.trim()} className="w-full">
        Continue
      </Button>
    </div>
  )
}
