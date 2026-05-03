import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { timestamps, orderStatus } from "./helpers"
import { buyer } from "./buyers"
import { product } from "./products"
import { payment } from "./payments"

// ─── order ────────────────────────────────────────────────────────────────────
// A single checkout session from a buyer.
// One order can contain items from multiple suppliers — each supplier's
// items are tracked individually via order_items.
export const order = p.pgTable(
  "orders",
  {
    id: p.uuid("id").primaryKey().defaultRandom(),

    buyerId: p.uuid("buyer_id")
      .notNull()
      .references(() => buyer.id, { onDelete: "restrict" }), // keep orders even if buyer is soft-deleted

    status: orderStatus("status").default("pending").notNull(),

    // Money columns — all stored as high-precision numerics
    totalAmount: p.numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
    subtotal: p.numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
    shippingCost: p.numeric("shipping_cost", { precision: 10, scale: 2 }).default("0").notNull(),
    taxAmount: p.numeric("tax_amount", { precision: 10, scale: 2 }).default("0").notNull(),
    discountAmount: p.numeric("discount_amount", { precision: 10, scale: 2 }).default("0").notNull(),

    currency: p.varchar("currency", { length: 10 }).default("USD").notNull(),

    // Address snapshots taken at checkout — decoupled from the buyer's current addresses
    // Shape: { line1, line2?, city, country, postalCode? }
    shippingAddress: p.jsonb("shipping_address"),
    billingAddress: p.jsonb("billing_address"),

    // Stripe session / intent IDs set when the buyer initiates payment
    stripeSessionId: p.text("stripe_session_id").unique(),
    stripePaymentIntentId: p.text("stripe_payment_intent_id").unique(),

    notes: p.text("notes"),             // free-text buyer notes
    cancelReason: p.text("cancel_reason"),

    ...timestamps,
  },
  (t) => [
    p.index("order_buyer_idx").on(t.buyerId),
    p.index("order_status_idx").on(t.status),
  ],
)

// ─── orderItem ────────────────────────────────────────────────────────────────
// Individual line items within an order.
// Each item tracks its own fulfilment lifecycle independently,
// allowing different suppliers to ship at different times.
export const orderItem = p.pgTable(
  "order_items",
  {
    id: p.uuid("id").primaryKey().defaultRandom(),

    orderId: p.uuid("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),

    productId: p.uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "restrict" }), // prevent accidental product deletion

    quantity: p.integer("quantity").notNull(),

    // Price snapshot at time of purchase — decoupled from live product price
    unitPrice: p.numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
    totalPrice: p.numeric("total_price", { precision: 12, scale: 2 }).notNull(),

    // Revenue split — calculated at order placement
    supplierEarnings: p.numeric("supplier_earnings", { precision: 12, scale: 2 }),
    platformCommission: p.numeric("platform_commission", { precision: 12, scale: 2 }),

    // Per-item fulfilment tracking
    status: orderStatus("status").default("pending").notNull(),
    trackingNumber: p.text("tracking_number"),
    shippedAt: p.timestamp("shipped_at"),
    deliveredAt: p.timestamp("delivered_at"),

    // Snapshot of product info at time of order (name, sku, images, supplierId)
    // Ensures order history is accurate even if the product is later edited or deleted
    productSnapshot: p.jsonb("product_snapshot"),

    ...timestamps,
  },
  (t) => [
    p.index("order_item_order_idx").on(t.orderId),
    p.index("order_item_product_idx").on(t.productId),
  ],
)

// ─── Relations ────────────────────────────────────────────────────────────────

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
