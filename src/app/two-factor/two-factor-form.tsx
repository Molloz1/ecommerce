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

// ─── How this works ───────────────────────────────────────────────────────────
// 1. User clicks magic link in email
// 2. Better Auth verifies it, sees twoFactorEnabled = true
// 3. Better Auth redirects browser to /two-factor?callbackURL=/dashboard
// 4. This form collects the TOTP or backup code
// 5. We POST to /api/auth/two-factor/verify-totp with the code
// 6. On success, window.location.href = callbackURL  ← FULL reload so the
//    upgraded session cookie is read. router.push() misses it.
// ─────────────────────────────────────────────────────────────────────────────

function useTOTPCountdown() {
  const [secs, setSecs] = useState(() => 30 - (Math.floor(Date.now() / 1000) % 30))
  useEffect(() => {
    const id = setInterval(() => setSecs(30 - (Math.floor(Date.now() / 1000) % 30)), 1000)
    return () => clearInterval(id)
  }, [])
  return secs
}

type Mode = "totp" | "backup"

export function TwoFactorForm() {
  const searchParams = useSearchParams()
  // Better Auth appends ?callbackURL= when redirecting here
  const callbackURL = searchParams.get("callbackURL") ?? "/"

  const [code, setCode] = useState("")
  const [mode, setMode] = useState<Mode>("totp")
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")
  const countdown = useTOTPCountdown()

  const submit = useCallback(async (codeToSend: string) => {
    const trimmed = codeToSend.trim()
    if (!trimmed) return
    if (mode === "totp" && trimmed.length !== 6) return

    setLoading(true)
    setErrorMsg("")

    try {
      const endpoint = mode === "backup" ? "verify-backup-code" : "verify-totp"

      const res = await fetch(`/api/auth/two-factor/${endpoint}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      })

      const json = await res.json().catch(() => ({}))

      if (!res.ok) {
        setErrorMsg(json?.message ?? json?.error ?? "Invalid code — try again")
        setCode("")
        setLoading(false)
        return
      }

      // ✅ Full page reload — Next.js re-reads the upgraded session cookie.
      // router.push() uses client-side navigation and misses the new cookie,
      // leaving the user in a "still needs 2FA" limbo state.
      window.location.href = callbackURL
    } catch {
      setErrorMsg("Something went wrong. Please try again.")
      setCode("")
      setLoading(false)
    }
  }, [mode, callbackURL])

  // Auto-submit when all 6 TOTP digits are entered
  const handleChange = (value: string) => {
    const cleaned = mode === "totp"
      ? value.replace(/\D/g, "").slice(0, 6)
      : value
    setCode(cleaned)
    setErrorMsg("")
    if (mode === "totp" && cleaned.length === 6) submit(cleaned)
  }

  const switchMode = () => {
    setMode(m => m === "totp" ? "backup" : "totp")
    setCode("")
    setErrorMsg("")
  }

  const countdownColor = countdown <= 5
    ? "text-destructive"
    : countdown <= 10
    ? "text-orange-500"
    : "text-primary"

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-sm space-y-6">

        {/* Header */}
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="relative">
            <div className="size-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <ShieldCheck className="size-8 text-primary" />
            </div>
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

        {/* Code card */}
        <Card className="border-border">
          <CardContent className="p-5 space-y-4">

            {mode === "totp" ? (
              <div className="space-y-3">
                <div className="relative">
                  <Input
                    value={code}
                    onChange={e => handleChange(e.target.value)}
                    placeholder="000000"
                    maxLength={6}
                    className="text-center text-3xl tracking-[0.6em] font-mono h-14 pr-14"
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    autoFocus
                    disabled={loading}
                    onKeyDown={e => e.key === "Enter" && submit(code)}
                  />
                  {/* Countdown inside input */}
                  <span className={cn(
                    "absolute right-3 top-1/2 -translate-y-1/2 text-sm font-mono font-bold tabular-nums",
                    countdownColor
                  )}>
                    {countdown}s
                  </span>
                </div>

                {/* Time bar */}
                <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-1000",
                      countdown <= 5 ? "bg-destructive"
                        : countdown <= 10 ? "bg-orange-500"
                        : "bg-primary"
                    )}
                    style={{ width: `${(countdown / 30) * 100}%` }}
                  />
                </div>

                <p className="text-xs text-muted-foreground text-center">
                  {loading ? "Verifying…" : "Code refreshes every 30 seconds. Auto-submits when complete."}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <Input
                  value={code}
                  onChange={e => { setCode(e.target.value); setErrorMsg("") }}
                  placeholder="e.g. abc12-def34"
                  className="font-mono tracking-wider"
                  autoComplete="off"
                  autoFocus
                  disabled={loading}
                  onKeyDown={e => e.key === "Enter" && submit(code)}
                />
                <p className="text-xs text-muted-foreground">
                  Backup codes are single-use. After use, generate a new set from Account settings.
                </p>
              </div>
            )}

            {/* Error */}
            {errorMsg && (
              <div className="flex items-start gap-2 rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                <AlertCircle className="size-4 text-destructive shrink-0 mt-0.5" />
                <p className="text-sm text-destructive">{errorMsg}</p>
              </div>
            )}

            {/* Submit button — visible in backup mode or when code isn't full yet */}
            {(mode === "backup" || (mode === "totp" && code.length < 6)) && !loading && (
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
                <Loader2 className="size-4 animate-spin" /> Verifying…
              </div>
            )}
          </CardContent>
        </Card>

        {/* Hint */}
        {mode === "totp" && (
          <div className="flex items-start gap-3 rounded-xl border border-border bg-card px-4 py-3">
            <Smartphone className="size-4 text-muted-foreground shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground leading-relaxed">
              Open <strong className="text-foreground">Google Authenticator</strong>,{" "}
              <strong className="text-foreground">Authy</strong>, or{" "}
              <strong className="text-foreground">1Password</strong> and find the
              e-shope entry.
            </p>
          </div>
        )}

        {/* Toggle mode */}
        <button
          type="button"
          onClick={switchMode}
          disabled={loading}
          className="w-full flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
        >
          <RotateCcw className="size-3" />
          {mode === "totp"
            ? "Can't access your app? Use a backup code"
            : "Use authenticator app instead"}
        </button>

      </div>
    </div>
  )
}
