import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { user } from "./auth-schema"
import { timestamps } from "./helpers"
import { product } from "./products"
import { supplierPayout } from "./payments"

// ─── supplier ─────────────────────────────────────────────────────────────────
// Seller profile. One user → one supplier profile.
// Created during onboarding when the user selects the "seller" role.
// Suppliers list products and receive payouts via Stripe Connect.
export const supplier = p.pgTable("suppliers", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  userId: p.text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),

  // Public-facing store info
  storeName: p.varchar("store_name", { length: 255 }).notNull(),
  storeDescription: p.text("store_description"),

  // Aggregated from product reviews (updated via trigger or background job)
  rating: p.doublePrecision("rating").default(0).notNull(),
  totalReviews: p.integer("total_reviews").default(0).notNull(),

  // Stripe Connect — suppliers receive payouts to their connected account
  stripeAccountId: p.text("stripe_account_id").unique(),
  // pending | active | restricted | disabled
  stripeAccountStatus: p.text("stripe_account_status").default("pending").notNull(),

  // Business / legal info
  businessName: p.varchar("business_name", { length: 255 }),
  taxId: p.text("tax_id"),
  country: p.varchar("country", { length: 100 }),
  currency: p.varchar("currency", { length: 10 }).default("USD").notNull(),

  isVerified: p.boolean("is_verified").default(false).notNull(),
  isActive: p.boolean("is_active").default(true).notNull(),

  ...timestamps,
})

// ─── Relations ────────────────────────────────────────────────────────────────

export const supplierRelations = relations(supplier, ({ one, many }) => ({
  user: one(user, {
    fields: [supplier.userId],
    references: [user.id],
  }),
  products: many(product),
  payouts: many(supplierPayout),
}))
