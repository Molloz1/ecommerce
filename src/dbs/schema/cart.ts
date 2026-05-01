import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { timestamps } from "./helpers"
import { buyer } from "./buyers"
import { product } from "./products"

/**
 * cart
 * Persistent shopping cart, one per buyer.
 * On checkout, converted to an order and the cart_items are cleared.
 */
export const cart = p.pgTable("cart", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  buyerId: p.uuid("buyer_id")
    .notNull()
    .unique() // one active cart per buyer
    .references(() => buyer.id, { onDelete: "cascade" }),

  // Optional: applied coupon / promo code
  couponCode: p.varchar("coupon_code", { length: 50 }),
  discountAmount: p.numeric("discount_amount", { precision: 10, scale: 2 }).default("0"),

  ...timestamps,
}, (t) => [
  p.index("cart_buyer_idx").on(t.buyerId),
])

/**
 * cart_items
 * Individual products inside a cart.
 */
export const cartItem = p.pgTable("cart_items", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  cartId: p.uuid("cart_id")
    .notNull()
    .references(() => cart.id, { onDelete: "cascade" }),

  productId: p.uuid("product_id")
    .notNull()
    .references(() => product.id, { onDelete: "cascade" }),

  quantity: p.integer("quantity").notNull().default(1),

  // Denormalised price snapshot so the cart shows the price at add-time
  unitPrice: p.numeric("unit_price", { precision: 12, scale: 2 }),

  ...timestamps,
}, (t) => [
  p.index("cart_item_cart_idx").on(t.cartId),
  p.index("cart_item_product_idx").on(t.productId),
  p.uniqueIndex("cart_item_unique_product").on(t.cartId, t.productId),
])

export const cartRelations = relations(cart, ({ one, many }) => ({
  buyer: one(buyer, {
    fields: [cart.buyerId],
    references: [buyer.id],
  }),
  items: many(cartItem),
}))

export const cartItemRelations = relations(cartItem, ({ one }) => ({
  cart: one(cart, {
    fields: [cartItem.cartId],
    references: [cart.id],
  }),
  product: one(product, {
    fields: [cartItem.productId],
    references: [product.id],
  }),
}))