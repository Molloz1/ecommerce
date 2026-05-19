import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { getAuthSession } from "@/lib/auth-session"
import { needs2FAChallenge } from "@/lib/two-factor-guard"

/**
 * Post-login gate: magic link & OAuth skip Better Auth's built-in 2FA hook,
 * so we send users here first to enforce 2FA when enabled.
 */
export default async function Check2FAPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackURL?: string }>
}) {
  const params = await searchParams
  const next = params.callbackURL ?? "/dashboard"
  const cookieHeader = (await headers()).get("cookie") ?? ""
  const session = await getAuthSession()

  if (!session) {
    redirect(`/signin?callbackURL=${encodeURIComponent(`/auth/check-2fa?callbackURL=${encodeURIComponent(next)}`)}`)
  }

  if (needs2FAChallenge(session, cookieHeader)) {
    redirect(`/two-factor?callbackURL=${encodeURIComponent(next)}`)
  }

  redirect(next)
}
