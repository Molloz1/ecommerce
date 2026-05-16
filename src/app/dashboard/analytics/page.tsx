import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import {
  supplier, product, supplierPayout,
  review, order, orderItem, payment,
} from "@/dbs/schema"
import { eq, desc, count, sum } from "drizzle-orm"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  TrendingUp, Star, DollarSign,
  Package, BarChart3, ShoppingBag,
  Clock, CheckCircle,
} from "lucide-react"
import { formatPrice } from "@/lib/currency"
import { cn } from "@/lib/utils"

const STATUS_COLOR: Record<string, string> = {
  pending:    "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  processing: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  succeeded:  "bg-green-500/10 text-green-600 border-green-500/20",
  failed:     "bg-red-500/10 text-red-600 border-red-500/20",
}

export default async function AnalyticsPage() {
  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null)
  if (!session) redirect("/signin")

  const [supplierProfile] = await db
    .select()
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1)

  if (!supplierProfile) redirect("/onboarding")

  const currency = supplierProfile.currency ?? "USD"

  // ── Products ──────────────────────────────────────────────────────────────
  const products = await db
    .select({
      id:           product.id,
      name:         product.name,
      price:        product.price,
      stock:        product.stock,
      rating:       product.rating,
      totalReviews: product.totalReviews,
      isActive:     product.isActive,
    })
    .from(product)
    .where(eq(product.supplierId, supplierProfile.id))
    .orderBy(desc(product.totalReviews))

  // ── Payouts ───────────────────────────────────────────────────────────────
  const payouts = await db
    .select()
    .from(supplierPayout)
    .where(eq(supplierPayout.supplierId, supplierProfile.id))
    .orderBy(desc(supplierPayout.createdAt))

  // ── Order items belonging to this supplier ────────────────────────────────
  const myOrderItems = await db
    .select({
      id:            orderItem.id,
      quantity:      orderItem.quantity,
      totalPrice:    orderItem.totalPrice,
      supplierEarnings: orderItem.supplierEarnings,
      status:        orderItem.status,
      createdAt:     orderItem.createdAt,
      productName:   product.name,
      orderId:       orderItem.orderId,
    })
    .from(orderItem)
    .innerJoin(product, eq(orderItem.productId, product.id))
    .where(eq(product.supplierId, supplierProfile.id))
    .orderBy(desc(orderItem.createdAt))
    .limit(20)

  // ── Reviews ───────────────────────────────────────────────────────────────
  const reviews = await db
    .select({ rating: review.rating })
    .from(review)
    .innerJoin(product, eq(review.productId, product.id))
    .where(eq(product.supplierId, supplierProfile.id))

  // ── Computed totals ───────────────────────────────────────────────────────
  const totalPayoutAmount = payouts.reduce(
    (s, p) => s + parseFloat(p.amount),
    0
  )
  const pendingPayouts = payouts.filter((p) => p.status === "pending")
  const pendingAmount = pendingPayouts.reduce(
    (s, p) => s + parseFloat(p.amount),
    0
  )
  const succeededAmount = payouts
    .filter((p) => p.status === "succeeded")
    .reduce((s, p) => s + parseFloat(p.amount), 0)

  const totalOrders    = myOrderItems.length
  const totalItemsSold = myOrderItems.reduce((s, i) => s + i.quantity, 0)
  const totalRevenue   = myOrderItems.reduce(
    (s, i) => s + parseFloat(i.supplierEarnings ?? i.totalPrice ?? "0"),
    0
  )

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : 0

  // ── Monthly revenue (last 6 months) ──────────────────────────────────────
  const monthlyData: Record<string, number> = {}
  for (const item of myOrderItems) {
    if (!item.createdAt) continue
    const key = new Date(item.createdAt).toLocaleDateString("en-US", {
      month: "short", year: "2-digit",
    })
    monthlyData[key] = (monthlyData[key] ?? 0) +
      parseFloat(item.supplierEarnings ?? item.totalPrice ?? "0")
  }

  const statCards = [
    {
      label: "Total Earnings",
      value: formatPrice(totalRevenue, currency),
      sub: "From all order items",
      icon: DollarSign,
      highlight: true,
    },
    {
      label: "Pending Payout",
      value: formatPrice(pendingAmount, currency),
      sub: `${pendingPayouts.length} payout${pendingPayouts.length !== 1 ? "s" : ""} queued`,
      icon: Clock,
      highlight: false,
    },
    {
      label: "Paid Out",
      value: formatPrice(succeededAmount, currency),
      sub: "Via Stripe Connect",
      icon: CheckCircle,
      highlight: false,
    },
    {
      label: "Total Products",
      value: products.length,
      sub: `${products.filter((p) => p.isActive).length} active`,
      icon: Package,
      highlight: false,
    },
    {
      label: "Orders Received",
      value: totalOrders,
      sub: `${totalItemsSold} items sold`,
      icon: ShoppingBag,
      highlight: false,
    },
    {
      label: "Store Rating",
      value: reviews.length > 0 ? avgRating.toFixed(1) : "—",
      sub: `${reviews.length} review${reviews.length !== 1 ? "s" : ""}`,
      icon: Star,
      highlight: false,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Your store performance overview · currency: {currency}
        </p>
      </div>

      {/* ── Stats grid ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {statCards.map(({ label, value, sub, icon: Icon, highlight }) => (
          <Card
            key={label}
            className={cn(
              "border-border",
              highlight && "border-primary/30 bg-primary/5"
            )}
          >
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className={cn("text-2xl font-bold mt-1", highlight && "text-primary")}>
                    {value}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
                </div>
                <div
                  className={cn(
                    "size-9 rounded-lg flex items-center justify-center",
                    highlight ? "bg-primary/20" : "bg-primary/10"
                  )}
                >
                  <Icon className={cn("size-4", highlight ? "text-primary" : "text-primary")} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* ── Recent order items ───────────────────────────────────────────── */}
        <Card className="border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <ShoppingBag className="size-4" /> Recent Sales
            </CardTitle>
          </CardHeader>
          <CardContent>
            {myOrderItems.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No sales yet — your earnings will appear here after customers
                complete checkout.
              </p>
            ) : (
              <div className="space-y-2">
                {myOrderItems.slice(0, 8).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between py-2"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {item.productName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Qty {item.quantity} ·{" "}
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString()
                          : "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                      <span className="text-sm font-semibold">
                        {formatPrice(
                          parseFloat(item.supplierEarnings ?? item.totalPrice ?? "0"),
                          currency
                        )}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-xs capitalize",
                          STATUS_COLOR[item.status ?? ""] ?? ""
                        )}
                      >
                        {item.status ?? "pending"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Payout history ───────────────────────────────────────────────── */}
        <Card className="border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <DollarSign className="size-4" /> Payout History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {payouts.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <DollarSign className="size-8 text-muted-foreground/20 mx-auto" />
                <p className="text-sm text-muted-foreground">
                  No payouts yet.
                </p>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Payouts are created automatically when a buyer completes
                  checkout. They will appear here once a payment is processed.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {payouts.slice(0, 10).map((p, i) => (
                  <div key={p.id}>
                    <div className="flex items-center justify-between py-2">
                      <div>
                        <p className="text-sm font-medium">
                          {formatPrice(parseFloat(p.amount), p.currency ?? currency)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Platform fee:{" "}
                          {formatPrice(
                            parseFloat(p.platformFee),
                            p.currency ?? currency
                          )}{" "}
                          ·{" "}
                          {p.createdAt
                            ? new Date(p.createdAt).toLocaleDateString()
                            : "—"}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-xs capitalize",
                          STATUS_COLOR[p.status] ?? "text-muted-foreground"
                        )}
                      >
                        {p.status}
                      </Badge>
                    </div>
                    {i < Math.min(payouts.length, 10) - 1 && (
                      <Separator />
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Top products ────────────────────────────────────────────────────── */}
      <Card className="border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="size-4" /> Product Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          {products.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No products yet.
            </p>
          ) : (
            <div className="space-y-3">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-4 py-2 border-b border-border last:border-0"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      {!p.isActive && (
                        <Badge variant="secondary" className="text-xs">
                          Inactive
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                      <span>
                        {formatPrice(parseFloat(p.price), currency)}
                      </span>
                      <span>{p.stock} in stock</span>
                      {(p.totalReviews ?? 0) > 0 && (
                        <span className="flex items-center gap-0.5">
                          <Star className="size-2.5 fill-primary text-primary" />
                          {(p.rating ?? 0).toFixed(1)} ({p.totalReviews})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
