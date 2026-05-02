"use server"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import { supplier } from "@/dbs/schema/suppliers"
import { product } from "@/dbs/schema/products"
import { eq, and } from "drizzle-orm"
import type { ProductCategory } from "@/types/onboarding"

interface ProductFormData {
  name: string
  description?: string
  price: string
  compareAtPrice?: string
  stock: number
  sku?: string
  category?: ProductCategory
  tags?: string[]
  images?: string[]
  thumbnailUrl?: string
  weight?: number
  isActive?: boolean
  isFeatured?: boolean
}

async function getSupplier(userId: string) {
  const [record] = await db
    .select()
    .from(supplier)
    .where(eq(supplier.userId, userId))
    .limit(1)
  return record
}

export async function createProduct(data: ProductFormData) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  const supplierRecord = await getSupplier(session.user.id)
  if (!supplierRecord) throw new Error("Supplier account not found")

  const [newProduct] = await db
    .insert(product)
    .values({
      supplierId: supplierRecord.id,
      name: data.name,
      description: data.description || null,
      price: data.price,
      compareAtPrice: data.compareAtPrice || null,
      stock: data.stock,
      sku: data.sku || null,
      category: data.category || null,
      tags: data.tags || null,
      images: data.images || null,
      thumbnailUrl: data.thumbnailUrl || null,
      weight: data.weight || null,
      isActive: data.isActive ?? true,
      isFeatured: data.isFeatured ?? false,
    })
    .returning()

  revalidatePath("/supplier/products")
  revalidatePath("/products")
  redirect(`/supplier/products/${newProduct.id}`)
}

export async function updateProduct(productId: string, data: Partial<ProductFormData>) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  const supplierRecord = await getSupplier(session.user.id)
  if (!supplierRecord) throw new Error("Supplier account not found")

  await db
    .update(product)
    .set({
      ...data,
      compareAtPrice: data.compareAtPrice || null,
      updatedAt: new Date(),
    })
    .where(and(eq(product.id, productId), eq(product.supplierId, supplierRecord.id)))

  revalidatePath(`/supplier/products/${productId}`)
  revalidatePath("/supplier/products")
  revalidatePath("/products")
}

export async function toggleProductActive(productId: string, isActive: boolean) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  const supplierRecord = await getSupplier(session.user.id)
  if (!supplierRecord) throw new Error("Supplier account not found")

  await db
    .update(product)
    .set({ isActive, updatedAt: new Date() })
    .where(and(eq(product.id, productId), eq(product.supplierId, supplierRecord.id)))

  revalidatePath("/supplier/products")
  revalidatePath("/products")
}

export async function deleteProduct(productId: string) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  const supplierRecord = await getSupplier(session.user.id)
  if (!supplierRecord) throw new Error("Supplier account not found")

  await db
    .delete(product)
    .where(and(eq(product.id, productId), eq(product.supplierId, supplierRecord.id)))

  revalidatePath("/supplier/products")
  revalidatePath("/products")
  redirect("/supplier/products")
}