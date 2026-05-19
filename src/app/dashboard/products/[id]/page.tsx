import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { product, supplier } from "@/dbs/schema";
import { eq, and } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { ProductForm } from "@/components/dashboard/product-form";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) redirect("/signin");

  const [supplierProfile] = await db
    .select({ id: supplier.id, currency: supplier.currency })
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1);

  if (!supplierProfile) redirect("/onboarding");

  const [productData] = await db
    .select()
    .from(product)
    .where(and(eq(product.id, id), eq(product.supplierId, supplierProfile.id)))
    .limit(1);

  if (!productData) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/products"><ArrowLeft className="size-4" /></Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold">Edit Product</h1>
          <p className="text-sm text-muted-foreground">{productData.name}</p>
        </div>
      </div>
      <ProductForm
        product={productData}
        currency={supplierProfile.currency ?? "USD"}
      />
    </div>
  );
}
