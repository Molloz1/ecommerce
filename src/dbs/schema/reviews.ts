import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { timestamps } from "./helpers"
import { buyer } from "./buyers"
import { product } from "./products"

/**
 * reviews
 * Buyer reviews on products. Only buyers who have purchased
 * the product should be able to leave a review (enforced at app level).
 */
export const review = p.pgTable("reviews", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  buyerId: p.uuid("buyer_id")
    .notNull()
    .references(() => buyer.id, { onDelete: "cascade" }),

  productId: p.uuid("product_id")
    .notNull()
    .references(() => product.id, { onDelete: "cascade" }),

  rating: p.integer("rating").notNull(), // 1–5
  comment: p.text("comment"),
  title: p.varchar("title", { length: 255 }),

  // Moderation
  isVerifiedPurchase: p.boolean("is_verified_purchase").default(false),
  isVisible: p.boolean("is_visible").default(true),

  // Helpfulness votes
  helpfulCount: p.integer("helpful_count").default(0),

  images: p.text("images").array(), // buyer-uploaded review photos

  ...timestamps,
}, (t) => [
  p.index("review_product_idx").on(t.productId),
  p.index("review_buyer_idx").on(t.buyerId),
  p.uniqueIndex("review_buyer_product_unique").on(t.buyerId, t.productId),
])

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