import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { needs2FAChallenge } from "@/lib/two-factor-guard"

export type AppSession = NonNullable<
  Awaited<ReturnType<typeof auth.api.getSession>>
>

export function isTwoFactorPending(session: AppSession | null): boolean {
  const s = session as AppSession & {
    twoFactorPending?: boolean
    session?: { twoFactorPending?: boolean }
  }
  if (s?.session?.twoFactorPending === true || s?.twoFactorPending === true) {
    return true
  }
  return false
}

export async function needsTwoFactorVerification(): Promise<boolean> {
  const cookieHeader = (await headers()).get("cookie") ?? ""
  const session = await getAuthSession()
  return needs2FAChallenge(session, cookieHeader)
}

export async function getAuthSession(): Promise<AppSession | null> {
  return auth.api
    .getSession({ headers: await headers() })
    .catch(() => null)
}

/** Require a fully verified session (not stuck in 2FA pending). */
export async function requireAuth(callbackPath?: string): Promise<AppSession> {
  const dest =
    callbackPath ??
    (await headers()).get("x-pathname") ??
    "/dashboard"

  const session = await getAuthSession()
  if (!session) redirect("/signin")

  const cookieHeader = (await headers()).get("cookie") ?? ""
  if (needs2FAChallenge(session, cookieHeader) || isTwoFactorPending(session)) {
    redirect(`/two-factor?callbackURL=${encodeURIComponent(dest)}`)
  }

  return session
}
