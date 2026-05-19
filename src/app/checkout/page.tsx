import { requireAuth } from "@/lib/auth-session";
import { db } from "@/db";
import { cart, cartItem, product, buyer, supplier } from "@/dbs/schema";
import { stripeMinimumError } from "@/lib/currency";
import { formatUserPriceWithNote } from "@/lib/display-currency";
import { getUserPreferredCurrency } from "@/lib/user-currency";
import { buildStripeLineItems } from "@/lib/checkout-pricing";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/shared/navbar";
import { CheckoutForm } from "@/components/cart/checkout-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ShieldCheck, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default async function CheckoutPage() {
  const session = await requireAuth("/checkout");

  const [buyerProfile] = await db
    .select({ id: buyer.id, stripeCustomerId: buyer.stripeCustomerId })
    .from(buyer)
    .where(eq(buyer.userId, session.user.id))
    .limit(1);

  if (!buyerProfile) redirect("/cart");

  const [cartRecord] = await db
    .select()
    .from(cart)
    .where(eq(cart.buyerId, buyerProfile.id))
    .limit(1);

  if (!cartRecord) redirect("/cart");

  const items = await db
    .select({
      id: cartItem.id,
      quantity: cartItem.quantity,
      unitPrice: cartItem.unitPrice,
      productId: product.id,
      productName: product.name,
      thumbnailUrl: product.thumbnailUrl,
      price: product.price,
      stock: product.stock,
      storeCurrency: supplier.currency,
    })
    .from(cartItem)
    .leftJoin(product, eq(cartItem.productId, product.id))
    .leftJoin(supplier, eq(product.supplierId, supplier.id))
    .where(eq(cartItem.cartId, cartRecord.id));

  if (items.length === 0) redirect("/cart");

  const storeCurrency = (items[0]?.storeCurrency ?? "USD").toUpperCase();
  const viewerCurrency = await getUserPreferredCurrency(session.user.id);
  const pricing = buildStripeLineItems(items, storeCurrency.toLowerCase());

  const fmt = (amount: number) =>
    formatUserPriceWithNote(amount, storeCurrency, viewerCurrency);
  const { subtotal, shipping, tax, total } = pricing;
  const minimumError = pricing.meetsMinimum
    ? null
    : stripeMinimumError(storeCurrency);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        userName={session?.user?.name ?? undefined}
        userImage={session?.user?.image ?? null}
      />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-3 mb-8">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/cart"><ArrowLeft className="size-4" /></Link>
          </Button>
          <h1 className="text-2xl font-semibold">Checkout</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Form */}
          <div className="lg:col-span-3">
            <CheckoutForm
              buyerId={buyerProfile.id}
              cartId={cartRecord.id}
              items={items}
              total={total}
              subtotal={subtotal}
              shipping={shipping}
              tax={tax}
              currency={storeCurrency}
              minimumError={minimumError}
            />
          </div>

          {/* Order summary */}
          <div className="lg:col-span-2">
            <Card className="border-border sticky top-20">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Items */}
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-md overflow-hidden bg-muted shrink-0 relative">
                        {item.thumbnailUrl && (
                          <img src={item.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                        )}
                        <div className="absolute -top-1 -right-1 size-4 rounded-full bg-muted-foreground text-background text-xs flex items-center justify-center font-bold">
                          {item.quantity}
                        </div>
                      </div>
                      <p className="flex-1 text-sm line-clamp-1">{item.productName}</p>
                      <p className="text-sm font-medium text-right">
                        {
                          fmt(
                            parseFloat(item.price ?? item.unitPrice ?? "0") * item.quantity
                          ).display
                        }
                      </p>
                    </div>
                  ))}
                </div>

                <Separator />

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{fmt(subtotal).display}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span>
                      {shipping === 0 ? (
                        <span className="text-primary">Free</span>
                      ) : (
                        fmt(shipping).display
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax</span>
                    <span>{fmt(tax).display}</span>
                  </div>
                </div>

                <Separator />

                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span>{fmt(total).display}</span>
                </div>

                <p className="text-xs text-muted-foreground">
                  Payment is processed in {storeCurrency}.
                  {viewerCurrency.toUpperCase() !== storeCurrency &&
                    ` Approximate display in ${viewerCurrency.toUpperCase()}.`}
                </p>

                {minimumError && (
                  <p className="text-xs text-destructive">{minimumError}</p>
                )}

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <ShieldCheck className="size-3.5 text-primary" />
                  <span>Secure checkout · SSL encrypted</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
