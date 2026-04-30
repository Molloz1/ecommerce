'use server'

import { db } from '@/db'
import { user } from '@/dbs/schema'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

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

export async function enableTwoFactor(userId: string) {
  if (!userId) throw new Error('User ID is required')

  await db
    .update(user)
    .set({ twoFactorEnabled: true, updatedAt: new Date() })
    .where(eq(user.id, userId))

  revalidatePath('/profile')
}

export async function disableTwoFactor(userId: string) {
  if (!userId) throw new Error('User ID is required')

  await db
    .update(user)
    .set({ twoFactorEnabled: false, updatedAt: new Date() })
    .where(eq(user.id, userId))

  revalidatePath('/profile')
}