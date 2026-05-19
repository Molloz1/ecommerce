"use client"

import { useState, useEffect, useCallback } from "react"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import {
  ShieldCheck, Loader2, KeyRound,
  RotateCcw, Smartphone, AlertCircle,
} from "lucide-react"
import { cn } from "@/lib/utils"

// ─── How this page works ──────────────────────────────────────────────────────
// 1. User clicks the magic link in their email
// 2. Better Auth verifies the token → sees twoFactorEnabled = true
// 3. Better Auth creates a "twoFactorPending" session and redirects to
//    /two-factor?callbackURL=/dashboard  (configured via twoFactorPage in auth.ts)
// 4. The middleware also enforces this redirect for every page load
// 5. User enters the 6-digit TOTP code from their authenticator app
// 6. We POST to /api/auth/two-factor/verify-totp  ← direct fetch, not authClient
//    (authClient has a URL-generation bug that maps verifyTOTP → /verify-t-o-t-p)
// 7. On success, window.location.href = callbackURL  ← full reload so the
//    upgraded session cookie is picked up by Next.js server components
// ─────────────────────────────────────────────────────────────────────────────

function useTOTPCountdown() {
  const [secs, setSecs] = useState(() => 30 - (Math.floor(Date.now() / 1000) % 30))
  useEffect(() => {
    const id = setInterval(
      () => setSecs(30 - (Math.floor(Date.now() / 1000) % 30)),
      1000
    )
    return () => clearInterval(id)
  }, [])
  return secs
}

type Mode = "totp" | "backup"

