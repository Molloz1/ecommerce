"use client"

import { useOnboarding } from "./onboarding-context"
import { cn } from "@/lib/utils"
import { Check } from "lucide-react"

const ALL_STEPS = [
  { key: "role", label: "Role" },
  { key: "organization", label: "Store" },
  { key: "location", label: "Location" },
]

export function OnboardingStepIndicator() {
  const { state } = useOnboarding()

  const visibleSteps = state.userType === "buyer"
    ? ALL_STEPS.filter((s) => s.key !== "organization")
    : ALL_STEPS

  const currentIdx = visibleSteps.findIndex((s) => s.key === state.step)

  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {visibleSteps.map((step, i) => {
        const done = i < currentIdx
        const active = i === currentIdx
        return (
          <div key={step.key} className="flex items-center gap-2">
            <div className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  "size-7 rounded-full flex items-center justify-center text-xs font-semibold border-2 transition-all",
                  done
                    ? "bg-primary border-primary text-primary-foreground"
                    : active
                    ? "border-primary text-primary bg-primary/10"
                    : "border-border text-muted-foreground"
                )}
              >
                {done ? <Check className="size-3.5" /> : i + 1}
              </div>
              <span className={cn("text-xs", active ? "text-foreground font-medium" : "text-muted-foreground")}>
                {step.label}
              </span>
            </div>
            {i < visibleSteps.length - 1 && (
              <div className={cn("w-12 h-0.5 mb-4 rounded-full transition-colors", done ? "bg-primary" : "bg-border")} />
            )}
          </div>
        )
      })}
    </div>
  )
}
