"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"
import { Navbar } from "@/components/shared/navbar"
import { TwoFactorSection } from "./two-factor-section"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import {
  User, Mail, ShieldCheck, ShieldOff, LogOut,
  Package, Store, Star, ArrowLeft, CheckCircle2,
  XCircle, ChevronRight, LayoutDashboard, Key,
  AlertTriangle,
} from "lucide-react"
import { DeleteAccountButton } from "./delete-account-button"

interface AccountPageClientProps {
  user: {
    id: string
    name: string
    email: string
    image: string | null
    emailVerified: boolean
    twoFactorEnabled: boolean
  }
  userType: "buyer" | "seller"
  orderCount: number
  supplierProfile: { storeName: string; rating: number; totalReviews: number } | null
}

export function AccountPageClient({ user, userType, orderCount, supplierProfile }: AccountPageClientProps) {
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    setSigningOut(true)
    await authClient.signOut()
    router.push("/signin")
  }

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="min-h-screen bg-background">
      <Navbar userName={user.name} userImage={user.image} userType={userType} />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">

        {/* Back link */}
        <Link
          href={userType === "seller" ? "/dashboard" : "/marketplace"}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          {userType === "seller" ? "Back to Dashboard" : "Back to Marketplace"}
        </Link>

        {/* ── Hero card ─────────────────────────────────────────────────────── */}
        <div className="relative rounded-2xl border border-border bg-card overflow-hidden">
          {/* Subtle gradient bar at top */}
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary/60 via-primary to-primary/40" />

          <div className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              {/* Avatar */}
              <div className="relative shrink-0">
                <div className="size-20 rounded-2xl overflow-hidden ring-2 ring-primary/20">
                  {user.image ? (
                    <img src={user.image} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-primary/10 flex items-center justify-center text-primary text-2xl font-bold tracking-tight">
                      {initials}
                    </div>
                  )}
                </div>
                {/* Online indicator */}
                <span className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full bg-primary border-2 border-card" />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-semibold tracking-tight truncate">{user.name}</h1>
                  <Badge
                    variant="secondary"
                    className="capitalize text-xs font-medium"
                  >
                    {userType === "seller" ? "Seller" : "Buyer"}
                  </Badge>
                  {user.twoFactorEnabled && (
                    <Badge className="gap-1 text-xs">
                      <ShieldCheck className="size-2.5" /> 2FA
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground text-sm mt-0.5">{user.email}</p>

                {/* Stats row */}
                <div className="flex items-center gap-4 mt-4 pt-4 border-t border-border/50">
                  {userType === "buyer" ? (
                    <Link href="/orders" className="group flex items-center gap-2 text-sm hover:text-primary transition-colors">
                      <div className="size-7 rounded-lg bg-muted group-hover:bg-primary/10 transition-colors flex items-center justify-center">
                        <Package className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                      <div>
                        <p className="font-semibold leading-none">{orderCount}</p>
                        <p className="text-xs text-muted-foreground leading-none mt-0.5">Orders</p>
                      </div>
                      <ChevronRight className="size-3 text-muted-foreground/50 group-hover:text-primary transition-colors ml-1" />
                    </Link>
                  ) : supplierProfile ? (
                    <>
                      <div className="flex items-center gap-2 text-sm">
                        <div className="size-7 rounded-lg bg-muted flex items-center justify-center">
                          <Store className="size-3.5 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-semibold leading-none truncate max-w-32">{supplierProfile.storeName}</p>
                          <p className="text-xs text-muted-foreground leading-none mt-0.5">Store</p>
                        </div>
                      </div>
                      {supplierProfile.totalReviews > 0 && (
                        <div className="flex items-center gap-2 text-sm">
                          <div className="size-7 rounded-lg bg-muted flex items-center justify-center">
                            <Star className="size-3.5 text-muted-foreground" />
                          </div>
                          <div>
                            <p className="font-semibold leading-none">{supplierProfile.rating.toFixed(1)}</p>
                            <p className="text-xs text-muted-foreground leading-none mt-0.5">{supplierProfile.totalReviews} reviews</p>
                          </div>
                        </div>
                      )}
                    </>
                  ) : null}
                </div>
              </div>

              {/* Quick actions */}
              <div className="flex flex-col gap-2 shrink-0">
                {userType === "seller" && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/dashboard" className="gap-1.5">
                      <LayoutDashboard className="size-3.5" /> Dashboard
                    </Link>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="gap-1.5 text-muted-foreground hover:text-foreground"
                >
                  <LogOut className="size-3.5" />
                  {signingOut ? "Signing out…" : "Sign out"}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* ── Account Security ───────────────────────────────────────────────── */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-6 py-4 border-b border-border flex items-center gap-2">
            <Key className="size-4 text-muted-foreground" />
            <h2 className="font-semibold text-sm">Account Security</h2>
          </div>

          <div className="divide-y divide-border">
            {/* Email verification */}
            <div className="px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`size-8 rounded-lg flex items-center justify-center ${user.emailVerified ? "bg-primary/10" : "bg-muted"}`}>
                  <Mail className={`size-4 ${user.emailVerified ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <div>
                  <p className="text-sm font-medium">Email address</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {user.emailVerified ? (
                  <span className="flex items-center gap-1.5 text-xs text-primary font-medium">
                    <CheckCircle2 className="size-3.5" /> Verified
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <XCircle className="size-3.5" /> Unverified
                  </span>
                )}
              </div>
            </div>

            {/* 2FA */}
            <div className="px-6 py-4">
              <TwoFactorSection isEnabled={user.twoFactorEnabled} />
            </div>
          </div>
        </div>

        {/* ── Linked Accounts ────────────────────────────────────────────────── */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-6 py-4 border-b border-border flex items-center gap-2">
            <User className="size-4 text-muted-foreground" />
            <h2 className="font-semibold text-sm">Sign-in Methods</h2>
          </div>
          <div className="divide-y divide-border">
            {/* Magic link */}
            <div className="px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-lg bg-muted flex items-center justify-center">
                  <Mail className="size-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">Magic Link</p>
                  <p className="text-xs text-muted-foreground">Passwordless email login</p>
                </div>
              </div>
              <Badge variant="outline" className="text-xs text-primary border-primary/30 bg-primary/5">Active</Badge>
            </div>
            {/* Google */}
            <div className="px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-lg bg-muted flex items-center justify-center">
                  <svg className="size-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium">Google</p>
                  <p className="text-xs text-muted-foreground">Sign in with your Google account</p>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs">Available</Badge>
            </div>
            {/* GitHub */}
            <div className="px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-lg bg-muted flex items-center justify-center">
                  <svg className="size-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium">GitHub</p>
                  <p className="text-xs text-muted-foreground">Sign in with your GitHub account</p>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs">Available</Badge>
            </div>
          </div>
        </div>

        {/* ── Danger Zone ────────────────────────────────────────────────────── */}
        <div className="rounded-2xl border border-destructive/20 bg-card overflow-hidden">
          <div className="px-6 py-4 border-b border-destructive/20 flex items-center gap-2">
            <AlertTriangle className="size-4 text-destructive" />
            <h2 className="font-semibold text-sm text-destructive">Danger Zone</h2>
          </div>
          <div className="px-6 py-5 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Delete account</p>
              <p className="text-xs text-muted-foreground mt-0.5 max-w-xs">
                Permanently remove your account and all associated data. This cannot be undone.
              </p>
            </div>
            <DeleteAccountButton />
          </div>
        </div>

      </div>
    </div>
  )
}
