import { db } from "@/db"
import { order, orderItem } from "@/dbs/schema"
import { eq } from "drizzle-orm"

const RANK: Record<string, number> = {
  pending: 0,
  confirmed: 1,
  processing: 2,
  shipped: 3,
  delivered: 4,
  cancelled: -2,
  refunded: -2,
}

/** Derive order-level status from line items (for buyer display). */
export function rollupOrderStatus(
  itemStatuses: (string | null | undefined)[],
  fallback: string
): string {
  const active = itemStatuses.filter(
    (s) => s && s !== "cancelled" && s !== "refunded"
  ) as string[]

  if (active.length === 0) return fallback

  if (active.every((s) => s === "delivered")) return "delivered"
  if (active.some((s) => s === "delivered")) return "delivered"
  if (active.some((s) => s === "shipped")) return "shipped"
  if (active.some((s) => s === "processing")) return "processing"

  return active.reduce(
    (best, s) => (RANK[s] ?? 0) > (RANK[best] ?? 0) ? s : best,
    active[0]
  )
}

/** Persist rolled-up status on the order row. */
export async function syncOrderStatusFromItems(orderId: string) {
  const items = await db
    .select({ status: orderItem.status })
    .from(orderItem)
    .where(eq(orderItem.orderId, orderId))

  const [current] = await db
    .select({ status: order.status })
    .from(order)
    .where(eq(order.id, orderId))
    .limit(1)

  if (!current) return

  const next = rollupOrderStatus(
    items.map((i) => i.status),
    current.status
  )

  if (next !== current.status) {
    await db.update(order).set({ status: next as typeof order.$inferInsert.status }).where(eq(order.id, orderId))
  }
}

export function formatShippingAddress(
  address: unknown
): string | null {
  if (!address || typeof address !== "object") return null
  const a = address as Record<string, string | undefined>
  return [
    a.line1,
    a.line2,
    [a.city, a.postalCode].filter(Boolean).join(" "),
    a.country,
  ]
    .filter(Boolean)
    .join("\n")
}
