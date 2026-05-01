import * as p from "drizzle-orm/pg-core"

export const timestamps = {
  updatedAt: p.timestamp("updated_at"),
  createdAt: p.timestamp("created_at").defaultNow().notNull(),
}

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

export const onboardingStep = p.pgEnum("onboarding_step", [
  "profile",
  "address",
  "verification",
  "payment_setup",
  "store_setup",
  "completed",
])