import { Suspense } from "react"
import { TwoFactorForm } from "./two-factor-form"
import { Loader2 } from "lucide-react"

// Next.js 15 requires <Suspense> around any component that calls useSearchParams().
// The form reads ?callbackURL= from the URL to know where to go after verification.
export default function page() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <TwoFactorForm />
    </Suspense>
  )
}
