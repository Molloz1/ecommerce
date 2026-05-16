import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { onboardingTable, cart, cartItem, buyer } from "@/dbs/schema";
import { eq, count } from "drizzle-orm";
import { Navbar } from "@/components/shared/navbar";

export default async function MarketplaceLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);

  let cartCount = 0;
  let userType: "buyer" | "seller" | null = null;

  if (session?.user) {
    // Get user type from onboarding
    const [onboarding] = await db
      .select({ userType: onboardingTable.userType })
      .from(onboardingTable)
      .where(eq(onboardingTable.userId, session.user.id))
      .limit(1);

    userType = (onboarding?.userType as "buyer" | "seller" | null) ?? null;

    // Get cart count
    const [buyerProfile] = await db
      .select({ id: buyer.id })
      .from(buyer)
      .where(eq(buyer.userId, session.user.id))
      .limit(1);

    if (buyerProfile) {
      const [cartRecord] = await db
        .select({ id: cart.id })
        .from(cart)
        .where(eq(cart.buyerId, buyerProfile.id))
        .limit(1);

      if (cartRecord) {
        const [countResult] = await db
          .select({ count: count() })
          .from(cartItem)
          .where(eq(cartItem.cartId, cartRecord.id));
        cartCount = countResult?.count ?? 0;
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        cartCount={cartCount}
        userType={userType}
        userName={session?.user?.name ?? undefined}
        userImage={session?.user?.image ?? null}
      />
      <main className="flex-1">{children}</main>
    </div>
  );
}
