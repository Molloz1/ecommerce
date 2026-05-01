'use server'

import { db } from '@/db'
import { user } from '@/dbs/schema'
import { onboardingTable } from '@/dbs/schema/onboardingTable'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

// ─── Profile ──────────────────────────────────────────────────────────────────

export async function updateUser(formData: FormData) {
  const id = formData.get('id') as string
  const name = formData.get('name') as string

  if (!id) throw new Error('User ID is required')
  if (!name?.trim()) throw new Error('Name cannot be empty')
  if (name.trim().length > 100) throw new Error('Name too long')

  await db
    .update(user)
    .set({ name: name.trim(), updatedAt: new Date() })
    .where(eq(user.id, id))

  revalidatePath('/profile')
}

// ─── User type from onboarding ────────────────────────────────────────────────

export async function getUserType(userId: string): Promise<'buyer' | 'seller' | null> {
  if (!userId) return null

  const rows = await db
    .select({ userType: onboardingTable.userType })
    .from(onboardingTable)
    .where(eq(onboardingTable.userId, userId))
    .limit(1)

  const value = rows[0]?.userType
  if (value === 'buyer' || value === 'seller') return value
  return null
}

// ─── 2FA ──────────────────────────────────────────────────────────────────────


export async function initTwoFactor(): Promise<{
  totpURI: string
  backupCodes: string[]
}> {
  const response = await auth.api.enableTwoFactor({
    headers: await headers(),
    body: {},
  })

  if (!response?.totpURI) {
    throw new Error('Could not generate 2FA — make sure allowPasswordless: true is set in your auth config')
  }

  return {
    totpURI: response.totpURI,
    backupCodes: response.backupCodes ?? [],
  }
}

/**
 * Step 2 — user scanned the QR and enters their first code.
 * BetterAuth marks twoFactorEnabled = true only after this succeeds.
 */
export async function verifyAndEnableTwoFactor(code: string): Promise<void> {
  if (code.length !== 6) throw new Error('Code must be 6 digits')

  await auth.api.verifyTOTP({
    headers: await headers(),
    body: { code },
  })

  revalidatePath('/profile')
}

/**
 * Disable 2FA.
 * With allowPasswordless: true, BetterAuth accepts { code } (a live TOTP code)
 * instead of a password — so stolen sessions still can't silently remove 2FA.
 */
export async function disableTwoFactor(code: string): Promise<void> {
  if (!code || code.length !== 6) throw new Error('Valid 6-digit code required')

  await auth.api.disableTwoFactor({
    headers: await headers(),
    body: {},
  })

  revalidatePath('/profile')
}

// ─── Account deletion ─────────────────────────────────────────────────────────

export async function deleteAccount(): Promise<void> {
  await auth.api.deleteUser()

  redirect('/')
}