"use server"

import { db } from "@/db"
import { orderItem, product, supplier } from "@/dbs/schema"
import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { syncOrderStatusFromItems } from "@/lib/order-fulfillment"

const ALLOWED = new Set([
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
])

export async function updateOrderItemStatus(orderItemId: string, status: string) {
  if (!ALLOWED.has(status)) {
    throw new Error("Invalid status")
  }

  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null)

  if (!session?.user) {
    throw new Error("Unauthorized")
  }

  const [row] = await db
    .select({ supplierUserId: supplier.userId })
    .from(orderItem)
    .innerJoin(product, eq(orderItem.productId, product.id))
    .innerJoin(supplier, eq(product.supplierId, supplier.id))
    .where(eq(orderItem.id, orderItemId))
    .limit(1)

  if (!row || row.supplierUserId !== session.user.id) {
    throw new Error("Forbidden")
  }

  const [updated] = await db
    .update(orderItem)
    .set({
      status: status as typeof orderItem.$inferInsert.status,
      ...(status === "shipped" ? { shippedAt: new Date() } : {}),
      ...(status === "delivered" ? { deliveredAt: new Date() } : {}),
    })
    .where(eq(orderItem.id, orderItemId))
    .returning({ orderId: orderItem.orderId })

  if (updated?.orderId) {
    await syncOrderStatusFromItems(updated.orderId)
  }

  revalidatePath("/dashboard/orders")
  revalidatePath("/orders")

  if (updated?.orderId) {
    revalidatePath(`/orders/${updated.orderId}`)
  }
}
