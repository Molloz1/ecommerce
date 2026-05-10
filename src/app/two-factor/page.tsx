import { Suspense } from "react"
import { TwoFactorForm } from "./two-factor-form"
import { Loader2 } from "lucide-react"

// Next.js 16 requires components that call useSearchParams() to be wrapped
// in <Suspense>. We do this at the page level so the form can safely read
// the ?callbackURL= query param that Better Auth appends when it redirects here.
export default function TwoFactorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <TwoFactorForm />
    </Suspense>
  )
}
