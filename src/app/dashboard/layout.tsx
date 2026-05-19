import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth-session";
import { db } from "@/db";
import { onboardingTable, supplier } from "@/dbs/schema";
import { eq } from "drizzle-orm";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";


export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAuth("/dashboard");

  const [onboarding] = await db
    .select({ userType: onboardingTable.userType, isCompleted: onboardingTable.isCompleted })
    .from(onboardingTable)
    .where(eq(onboardingTable.userId, session.user.id))
    .limit(1);

  if (!onboarding?.isCompleted) redirect("/onboarding");
  if (onboarding.userType !== "seller") redirect("/marketplace");

  const [supplierProfile] = await db
    .select({ storeName: supplier.storeName, id: supplier.id })
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1);

  return (
    <DashboardShell
      storeName={supplierProfile?.storeName}
      userName={session.user.name}
      userImage={session.user.image ?? null}
    >
      {children}
    </DashboardShell>
  );
}