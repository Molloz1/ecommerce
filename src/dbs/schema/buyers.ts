import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { user } from "./auth-schema"
import { timestamps } from "./helpers"
import { order } from "./orders"
import { cart } from "./cart"
import { review } from "./reviews"

// ─── buyer ────────────────────────────────────────────────────────────────────
// Extended profile for users who purchase products.
// Created automatically when a user completes onboarding as a buyer.
// Linked 1-to-1 with the auth `user` table.
export const buyer = p.pgTable("buyers", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  userId: p.text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),

  // Stored as structured JSON to match the address shape used in orders.
  // Shape: { line1, line2?, city, country, postalCode? }
  shippingAddress: p.jsonb("shipping_address"), // ← was text, now jsonb (consistent with orders)
  billingAddress: p.jsonb("billing_address"),   // ← was text, now jsonb

  // Stripe customer ID for saved payment methods and faster checkout.
  stripeCustomerId: p.text("stripe_customer_id").unique(),

  // Currency selected during onboarding (e.g. "UGX", "USD")
  preferredCurrency: p.varchar("preferred_currency", { length: 10 }).default("USD"),

  ...timestamps,
})

// ─── Relations ────────────────────────────────────────────────────────────────

export const buyerRelations = relations(buyer, ({ one, many }) => ({
  user: one(user, {
    fields: [buyer.userId],
    references: [user.id],
  }),
  orders: many(order),
  cart: many(cart),
  reviews: many(review),
}))
