import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { supplier } from "@/dbs/schema";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { SupplierSettingsForm } from "@/components/dashboard/supplier-settings-form";

export default async function DashboardSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  const [supplierProfile] = await db
    .select()
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1);

  if (!supplierProfile) redirect("/onboarding");

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold">Store Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage your store profile and information</p>
      </div>
      <SupplierSettingsForm supplier={supplierProfile} />
    </div>
  );
}
