"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { QRCodeSVG } from "qrcode.react"
import {
  Shield, ShieldCheck, ShieldOff,
  Copy, Check, Loader2, Smartphone, KeyRound,
} from "lucide-react"
import { toast } from "sonner"

// ─── Why we use direct fetch() instead of authClient.twoFactor.* ─────────────
//
// authClient.twoFactor.getTOTPUri() maps the method name character-by-character
// to a URL path, turning "getTOTPUri" → "/get-t-o-t-p-uri" (404).
//
// The actual Better Auth endpoints are:
//   POST /api/auth/two-factor/enable         → enables 2FA, returns { totpURI, backupCodes }
//   POST /api/auth/two-factor/verify-totp    → verifies a TOTP code
//   POST /api/auth/two-factor/disable        → disables 2FA
//
// With allowPasswordless: true on the server, send an empty JSON body {}.
// ─────────────────────────────────────────────────────────────────────────────

interface TwoFactorSectionProps {
  isEnabled: boolean
}

type Step = "qr" | "verify" | "backup"

// Helper — calls a Better Auth 2FA endpoint directly
async function callTwoFactor(path: string, body: Record<string, string> = {}) {
  const res = await fetch(`/api/auth/two-factor/${path}`, {
    method: "POST",
    credentials: "include",            // send the session cookie
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),        // {} for passwordless
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(
      json?.message ?? json?.error ?? `Request failed (${res.status})`
    )
  }
  return json
}

