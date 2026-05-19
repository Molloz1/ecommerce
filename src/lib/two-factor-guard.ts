import { hasTwoFactorCookie } from "@/lib/two-factor"
import type { AppSession } from "@/lib/auth-session"

const VERIFIED_COOKIE = "2fa_verified"

export function hasTrustDeviceCookie(cookieHeader: string): boolean {
  if (!cookieHeader) return false
  return (
    cookieHeader.includes("better-auth.trust_device=") ||
    cookieHeader.includes("__Secure-better-auth.trust_device=") ||
    /(?:^|;\s*)trust_device=/.test(cookieHeader)
  )
}

function getCookieValue(cookieHeader: string, name: string): string | null {
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

/** True when user must complete /two-factor before using the app. */
export function needs2FAChallenge(
  session: AppSession | null,
  cookieHeader: string
): boolean {
  if (!session?.user?.twoFactorEnabled) return false
  if (hasTrustDeviceCookie(cookieHeader)) return false
  if (hasTwoFactorCookie(cookieHeader)) return true

  const sessionId =
    (session as AppSession & { session?: { id?: string } }).session?.id ?? null
  if (!sessionId) return true

  const verified = getCookieValue(cookieHeader, VERIFIED_COOKIE)
  return verified !== sessionId
}

export { VERIFIED_COOKIE }
