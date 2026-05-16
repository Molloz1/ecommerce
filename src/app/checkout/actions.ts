"use server"

import { auth, stripeClient } from "@/lib/auth"
import { headers } from "next/headers"
import { db } from "@/db"
import { cart, cartItem, product, buyer } from "@/dbs/schema"
import { eq } from "drizzle-orm"
import { redirect } from "next/navigation"

interface StartCheckoutInput {
  shippingAddress: {
    line1: string
    line2?: string
    city: string
    country: string
    postalCode?: string
  }
  notes?: string
}

export async function startStripeCheckout(input: StartCheckoutInput) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null)
  if (!session) redirect("/signin")

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"

  const [buyerProfile] = await db
    .select({ id: buyer.id, stripeCustomerId: buyer.stripeCustomerId })
    .from(buyer)
    .where(eq(buyer.userId, session.user.id))
    .limit(1)

  if (!buyerProfile) redirect("/cart")

  const [cartRecord] = await db
    .select()
    .from(cart)
    .where(eq(cart.buyerId, buyerProfile.id))
    .limit(1)

  if (!cartRecord) redirect("/cart")

  const items = await db
    .select({
      quantity: cartItem.quantity,
      unitPrice: cartItem.unitPrice,
      productId: product.id,
      productName: product.name,
      thumbnailUrl: product.thumbnailUrl,
      price: product.price,
      stock: product.stock,
      stripePriceId: product.stripePriceId,
    })
    .from(cartItem)
    .leftJoin(product, eq(cartItem.productId, product.id))
    .where(eq(cartItem.cartId, cartRecord.id))

  if (items.length === 0) redirect("/cart")

  const lineItems = items.map((item) => ({
    price_data: {
      currency: "usd",
      unit_amount: Math.round(parseFloat(item.unitPrice ?? item.price ?? "0") * 100),
      product_data: {
        name: item.productName ?? "Product",
        ...(item.thumbnailUrl ? { images: [item.thumbnailUrl] } : {}),
      },
    },
    quantity: item.quantity,
  }))

  const metadata = {
    userId: session.user.id,
    buyerId: buyerProfile.id,
    cartId: cartRecord.id,
    shippingLine1: input.shippingAddress.line1,
    shippingLine2: input.shippingAddress.line2 ?? "",
    shippingCity: input.shippingAddress.city,
    shippingCountry: input.shippingAddress.country,
    shippingPostalCode: input.shippingAddress.postalCode ?? "",
    notes: input.notes ?? "",
  }

  let checkoutUrl: string
  try {
    const checkoutSession = await stripeClient.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: lineItems,
      metadata,
      ...(buyerProfile.stripeCustomerId
        ? { customer: buyerProfile.stripeCustomerId }
        : { customer_email: session.user.email }),
      success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/checkout`,
      shipping_address_collection: {
        allowed_countries: ["UG", "KE", "TZ", "RW", "US", "GB", "CA", "AU", "DE", "FR"],
      },
      billing_address_collection: "auto",
      allow_promotion_codes: true,
    })

    if (!checkoutSession.url) throw new Error("Stripe did not return a checkout URL")
    checkoutUrl = checkoutSession.url
  } catch (err: any) {
    // Return error as a value so the client can show it —
    // do NOT call redirect() inside catch, it won't fire correctly
    return { error: err.message ?? "Failed to create checkout session" }
  }

  // redirect() must be called OUTSIDE try/catch because it throws
  // a special NEXT_REDIRECT internally that catch would swallow
  redirect(checkoutUrl)
}