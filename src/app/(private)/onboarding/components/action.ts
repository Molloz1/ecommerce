"use server"

import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { headers } from "next/headers";
import { OnboardingState } from "@/types/onboarding"
import { db } from "@/db"
import { currency, location, onboardingTable, organization } from "@/dbs/schema/onboardingTable"
import { eq } from "drizzle-orm"

export async function completeOnboarding(data: OnboardingState) {
  const session = await auth.api.getSession({
      headers: await headers() // you need to pass the headers object.
      })
      if(!session){
          redirect("/signin")
      }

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
      .values({
        code: data.location.currencyCode,
        name: data.location.currencyName,
      })
      .returning({ id: currency.id })
    currencyId = newCurrency.id
  }

  // 2. Create location
  const [newLocation] = await db
    .insert(location)
    .values({
      city: data.location.city,
      country: data.location.country,
      currencyId,
    })
    .returning({ id: location.id })

  // 3. Create organization (suppliers only)
  if (data.userType === "supplier" && data.organization.name) {
    await db.insert(organization).values({
      name: data.organization.name,
      description: data.organization.description || null,
      locationId: newLocation.id,
    })
  }

// 4. Mark onboarding complete
await db
  .insert(onboardingTable)
  .values({
    userId,
    step: "complete",
    isCompleted: true,
    userType: data.userType === "supplier" ? "seller" : data.userType,
  })
  .onConflictDoUpdate({
    target: onboardingTable.userId,
    set: {
      step: "complete",
      isCompleted: true,
      userType: data.userType === "supplier" ? "seller" : data.userType,
    },
  })
  redirect("/dashboard")
}