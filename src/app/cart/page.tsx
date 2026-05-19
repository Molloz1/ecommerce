import { requireAuth } from "@/lib/auth-session";
import { db } from "@/db";
import { cart, cartItem, product, buyer, supplier } from "@/dbs/schema";
import { eq } from "drizzle-orm";
import { Navbar } from "@/components/shared/navbar";
import { CartItemRow } from "@/components/cart/cart-item-row";
import { CartSummary } from "@/components/cart/cart-summary";
import { ShoppingCart, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { getUserPreferredCurrency } from "@/lib/user-currency";

export default async function CartPage() {
  const session = await requireAuth("/cart");

  const [buyerProfile] = await db
    .select({ id: buyer.id })
    .from(buyer)
    .where(eq(buyer.userId, session.user.id))
    .limit(1);

  let cartItems: any[] = [];
  let cartRecord: any = null;

  if (buyerProfile) {
    const [c] = await db
      .select()
      .from(cart)
      .where(eq(cart.buyerId, buyerProfile.id))
      .limit(1);

    cartRecord = c;

    if (c) {
      cartItems = await db
        .select({
          id: cartItem.id,
          quantity: cartItem.quantity,
          unitPrice: cartItem.unitPrice,
          productId: product.id,
          productName: product.name,
          thumbnailUrl: product.thumbnailUrl,
          stock: product.stock,
          price: product.price,
          currency: supplier.currency,
        })
        .from(cartItem)
        .leftJoin(product, eq(cartItem.productId, product.id))
        .leftJoin(supplier, eq(product.supplierId, supplier.id))
        .where(eq(cartItem.cartId, c.id));
    }
  }

  const subtotal = cartItems.reduce((sum, item) => {
    return sum + parseFloat(item.unitPrice ?? item.price ?? "0") * item.quantity;
  }, 0);

  const storeCurrency = cartItems[0]?.currency ?? "USD";
  const viewerCurrency = await getUserPreferredCurrency(session.user.id);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        userName={session?.user?.name ?? undefined}
        userImage={session?.user?.image ?? null}
        cartCount={cartItems.length}
      />
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-3 mb-8">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/marketplace"><ArrowLeft className="size-4" /></Link>
          </Button>
          <h1 className="text-2xl font-semibold">Shopping Cart</h1>
          {cartItems.length > 0 && (
            <span className="text-sm text-muted-foreground">({cartItems.length} item{cartItems.length !== 1 ? "s" : ""})</span>
          )}
        </div>

        {cartItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <ShoppingCart className="size-16 text-muted-foreground/20 mb-4" />
            <h2 className="text-xl font-medium mb-2">Your cart is empty</h2>
            <p className="text-muted-foreground mb-6">Add some products from the marketplace</p>
            <Button asChild>
              <Link href="/marketplace">Browse Products</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Items */}
            <div className="lg:col-span-2 space-y-3">
              {cartItems.map((item) => (
                <CartItemRow key={item.id} item={item} currency={item.currency ?? displayCurrency} />
              ))}
            </div>

            {/* Summary */}
            <div>
              <CartSummary
                subtotal={subtotal}
                currency={storeCurrency}
                viewerCurrency={viewerCurrency}
                cartId={cartRecord?.id}
                itemCount={cartItems.length}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
