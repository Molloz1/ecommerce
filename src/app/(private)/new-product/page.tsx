import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { ProductForm } from "./_components/product-form"


export default async function NewProductPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/signin")

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <Button variant="ghost" size="sm" asChild className="mb-6">
        <Link href="/supplier/products">
          <ArrowLeft className="mr-2 size-4" /> Back to products
        </Link>
      </Button>

      <div className="mb-8">
        <h1 className="text-2xl font-bold">Add New Product</h1>
        <p className="text-muted-foreground text-sm">Fill in the details to list your product</p>
      </div>

      <ProductForm mode="create" />
    </div>
  )
}