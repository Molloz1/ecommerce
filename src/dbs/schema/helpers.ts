import * as p from "drizzle-orm/pg-core"

// ─── Timestamps ───────────────────────────────────────────────────────────────
// Spread into any table that needs created_at / updated_at.
// updatedAt uses $onUpdate so it refreshes automatically on every UPDATE.
export const timestamps = {
  createdAt: p.timestamp("created_at").defaultNow().notNull(),
  updatedAt: p.timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
}

// ─── Enums ────────────────────────────────────────────────────────────────────

export const userType = p.pgEnum("user_type", ["buyer", "seller"])

export const orderStatus = p.pgEnum("order_status", [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
])

export const paymentStatus = p.pgEnum("payment_status", [
  "pending",
  "processing",
  "succeeded",
  "failed",
  "cancelled",
  "refunded",
  "partially_refunded",
])

export const paymentMethod = p.pgEnum("payment_method", [
  "stripe",
  "card",
  "bank_transfer",
  "wallet",
])

export const productCategory = p.pgEnum("product_category", [
  "electronics",
  "clothing",
  "food",
  "home",
  "beauty",
  "sports",
  "books",
  "toys",
  "automotive",
  "other",
])

// Tracks which step of onboarding the user is on.
// "completed" means the whole flow is done.
export const onboardingStep = p.pgEnum("onboarding_step", [
  "profile",
  "store_setup",
  "location",
  "completed",
])
