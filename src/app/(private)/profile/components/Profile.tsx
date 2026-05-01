'use client'

import { useState, useEffect, useTransition } from 'react'
import {
  updateUser,
  initTwoFactor,
  verifyAndEnableTwoFactor,
  disableTwoFactor,
  getUserType,
  deleteAccount,
} from './action'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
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
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Shield, Trash2, User, Mail, CheckCircle2, ShoppingBag, Store, Copy, Check } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'

interface ProfileProps {
  user: {
    id: string
    name?: string
    email?: string
    image?: string | null
    emailVerified?: Date | null
    createdAt?: Date
    twoFactorEnabled?: boolean
  }
}

function OtpInput({
  value,
  onChange,
  disabled,
}: {
  value: string
  onChange: (v: string) => void
  disabled?: boolean
}) {
  return (
    <Input
      type="text"
      inputMode="numeric"
      maxLength={6}
      placeholder="000000"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      disabled={disabled}
      className="text-center text-xl tracking-[0.4em] font-mono"
    />
  )
}

export default function Profile({ user }: ProfileProps) {
  const [name, setName] = useState(user.name || '')
  const [saveStatus, setSaveStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [userType, setUserType] = useState<'buyer' | 'seller' | null>(null)

  // 2FA
  const [twoFaEnabled, setTwoFaEnabled] = useState(user.twoFactorEnabled ?? false)
  const [modal, setModal] = useState<'closed' | 'setup' | 'disable'>('closed')
  const [totpURI, setTotpURI] = useState('')
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [otpCode, setOtpCode] = useState('')
  const [twoFaError, setTwoFaError] = useState('')
  const [copiedBackup, setCopiedBackup] = useState(false)
  const [isPending, startTransition] = useTransition()

  const initials = name
    ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : user.email?.[0]?.toUpperCase() ?? '?'

  useEffect(() => {
    getUserType(user.id).then(setUserType)
  }, [user.id])

  // ── Profile save ──────────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaveStatus('loading')
    try {
      const formData = new FormData(e.currentTarget)
      await updateUser(formData)
      setSaveStatus('success')
      setTimeout(() => setSaveStatus('idle'), 2500)
    } catch {
      setSaveStatus('error')
      setTimeout(() => setSaveStatus('idle'), 3000)
    }
  }

  // ── Open setup: immediately generate QR, no password step ────────────────
  function openSetupModal() {
    setOtpCode('')
    setTwoFaError('')
    setTotpURI('')
    setBackupCodes([])
    setModal('setup')

    startTransition(async () => {
      try {
        const result = await initTwoFactor()
        setTotpURI(result.totpURI)
        setBackupCodes(result.backupCodes)
      } catch (err: any) {
        setTwoFaError(err?.message ?? 'Could not start 2FA setup — try again')
      }
    })
  }

  // ── Verify OTP after scanning QR ─────────────────────────────────────────
  async function handleVerifyOtp() {
    if (otpCode.length !== 6) { setTwoFaError('Enter the 6-digit code'); return }
    setTwoFaError('')
    startTransition(async () => {
      try {
        await verifyAndEnableTwoFactor(otpCode)
        setTwoFaEnabled(true)
        setModal('closed')
        setOtpCode('')
        setTotpURI('')
        setBackupCodes([])
      } catch (err: any) {
        setTwoFaError(err?.message ?? 'Invalid code — try again')
      }
    })
  }

  // ── Disable: verify TOTP code (no password for passwordless users) ────────
  function openDisableModal() {
    setOtpCode('')
    setTwoFaError('')
    setModal('disable')
  }

  async function handleDisable() {
    if (otpCode.length !== 6) { setTwoFaError('Enter your current 6-digit code'); return }
    setTwoFaError('')
    startTransition(async () => {
      try {
        await disableTwoFactor(otpCode)
        setTwoFaEnabled(false)
        setModal('closed')
        setOtpCode('')
      } catch (err: any) {
        setTwoFaError(err?.message ?? 'Invalid code')
      }
    })
  }

  async function copyBackupCodes() {
    await navigator.clipboard.writeText(backupCodes.join('\n'))
    setCopiedBackup(true)
    setTimeout(() => setCopiedBackup(false), 2000)
  }

  const submitLabel =
    saveStatus === 'loading' ? 'Saving…' :
    saveStatus === 'success' ? 'Saved ✓' :
    saveStatus === 'error'   ? 'Failed — try again' :
    'Save changes'

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-background p-6 md:p-10">
      <div className="w-full max-w-lg flex flex-col gap-5">

        {/* ── Avatar + identity ── */}
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center overflow-hidden">
              {user.image
                ? <img src={user.image} alt={name} className="w-full h-full object-cover" />
                : <span className="text-lg font-semibold tracking-tight text-muted-foreground">{initials}</span>
              }
            </div>
            {user.emailVerified && (
              <CheckCircle2 className="absolute -bottom-0.5 -right-0.5 w-4 h-4 text-emerald-500 bg-background rounded-full" />
            )}
          </div>
          <div className="min-w-0 flex flex-col gap-1">
            <p className="text-sm font-semibold tracking-tight truncate">{name || 'Your Name'}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            {user.createdAt && (
              <p className="text-xs text-muted-foreground/60">
                Joined {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            )}
            {userType === 'buyer' && (
              <Badge variant="secondary" className="w-fit gap-1 text-xs">
                <ShoppingBag className="w-3 h-3" /> Buyer
              </Badge>
            )}
            {userType === 'seller' && (
              <Badge className="w-fit gap-1 text-xs bg-amber-500 hover:bg-amber-500 text-white">
                <Store className="w-3 h-3" /> Seller
              </Badge>
            )}
          </div>
        </div>

        {/* ── Personal info ── */}
        <div className="rounded-xl border border-border bg-background p-4 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold tracking-tight">Personal information</h2>
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <input type="hidden" name="id" value={user.id} />
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Display name
              </Label>
              <Input
                id="name"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                disabled={saveStatus === 'loading'}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Email address
              </Label>
              <div className="relative">
                <Input
                  id="email"
                  value={user.email ?? ''}
                  disabled
                  className="pr-9 bg-muted/40 text-muted-foreground cursor-not-allowed"
                />
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground/40" />
              </div>
              <p className="text-xs text-muted-foreground/60">Email cannot be changed here</p>
            </div>
            <Button
              type="submit"
              className="w-full mt-1"
              disabled={saveStatus === 'loading' || name.trim() === (user.name ?? '')}
              variant={saveStatus === 'error' ? 'destructive' : 'default'}
            >
              {submitLabel}
            </Button>
          </form>
        </div>

        {/* ── 2FA card ── */}
        <div className={`rounded-xl border p-4 transition-all ${
          twoFaEnabled ? 'border-foreground bg-muted/40' : 'border-border hover:border-foreground/30'
        }`}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1 flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-muted-foreground shrink-0" />
                <h2 className="text-sm font-semibold tracking-tight">Two-factor authentication</h2>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {twoFaEnabled
                  ? 'Your account is protected with an authenticator app.'
                  : 'Add an extra layer of security using an authenticator app (Google Authenticator, Authy, etc.).'}
              </p>
              <Badge
                variant={twoFaEnabled ? 'default' : 'secondary'}
                className={`mt-1 w-fit text-xs ${twoFaEnabled ? 'bg-emerald-600 hover:bg-emerald-600' : ''}`}
              >
                {twoFaEnabled ? 'Enabled' : 'Disabled'}
              </Badge>
            </div>
            <Button
              size="sm"
              variant={twoFaEnabled ? 'outline' : 'default'}
              onClick={twoFaEnabled ? openDisableModal : openSetupModal}
              className="shrink-0 mt-0.5"
            >
              {twoFaEnabled ? 'Disable' : 'Enable'}
            </Button>
          </div>
        </div>

        {/* ── Danger zone ── */}
        <div className="rounded-xl border border-destructive/30 p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-destructive" />
            <h2 className="text-sm font-semibold tracking-tight text-destructive">Danger zone</h2>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Permanently delete your account and all associated data. This action cannot be undone.
          </p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm" className="w-fit">Delete account</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently remove your account, orders, and all associated data. There is no recovery.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => deleteAccount()}
                >
                  Yes, delete my account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          2FA SETUP MODAL — QR scan + OTP confirm (no password step)
      ══════════════════════════════════════════════════════════════════ */}
      <Dialog open={modal === 'setup'} onOpenChange={(o) => !o && setModal('closed')}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-4 h-4" /> Set up authenticator app
            </DialogTitle>
            <DialogDescription>
              Scan the QR code with Google Authenticator, Authy, or any TOTP app, then enter the 6-digit code to confirm.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center gap-4 py-2">
            {/* QR code — shown once secret is ready */}
            {isPending && !totpURI && (
              <div className="w-[168px] h-[168px] rounded-xl border border-border bg-muted animate-pulse" />
            )}
            {totpURI && (
              <div className="rounded-xl border border-border p-3 bg-white">
                <QRCodeSVG value={totpURI} size={160} />
              </div>
            )}

            {twoFaError && !totpURI && (
              <p className="text-xs text-destructive w-full">{twoFaError}</p>
            )}

            {totpURI && (
              <>
                <div className="flex flex-col gap-1.5 w-full">
                  <Label>Verification code</Label>
                  <OtpInput value={otpCode} onChange={setOtpCode} disabled={isPending} />
                </div>

                {/* Backup codes */}
                {backupCodes.length > 0 && (
                  <div className="w-full rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-amber-800 dark:text-amber-400">Save your backup codes</p>
                      <button
                        onClick={copyBackupCodes}
                        className="flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400 hover:opacity-80"
                      >
                        {copiedBackup ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedBackup ? 'Copied' : 'Copy all'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {backupCodes.map((code) => (
                        <code key={code} className="text-xs font-mono text-amber-900 dark:text-amber-300">{code}</code>
                      ))}
                    </div>
                    <p className="text-xs text-amber-700/70 dark:text-amber-500">
                      Store these safely — they can't be recovered later.
                    </p>
                  </div>
                )}

                {twoFaError && <p className="text-xs text-destructive w-full">{twoFaError}</p>}
              </>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setModal('closed')} disabled={isPending}>
              Cancel
            </Button>
            <Button
              onClick={handleVerifyOtp}
              disabled={isPending || otpCode.length !== 6 || !totpURI}
            >
              {isPending ? 'Verifying…' : 'Confirm & Enable'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ══════════════════════════════════════════════════════════════════
          DISABLE MODAL — just needs a live TOTP code
      ══════════════════════════════════════════════════════════════════ */}
      <Dialog open={modal === 'disable'} onOpenChange={(o) => !o && setModal('closed')}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-4 h-4" /> Disable Two-Factor Auth
            </DialogTitle>
            <DialogDescription>
              Enter the current 6-digit code from your authenticator app to confirm.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2">
            <div className="flex flex-col gap-1.5">
              <Label>Current code</Label>
              <OtpInput value={otpCode} onChange={setOtpCode} disabled={isPending} />
            </div>
            {twoFaError && <p className="text-xs text-destructive">{twoFaError}</p>}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setModal('closed')} disabled={isPending}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDisable}
              disabled={isPending || otpCode.length !== 6}
            >
              {isPending ? 'Disabling…' : 'Disable 2FA'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}