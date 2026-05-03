"use client"

import { createContext, useContext, useState, ReactNode } from "react"
import { OnboardingState, OnboardingStep, UserType } from "@/types/onboarding"

interface OnboardingContextValue {
  state: OnboardingState
  setUserType: (type: UserType) => void
  setOrganization: (data: { name: string; description: string }) => void
  setLocation: (data: { city: string; country: string; currencyCode: string; currencyName: string }) => void
  nextStep: () => void
  prevStep: () => void
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null)

export function useOnboarding() {
  const ctx = useContext(OnboardingContext)
  if (!ctx) throw new Error("useOnboarding must be used within OnboardingProvider")
  return ctx
}

const STEPS: OnboardingStep[] = ["role", "organization", "location", "complete"]

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<OnboardingState>({
    step: "role",
    userType: null,
    organization: { name: "", description: "" },
    location: { city: "", country: "", currencyCode: "", currencyName: "" },
  })

  const setUserType = (type: UserType) =>
    setState((s) => ({ ...s, userType: type }))

  const setOrganization = (data: { name: string; description: string }) =>
    setState((s) => ({ ...s, organization: data }))

  const setLocation = (data: { city: string; country: string; currencyCode: string; currencyName: string }) =>
    setState((s) => ({ ...s, location: data }))

  const nextStep = () => {
    setState((s) => {
      const idx = STEPS.indexOf(s.step)
      // Skip organization step for buyers
      const nextIdx = s.userType === "buyer" && STEPS[idx + 1] === "organization"
        ? idx + 2
        : idx + 1
      const next = STEPS[Math.min(nextIdx, STEPS.length - 1)]
      return { ...s, step: next }
    })
  }

  const prevStep = () => {
    setState((s) => {
      const idx = STEPS.indexOf(s.step)
      const prevIdx = s.userType === "buyer" && STEPS[idx - 1] === "organization"
        ? idx - 2
        : idx - 1
      const prev = STEPS[Math.max(prevIdx, 0)]
      return { ...s, step: prev }
    })
  }

  return (
    <OnboardingContext.Provider value={{ state, setUserType, setOrganization, setLocation, nextStep, prevStep }}>
      {children}
    </OnboardingContext.Provider>
  )
}
