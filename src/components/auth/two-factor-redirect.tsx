"use client"

import { useEffect } from "react"
import { usePathname, useSearchParams, useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"

/**
 * Client guard for 2FA — complements server proxy when session exists
 * but Better Auth skipped the 2FA hook (magic link / OAuth).
 */
export function TwoFactorRedirect() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()

  useEffect(() => {
    if (
      pathname.startsWith("/two-factor") ||
      pathname.startsWith("/auth/check-2fa")
    ) {
      return
    }

    const run = async () => {
      const { data: session } = await authClient.getSession()
      if (!session?.user?.twoFactorEnabled) return

      const res = await fetch("/api/auth/2fa-status", { credentials: "include" })
      if (!res.ok) return
      const { needsVerification } = await res.json()
      if (!needsVerification) return

      const callbackURL =
        searchParams.get("callbackURL") ??
        (pathname.startsWith("/signin") ? "/dashboard" : pathname)

      router.replace(
        `/two-factor?callbackURL=${encodeURIComponent(callbackURL)}`
      )
    }

    void run()
  }, [pathname, searchParams, router])

  return null
}
