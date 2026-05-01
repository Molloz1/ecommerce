import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { user } from "./auth-schema"
import { timestamps } from "./helpers"
import { product } from "./products"
import { supplierPayout } from "./payments"

/**
 * suppliers
 * Seller profile. One user can have one supplier profile.
 * Suppliers list products and receive payouts via Stripe Connect.
 */
export const supplier = p.pgTable("suppliers", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  userId: p.text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),

  storeName: p.varchar("store_name", { length: 255 }).notNull(),
  storeDescription: p.text("store_description"),

  // Public-facing rating aggregated from reviews
  rating: p.doublePrecision("rating").default(0),
  totalReviews: p.integer("total_reviews").default(0),

  // Stripe Connect account for receiving payouts
  stripeAccountId: p.text("stripe_account_id").unique(),
  stripeAccountStatus: p.text("stripe_account_status").default("pending"), // pending | active | restricted | disabled

  // Business info
  businessName: p.varchar("business_name", { length: 255 }),
  taxId: p.text("tax_id"),
  country: p.varchar("country", { length: 100 }),
  currency: p.varchar("currency", { length: 10 }).default("USD"),

  isVerified: p.boolean("is_verified").default(false),
  isActive: p.boolean("is_active").default(true),

  ...timestamps,
})

export const supplierRelations = relations(supplier, ({ one, many }) => ({
  user: one(user, {
    fields: [supplier.userId],
    references: [user.id],
  }),
  products: many(product),
  payouts: many(supplierPayout),
}))