export function TwoFactorSection({ isEnabled: initialEnabled }: TwoFactorSectionProps) {
  const [enabled, setEnabled] = useState(initialEnabled)
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>("qr")
  const [totpUri, setTotpUri] = useState("")
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [code, setCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  const secretKey = totpUri.match(/secret=([^&]+)/)?.[1] ?? ""

  // ── Enable: POST /api/auth/two-factor/enable ──────────────────────────────
  // Returns { totpURI, backupCodes } and stores the secret in the DB.
  // 2FA is enabled immediately — the verify step is a UX confirmation only.
  const handleEnable = async () => {
    setLoading(true)
    try {
      const data = await callTwoFactor("enable")   // empty body = passwordless

      const uri: string = data.totpURI ?? data.data?.totpURI ?? ""
      const codes: string[] = data.backupCodes ?? data.data?.backupCodes ?? []

      if (!uri) {
        throw new Error(
          "No TOTP URI returned — check that allowPasswordless: true is set in auth.ts and that you've run drizzle-kit migrate"
        )
      }

      setTotpUri(uri)
      setBackupCodes(codes)
      setEnabled(true)
      setStep("qr")
      setOpen(true)
    } catch (err: any) {
      toast.error(err.message ?? "Could not enable 2FA")
    } finally {
      setLoading(false)
    }
  }

  // ── Verify: POST /api/auth/two-factor/verify-totp ─────────────────────────
  // Confirms the user's authenticator app is properly linked.
  // 2FA is already active from the enable() call above — this just validates it.
  const handleVerify = async () => {
    if (code.length !== 6) return
    setLoading(true)
    try {
      await callTwoFactor("verify-totp", { code })
      setStep("backup")
      toast.success("Authenticator app linked successfully")
    } catch (err: any) {
      toast.error(err.message ?? "Invalid code — check your app and try again")
    } finally {
      setLoading(false)
      setCode("")
    }
  }

  // ── Disable: POST /api/auth/two-factor/disable ────────────────────────────
  const handleDisable = async () => {
    setLoading(true)
    try {
      await callTwoFactor("disable")   // empty body = passwordless
      setEnabled(false)
      toast.success("Two-factor authentication disabled")
    } catch (err: any) {
      toast.error(err.message ?? "Failed to disable 2FA")
    } finally {
      setLoading(false)
    }
  }

  const copyBackupCodes = () => {
    navigator.clipboard.writeText(backupCodes.join("\n"))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success("Backup codes copied")
  }

  const closeDialog = async () => {
    if (enabled) {
      await fetch("/api/auth/2fa-verified", { method: "POST", credentials: "include" })
    }
    setOpen(false)
    setStep("qr")
    setCode("")
  }

  return (
    <div className="flex items-center justify-between">
      {/* Status */}
      <div className="flex items-center gap-3">
        <div className={`size-8 rounded-lg flex items-center justify-center ${enabled ? "bg-primary/10" : "bg-muted"}`}>
          {enabled
            ? <ShieldCheck className="size-4 text-primary" />
            : <Shield className="size-4 text-muted-foreground" />}
        </div>
        <div>
          <p className="text-sm font-medium">Authenticator app (TOTP)</p>
          <p className="text-xs text-muted-foreground">
            {enabled
              ? "Active — code required at every sign-in"
              : "Use Google Authenticator, Authy, or 1Password"}
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <Badge variant="outline" className={enabled
          ? "text-primary border-primary/30 bg-primary/5 text-xs"
          : "text-muted-foreground text-xs"}>
          {enabled ? "Active" : "Inactive"}
        </Badge>

        {enabled ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" disabled={loading}
                className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive gap-1.5">
                <ShieldOff className="size-3.5" /> Disable
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Disable two-factor authentication?</AlertDialogTitle>
                <AlertDialogDescription>
                  Your account will be less secure. You can re-enable it at any time.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDisable}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  {loading && <Loader2 className="size-3.5 animate-spin mr-1.5" />}
                  Disable 2FA
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <Button size="sm" onClick={handleEnable} disabled={loading} className="gap-1.5">
            {loading
              ? <Loader2 className="size-3.5 animate-spin" />
              : <Smartphone className="size-3.5" />}
            Enable
          </Button>
        )}
      </div>

      {/* ── Setup dialog ──────────────────────────────────────────────────── */}
      <Dialog open={open} onOpenChange={(o) => { if (!o) closeDialog() }}>
        <DialogContent className="sm:max-w-sm">

          {/* Step 1 — QR code */}
          {step === "qr" && (
            <>
              <DialogHeader>
                <DialogTitle>Scan with your authenticator app</DialogTitle>
                <DialogDescription>
                  Open Google Authenticator, Authy, or 1Password and scan this QR code.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {/* White background is essential — dark themes break QR scanners */}
                <div className="flex justify-center p-5 bg-white rounded-xl border border-border">
                  {totpUri
                    ? <QRCodeSVG value={totpUri} size={176} bgColor="#ffffff" fgColor="#000000" />
                    : <div className="size-44 bg-gray-100 animate-pulse rounded" />}
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground text-center">
                    Can't scan? Enter this setup key manually:
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(secretKey)
                      toast.success("Setup key copied")
                    }}
                    className="w-full text-xs font-mono bg-muted rounded-lg px-3 py-2.5 text-muted-foreground hover:text-foreground transition-colors text-center break-all border border-border"
                  >
                    {secretKey || "Generating…"}
                  </button>
                </div>

                <Button className="w-full" onClick={() => setStep("verify")}>
                  I've scanned it — verify →
                </Button>
              </div>
            </>
          )}

          {/* Step 2 — Verify the code (confirms the app is linked) */}
          {step === "verify" && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <KeyRound className="size-4" /> Enter the code from your app
                </DialogTitle>
                <DialogDescription>
                  Open your authenticator app and enter the 6-digit code shown for e-shope.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="totp-code">6-digit code</Label>
                  <Input
                    id="totp-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="000000"
                    maxLength={6}
                    className="text-center text-2xl tracking-[0.5em] font-mono h-12"
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    autoFocus
                    onKeyDown={(e) => e.key === "Enter" && handleVerify()}
                  />
                  <p className="text-xs text-muted-foreground text-center">
                    Codes refresh every 30 seconds
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setStep("qr")}>
                    ← Back
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={handleVerify}
                    disabled={code.length !== 6 || loading}
                  >
                    {loading
                      ? <Loader2 className="size-4 animate-spin" />
                      : "Confirm"}
                  </Button>
                </div>
              </div>
            </>
          )}

          {/* Step 3 — Backup codes */}
          {step === "backup" && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-primary" /> 2FA is active
                </DialogTitle>
                <DialogDescription>
                  {backupCodes.length > 0
                    ? "Store these backup codes somewhere safe. Each works once."
                    : "Your authenticator app is linked. Sign out and back in to test."}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {backupCodes.length > 0 && (
                  <div className="rounded-xl border border-border bg-muted/50 p-3 grid grid-cols-2 gap-1.5">
                    {backupCodes.map((c, i) => (
                      <code key={i} className="text-xs font-mono text-center py-1.5 px-2 bg-background rounded border border-border">
                        {c}
                      </code>
                    ))}
                  </div>
                )}
                {backupCodes.length > 0 && (
                  <Button variant="outline" className="w-full gap-2" onClick={copyBackupCodes}>
                    {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    {copied ? "Copied!" : "Copy backup codes"}
                  </Button>
                )}
                <Button className="w-full" onClick={closeDialog}>Done</Button>
              </div>
            </>
          )}

        </DialogContent>
      </Dialog>
    </div>
  )
}
