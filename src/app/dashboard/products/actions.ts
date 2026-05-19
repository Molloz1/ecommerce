"use server"

import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { db } from "@/db"
import { product, supplier } from "@/dbs/schema"
import { eq, and } from "drizzle-orm"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { indexProductInQdrant, removeProductFromQdrant } from "@/lib/index-product"
import { meetsStripeMinimumForPrice, productPriceTooLowError } from "@/lib/currency"

function assertValidPrice(price: string, currency: string) {
  const n = parseFloat(price)
  if (!price || Number.isNaN(n) || n <= 0) {
    throw new Error("Enter a valid price greater than zero")
  }
  if (!meetsStripeMinimumForPrice(n, currency)) {
    throw new Error(productPriceTooLowError(currency))
  }
}

function parseImages(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.startsWith("http"))
}

export async function createProduct(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null)
  if (!session) redirect("/signin")

  const [supplierProfile] = await db
    .select({ id: supplier.id, currency: supplier.currency })
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1)

  if (!supplierProfile) throw new Error("No supplier profile found")

  const currency = supplierProfile.currency ?? "USD"
  const price = formData.get("price") as string
  assertValidPrice(price, currency)

  const images = parseImages(formData.get("images") as string ?? "")
  const tagsRaw = formData.get("tags") as string
  const tags = tagsRaw ? tagsRaw.split(",").map((t) => t.trim()).filter(Boolean) : []

  const [created] = await db.insert(product).values({
    supplierId: supplierProfile.id,
    name: formData.get("name") as string,
    description: (formData.get("description") as string) || null,
    price,
    compareAtPrice: (formData.get("compareAtPrice") as string) || null,
    stock: parseInt(formData.get("stock") as string) || 0,
    category: (formData.get("category") as string) as any || null,
    sku: (formData.get("sku") as string) || null,
    tags: tags.length > 0 ? tags : null,
    thumbnailUrl: (formData.get("thumbnailUrl") as string) || null,
    images: images.length > 0 ? images : null,
    isActive: formData.get("isActive") === "true",
    isFeatured: formData.get("isFeatured") === "true",
  }).returning()

  if (created?.isActive) {
    try {
      await indexProductInQdrant(created)
    } catch (err) {
      console.error("[qdrant] index on create failed:", err)
    }
  }

  revalidatePath("/dashboard/products")
  revalidatePath("/marketplace")
  redirect("/dashboard/products")
}

export async function updateProduct(productId: string, formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null)
  if (!session) redirect("/signin")

  const [supplierProfile] = await db
    .select({ id: supplier.id, currency: supplier.currency })
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1)

  if (!supplierProfile) throw new Error("No supplier profile found")

  const currency = supplierProfile.currency ?? "USD"
  const price = formData.get("price") as string
  assertValidPrice(price, currency)

  const images = parseImages(formData.get("images") as string ?? "")
  const tagsRaw = formData.get("tags") as string
  const tags = tagsRaw ? tagsRaw.split(",").map((t) => t.trim()).filter(Boolean) : []

  const [updated] = await db
    .update(product)
    .set({
      name: formData.get("name") as string,
      description: (formData.get("description") as string) || null,
      price,
      compareAtPrice: (formData.get("compareAtPrice") as string) || null,
      stock: parseInt(formData.get("stock") as string) || 0,
      category: (formData.get("category") as string) as any || null,
      sku: (formData.get("sku") as string) || null,
      tags: tags.length > 0 ? tags : null,
      thumbnailUrl: (formData.get("thumbnailUrl") as string) || null,
      images: images.length > 0 ? images : null,
      isActive: formData.get("isActive") === "true",
      isFeatured: formData.get("isFeatured") === "true",
    })
    .where(and(eq(product.id, productId), eq(product.supplierId, supplierProfile.id)))
    .returning()

  if (updated) {
    try {
      if (updated.isActive) {
        await indexProductInQdrant(updated)
      } else {
        await removeProductFromQdrant(updated.id)
      }
    } catch (err) {
      console.error("[qdrant] index on update failed:", err)
    }
  }

  revalidatePath("/dashboard/products")
  revalidatePath(`/marketplace/${productId}`)
  redirect("/dashboard/products")
}

export async function deleteProduct(productId: string) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null)
  if (!session) redirect("/signin")

  const [supplierProfile] = await db
    .select({ id: supplier.id })
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1)

  if (!supplierProfile) throw new Error("No supplier profile found")

  await db
    .delete(product)
    .where(and(eq(product.id, productId), eq(product.supplierId, supplierProfile.id)))

  try {
    await removeProductFromQdrant(productId)
  } catch (err) {
    console.error("[qdrant] delete index failed:", err)
  }

  revalidatePath("/dashboard/products")
  revalidatePath("/marketplace")
}
