'use client'

import { useState } from 'react'
import { updateUser, enableTwoFactor, disableTwoFactor } from './action'
import { Button } from '@/components/ui/button'
import { Shield, Trash2, User, Mail, CheckCircle2 } from 'lucide-react'

interface ProfileProps {
  user: {
    id: string
    name?: string
    email?: string
    image?: string | null
    emailVerified?: Date | null
    createdAt?: Date
    updatedAt?: Date
    twoFactorEnabled?: boolean
  }
}

export default function Profile({ user }: ProfileProps) {
  const [name, setName] = useState(user.name || '')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [twoFaEnabled, setTwoFaEnabled] = useState(user.twoFactorEnabled ?? false)
  const [twoFaStatus, setTwoFaStatus] = useState<'idle' | 'loading' | 'success'>('idle')

  const initials = name
    ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : user.email?.[0]?.toUpperCase() ?? '?'

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus('loading')
    try {
      const formData = new FormData(e.currentTarget)
      await updateUser(formData)
      setStatus('success')
      setTimeout(() => setStatus('idle'), 2500)
    } catch {
      setStatus('error')
      setTimeout(() => setStatus('idle'), 3000)
    }
  }

  async function handleToggle2FA() {
    setTwoFaStatus('loading')
    try {
      if (twoFaEnabled) {
        await disableTwoFactor(user.id)
      } else {
        await enableTwoFactor(user.id)
      }
      setTwoFaEnabled((prev) => !prev)
      setTwoFaStatus('success')
      setTimeout(() => setTwoFaStatus('idle'), 2000)
    } catch {
      setTwoFaStatus('idle')
    }
  }

  const submitLabel =
    status === 'loading' ? 'Saving…' :
    status === 'success' ? 'Saved' :
    status === 'error'   ? 'Failed — try again' :
    'Save changes'

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-background p-6 md:p-10">
      <div className="w-full max-w-lg flex flex-col gap-5">

        {/* Avatar + identity */}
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
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight truncate">{name || 'Your Name'}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            {user.createdAt && (
              <p className="text-xs text-muted-foreground/60 mt-0.5">
                Joined {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            )}
          </div>
        </div>

        {/* Personal info */}
        <div className="rounded-xl border border-border bg-background p-4 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold tracking-tight">Personal information</h2>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <input type="hidden" name="id" value={user.id} />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="name" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Display name
              </label>
              <input
                id="name"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                disabled={status === 'loading'}
                required
                className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm outline-none transition-all placeholder:text-muted-foreground/50 focus:border-foreground disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Email address
              </label>
              <div className="relative">
                <input
                  id="email"
                  value={user.email ?? ''}
                  disabled
                  className="w-full rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground cursor-not-allowed"
                />
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground/40" />
              </div>
              <p className="text-xs text-muted-foreground/60">Email cannot be changed here</p>
            </div>

            <Button
              type="submit"
              className="w-full mt-1"
              disabled={status === 'loading' || name.trim() === (user.name ?? '')}
              variant={status === 'error' ? 'destructive' : 'default'}
            >
              {submitLabel}
            </Button>
          </form>
        </div>

        {/* 2FA */}
        <div
          className={`rounded-xl border p-4 transition-all ${
            twoFaEnabled
              ? 'border-foreground bg-muted/40'
              : 'border-border hover:border-foreground/30 hover:bg-muted/20'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1 flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-muted-foreground shrink-0" />
                <h2 className="text-sm font-semibold tracking-tight">Two-factor authentication</h2>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {twoFaEnabled
                  ? 'Your account has an extra verification step on sign-in.'
                  : "Add an extra layer of security to your account."}
              </p>
              <span className={`mt-1 inline-flex w-fit items-center rounded-md px-2 py-0.5 text-xs font-medium ${
                twoFaEnabled
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                  : 'bg-muted text-muted-foreground'
              }`}>
                {twoFaEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>

            {/* Toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={twoFaEnabled}
              onClick={handleToggle2FA}
              disabled={twoFaStatus === 'loading'}
              className={`relative mt-0.5 shrink-0 h-6 w-11 rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                twoFaEnabled ? 'bg-foreground' : 'bg-input'
              }`}
            >
              <span className={`pointer-events-none block h-4 w-4 rounded-full bg-background shadow-sm ring-0 transition-transform ${
                twoFaEnabled ? 'translate-x-5' : 'translate-x-0.5'
              }`} />
            </button>
          </div>

          {twoFaStatus === 'loading' && (
            <p className="text-xs text-muted-foreground mt-3">Updating…</p>
          )}
          {twoFaStatus === 'success' && (
            <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-3">
              {twoFaEnabled ? '2FA enabled successfully.' : '2FA has been disabled.'}
            </p>
          )}
        </div>

        {/* Danger zone */}
        <div className="rounded-xl border border-destructive/30 p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-destructive" />
            <h2 className="text-sm font-semibold tracking-tight text-destructive">Danger zone</h2>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Permanently delete your account and all associated data. This action cannot be undone.
          </p>
          <Button variant="destructive" size="sm" className="w-fit">
            Delete account
          </Button>
        </div>

      </div>
    </div>
  )
}