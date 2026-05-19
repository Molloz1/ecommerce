import { NextRequest, NextResponse } from "next/server"
import { auth, stripeClient } from "@/lib/auth"
import { headers } from "next/headers"
import { db } from "@/db"
import { cart, cartItem, product, buyer, supplier } from "@/dbs/schema"
import { eq } from "drizzle-orm"
import { stripeMinimumError } from "@/lib/currency"
import { buildStripeLineItems } from "@/lib/checkout-pricing"

export async function POST(req: NextRequest) {
  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null)

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  let storeCurrency = "usd"

  try {
    const body = await req.json()
    const { shippingAddress, notes } = body as {
      shippingAddress: {
        line1: string
        line2?: string
        city: string
        country: string
        postalCode?: string
      }
      notes?: string
    }

    const [buyerProfile] = await db
      .select({ id: buyer.id, stripeCustomerId: buyer.stripeCustomerId })
      .from(buyer)
      .where(eq(buyer.userId, session.user.id))
      .limit(1)

    if (!buyerProfile) {
      return NextResponse.json(
        { error: "Buyer profile not found. Please complete onboarding first." },
        { status: 400 }
      )
    }

    const [cartRecord] = await db
      .select()
      .from(cart)
      .where(eq(cart.buyerId, buyerProfile.id))
      .limit(1)

    if (!cartRecord) {
      return NextResponse.json({ error: "Cart not found" }, { status: 400 })
    }

    const items = await db
      .select({
        quantity: cartItem.quantity,
        unitPrice: cartItem.unitPrice,
        productId: product.id,
        productName: product.name,
        price: product.price,
        supplierCurrency: supplier.currency,
      })
      .from(cartItem)
      .leftJoin(product, eq(cartItem.productId, product.id))
      .leftJoin(supplier, eq(product.supplierId, supplier.id))
      .where(eq(cartItem.cartId, cartRecord.id))

    if (items.length === 0) {
      return NextResponse.json({ error: "Your cart is empty" }, { status: 400 })
    }

    const currencies = [
      ...new Set(
        items.map((i) => (i.supplierCurrency ?? "usd").toLowerCase())
      ),
    ]
    if (currencies.length > 1) {
      return NextResponse.json(
        {
          error:
            "Your cart has products in different currencies. Please checkout one seller at a time.",
        },
        { status: 400 }
      )
    }

    storeCurrency = currencies[0] ?? "usd"

    const pricing = buildStripeLineItems(items, storeCurrency)

    if (!pricing.meetsMinimum) {
      return NextResponse.json(
        { error: stripeMinimumError(storeCurrency) },
        { status: 400 }
      )
    }

    const metadata: Record<string, string> = {
      userId: session.user.id,
      buyerId: buyerProfile.id,
      cartId: cartRecord.id,
      currency: storeCurrency,
      shippingLine1: shippingAddress.line1,
      shippingLine2: shippingAddress.line2 ?? "",
      shippingCity: shippingAddress.city,
      shippingCountry: shippingAddress.country,
      shippingPostalCode: shippingAddress.postalCode ?? "",
      notes: notes ?? "",
      subtotal: String(pricing.subtotal),
      shipping: String(pricing.shipping),
      tax: String(pricing.tax),
    }

    const checkoutSession = await stripeClient.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: pricing.lineItems,
      metadata,

      ...(buyerProfile.stripeCustomerId
        ? { customer: buyerProfile.stripeCustomerId }
        : { customer_email: session.user.email }),

      success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/checkout`,

      shipping_address_collection: {
        allowed_countries: [
          "UG", "KE", "TZ", "RW", "NG", "GH", "ZA",
          "US", "GB", "CA", "AU", "DE", "FR",
        ],
      },

      billing_address_collection: "auto",
      allow_promotion_codes: true,
    })

    return NextResponse.json({ url: checkoutSession.url })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create checkout session"
    console.error("[checkout] Stripe error:", message)

    if (
      message.includes("50 cents") ||
      message.includes("minimum") ||
      message.includes("amount_too_small")
    ) {
      return NextResponse.json(
        { error: stripeMinimumError(storeCurrency) },
        { status: 400 }
      )
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
