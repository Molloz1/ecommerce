import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { timestamps, paymentStatus, paymentMethod } from "./helpers"

import { supplier } from "./suppliers"
import { order } from "./orders"

/**
 * payments
 * Stripe payment record for each order checkout.
 * One order can have multiple payment attempts (e.g. retry after failure).
 */
export const payment = p.pgTable("payments", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  orderId: p.uuid("order_id")
    .notNull()
    .references(() => order.id, { onDelete: "restrict" }),

  amount: p.numeric("amount", { precision: 12, scale: 2 }).notNull(),
  currency: p.varchar("currency", { length: 10 }).default("USD").notNull(),

  status: paymentStatus("status").default("pending").notNull(),
  method: paymentMethod("method").default("stripe"),

  // Stripe identifiers
  stripePaymentIntentId: p.text("stripe_payment_intent_id").unique(),
  stripeChargeId: p.text("stripe_charge_id").unique(),
  stripeReceiptUrl: p.text("stripe_receipt_url"),
  stripeRefundId: p.text("stripe_refund_id"),

  // Amount refunded (partial or full)
  amountRefunded: p.numeric("amount_refunded", { precision: 12, scale: 2 }).default("0"),

  // Webhook event ID to deduplicate Stripe webhook deliveries
  stripeEventId: p.text("stripe_event_id").unique(),

  failureCode: p.text("failure_code"),
  failureMessage: p.text("failure_message"),

  paidAt: p.timestamp("paid_at"),
  refundedAt: p.timestamp("refunded_at"),

  metadata: p.jsonb("metadata"), // extra Stripe metadata if needed

  ...timestamps,
}, (t) => [
  p.index("payment_order_idx").on(t.orderId),
  p.index("payment_status_idx").on(t.status),
])

/**
 * supplier_payouts
 * Tracks Stripe Connect transfers to each supplier for their fulfilled order items.
 * Platform splits the payment and routes supplier earnings via Stripe Connect.
 */
export const supplierPayout = p.pgTable("supplier_payouts", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  supplierId: p.uuid("supplier_id")
    .notNull()
    .references(() => supplier.id, { onDelete: "restrict" }),

  // Reference to the payment that generated this payout
  paymentId: p.uuid("payment_id")
    .references(() => payment.id, { onDelete: "set null" }),

  amount: p.numeric("amount", { precision: 12, scale: 2 }).notNull(),
  currency: p.varchar("currency", { length: 10 }).default("USD").notNull(),
  platformFee: p.numeric("platform_fee", { precision: 12, scale: 2 }).notNull(),

  status: paymentStatus("status").default("pending").notNull(),

  // Stripe Connect transfer
  stripeTransferId: p.text("stripe_transfer_id").unique(),
  stripePayoutId: p.text("stripe_payout_id"),

  // Period the payout covers (for dashboard aggregation)
  periodStart: p.timestamp("period_start"),
  periodEnd: p.timestamp("period_end"),

  paidAt: p.timestamp("paid_at"),
  failureReason: p.text("failure_reason"),

  ...timestamps,
}, (t) => [
  p.index("supplier_payout_supplier_idx").on(t.supplierId),
  p.index("supplier_payout_status_idx").on(t.status),
])

export const paymentRelations = relations(payment, ({ one, many }) => ({
  order: one(order, {
    fields: [payment.orderId],
    references: [order.id],
  }),
  supplierPayouts: many(supplierPayout),
}))

export const supplierPayoutRelations = relations(supplierPayout, ({ one }) => ({
  supplier: one(supplier, {
    fields: [supplierPayout.supplierId],
    references: [supplier.id],
  }),
  payment: one(payment, {
    fields: [supplierPayout.paymentId],
    references: [payment.id],
  }),
}))