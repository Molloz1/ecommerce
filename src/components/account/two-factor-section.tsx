"use client"

import { useState } from "react"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
// ✅ FIX: package is qrcode.react (not react-qr-code)
import { QRCodeSVG } from "qrcode.react"
import {
  Shield, ShieldCheck, ShieldOff,
  Copy, Check, Loader2, Smartphone,
} from "lucide-react"
import { toast } from "sonner"

interface TwoFactorSectionProps {
  isEnabled: boolean
}

type Step = "qr" | "backup"

export function TwoFactorSection({ isEnabled: initialEnabled }: TwoFactorSectionProps) {
  const [enabled, setEnabled] = useState(initialEnabled)
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>("qr")
  const [totpUri, setTotpUri] = useState("")
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  // ── Enable 2FA ─────────────────────────────────────────────────────────────
  // Better Auth API: twoFactor.enable() immediately enables 2FA and returns
  // { totpURI, backupCodes }. No separate verify step during setup.
  // The TOTP app is linked once the user scans the QR code.
  const handleEnable = async () => {
    setLoading(true)
    try {
      const res = await authClient.twoFactor.enable({})
      if (res.error) throw new Error(res.error.message ?? "Failed to enable 2FA")

      const uri = (res.data as any)?.totpURI ?? ""
      const codes = (res.data as any)?.backupCodes ?? []

      if (!uri) throw new Error("No TOTP URI returned — check allowPasswordless: true in auth.ts")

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

  // ── Disable 2FA ────────────────────────────────────────────────────────────
  const handleDisable = async () => {
    setLoading(true)
    try {
      const res = await authClient.twoFactor.disable({})
      if (res.error) throw new Error(res.error.message ?? "Failed to disable 2FA")
      setEnabled(false)
      toast.success("Two-factor authentication disabled")
    } catch (err: any) {
      toast.error(err.message ?? "Failed to disable 2FA")
    } finally {
      setLoading(false)
    }
  }

  const secretKey = totpUri.match(/secret=([^&]+)/)?.[1] ?? ""

  const copyBackupCodes = () => {
    navigator.clipboard.writeText(backupCodes.join("\n"))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success("Backup codes copied to clipboard")
  }

  const closeDialog = () => {
    setOpen(false)
    setStep("qr")
  }

  return (
    <div className="flex items-center justify-between">
      {/* Left: status */}
      <div className="flex items-center gap-3">
        <div className={`size-8 rounded-lg flex items-center justify-center ${enabled ? "bg-primary/10" : "bg-muted"}`}>
          {enabled
            ? <ShieldCheck className="size-4 text-primary" />
            : <Shield className="size-4 text-muted-foreground" />}
        </div>
        <div>
          <p className="text-sm font-medium">Authenticator app</p>
          <p className="text-xs text-muted-foreground">
            {enabled
              ? "TOTP codes active — required at every sign-in"
              : "Use Google Authenticator, Authy, or 1Password"}
          </p>
        </div>
      </div>

      {/* Right: badge + action */}
      <div className="flex items-center gap-2 shrink-0">
        <Badge
          variant="outline"
          className={enabled
            ? "text-primary border-primary/30 bg-primary/5 text-xs"
            : "text-muted-foreground text-xs"}
        >
          {enabled ? "Active" : "Inactive"}
        </Badge>

        {enabled ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                disabled={loading}
                className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive gap-1.5"
              >
                <ShieldOff className="size-3.5" /> Disable
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Disable two-factor authentication?</AlertDialogTitle>
                <AlertDialogDescription>
                  Your account will be less secure without 2FA. You can re-enable it at any time.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDisable}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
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

          {step === "qr" && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-primary" /> 2FA Enabled!
                </DialogTitle>
                <DialogDescription>
                  Scan this QR code with your authenticator app to link it.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5">
                {/* QR code — white background required for scanners */}
                <div className="flex justify-center p-5 bg-white rounded-xl border border-border">
                  {totpUri
                    ? <QRCodeSVG value={totpUri} size={180} bgColor="#ffffff" fgColor="#000000" />
                    : <div className="size-[180px] bg-muted animate-pulse rounded" />}
                </div>

                {/* Manual setup key */}
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground text-center">
                    Can't scan? Enter this key manually:
                  </p>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(secretKey)
                      toast.success("Setup key copied")
                    }}
                    className="w-full text-xs font-mono bg-muted rounded-lg px-3 py-2.5 text-muted-foreground hover:text-foreground transition-colors text-center break-all border border-border"
                  >
                    {secretKey}
                  </button>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={closeDialog}>
                    Close
                  </Button>
                  <Button className="flex-1" onClick={() => setStep("backup")}>
                    See backup codes
                  </Button>
                </div>
              </div>
            </>
          )}

          {step === "backup" && (
            <>
              <DialogHeader>
                <DialogTitle>Save your backup codes</DialogTitle>
                <DialogDescription>
                  Store these somewhere safe. Each code can only be used once if you lose your authenticator.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {backupCodes.length > 0 ? (
                  <div className="rounded-xl border border-border bg-muted/50 p-3 grid grid-cols-2 gap-1.5">
                    {backupCodes.map((code, i) => (
                      <code
                        key={i}
                        className="text-xs font-mono text-center py-1.5 px-2 bg-background rounded border border-border text-foreground"
                      >
                        {code}
                      </code>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No backup codes returned — you can regenerate them from your account settings.
                  </p>
                )}

                <Button variant="outline" className="w-full gap-2" onClick={copyBackupCodes}>
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied ? "Copied!" : "Copy all codes"}
                </Button>

                <Button className="w-full" onClick={() => {
                  toast.success("2FA setup complete")
                  closeDialog()
                }}>
                  Done
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}