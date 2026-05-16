"use server"

import { db } from "@/db"
import { orderItem } from "@/dbs/schema"
import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"

export async function updateOrderItemStatus(orderItemId: string, status: string) {
  // Update and return the orderId so we can revalidate the specific order page
  const [updated] = await db
    .update(orderItem)
    .set({
      status: status as any,
      ...(status === "shipped"   ? { shippedAt: new Date() }   : {}),
      ...(status === "delivered" ? { deliveredAt: new Date() } : {}),
    })
    .where(eq(orderItem.id, orderItemId))
    .returning({ orderId: orderItem.orderId })

  // ── Revalidate seller dashboard ────────────────────────────────────────────
  revalidatePath("/dashboard/orders")

  // ── Revalidate buyer-facing pages ─────────────────────────────────────────
  // Without these, the buyer's order list and detail page keep showing the
  // old status until they manually hard-refresh their browser.
  revalidatePath("/orders")

  if (updated?.orderId) {
    // Revalidate the exact order detail page the buyer is viewing
    revalidatePath(`/orders/${updated.orderId}`)
  }
}
