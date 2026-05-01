import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { timestamps, productCategory } from "./helpers"
import { supplier } from "./suppliers"
import { orderItem } from "./orders"
import { cartItem } from "./cart"
import { review } from "./reviews"


/**
 * products
 * Items listed by suppliers for sale on the marketplace.
 */
export const product = p.pgTable("products", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  supplierId: p.uuid("supplier_id")
    .notNull()
    .references(() => supplier.id, { onDelete: "cascade" }),

  name: p.varchar("name", { length: 255 }).notNull(),
  description: p.text("description"),
  price: p.numeric("price", { precision: 12, scale: 2 }).notNull(),
  compareAtPrice: p.numeric("compare_at_price", { precision: 12, scale: 2 }), // original price for showing discounts

  stock: p.integer("stock").default(0).notNull(),
  sku: p.varchar("sku", { length: 100 }).unique(),

  category: productCategory("category"),
  tags: p.text("tags").array(), // e.g. ["wireless", "gaming"]

  images: p.text("images").array(), // array of image URLs
  thumbnailUrl: p.text("thumbnail_url"),

  // Stripe product/price IDs for checkout
  stripeProductId: p.text("stripe_product_id").unique(),
  stripePriceId: p.text("stripe_price_id").unique(),

  isActive: p.boolean("is_active").default(true),
  isFeatured: p.boolean("is_featured").default(false),

  // Aggregated from reviews
  rating: p.doublePrecision("rating").default(0),
  totalReviews: p.integer("total_reviews").default(0),

  weight: p.doublePrecision("weight"), // in kg, for shipping calc
  dimensions: p.jsonb("dimensions"), // { length, width, height } in cm

  ...timestamps,
}, (t) => [
  p.index("product_supplier_idx").on(t.supplierId),
  p.index("product_category_idx").on(t.category),
  p.index("product_is_active_idx").on(t.isActive),
])

export const productRelations = relations(product, ({ one, many }) => ({
  supplier: one(supplier, {
    fields: [product.supplierId],
    references: [supplier.id],
  }),
  orderItems: many(orderItem),
  cartItems: many(cartItem),
  reviews: many(review),
}))