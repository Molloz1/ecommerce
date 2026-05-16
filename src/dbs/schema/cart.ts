import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { timestamps } from "./helpers"
import { buyer } from "./buyers"
import { product } from "./products"

// ─── cart ─────────────────────────────────────────────────────────────────────
// Persistent shopping cart — one active cart per buyer.
// On checkout the cart_items are converted to order_items and then cleared.
export const cart = p.pgTable(
  "cart",
  {
    id: p.uuid("id").primaryKey().defaultRandom(),

    buyerId: p.uuid("buyer_id")
      .notNull()
      .unique()                         // enforces one-cart-per-buyer at DB level
      .references(() => buyer.id, { onDelete: "cascade" }),

    // Optional promo / coupon applied to the whole cart
    couponCode: p.varchar("coupon_code", { length: 50 }),
    discountAmount: p.numeric("discount_amount", { precision: 10, scale: 2 }).default("0").notNull(),

    ...timestamps,
  },
  (t) => [
    p.index("cart_buyer_idx").on(t.buyerId),
  ],
)

// ─── cartItem ─────────────────────────────────────────────────────────────────
// One row per product inside a cart.
// A (cartId, productId) pair is unique — adding the same product again
// increments `quantity` instead of inserting a new row (handled at app level).
export const cartItem = p.pgTable(
  "cart_items",
  {
    id: p.uuid("id").primaryKey().defaultRandom(),

    cartId: p.uuid("cart_id")
      .notNull()
      .references(() => cart.id, { onDelete: "cascade" }),

    productId: p.uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),

    quantity: p.integer("quantity").notNull().default(1),

    // Price snapshot at the time the item was added — cart shows this,
    // not the current live price, so price changes don't silently affect totals.
    unitPrice: p.numeric("unit_price", { precision: 12, scale: 2 }).notNull(),

    ...timestamps,
  },
  (t) => [
    p.index("cart_item_cart_idx").on(t.cartId),
    p.index("cart_item_product_idx").on(t.productId),
    p.uniqueIndex("cart_item_unique_product").on(t.cartId, t.productId),
  ],
)

// ─── Relations ────────────────────────────────────────────────────────────────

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
