import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { timestamps } from "./helpers"
import { buyer } from "./buyers"
import { product } from "./products"

// ─── review ───────────────────────────────────────────────────────────────────
// Buyer reviews on products.
// The unique index on (buyerId, productId) means one buyer can only review
// a product once. Whether they have actually purchased it is enforced at
// the application level via isVerifiedPurchase.
export const review = p.pgTable(
  "reviews",
  {
    id: p.uuid("id").primaryKey().defaultRandom(),

    buyerId: p.uuid("buyer_id")
      .notNull()
      .references(() => buyer.id, { onDelete: "cascade" }),

    productId: p.uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),

    rating: p.integer("rating").notNull(),        // 1–5 stars
    title: p.varchar("title", { length: 255 }),
    comment: p.text("comment"),

    // True when the app has confirmed the buyer purchased this product
    isVerifiedPurchase: p.boolean("is_verified_purchase").default(false).notNull(),
    // False = hidden by a moderator
    isVisible: p.boolean("is_visible").default(true).notNull(),

    // Upvotes from other buyers — "was this review helpful?"
    helpfulCount: p.integer("helpful_count").default(0).notNull(),

    images: p.text("images").array(),             // buyer-uploaded review photos

    ...timestamps,
  },
  (t) => [
    p.index("review_product_idx").on(t.productId),
    p.index("review_buyer_idx").on(t.buyerId),
    p.uniqueIndex("review_buyer_product_unique").on(t.buyerId, t.productId),
  ],
)

// ─── Relations ────────────────────────────────────────────────────────────────

export const reviewRelations = relations(review, ({ one }) => ({
  buyer: one(buyer, {
    fields: [review.buyerId],
    references: [buyer.id],
  }),
  product: one(product, {
    fields: [review.productId],
    references: [product.id],
  }),
}))
