"use client"

import { CompleteStep } from "./complete-step"
import { LocationStep } from "./location-step"
import { OnboardingProvider, useOnboarding } from "./onboarding-context"
import { OnboardingStepIndicator } from "./onboarding-step-indicator"
import { OrganizationStep } from "./organization-step"
import { RoleStep } from "./role-step"


function OnboardingInner() {
  const { state } = useOnboarding()

  return (
    <div className="w-full max-w-md mx-auto px-4 py-10">
      {state.step !== "complete" && <OnboardingStepIndicator />}

      {state.step === "role" && <RoleStep />}
      {state.step === "organization" && <OrganizationStep />}
      {state.step === "location" && <LocationStep />}
      {state.step === "complete" && <CompleteStep />}
    </div>
  )
}

export function Onboarding() {
  return (
    <OnboardingProvider>
      <OnboardingInner />
    </OnboardingProvider>
  )
}