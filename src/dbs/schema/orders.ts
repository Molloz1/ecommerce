import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { timestamps, orderStatus } from "./helpers"
import { buyer } from "./buyers"
import { product } from "./products"
import { payment } from "./payments"

/**
 * orders
 * A single checkout session from a buyer. One order can contain
 * items from multiple suppliers (handled via order_items).
 */
export const order = p.pgTable("orders", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  buyerId: p.uuid("buyer_id")
    .notNull()
    .references(() => buyer.id, { onDelete: "restrict" }),

  status: orderStatus("status").default("pending").notNull(),

  totalAmount: p.numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
  subtotal: p.numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
  shippingCost: p.numeric("shipping_cost", { precision: 10, scale: 2 }).default("0"),
  taxAmount: p.numeric("tax_amount", { precision: 10, scale: 2 }).default("0"),
  discountAmount: p.numeric("discount_amount", { precision: 10, scale: 2 }).default("0"),

  currency: p.varchar("currency", { length: 10 }).default("USD").notNull(),

  // Snapshot of shipping address at time of order
  shippingAddress: p.jsonb("shipping_address"), // { line1, line2, city, state, country, postalCode }
  billingAddress: p.jsonb("billing_address"),

  // Stripe checkout session or payment intent
  stripeSessionId: p.text("stripe_session_id").unique(),
  stripePaymentIntentId: p.text("stripe_payment_intent_id").unique(),

  notes: p.text("notes"), // buyer notes on the order
  cancelReason: p.text("cancel_reason"),

  ...timestamps,
}, (t) => [
  p.index("order_buyer_idx").on(t.buyerId),
  p.index("order_status_idx").on(t.status),
])

/**
 * order_items
 * Individual line items within an order. Each item belongs to a supplier.
 */
export const orderItem = p.pgTable("order_items", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  orderId: p.uuid("order_id")
    .notNull()
    .references(() => order.id, { onDelete: "cascade" }),

  productId: p.uuid("product_id")
    .notNull()
    .references(() => product.id, { onDelete: "restrict" }),

  quantity: p.integer("quantity").notNull(),

  // Snapshot price at time of purchase
  unitPrice: p.numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
  totalPrice: p.numeric("total_price", { precision: 12, scale: 2 }).notNull(),

  // Supplier cut after platform commission
  supplierEarnings: p.numeric("supplier_earnings", { precision: 12, scale: 2 }),
  platformCommission: p.numeric("platform_commission", { precision: 12, scale: 2 }),

  // Per-item fulfillment tracking
  status: orderStatus("status").default("pending"),
  trackingNumber: p.text("tracking_number"),
  shippedAt: p.timestamp("shipped_at"),
  deliveredAt: p.timestamp("delivered_at"),

  // Snapshot of product info at time of order
  productSnapshot: p.jsonb("product_snapshot"), // { name, sku, images, supplierId }

  ...timestamps,
}, (t) => [
  p.index("order_item_order_idx").on(t.orderId),
  p.index("order_item_product_idx").on(t.productId),
])

export const orderRelations = relations(order, ({ one, many }) => ({
  buyer: one(buyer, {
    fields: [order.buyerId],
    references: [buyer.id],
  }),
  items: many(orderItem),
  payments: many(payment),
}))

export const orderItemRelations = relations(orderItem, ({ one }) => ({
  order: one(order, {
    fields: [orderItem.orderId],
    references: [order.id],
  }),
  product: one(product, {
    fields: [orderItem.productId],
    references: [product.id],
  }),
}))