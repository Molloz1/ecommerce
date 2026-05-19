import { Suspense } from "react"
import { redirect } from "next/navigation"
import { TwoFactorForm } from "./two-factor-form"
import { Loader2 } from "lucide-react"
import { getAuthSession, isTwoFactorPending, needsTwoFactorVerification } from "@/lib/auth-session"

// Next.js 15 requires <Suspense> around any component that calls useSearchParams().
// The form reads ?callbackURL= from the URL to know where to go after verification.
export default async function page({
  searchParams,
}: {
  searchParams: Promise<{ callbackURL?: string }>
}) {
  const session = await getAuthSession()
  const params = await searchParams
  const callbackURL = params.callbackURL ?? "/dashboard"

  const pending = (await needsTwoFactorVerification()) || isTwoFactorPending(session)

  if (!pending) {
    if (session) redirect(callbackURL)
    redirect(`/signin?callbackURL=${encodeURIComponent(callbackURL)}`)
  }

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
