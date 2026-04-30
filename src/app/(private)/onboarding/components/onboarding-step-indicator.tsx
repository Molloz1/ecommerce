"use client"

import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { useOnboarding } from "./onboarding-context"
import { OnboardingStep, UserType } from "@/types/onboarding"

interface StepConfig {
  id: OnboardingStep
  label: string
  onlyFor?: UserType
}

const ALL_STEPS: StepConfig[] = [
  { id: "role", label: "Role" },
  { id: "organization", label: "Organization", onlyFor: "supplier" },
  { id: "location", label: "Location" },
]

export function OnboardingStepIndicator() {
  const { state } = useOnboarding()

  const visibleSteps = ALL_STEPS.filter(
    (s) => !s.onlyFor || s.onlyFor === state.userType || state.userType === null
  )

  const currentIndex = visibleSteps.findIndex((s) => s.id === state.step)

  return (
    <div className="flex items-start gap-0 mb-8">
      {visibleSteps.map((step, i) => {
        const isDone = i < currentIndex
        const isActive = i === currentIndex

        return (
          <div key={step.id} className="flex items-start" style={{ flex: i < visibleSteps.length - 1 ? 1 : "none" }}>
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium transition-all duration-200",
                  isDone && "bg-foreground text-background",
                  isActive && "bg-foreground text-background",
                  !isDone && !isActive && "bg-muted text-muted-foreground border border-border"
                )}
              >
                {isDone ? (
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                ) : (
                  String(i + 1)
                )}
              </div>
              <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                {step.label}
              </span>
            </div>
            {i < visibleSteps.length - 1 && (
              <div
                className={cn(
                  "h-px flex-1 mt-3.5 mx-1 transition-all duration-300",
                  isDone ? "bg-foreground" : "bg-border"
                )}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}