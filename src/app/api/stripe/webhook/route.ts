import { NextRequest, NextResponse } from "next/server"
import { stripeClient } from "@/lib/auth"
import { db } from "@/db"
import {
  order, orderItem, cartItem, product,
  buyer, payment, supplierPayout,
} from "@/dbs/schema"
import { eq } from "drizzle-orm"
import Stripe from "stripe"
import { fromStripeAmount } from "@/lib/currency"

// Platform commission rate: 10% of each item's total
const PLATFORM_COMMISSION = 0.1

async function fulfillSession(session: Stripe.Checkout.Session) {
  const meta = session.metadata ?? {}
  const { buyerId, cartId } = meta

  if (!buyerId || !cartId) {
    console.error("[webhook] missing metadata:", meta)
    return { ok: false }
  }

  // ── Idempotency ─────────────────────────────────────────────────────────
  const [existing] = await db
    .select({ id: order.id })
    .from(order)
    .where(eq(order.stripeSessionId, session.id))
    .limit(1)

  if (existing) {
    console.log("[webhook] already fulfilled:", session.id)
    return { ok: true, orderId: existing.id }
  }

  const currency = (session.currency ?? meta.currency ?? "usd").toUpperCase()
  const currencyLower = currency.toLowerCase()

  const total = fromStripeAmount(session.amount_total ?? 0, currencyLower)
  const subtotal = meta.subtotal
    ? parseFloat(meta.subtotal)
    : fromStripeAmount(session.amount_subtotal ?? 0, currencyLower)
  const shippingCost = meta.shipping
    ? parseFloat(meta.shipping)
    : fromStripeAmount(session.shipping_cost?.amount_total ?? 0, currencyLower)
  const tax = meta.tax
    ? parseFloat(meta.tax)
    : Math.max(0, total - subtotal - shippingCost)

  const addr = session.customer_details?.address
  const shippingAddress = {
    line1:      addr?.line1      ?? meta.shippingLine1      ?? "",
    line2:      addr?.line2      ?? meta.shippingLine2      ?? "",
    city:       addr?.city       ?? meta.shippingCity       ?? "",
    country:    addr?.country    ?? meta.shippingCountry    ?? "",
    postalCode: addr?.postal_code ?? meta.shippingPostalCode ?? "",
  }

  if (session.customer && typeof session.customer === "string") {
    await db
      .update(buyer)
      .set({ stripeCustomerId: session.customer })
      .where(eq(buyer.id, buyerId))
  }

  // ── Create order ────────────────────────────────────────────────────────
  const [newOrder] = await db
    .insert(order)
    .values({
      buyerId,
      status: "confirmed",
      subtotal:     subtotal.toFixed(2),
      shippingCost: shippingCost.toFixed(2),
      taxAmount:    tax.toFixed(2),
      totalAmount:  total.toFixed(2),
      currency,
      shippingAddress,
      notes:                meta.notes || null,
      stripeSessionId:      session.id,
      stripePaymentIntentId:
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : null,
    })
    .returning({ id: order.id })

  // ── Create payment record ────────────────────────────────────────────────
  const [newPayment] = await db
    .insert(payment)
    .values({
      orderId:  newOrder.id,
      amount:   total.toFixed(2),
      currency,
      status:   "succeeded",
      method:   "stripe",
      stripePaymentIntentId:
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : null,
      paidAt: new Date(),
    })
    .returning({ id: payment.id })

  // ── Load cart items ──────────────────────────────────────────────────────
  const cartItems = await db
    .select({
      productId:   cartItem.productId,
      quantity:    cartItem.quantity,
      unitPrice:   cartItem.unitPrice,
      productName: product.name,
      thumbnailUrl: product.thumbnailUrl,
      supplierId:  product.supplierId,
      stock:       product.stock,
    })
    .from(cartItem)
    .leftJoin(product, eq(cartItem.productId, product.id))
    .where(eq(cartItem.cartId, cartId))

  // ── Accumulate per-supplier earnings ────────────────────────────────────
  // We group order items by supplier so we can create one supplierPayout
  // row per supplier rather than one per order item.
  const supplierEarningsMap = new Map<
    string,
    { totalEarnings: number; platformFee: number }
  >()

  for (const item of cartItems) {
    if (!item.productId || !item.supplierId) continue

    const unitPrice  = parseFloat(item.unitPrice ?? "0")
    const lineTotal  = unitPrice * item.quantity
    const commission = +(lineTotal * PLATFORM_COMMISSION).toFixed(2)
    const earnings   = +(lineTotal - commission).toFixed(2)

    const existing = supplierEarningsMap.get(item.supplierId)
    if (existing) {
      existing.totalEarnings = +(existing.totalEarnings + earnings).toFixed(2)
      existing.platformFee   = +(existing.platformFee   + commission).toFixed(2)
    } else {
      supplierEarningsMap.set(item.supplierId, {
        totalEarnings: earnings,
        platformFee:   commission,
      })
    }

    // ── Create order item ────────────────────────────────────────────────
    await db.insert(orderItem).values({
      orderId:            newOrder.id,
      productId:          item.productId,
      quantity:           item.quantity,
      unitPrice:          unitPrice.toFixed(2),
      totalPrice:         lineTotal.toFixed(2),
      supplierEarnings:   earnings.toFixed(2),
      platformCommission: commission.toFixed(2),
      status:             "confirmed",
      productSnapshot: {
        name:        item.productName,
        thumbnailUrl: item.thumbnailUrl,
        supplierId:  item.supplierId,
      },
    })

    // ── Decrement stock ──────────────────────────────────────────────────
    await db
      .update(product)
      .set({ stock: Math.max(0, (item.stock ?? 0) - item.quantity) })
      .where(eq(product.id, item.productId))
  }

  // ── Create supplierPayout rows ───────────────────────────────────────────
  // ✅ FIX: This was completely missing. Without these rows, sellers see
  //    $0 in their dashboard because analytics queries supplierPayout.
  for (const [supplierId, data] of supplierEarningsMap) {
    await db.insert(supplierPayout).values({
      supplierId,
      paymentId:   newPayment.id,
      amount:      data.totalEarnings.toFixed(2),
      currency,
      platformFee: data.platformFee.toFixed(2),
      status:      "pending",   // moves to "succeeded" when Stripe Connect pays out
    })
  }

  // ── Clear the cart ───────────────────────────────────────────────────────
  await db.delete(cartItem).where(eq(cartItem.cartId, cartId))

  console.log(
    `[webhook] order ${newOrder.id} created | payouts for`,
    [...supplierEarningsMap.keys()].join(", ")
  )
  return { ok: true, orderId: newOrder.id }
}

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig  = req.headers.get("stripe-signature")!

  let event: Stripe.Event
  try {
    event = stripeClient.webhooks.constructEvent(
      body, sig, process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (err: any) {
    console.error("[webhook] bad signature:", err.message)
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object as Stripe.Checkout.Session
      if (s.payment_status === "paid") await fulfillSession(s)
      break
    }
    case "checkout.session.async_payment_succeeded":
      await fulfillSession(event.data.object as Stripe.Checkout.Session)
      break
    case "payment_intent.payment_failed": {
      const intent = event.data.object as Stripe.PaymentIntent
      console.warn("[webhook] payment failed:", intent.id, intent.last_payment_error?.message)
      break
    }
  }

  return NextResponse.json({ received: true })
}
