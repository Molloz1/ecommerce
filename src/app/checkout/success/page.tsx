import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { stripeClient } from "@/lib/auth"
import { db } from "@/db"
import { order, buyer, cartItem, product, orderItem, payment } from "@/dbs/schema"
import { eq } from "drizzle-orm"
import { redirect } from "next/navigation"
import { CheckCircle, Package, ArrowRight, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Navbar } from "@/components/shared/navbar"
import Link from "next/link"

// How long to wait for the webhook before falling back to direct fulfillment
const WEBHOOK_GRACE_MS = 3000

async function getOrCreateOrder(sessionId: string, userId: string) {
  // 1. Check if webhook already created the order
  const [existing] = await db
    .select({ id: order.id, totalAmount: order.totalAmount, status: order.status })
    .from(order)
    .where(eq(order.stripeSessionId, sessionId))
    .limit(1)

  if (existing) return existing

  // 2. Webhook hasn't fired yet (common in dev). Wait briefly then try again.
  await new Promise((r) => setTimeout(r, WEBHOOK_GRACE_MS))

  const [afterWait] = await db
    .select({ id: order.id, totalAmount: order.totalAmount, status: order.status })
    .from(order)
    .where(eq(order.stripeSessionId, sessionId))
    .limit(1)

  if (afterWait) return afterWait

  // 3. Still nothing — fetch the Stripe session directly and create the order.
  //    This is a safe fallback: fulfillSession() is idempotent.
  console.log("[success] webhook missed — creating order from session:", sessionId)

  const stripeSession = await stripeClient.checkout.sessions.retrieve(sessionId)

  // Re-use the same fulfillSession logic from the webhook
  const meta = stripeSession.metadata ?? {}
  const { buyerId, cartId } = meta

  if (!buyerId || !cartId) return null

  const subtotal = (stripeSession.amount_subtotal ?? 0) / 100
  const total = (stripeSession.amount_total ?? 0) / 100
  const shippingCost = (stripeSession.shipping_cost?.amount_total ?? 0) / 100
  const tax = Math.max(0, total - subtotal - shippingCost)

  const addr = stripeSession.shipping_details?.address
  const shippingAddress = {
    line1: addr?.line1 ?? meta.shippingLine1 ?? "",
    line2: addr?.line2 ?? meta.shippingLine2 ?? "",
    city: addr?.city ?? meta.shippingCity ?? "",
    country: addr?.country ?? meta.shippingCountry ?? "",
    postalCode: addr?.postal_code ?? meta.shippingPostalCode ?? "",
  }

  if (stripeSession.customer && typeof stripeSession.customer === "string") {
    await db
      .update(buyer)
      .set({ stripeCustomerId: stripeSession.customer })
      .where(eq(buyer.id, buyerId))
  }

  const [newOrder] = await db
    .insert(order)
    .values({
      buyerId,
      status: "confirmed",
      subtotal: subtotal.toFixed(2),
      shippingCost: shippingCost.toFixed(2),
      taxAmount: tax.toFixed(2),
      totalAmount: total.toFixed(2),
      currency: (stripeSession.currency ?? "usd").toUpperCase(),
      shippingAddress,
      notes: meta.notes || null,
      stripeSessionId: sessionId,
      stripePaymentIntentId:
        typeof stripeSession.payment_intent === "string"
          ? stripeSession.payment_intent
          : null,
    })
    .returning({ id: order.id, totalAmount: order.totalAmount, status: order.status })

  await db.insert(payment).values({
    orderId: newOrder.id,
    amount: total.toFixed(2),
    currency: (stripeSession.currency ?? "usd").toUpperCase(),
    status: "succeeded",
    method: "stripe",
    stripePaymentIntentId:
      typeof stripeSession.payment_intent === "string"
        ? stripeSession.payment_intent
        : null,
    paidAt: new Date(),
  })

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
    if (!item.productId) continue
    const unitPrice = parseFloat(item.unitPrice ?? "0")
    const totalPrice = unitPrice * item.quantity
    const platformCommission = +(totalPrice * 0.1).toFixed(2)

    await db.insert(orderItem).values({
      orderId: newOrder.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: unitPrice.toFixed(2),
      totalPrice: totalPrice.toFixed(2),
      supplierEarnings: (totalPrice - platformCommission).toFixed(2),
      platformCommission: platformCommission.toFixed(2),
      status: "confirmed",
      productSnapshot: {
        name: item.productName,
        thumbnailUrl: item.thumbnailUrl,
        supplierId: item.supplierId,
      },
    })

    await db
      .update(product)
      .set({ stock: Math.max(0, (item.stock ?? 0) - item.quantity) })
      .where(eq(product.id, item.productId))
  }

  await db.delete(cartItem).where(eq(cartItem.cartId, cartId))

  return newOrder
}

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>
}) {
  const { session_id } = await searchParams
  if (!session_id) redirect("/marketplace")

  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null)
  if (!session) redirect("/signin")

  const orderData = await getOrCreateOrder(session_id, session.user.id).catch((err) => {
    console.error("[success] failed to get/create order:", err)
    return null
  })

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        userName={session.user.name ?? undefined}
        userImage={session.user.image ?? null}
      />
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center space-y-6">

          {/* Icon */}
          <div className="flex justify-center">
            <div className="size-20 rounded-full bg-primary/10 flex items-center justify-center">
              <CheckCircle className="size-10 text-primary" />
            </div>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-semibold">Payment successful!</h1>
            <p className="text-muted-foreground text-sm">
              Your order is confirmed and will be processed shortly.
            </p>
          </div>

          {orderData ? (
            <Card className="border-border text-left">
              <CardContent className="p-4 space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Order ID</span>
                  <span className="font-mono font-medium text-xs">#{orderData.id.slice(0, 8).toUpperCase()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Amount paid</span>
                  <span className="font-semibold">${parseFloat(orderData.totalAmount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Status</span>
                  <span className="capitalize text-primary font-medium">{orderData.status}</span>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-border">
              <CardContent className="p-4 flex items-center gap-3 text-sm text-muted-foreground">
                <Clock className="size-4 shrink-0" />
                Your order is being confirmed — check your orders page in a moment.
              </CardContent>
            </Card>
          )}

          <div className="flex flex-col gap-2.5">
            {orderData && (
              <Button asChild>
                <Link href={`/orders/${orderData.id}`}>
                  <Package className="size-4 mr-2" /> View Order
                </Link>
              </Button>
            )}
            <Button variant={orderData ? "outline" : "default"} asChild>
              <Link href="/orders">
                All Orders <ArrowRight className="size-4 ml-2" />
              </Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/marketplace">Continue Shopping</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
