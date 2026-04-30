"use client"

import { createContext, useContext, useState, ReactNode } from "react"
import { OnboardingState, OnboardingStep, UserType } from "@/types/onboarding"

interface OnboardingContextValue {
  state: OnboardingState
  setUserType: (type: UserType) => void
  setOrganization: (org: OnboardingState["organization"]) => void
  setLocation: (loc: OnboardingState["location"]) => void
  goToStep: (step: OnboardingStep) => void
  nextStep: () => void
  prevStep: () => void
}

const INITIAL_STATE: OnboardingState = {
  step: "role",
  userType: null,
  organization: { name: "", description: "" },
  location: { city: "", country: "", currencyCode: "", currencyName: "" },
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null)

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<OnboardingState>(INITIAL_STATE)

  const setUserType = (userType: UserType) =>
    setState((s) => ({ ...s, userType }))

  const setOrganization = (organization: OnboardingState["organization"]) =>
    setState((s) => ({ ...s, organization }))

  const setLocation = (location: OnboardingState["location"]) =>
    setState((s) => ({ ...s, location }))

  const goToStep = (step: OnboardingStep) =>
    setState((s) => ({ ...s, step }))

  const nextStep = () => {
    setState((s) => {
      // buyers skip the organization step
      if (s.step === "role" && s.userType === "buyer") return { ...s, step: "location" }
      if (s.step === "role") return { ...s, step: "organization" }
      if (s.step === "organization") return { ...s, step: "location" }
      if (s.step === "location") return { ...s, step: "complete" }
      return s
    })
  }

  const prevStep = () => {
    setState((s) => {
      // buyers going back from location return to role, not organization
      if (s.step === "location" && s.userType === "buyer") return { ...s, step: "role" }
      if (s.step === "location") return { ...s, step: "organization" }
      if (s.step === "organization") return { ...s, step: "role" }
      return s
    })
  }

  return (
    <OnboardingContext.Provider
      value={{ state, setUserType, setOrganization, setLocation, goToStep, nextStep, prevStep }}
    >
      {children}
    </OnboardingContext.Provider>
  )
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext)
  if (!ctx) throw new Error("useOnboarding must be used within OnboardingProvider")
  return ctx
}