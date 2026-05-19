import { db } from "@/db"
import { buyer, supplier } from "@/dbs/schema"
import { eq } from "drizzle-orm"

/** Currency chosen during onboarding (buyer or seller). */
export async function getUserPreferredCurrency(
  userId: string
): Promise<string> {
  const [seller] = await db
    .select({ currency: supplier.currency })
    .from(supplier)
    .where(eq(supplier.userId, userId))
    .limit(1)

  if (seller?.currency) return seller.currency

  const [buyerProfile] = await db
    .select({ preferredCurrency: buyer.preferredCurrency })
    .from(buyer)
    .where(eq(buyer.userId, userId))
    .limit(1)

  return buyerProfile?.preferredCurrency ?? "USD"
}
