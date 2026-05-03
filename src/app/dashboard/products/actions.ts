"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { product, supplier } from "@/dbs/schema";
import { eq, and } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

function isDuplicateKey(err: unknown, constraint?: string): boolean {
  if (typeof err !== "object" || err === null) return false;
  const e = err as Record<string, unknown>;
  if (e.code !== "23505") return false;
  if (constraint) return e.constraint === constraint;
  return true;
}

export async function createProduct(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  const [supplierProfile] = await db
    .select({ id: supplier.id })
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1);

  if (!supplierProfile) throw new Error("No supplier profile found");

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const price = formData.get("price") as string;
  const compareAtPrice = formData.get("compareAtPrice") as string;
  const stock = parseInt(formData.get("stock") as string) || 0;
  const category = formData.get("category") as string;
  const sku = formData.get("sku") as string;
  const tagsRaw = formData.get("tags") as string;
  const thumbnailUrl = formData.get("thumbnailUrl") as string;
  const isActive = formData.get("isActive") === "true";
  const isFeatured = formData.get("isFeatured") === "true";

  const tags = tagsRaw ? tagsRaw.split(",").map((t) => t.trim()).filter(Boolean) : [];

  try {
    await db.insert(product).values({
      supplierId: supplierProfile.id,
      name,
      description: description || null,
      price,
      compareAtPrice: compareAtPrice || null,
      stock,
      category: category as any || null,
      sku: sku || null,
      tags: tags.length > 0 ? tags : null,
      thumbnailUrl: thumbnailUrl || null,
      isActive,
      isFeatured,
    });
  } catch (err) {
    if (isDuplicateKey(err, "products_sku_unique")) {
      throw new Error(`SKU "${sku}" is already in use. Please choose a different SKU.`);
    }
    throw err;
  }

  revalidatePath("/dashboard/products");
  revalidatePath("/marketplace");
  redirect("/dashboard/products");
}

export async function updateProduct(productId: string, formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  const [supplierProfile] = await db
    .select({ id: supplier.id })
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1);

  if (!supplierProfile) throw new Error("No supplier profile found");

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const price = formData.get("price") as string;
  const compareAtPrice = formData.get("compareAtPrice") as string;
  const stock = parseInt(formData.get("stock") as string) || 0;
  const category = formData.get("category") as string;
  const sku = formData.get("sku") as string;
  const tagsRaw = formData.get("tags") as string;
  const thumbnailUrl = formData.get("thumbnailUrl") as string;
  const isActive = formData.get("isActive") === "true";
  const isFeatured = formData.get("isFeatured") === "true";

  const tags = tagsRaw ? tagsRaw.split(",").map((t) => t.trim()).filter(Boolean) : [];

  try {
    await db
      .update(product)
      .set({
        name,
        description: description || null,
        price,
        compareAtPrice: compareAtPrice || null,
        stock,
        category: category as any || null,
        sku: sku || null,
        tags: tags.length > 0 ? tags : null,
        thumbnailUrl: thumbnailUrl || null,
        isActive,
        isFeatured,
      })
      .where(and(eq(product.id, productId), eq(product.supplierId, supplierProfile.id)));
  } catch (err) {
    if (isDuplicateKey(err, "products_sku_unique")) {
      throw new Error(`SKU "${sku}" is already in use. Please choose a different SKU.`);
    }
    throw err;
  }

  revalidatePath("/dashboard/products");
  revalidatePath(`/marketplace/${productId}`);
  redirect("/dashboard/products");
}

export async function deleteProduct(productId: string) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  const [supplierProfile] = await db
    .select({ id: supplier.id })
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1);

  if (!supplierProfile) throw new Error("No supplier profile found");

  await db
    .delete(product)
    .where(and(eq(product.id, productId), eq(product.supplierId, supplierProfile.id)));

  revalidatePath("/dashboard/products");
  revalidatePath("/marketplace");
}