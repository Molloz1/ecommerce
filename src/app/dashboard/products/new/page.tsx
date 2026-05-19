import { redirect } from "next/navigation"
import { ProductForm } from "@/components/dashboard/product-form"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { requireAuth } from "@/lib/auth-session"
import { db } from "@/db"
import { supplier } from "@/dbs/schema"
import { eq } from "drizzle-orm"

export default async function NewProductPage() {
  const session = await requireAuth("/dashboard/products/new")

  const [supplierProfile] = await db
    .select({ currency: supplier.currency })
    .from(supplier)
    .where(eq(supplier.userId, session.user.id))
    .limit(1)

  if (!supplierProfile) redirect("/onboarding")

  const currency = supplierProfile.currency ?? "USD"

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/products">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold">Add Product</h1>
          <p className="text-sm text-muted-foreground">
            Create a listing — prices in {currency}
          </p>
        </div>
      </div>
      <ProductForm currency={currency} />
    </div>
  )
}
