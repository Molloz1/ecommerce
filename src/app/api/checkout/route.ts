import { NextRequest, NextResponse } from "next/server"
import { auth, stripeClient } from "@/lib/auth"
import { headers } from "next/headers"
import { db } from "@/db"
import { cart, cartItem, product, buyer, supplier } from "@/dbs/schema"
import { eq } from "drizzle-orm"
import {
  toStripeAmount,
  STRIPE_MINIMUM,
  minimumLabel,
} from "@/lib/currency"

export async function POST(req: NextRequest) {
  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null)

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"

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

    // ── Buyer ──────────────────────────────────────────────────────────────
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

    // ── Cart ───────────────────────────────────────────────────────────────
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
        quantity:         cartItem.quantity,
        unitPrice:        cartItem.unitPrice,
        productId:        product.id,
        productName:      product.name,
        price:            product.price,
        supplierCurrency: supplier.currency,
      })
      .from(cartItem)
      .leftJoin(product,   eq(cartItem.productId,    product.id))
      .leftJoin(supplier,  eq(product.supplierId,    supplier.id))
      .where(eq(cartItem.cartId, cartRecord.id))

    if (items.length === 0) {
      return NextResponse.json({ error: "Your cart is empty" }, { status: 400 })
    }

    // Use the supplier's configured currency (set during their onboarding)
    const storeCurrency = (items[0]?.supplierCurrency ?? "usd").toLowerCase()

    // ── Build Stripe line items ────────────────────────────────────────────
    // toStripeAmount() handles zero-decimal currencies (UGX, RWF, etc.)
    // so UGX 50,000 → unit_amount: 50000, NOT 5,000,000
    const lineItems = items.map(item => ({
      price_data: {
        currency: storeCurrency,
        unit_amount: toStripeAmount(item.unitPrice ?? item.price ?? "0", storeCurrency),
        product_data: {
          name: item.productName ?? "Product",
          // Images omitted — Stripe requires public HTTPS URLs.
          // /api/images/{id} routes resolve to localhost which Stripe rejects.
        },
      },
      quantity: item.quantity,
    }))

    // ── Minimum amount check ───────────────────────────────────────────────
    // Must happen BEFORE calling Stripe so we can return a readable error.
    const totalStripeUnits = lineItems.reduce(
      (sum, li) => sum + li.price_data.unit_amount * li.quantity,
      0
    )
    const minimum = STRIPE_MINIMUM[storeCurrency] ?? 50

    if (totalStripeUnits < minimum) {
      return NextResponse.json(
        {
          error: `Your order total is below the minimum required for payment processing. Minimum order: ${minimumLabel(storeCurrency)}. Please add more items or increase product prices.`,
        },
        { status: 400 }
      )
    }

    // ── Metadata (passed to webhook to recreate the order) ────────────────
    const metadata: Record<string, string> = {
      userId:              session.user.id,
      buyerId:             buyerProfile.id,
      cartId:              cartRecord.id,
      currency:            storeCurrency,
      shippingLine1:       shippingAddress.line1,
      shippingLine2:       shippingAddress.line2 ?? "",
      shippingCity:        shippingAddress.city,
      shippingCountry:     shippingAddress.country,
      shippingPostalCode:  shippingAddress.postalCode ?? "",
      notes:               notes ?? "",
    }

    const checkoutSession = await stripeClient.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: lineItems,
      metadata,

      ...(buyerProfile.stripeCustomerId
        ? { customer: buyerProfile.stripeCustomerId }
        : { customer_email: session.user.email }),

      success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:  `${appUrl}/checkout`,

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
  } catch (err: any) {
    console.error("[checkout] Stripe error:", err.message)
    return NextResponse.json(
      { error: err.message ?? "Failed to create checkout session" },
      { status: 500 }
    )
  }
}
