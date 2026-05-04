import { NextRequest, NextResponse } from "next/server"
import { stripeClient } from "@/lib/auth"
import { db } from "@/db"
import { order, orderItem, cartItem, product, buyer } from "@/dbs/schema"
import { eq } from "drizzle-orm"
import Stripe from "stripe"

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get("stripe-signature")!

  let event: Stripe.Event

  try {
    event = stripeClient.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (err: any) {
    console.error("[webhook] signature verification failed:", err.message)
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  }

  // ── checkout.session.completed ─────────────────────────────────────────────
  // Fired when a customer completes the Stripe-hosted checkout page.
  // This is where we create the order in our database.
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session
    const meta = session.metadata ?? {}

    const { buyerId, cartId } = meta

    if (!buyerId || !cartId) {
      console.error("[webhook] missing metadata fields", meta)
      return NextResponse.json({ error: "Missing metadata" }, { status: 400 })
    }

    // Retrieve line items from the session
    const lineItems = await stripeClient.checkout.sessions.listLineItems(session.id, {
      expand: ["data.price.product"],
    })

    const subtotal = (session.amount_subtotal ?? 0) / 100
    const total = (session.amount_total ?? 0) / 100
    const shippingCost = (session.shipping_cost?.amount_total ?? 0) / 100
    const tax = total - subtotal - shippingCost

    const shippingAddress = session.shipping_details?.address ?? {
      line1: meta.shippingLine1,
      line2: meta.shippingLine2 || undefined,
      city: meta.shippingCity,
      country: meta.shippingCountry,
      postal_code: meta.shippingPostalCode,
    }

    // Save the Stripe customer ID back to the buyer profile (if new customer)
    if (session.customer && typeof session.customer === "string") {
      await db
        .update(buyer)
        .set({ stripeCustomerId: session.customer })
        .where(eq(buyer.id, buyerId))
    }

    // Create the order
    const [newOrder] = await db
      .insert(order)
      .values({
        buyerId,
        status: "confirmed",
        subtotal: subtotal.toFixed(2),
        shippingCost: shippingCost.toFixed(2),
        taxAmount: Math.max(0, tax).toFixed(2),
        totalAmount: total.toFixed(2),
        currency: session.currency?.toUpperCase() ?? "USD",
        shippingAddress: {
          line1: shippingAddress.line1,
          line2: shippingAddress.line2 ?? "",
          city: shippingAddress.city,
          country: shippingAddress.country,
          postalCode: shippingAddress.postal_code ?? "",
        },
        notes: meta.notes || null,
        stripeSessionId: session.id,
        stripePaymentIntentId:
          typeof session.payment_intent === "string" ? session.payment_intent : null,
      })
      .returning({ id: order.id })

    // Get cart items to create order items
    const cartItems = await db
      .select({
        productId: cartItem.productId,
        quantity: cartItem.quantity,
        unitPrice: cartItem.unitPrice,
        productName: product.name,
        thumbnailUrl: product.thumbnailUrl,
        supplierId: product.supplierId,
        stock: product.stock,
      })
      .from(cartItem)
      .leftJoin(product, eq(cartItem.productId, product.id))
      .where(eq(cartItem.cartId, cartId))

    for (const item of cartItems) {
      const unitPrice = parseFloat(item.unitPrice ?? "0")
      const totalPrice = unitPrice * item.quantity
      const platformCommission = totalPrice * 0.1
      const supplierEarnings = totalPrice - platformCommission

      await db.insert(orderItem).values({
        orderId: newOrder.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: unitPrice.toFixed(2),
        totalPrice: totalPrice.toFixed(2),
        supplierEarnings: supplierEarnings.toFixed(2),
        platformCommission: platformCommission.toFixed(2),
        status: "confirmed",
        productSnapshot: {
          name: item.productName,
          thumbnailUrl: item.thumbnailUrl,
          supplierId: item.supplierId,
        },
      })

      // Decrement stock
      if (item.stock !== null && item.productId) {
        await db
          .update(product)
          .set({ stock: Math.max(0, item.stock - item.quantity) })
          .where(eq(product.id, item.productId))
      }
    }

    // Clear the cart
    await db.delete(cartItem).where(eq(cartItem.cartId, cartId))

    console.log("[webhook] order created:", newOrder.id)
  }

  // ── payment_intent.payment_failed ──────────────────────────────────────────
  if (event.type === "payment_intent.payment_failed") {
    const intent = event.data.object as Stripe.PaymentIntent
    console.warn("[webhook] payment failed:", intent.id, intent.last_payment_error?.message)
  }

  return NextResponse.json({ received: true })
}
