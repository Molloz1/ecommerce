import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { db } from "@/db"
import { onboardingTable, buyer, supplier, order } from "@/dbs/schema"
import { eq, count } from "drizzle-orm"
import { AccountPageClient } from "@/components/account/account-page-client"

export default async function AccountPage() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null)
  if (!session) redirect("/signin")

  const [onboarding] = await db
    .select({ userType: onboardingTable.userType })
    .from(onboardingTable)
    .where(eq(onboardingTable.userId, session.user.id))
    .limit(1)

  const userType = (onboarding?.userType ?? "buyer") as "buyer" | "seller"

  // Order stats for buyers
  let orderCount = 0
  let buyerProfile: { id: string; stripeCustomerId: string | null } | null = null

  if (userType === "buyer") {
    const [bp] = await db
      .select({ id: buyer.id, stripeCustomerId: buyer.stripeCustomerId })
      .from(buyer)
      .where(eq(buyer.userId, session.user.id))
      .limit(1)

    buyerProfile = bp ?? null

    if (buyerProfile) {
      const [{ total }] = await db
        .select({ total: count() })
        .from(order)
        .where(eq(order.buyerId, buyerProfile.id))
      orderCount = total
    }
  }

  // Store info for sellers
  let supplierProfile: { storeName: string; rating: number; totalReviews: number } | null = null
  if (userType === "seller") {
    const [sp] = await db
      .select({ storeName: supplier.storeName, rating: supplier.rating, totalReviews: supplier.totalReviews })
      .from(supplier)
      .where(eq(supplier.userId, session.user.id))
      .limit(1)
    supplierProfile = sp ?? null
  }

  return (
    <AccountPageClient
      user={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image ?? null,
        emailVerified: session.user.emailVerified,
        twoFactorEnabled: session.user.twoFactorEnabled ?? false,
      }}
      userType={userType}
      orderCount={orderCount}
      supplierProfile={supplierProfile}
    />
  )
}
