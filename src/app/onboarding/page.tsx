import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { onboardingTable } from "@/dbs/schema";
import { eq } from "drizzle-orm";
import { Onboarding } from "@/components/onboarding/onboarding";

export default async function OnboardingPage() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  // If already completed, redirect
  const [existing] = await db
    .select({ isCompleted: onboardingTable.isCompleted, userType: onboardingTable.userType })
    .from(onboardingTable)
    .where(eq(onboardingTable.userId, session.user.id))
    .limit(1);

  if (existing?.isCompleted) {
    redirect(existing.userType === "seller" ? "/dashboard" : "/marketplace");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Onboarding />
    </div>
  );
}
