"use client"

import { useState } from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useOnboarding } from "./onboarding-context"

export function OrganizationStep() {
  const { state, setOrganization, nextStep, prevStep } = useOnboarding()

  const [name, setName] = useState(state.organization.name)
  const [description, setDescription] = useState(state.organization.description)

  const isValid = name.trim().length > 0

  const handleContinue = () => {
    if (!isValid) return
    setOrganization({ name: name.trim(), description: description.trim() })
    nextStep()
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Your organization</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Tell us about the organization you represent or manage.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="orgName">
            Organization name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="orgName"
            placeholder="e.g. Acme Ltd."
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="orgDesc">
            Description{" "}
            <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <Textarea
            id="orgDesc"
            placeholder="Briefly describe what your organization does…"
            className="resize-none min-h-[88px]"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {description.length}/500 characters
          </p>
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant="outline" onClick={prevStep} className="w-24">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <Button className="flex-1" disabled={!isValid} onClick={handleContinue}>
          Continue <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}