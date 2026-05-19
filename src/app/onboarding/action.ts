"use server"

import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { OnboardingState } from "@/types/onboarding"
import { db } from "@/db"
import { currency, location, onboardingTable, organization, supplier, buyer } from "@/dbs/schema"
import { eq } from "drizzle-orm"

export async function completeOnboarding(data: OnboardingState) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  const userId = session.user.id

  // 1. Upsert currency
  const [existingCurrency] = await db
    .select()
    .from(currency)
    .where(eq(currency.code, data.location.currencyCode))
    .limit(1)

  let currencyId: string
  if (existingCurrency) {
    currencyId = existingCurrency.id
  } else {
    const [newCurrency] = await db
      .insert(currency)
      .values({ code: data.location.currencyCode, name: data.location.currencyName })
      .returning({ id: currency.id })
    currencyId = newCurrency.id
  }

  // 2. Create location
  const [newLocation] = await db
    .insert(location)
    .values({ city: data.location.city, country: data.location.country, currencyId })
    .returning({ id: location.id })

  // 3. Create organization (suppliers only) and supplier profile
  if (data.userType === "supplier" && data.organization.name) {
    await db.insert(organization).values({
      name: data.organization.name,
      description: data.organization.description || null,
      locationId: newLocation.id,
    })

    // Create supplier profile
    await db
      .insert(supplier)
      .values({
        userId,
        storeName: data.organization.name,
        storeDescription: data.organization.description || null,
        country: data.location.country,
        currency: data.location.currencyCode,
      })
      .onConflictDoNothing()
  }

  // 4. Create buyer profile for buyer role
  if (data.userType === "buyer") {
    await db
      .insert(buyer)
      .values({
        userId,
        preferredCurrency: data.location.currencyCode,
      })
      .onConflictDoUpdate({
        target: buyer.userId,
        set: { preferredCurrency: data.location.currencyCode },
      })
  }

  // 5. Mark onboarding complete
  await db
    .insert(onboardingTable)
    .values({
      userId,
      step: "completed",
      isCompleted: true,
      userType: data.userType === "supplier" ? "seller" : "buyer",
    })
    .onConflictDoUpdate({
      target: onboardingTable.userId,
      set: {
        step: "completed",
        isCompleted: true,
        userType: data.userType === "supplier" ? "seller" : "buyer",
      },
    })

  redirect(data.userType === "supplier" ? "/dashboard" : "/marketplace")
}
