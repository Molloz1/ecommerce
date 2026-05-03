"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { cart, cartItem, buyer, product } from "@/dbs/schema";
import { eq, and } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

async function getOrCreateCart(buyerId: string) {
  const [existing] = await db
    .select()
    .from(cart)
    .where(eq(cart.buyerId, buyerId))
    .limit(1);

  if (existing) return existing;

  const [newCart] = await db
    .insert(cart)
    .values({ buyerId })
    .returning();

  return newCart;
}

export async function addToCart(productId: string) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  // Get or create buyer profile
  let [buyerProfile] = await db
    .select()
    .from(buyer)
    .where(eq(buyer.userId, session.user.id))
    .limit(1);

  if (!buyerProfile) {
    const [newBuyer] = await db
      .insert(buyer)
      .values({ userId: session.user.id })
      .returning();
    buyerProfile = newBuyer;
  }

  const cartRecord = await getOrCreateCart(buyerProfile.id);

  // Get product price
  const [productData] = await db
    .select({ price: product.price, stock: product.stock })
    .from(product)
    .where(eq(product.id, productId))
    .limit(1);

  if (!productData || productData.stock === 0) {
    throw new Error("Product not available");
  }

  // Check if already in cart
  const [existingItem] = await db
    .select()
    .from(cartItem)
    .where(and(eq(cartItem.cartId, cartRecord.id), eq(cartItem.productId, productId)))
    .limit(1);

  if (existingItem) {
    await db
      .update(cartItem)
      .set({ quantity: existingItem.quantity + 1 })
      .where(eq(cartItem.id, existingItem.id));
  } else {
    await db.insert(cartItem).values({
      cartId: cartRecord.id,
      productId,
      quantity: 1,
      unitPrice: productData.price,
    });
  }

  revalidatePath("/cart");
  revalidatePath("/marketplace");
}

export async function removeFromCart(cartItemId: string) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  await db.delete(cartItem).where(eq(cartItem.id, cartItemId));
  revalidatePath("/cart");
}

export async function updateCartItemQuantity(cartItemId: string, quantity: number) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  if (quantity <= 0) {
    await db.delete(cartItem).where(eq(cartItem.id, cartItemId));
  } else {
    await db.update(cartItem).set({ quantity }).where(eq(cartItem.id, cartItemId));
  }

  revalidatePath("/cart");
}

export async function clearCart(cartId: string) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  await db.delete(cartItem).where(eq(cartItem.cartId, cartId));
  revalidatePath("/cart");
}
