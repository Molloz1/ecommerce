"use server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { supplier } from "@/dbs/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function updateSupplierSettings(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  await db
    .update(supplier)
    .set({
      storeName: formData.get("storeName") as string,
      storeDescription: formData.get("storeDescription") as string || null,
      businessName: formData.get("businessName") as string || null,
      country: formData.get("country") as string || null,
      currency: formData.get("currency") as string || "USD",
    })
    .where(eq(supplier.userId, session.user.id));

  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard");
}
