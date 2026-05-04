"use client"

import { CompleteStep } from "./complete-step"
import { LocationStep } from "./location-step"
import { OnboardingProvider, useOnboarding } from "./onboarding-context"
import { OnboardingStepIndicator } from "./onboarding-step-indicator"
import { OrganizationStep } from "./organization-step"
import { RoleStep } from "./role-step"
import { Card, CardContent } from "@/components/ui/card"

function OnboardingInner() {
  const { state } = useOnboarding()


  return (
    <Card className="w-full max-w-md border-border">
      <CardContent className="p-8">
        {state.step !== "complete" && <OnboardingStepIndicator />}

        {state.step === "role" && <RoleStep />}
        {state.step === "organization" && <OrganizationStep />}
        {state.step === "location" && <LocationStep />}
        {state.step === "complete" && <CompleteStep />}
      </CardContent>
    </Card>
  )
}

export function Onboarding() {
  return (
    <OnboardingProvider>
      <OnboardingInner />
    </OnboardingProvider>
  )
}
