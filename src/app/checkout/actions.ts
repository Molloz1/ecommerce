"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { order, orderItem, cartItem, product } from "@/dbs/schema";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

interface PlaceOrderInput {
  buyerId: string;
  cartId: string;
  items: {
    id: string;
    productId: string;
    quantity: number;
    unitPrice: string | null;
    price: string | null;
  }[];
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    country: string;
    postalCode?: string;
  };
  notes?: string;
}

export async function placeOrder(input: PlaceOrderInput) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  // Create order
  const [newOrder] = await db
    .insert(order)
    .values({
      buyerId: input.buyerId,
      status: "pending",
      subtotal: input.subtotal.toFixed(2),
      shippingCost: input.shipping.toFixed(2),
      taxAmount: input.tax.toFixed(2),
      totalAmount: input.total.toFixed(2),
      shippingAddress: input.shippingAddress,
      notes: input.notes || null,
      currency: "USD",
    })
    .returning({ id: order.id });

  // Get product snapshots
  const productIds = input.items.map((i) => i.productId);
  const products = await db
    .select({ id: product.id, name: product.name, supplierId: product.supplierId })
    .from(product)
    .where(eq(product.id, productIds[0])); // simplified

  // Create order items
  for (const item of input.items) {
    const unitPrice = parseFloat(item.unitPrice ?? item.price ?? "0");
    const totalPrice = unitPrice * item.quantity;

    await db.insert(orderItem).values({
      orderId: newOrder.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: unitPrice.toFixed(2),
      totalPrice: totalPrice.toFixed(2),
      status: "pending",
    });

    // Decrement stock
    const currentProduct = await db
      .select({ stock: product.stock })
      .from(product)
      .where(eq(product.id, item.productId))
      .limit(1);

    if (currentProduct[0]) {
      await db
        .update(product)
        .set({ stock: Math.max(0, currentProduct[0].stock - item.quantity) })
        .where(eq(product.id, item.productId));
    }
  }

  // Clear the cart
  await db.delete(cartItem).where(eq(cartItem.cartId, input.cartId));

  revalidatePath("/cart");
  revalidatePath("/orders");
  revalidatePath("/marketplace");

  redirect(`/orders/${newOrder.id}`);
}
