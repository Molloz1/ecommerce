"use client"

import { useTransition } from "react"
import { CheckCircle2, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useOnboarding } from "./onboarding-context"
import { completeOnboarding } from "./action"

export function CompleteStep() {
  const { state } = useOnboarding()
  const [isPending, startTransition] = useTransition()

  const isSupplier = state.userType === "supplier"

  const handleFinish = () => {
    startTransition(async () => {
      await completeOnboarding(state)
    })
  }

  const summaryRows = [
    { label: "Account type", value: state.userType === "buyer" ? "Buyer" : "Supplier" },
    ...(isSupplier
      ? [
          { label: "Organization", value: state.organization.name },
          ...(state.organization.description
            ? [{ label: "Description", value: state.organization.description }]
            : []),
        ]
      : []),
    { label: "Location", value: `${state.location.city}, ${state.location.country}` },
    { label: "Currency", value: `${state.location.currencyCode} — ${state.location.currencyName}` },
  ]

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-14 h-14 rounded-full bg-green-50 dark:bg-green-950 flex items-center justify-center">
          <CheckCircle2 className="w-7 h-7 text-green-600 dark:text-green-400" />
        </div>
        <div>
          <h2 className="text-xl font-semibold tracking-tight">You're all set!</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Here's a summary of your account setup.
          </p>
        </div>
      </div>

      <div className="w-full rounded-xl border border-border bg-muted/30 overflow-hidden text-left">
        {summaryRows.map((row, i) => (
          <div
            key={row.label}
            className={`flex justify-between items-start px-4 py-3 text-sm ${
              i < summaryRows.length - 1 ? "border-b border-border" : ""
            }`}
          >
            <span className="text-muted-foreground shrink-0 mr-4">{row.label}</span>
            <span className="font-medium text-right">{row.value}</span>
          </div>
        ))}
      </div>

      <Button className="w-full" onClick={handleFinish} disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> Setting up your account…
          </>
        ) : (
          "Go to dashboard"
        )}
      </Button>
    </div>
  )
}