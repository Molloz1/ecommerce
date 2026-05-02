import Link from "next/link"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import { cart, cartItem } from "@/dbs/schema/cart"
import { buyer } from "@/dbs/schema/buyers"
import { product } from "@/dbs/schema/products"
import { supplier } from "@/dbs/schema/suppliers"
import { eq } from "drizzle-orm"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ShoppingCart, ArrowRight, ArrowLeft } from "lucide-react"
import { CartItemRow } from "./_components/cart-item-row"
import { CartSummary } from "./_components/cart-summary"


async function getCart(userId: string) {
  const [buyerRecord] = await db
    .select()
    .from(buyer)
    .where(eq(buyer.userId, userId))
    .limit(1)

  if (!buyerRecord) return null

  const [userCart] = await db
    .select()
    .from(cart)
    .where(eq(cart.buyerId, buyerRecord.id))
    .limit(1)

  if (!userCart) return null

  const items = await db
    .select({
      id: cartItem.id,
      cartId: cartItem.cartId,
      productId: cartItem.productId,
      quantity: cartItem.quantity,
      unitPrice: cartItem.unitPrice,
      productName: product.name,
      productPrice: product.price,
      productStock: product.stock,
      productThumbnail: product.thumbnailUrl,
      productImages: product.images,
      productIsActive: product.isActive,
      supplierStoreName: supplier.storeName,
    })
    .from(cartItem)
    .leftJoin(product, eq(cartItem.productId, product.id))
    .leftJoin(supplier, eq(product.supplierId, supplier.id))
    .where(eq(cartItem.cartId, userCart.id))

  return { ...userCart, items }
}

export default async function CartPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  const userCart = await getCart(session.user.id)

  if (!userCart || userCart.items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-2xl flex flex-col items-center text-center gap-6">
        <div className="size-20 rounded-full bg-muted flex items-center justify-center">
          <ShoppingCart className="size-8 text-muted-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-bold mb-2">Your cart is empty</h1>
          <p className="text-muted-foreground">Looks like you haven&apos;t added anything yet.</p>
        </div>
        <Button asChild>
          <Link href="/products">
            <ArrowLeft className="mr-2 size-4" /> Browse Products
          </Link>
        </Button>
      </div>
    )
  }

  const subtotal = userCart.items.reduce((sum, item) => {
    const price = item.unitPrice ?? item.productPrice ?? "0"
    return sum + parseFloat(price) * item.quantity
  }, 0)

  const discount = parseFloat(userCart.discountAmount ?? "0")
  const shipping = subtotal >= 50 ? 0 : 9.99
  const tax = subtotal * 0.08
  const total = subtotal - discount + shipping + tax

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="flex items-center gap-3 mb-8">
        <h1 className="text-2xl font-bold">Shopping Cart</h1>
        <span className="text-muted-foreground text-sm">({userCart.items.length} items)</span>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Items */}
        <div className="lg:col-span-2 space-y-3">
          {userCart.items.map((item) => (
            <CartItemRow key={item.id} item={item} />
          ))}

          <div className="pt-4 flex items-center justify-between">
            <Button variant="ghost" asChild>
              <Link href="/products">
                <ArrowLeft className="mr-2 size-4" /> Continue Shopping
              </Link>
            </Button>
          </div>
        </div>

        {/* Summary */}
        <CartSummary
          cartId={userCart.id}
          subtotal={subtotal}
          discount={discount}
          shipping={shipping}
          tax={tax}
          total={total}
          couponCode={userCart.couponCode}
        />
      </div>
    </div>
  )
}