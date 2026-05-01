import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { user } from "./auth-schema"
import { timestamps, userType } from "./helpers"
import { order } from "./orders"
import { cart } from "./cart"
import { review } from "./reviews"

/**
 * buyers
 * Extended profile for users who purchase products.
 * Linked 1-to-1 with the auth `user` table.
 */
export const buyer = p.pgTable("buyers", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  userId: p.text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),

  shippingAddress: p.text("shipping_address"),
  billingAddress: p.text("billing_address"),

  // Stripe customer id for saved payment methods
  stripeCustomerId: p.text("stripe_customer_id").unique(),

  ...timestamps,
})

export const buyerRelations = relations(buyer, ({ one, many }) => ({
  user: one(user, {
    fields: [buyer.userId],
    references: [user.id],
  }),
  orders: many(order),
  carts: many(cart),
  reviews: many(review),
}))