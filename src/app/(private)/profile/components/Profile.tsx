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
import {
  Shield,
  Trash2,
  User,
  Mail,
  CheckCircle2,
  ShoppingBag,
  Store,
  Copy,
  Check,
  ShieldCheck,
  ShieldOff,
  Pencil,
  AlertTriangle,
} from 'lucide-react'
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
    <div className="flex gap-2 justify-center">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className={`
            w-10 h-12 rounded-lg border flex items-center justify-center
            text-lg font-mono font-semibold transition-all duration-150
            ${value[i]
              ? 'border-zinc-400 bg-zinc-800 text-white'
              : i === value.length
              ? 'border-zinc-500 bg-zinc-800/60 ring-1 ring-zinc-500'
              : 'border-zinc-700 bg-zinc-900 text-zinc-600'
            }
          `}
        >
          {value[i] ?? (i === value.length ? <span className="w-px h-5 bg-zinc-400 animate-pulse inline-block" /> : '')}
        </div>
      ))}
      <input
        type="text"
        inputMode="numeric"
        maxLength={6}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        disabled={disabled}
        className="sr-only"
        autoFocus
      />
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-semibold tracking-[0.15em] uppercase text-zinc-500 mb-3">
      {children}
    </p>
  )
}

export default function Profile({ user }: ProfileProps) {
  const [name, setName] = useState(user.name || '')
  const [saveStatus, setSaveStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [userType, setUserType] = useState<'buyer' | 'seller' | null>(null)
  const [editingName, setEditingName] = useState(false)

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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaveStatus('loading')
    try {
      const formData = new FormData(e.currentTarget)
      await updateUser(formData)
      setSaveStatus('success')
      setEditingName(false)
      setTimeout(() => setSaveStatus('idle'), 2500)
    } catch {
      setSaveStatus('error')
      setTimeout(() => setSaveStatus('idle'), 3000)
    }
  }

  function openSetupModal() {
    setOtpCode(''); setTwoFaError(''); setTotpURI(''); setBackupCodes([])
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

  async function handleVerifyOtp() {
    if (otpCode.length !== 6) { setTwoFaError('Enter the 6-digit code'); return }
    setTwoFaError('')
    startTransition(async () => {
      try {
        await verifyAndEnableTwoFactor(otpCode)
        setTwoFaEnabled(true)
        setModal('closed')
        setOtpCode(''); setTotpURI(''); setBackupCodes([])
      } catch (err: any) {
        setTwoFaError(err?.message ?? 'Invalid code — try again')
      }
    })
  }

  function openDisableModal() {
    setOtpCode(''); setTwoFaError('')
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

  return (
    <div className="min-h-svh bg-zinc-950 text-zinc-100 flex flex-col items-center py-16 px-4">
      {/* Subtle top grain overlay */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.03]"
        style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\'/%3E%3C/svg%3E")' }}
      />

      <div className="w-full max-w-[480px] flex flex-col gap-8 relative">

        {/* ── Page header ── */}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">Account</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage your profile and security settings</p>
        </div>

        {/* ── Identity card ── */}
        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 overflow-hidden">
          {/* Subtle gradient header strip */}
          <div className="h-1 w-full bg-gradient-to-r from-zinc-700 via-zinc-500 to-zinc-700 opacity-60" />

          <div className="p-6 flex items-center gap-5">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-zinc-700 ring-offset-2 ring-offset-zinc-900">
                {user.image
                  ? <img src={user.image} alt={name} className="w-full h-full object-cover" />
                  : (
                    <div className="w-full h-full bg-gradient-to-br from-zinc-700 to-zinc-800 flex items-center justify-center">
                      <span className="text-xl font-semibold text-zinc-300 tracking-tight">{initials}</span>
                    </div>
                  )
                }
              </div>
              {user.emailVerified && (
                <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-emerald-500 border-2 border-zinc-900 flex items-center justify-center">
                  <CheckCircle2 className="w-3 h-3 text-white" />
                </div>
              )}
            </div>

            {/* Identity info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-base font-semibold text-zinc-50 truncate">{name || 'Your Name'}</p>
                {userType === 'buyer' && (
                  <Badge className="text-[10px] h-5 px-2 bg-zinc-800 text-zinc-400 border border-zinc-700 hover:bg-zinc-800 gap-1 font-medium">
                    <ShoppingBag className="w-2.5 h-2.5" /> Buyer
                  </Badge>
                )}
                {userType === 'seller' && (
                  <Badge className="text-[10px] h-5 px-2 bg-amber-500/10 text-amber-400 border border-amber-500/30 hover:bg-amber-500/10 gap-1 font-medium">
                    <Store className="w-2.5 h-2.5" /> Seller
                  </Badge>
                )}
              </div>
              <p className="text-sm text-zinc-500 truncate mt-0.5">{user.email}</p>
              {user.createdAt && (
                <p className="text-xs text-zinc-600 mt-1">
                  Member since {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ── Personal information ── */}
        <div>
          <SectionLabel>Personal information</SectionLabel>
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 divide-y divide-zinc-800">

            {/* Name row */}
            <div className="px-5 py-4">
              {editingName ? (
                <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                  <input type="hidden" name="id" value={user.id} />
                  <Label className="text-xs text-zinc-500">Display name</Label>
                  <div className="flex gap-2">
                    <Input
                      name="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoFocus
                      required
                      disabled={saveStatus === 'loading'}
                      className="bg-zinc-800 border-zinc-700 text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-zinc-500 focus-visible:border-zinc-500 h-9 text-sm"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={saveStatus === 'loading' || !name.trim() || name.trim() === (user.name ?? '')}
                      className="bg-zinc-100 text-zinc-900 hover:bg-white h-9 px-4 text-sm font-medium shrink-0"
                    >
                      {saveStatus === 'loading' ? 'Saving…' : saveStatus === 'success' ? 'Saved ✓' : 'Save'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => { setEditingName(false); setName(user.name || '') }}
                      className="h-9 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 shrink-0"
                    >
                      Cancel
                    </Button>
                  </div>
                  {saveStatus === 'error' && (
                    <p className="text-xs text-red-400">Failed to save — try again</p>
                  )}
                </form>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-zinc-500 mb-0.5">Display name</p>
                    <p className="text-sm text-zinc-200 font-medium">{name || '—'}</p>
                  </div>
                  <button
                    onClick={() => setEditingName(true)}
                    className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-200 transition-colors px-2.5 py-1.5 rounded-lg hover:bg-zinc-800"
                  >
                    <Pencil className="w-3 h-3" /> Edit
                  </button>
                </div>
              )}
            </div>

            {/* Email row */}
            <div className="px-5 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-500 mb-0.5">Email address</p>
                <div className="flex items-center gap-2">
                  <p className="text-sm text-zinc-400">{user.email}</p>
                  {user.emailVerified && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2 py-0.5">
                      <CheckCircle2 className="w-2.5 h-2.5" /> Verified
                    </span>
                  )}
                </div>
              </div>
              <Mail className="w-4 h-4 text-zinc-700 shrink-0" />
            </div>
          </div>
        </div>

        {/* ── Security ── */}
        <div>
          <SectionLabel>Security</SectionLabel>
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800">
            <div className="px-5 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  twoFaEnabled
                    ? 'bg-emerald-500/10 border border-emerald-500/20'
                    : 'bg-zinc-800 border border-zinc-700'
                }`}>
                  {twoFaEnabled
                    ? <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    : <Shield className="w-4 h-4 text-zinc-500" />
                  }
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-200">Two-factor authentication</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {twoFaEnabled
                      ? 'Your account is secured with an authenticator app'
                      : 'Add TOTP authentication for extra security'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className={`text-[10px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-full border ${
                  twoFaEnabled
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                    : 'text-zinc-500 bg-zinc-800 border-zinc-700'
                }`}>
                  {twoFaEnabled ? 'On' : 'Off'}
                </span>
                <button
                  onClick={twoFaEnabled ? openDisableModal : openSetupModal}
                  className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-all ${
                    twoFaEnabled
                      ? 'text-zinc-400 border-zinc-700 hover:border-zinc-500 hover:text-zinc-200 hover:bg-zinc-800'
                      : 'text-zinc-900 bg-zinc-100 border-transparent hover:bg-white'
                  }`}
                >
                  {twoFaEnabled ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── Danger zone ── */}
        <div>
          <SectionLabel>Danger zone</SectionLabel>
          <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.03] overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4 text-red-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-200">Delete account</p>
                  <p className="text-xs text-zinc-500 mt-0.5">Permanently remove your account and all data</p>
                </div>
              </div>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button className="text-xs font-medium text-red-400 border border-red-500/30 bg-red-500/5 hover:bg-red-500/10 hover:border-red-500/50 px-3 py-1.5 rounded-lg transition-all shrink-0">
                    Delete
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                  <AlertDialogHeader>
                    <div className="flex items-center gap-3 mb-1">
                      <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                        <AlertTriangle className="w-5 h-5 text-red-400" />
                      </div>
                      <AlertDialogTitle className="text-zinc-50">Delete your account?</AlertDialogTitle>
                    </div>
                    <AlertDialogDescription className="text-zinc-400 text-sm leading-relaxed">
                      This permanently removes your account, orders, and all associated data. There is absolutely no way to recover it.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className="mt-2">
                    <AlertDialogCancel className="bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700 hover:text-zinc-100">
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-red-600 text-white hover:bg-red-500 border-0"
                      onClick={() => deleteAccount()}
                    >
                      Yes, delete everything
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════
          2FA SETUP MODAL
      ════════════════════════════════════════════════ */}
      <Dialog open={modal === 'setup'} onOpenChange={(o) => !o && setModal('closed')}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100 sm:max-w-md h-screen overflow-hidden">
          <div className="h-0.5 w-full  from-transparent via-emerald-500/60 to-transparent" />
          <div className="p-6">
            <DialogHeader className="mb-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <DialogTitle className="text-zinc-50 text-base">Set up authenticator</DialogTitle>
                  <DialogDescription className="text-zinc-500 text-xs mt-0.5">
                    Scan with Google Authenticator or Authy
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="flex flex-col items-center gap-5">
              {/* QR placeholder / QR code */}
              {isPending && !totpURI && (
                <div className="w-44 h-44 rounded-2xl border border-zinc-700 bg-zinc-800 animate-pulse" />
              )}
              {totpURI && (
                <div className="p-4 bg-white rounded-2xl shadow-lg shadow-black/40">
                  <QRCodeSVG value={totpURI} size={152} />
                </div>
              )}
              {twoFaError && !totpURI && (
                <p className="text-xs text-red-400 w-full text-center">{twoFaError}</p>
              )}

              {totpURI && (
                <>
                  <div className="w-full flex flex-col gap-2">
                    <p className="text-xs text-zinc-500 text-center">Enter the 6-digit code from your app</p>
                    {/* Clickable OTP boxes */}
                    <div
                      className="cursor-text"
                      onClick={() => (document.querySelector('.sr-only') as HTMLInputElement)?.focus()}
                    >
                      <OtpInput value={otpCode} onChange={setOtpCode} disabled={isPending} />
                    </div>
                  </div>

                  {/* Backup codes */}
                  {backupCodes.length > 0 && (
                    <div className="w-full rounded-xl border border-amber-500/20 bg-amber-500/[0.04] p-4">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-xs font-semibold text-amber-400">Save your backup codes</p>
                        <button
                          onClick={copyBackupCodes}
                          className="flex items-center gap-1 text-xs text-amber-500/70 hover:text-amber-400 transition-colors"
                        >
                          {copiedBackup ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {copiedBackup ? 'Copied' : 'Copy all'}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {backupCodes.map((code) => (
                          <code key={code} className="text-[11px] font-mono text-amber-300/80 bg-amber-500/5 rounded px-2 py-1">
                            {code}
                          </code>
                        ))}
                      </div>
                      <p className="text-[10px] text-amber-600 mt-3">Store these safely — they cannot be recovered.</p>
                    </div>
                  )}

                  {twoFaError && <p className="text-xs text-red-400 w-full text-center">{twoFaError}</p>}
                </>
              )}
            </div>

            <DialogFooter className="mt-6 flex gap-2">
              <Button
                variant="ghost"
                onClick={() => setModal('closed')}
                disabled={isPending}
                className="text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleVerifyOtp}
                disabled={isPending || otpCode.length !== 6 || !totpURI}
                className="bg-emerald-600 hover:bg-emerald-500 text-white border-0 flex-1"
              >
                {isPending ? 'Verifying…' : 'Confirm & Enable'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* ════════════════════════════════════════════════
          2FA DISABLE MODAL
      ════════════════════════════════════════════════ */}
      <Dialog open={modal === 'disable'} onOpenChange={(o) => !o && setModal('closed')}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100 sm:max-w-sm p-0 overflow-hidden">
          <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-red-500/60 to-transparent" />
          <div className="p-6">
            <DialogHeader className="mb-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                  <ShieldOff className="w-5 h-5 text-red-400" />
                </div>
                <div>
                  <DialogTitle className="text-zinc-50 text-base">Disable 2FA</DialogTitle>
                  <DialogDescription className="text-zinc-500 text-xs mt-0.5">
                    Confirm with your authenticator app
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="flex flex-col gap-4">
              <p className="text-xs text-zinc-500 text-center">Enter the current 6-digit code to confirm</p>
              <div
                className="cursor-text"
                onClick={() => (document.querySelector('.sr-only') as HTMLInputElement)?.focus()}
              >
                <OtpInput value={otpCode} onChange={setOtpCode} disabled={isPending} />
              </div>
              {twoFaError && <p className="text-xs text-red-400 text-center">{twoFaError}</p>}
            </div>

            <DialogFooter className="mt-6 flex gap-2">
              <Button
                variant="ghost"
                onClick={() => setModal('closed')}
                disabled={isPending}
                className="text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleDisable}
                disabled={isPending || otpCode.length !== 6}
                className="bg-red-600 hover:bg-red-500 text-white border-0 flex-1"
              >
                {isPending ? 'Disabling…' : 'Disable 2FA'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}