export function TwoFactorForm() {
  const searchParams = useSearchParams()
  // Better Auth appends ?callbackURL= to the redirect
  const callbackURL = searchParams.get("callbackURL") ?? "/"

  const [code, setCode] = useState("")
  const [mode, setMode] = useState<Mode>("totp")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const countdown = useTOTPCountdown()

  // POST directly to the Better Auth endpoint instead of using authClient.*
  // because authClient converts camelCase method names to URLs incorrectly
  // (e.g. verifyTOTP → /verify-t-o-t-p instead of /verify-totp)
  const submit = useCallback(
    async (codeToSend: string) => {
      const trimmed = codeToSend.trim()
      if (!trimmed) return
      if (mode === "totp" && trimmed.length !== 6) return

      setLoading(true)
      setError("")

      try {
        const endpoint =
          mode === "backup" ? "verify-backup-code" : "verify-totp"

        const res = await fetch(`/api/auth/two-factor/${endpoint}`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: trimmed }),
        })

        const json = await res.json().catch(() => ({}))

        if (!res.ok) {
          setError(
            json?.message ??
            json?.error ??
            "Invalid code — check your authenticator app and try again"
          )
          setCode("")
          setLoading(false)
          return
        }

        // Mark this session as 2FA-verified (magic link / OAuth skip Better Auth's 2FA hook).
        await fetch("/api/auth/2fa-verified", {
          method: "POST",
          credentials: "include",
        })

        // Full page reload so Next.js re-reads session + verified cookie.
        window.location.href = callbackURL
      } catch {
        setError("Something went wrong. Please try again.")
        setCode("")
        setLoading(false)
      }
    },
    [mode, callbackURL]
  )

  // Auto-submit when all 6 TOTP digits are typed
  const handleChange = (raw: string) => {
    const v = mode === "totp" ? raw.replace(/\D/g, "").slice(0, 6) : raw
    setCode(v)
    setError("")
    if (mode === "totp" && v.length === 6) submit(v)
  }

  const switchMode = () => {
    setMode((m) => (m === "totp" ? "backup" : "totp"))
    setCode("")
    setError("")
  }

  const countdownColor =
    countdown <= 5
      ? "text-destructive"
      : countdown <= 10
      ? "text-orange-500"
      : "text-primary"

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-sm space-y-6">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="relative">
            <div className="size-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <ShieldCheck className="size-8 text-primary" />
            </div>
            {/* Pulsing ring when code is about to expire */}
            {mode === "totp" && countdown <= 8 && (
              <span className="absolute inset-0 rounded-2xl animate-ping bg-primary/15 pointer-events-none" />
            )}
          </div>

          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              {mode === "totp" ? "Two-factor authentication" : "Use a backup code"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {mode === "totp"
                ? "Enter the 6-digit code from your authenticator app."
                : "Enter one of the backup codes you saved when enabling 2FA."}
            </p>
          </div>
        </div>

        {/* ── Code card ───────────────────────────────────────────────────── */}
        <Card className="border-border">
          <CardContent className="p-5 space-y-4">

            {mode === "totp" ? (
              <div className="space-y-3">
                {/* Large mono input with countdown */}
                <div className="relative">
                  <Input
                    value={code}
                    onChange={(e) => handleChange(e.target.value)}
                    placeholder="000000"
                    maxLength={6}
                    className="text-center text-3xl tracking-[0.6em] font-mono h-14 pr-14"
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    autoFocus
                    disabled={loading}
                    onKeyDown={(e) => e.key === "Enter" && submit(code)}
                  />
                  <span
                    className={cn(
                      "absolute right-3 top-1/2 -translate-y-1/2 text-sm font-mono font-bold tabular-nums transition-colors",
                      countdownColor
                    )}
                  >
                    {countdown}s
                  </span>
                </div>

                {/* Time progress bar */}
                <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-1000",
                      countdown <= 5
                        ? "bg-destructive"
                        : countdown <= 10
                        ? "bg-orange-500"
                        : "bg-primary"
                    )}
                    style={{ width: `${(countdown / 30) * 100}%` }}
                  />
                </div>

                <p className="text-xs text-muted-foreground text-center">
                  {loading
                    ? "Verifying…"
                    : "Code refreshes every 30 s · auto-submits when 6 digits entered"}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <Input
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value)
                    setError("")
                  }}
                  placeholder="e.g. abc12-def34"
                  className="font-mono tracking-wider"
                  autoComplete="off"
                  autoFocus
                  disabled={loading}
                  onKeyDown={(e) => e.key === "Enter" && submit(code)}
                />
                <p className="text-xs text-muted-foreground">
                  Backup codes are one-time use only. Regenerate from Account → Security.
                </p>
              </div>
            )}

            {/* Inline error */}
            {error && (
              <div className="flex items-start gap-2 rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                <AlertCircle className="size-4 text-destructive shrink-0 mt-0.5" />
                <p className="text-sm text-destructive leading-snug">{error}</p>
              </div>
            )}

            {/* Submit button shown only when auto-submit hasn't fired */}
            {!loading && (mode === "backup" || code.length < 6) && (
              <Button
                className="w-full"
                onClick={() => submit(code)}
                disabled={!code.trim() || (mode === "totp" && code.length !== 6)}
              >
                <KeyRound className="size-4 mr-2" />
                Verify & Sign in
              </Button>
            )}

            {loading && (
              <div className="flex items-center justify-center gap-2 py-1 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Verifying…
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── App hint ────────────────────────────────────────────────────── */}
        {mode === "totp" && (
          <div className="flex items-start gap-3 rounded-xl border border-border bg-card px-4 py-3">
            <Smartphone className="size-4 text-muted-foreground shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground leading-relaxed">
              Open{" "}
              <span className="font-medium text-foreground">Google Authenticator</span>
              ,{" "}
              <span className="font-medium text-foreground">Authy</span>
              , or{" "}
              <span className="font-medium text-foreground">1Password</span>{" "}
              and find the <span className="font-medium text-foreground">e-shope</span> entry.
            </p>
          </div>
        )}

        {/* ── Toggle TOTP ↔ backup ─────────────────────────────────────────── */}
        <button
          type="button"
          onClick={switchMode}
          disabled={loading}
          className="w-full flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
        >
          <RotateCcw className="size-3" />
          {mode === "totp"
            ? "Lost your phone? Use a backup code"
            : "Use authenticator app instead"}
        </button>

      </div>
    </div>
  )
}
