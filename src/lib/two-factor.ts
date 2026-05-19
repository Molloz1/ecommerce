/** Better Auth sets `better-auth.two_factor` while 2FA verification is pending. */
export function hasTwoFactorCookie(cookieHeader: string): boolean {
  if (!cookieHeader) return false
  return (
    cookieHeader.includes("better-auth.two_factor=") ||
    cookieHeader.includes("__Secure-better-auth.two_factor=") ||
    /(?:^|;\s*)two_factor=/.test(cookieHeader)
  )
}
