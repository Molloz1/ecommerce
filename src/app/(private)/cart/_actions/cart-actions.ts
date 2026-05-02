"use server"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import { cart, cartItem } from "@/dbs/schema/cart"
import { buyer } from "@/dbs/schema/buyers"
import { product } from "@/dbs/schema/products"
import { eq, and } from "drizzle-orm"

async function getOrCreateCart(buyerId: string) {
  const [existingCart] = await db
    .select()
    .from(cart)
    .where(eq(cart.buyerId, buyerId))
    .limit(1)

  if (existingCart) return existingCart

  const [newCart] = await db
    .insert(cart)
    .values({ buyerId })
    .returning()

  return newCart
}

async function getBuyerId(userId: string) {
  const [buyerRecord] = await db
    .select()
    .from(buyer)
    .where(eq(buyer.userId, userId))
    .limit(1)

  if (!buyerRecord) {
    const [newBuyer] = await db
      .insert(buyer)
      .values({ userId })
      .returning()
    return newBuyer.id
  }

  return buyerRecord.id
}

export async function addToCart(productId: string, quantity: number = 1) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  const buyerId = await getBuyerId(session.user.id)
  const userCart = await getOrCreateCart(buyerId)

  // Get product price
  const [productData] = await db
    .select({ price: product.price, stock: product.stock })
    .from(product)
    .where(eq(product.id, productId))
    .limit(1)

  if (!productData) throw new Error("Product not found")
  if (productData.stock < quantity) throw new Error("Insufficient stock")

  // Upsert cart item
  const [existingItem] = await db
    .select()
    .from(cartItem)
    .where(and(eq(cartItem.cartId, userCart.id), eq(cartItem.productId, productId)))
    .limit(1)

  if (existingItem) {
    await db
      .update(cartItem)
      .set({ quantity: existingItem.quantity + quantity })
      .where(eq(cartItem.id, existingItem.id))
  } else {
    await db.insert(cartItem).values({
      cartId: userCart.id,
      productId,
      quantity,
      unitPrice: productData.price,
    })
  }

  revalidatePath("/cart")
}

export async function updateCartItemQuantity(itemId: string, quantity: number) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  if (quantity <= 0) {
    await db.delete(cartItem).where(eq(cartItem.id, itemId))
  } else {
    await db
      .update(cartItem)
      .set({ quantity })
      .where(eq(cartItem.id, itemId))
  }

  revalidatePath("/cart")
}

export async function removeCartItem(itemId: string) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  await db.delete(cartItem).where(eq(cartItem.id, itemId))
  revalidatePath("/cart")
}

export async function clearCart(cartId: string) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  await db.delete(cartItem).where(eq(cartItem.cartId, cartId))
  revalidatePath("/cart")
}