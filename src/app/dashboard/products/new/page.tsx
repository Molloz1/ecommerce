import { ProductForm } from "@/components/dashboard/product-form";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NewProductPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/products"><ArrowLeft className="size-4" /></Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold">Add Product</h1>
          <p className="text-sm text-muted-foreground">Create a new product listing</p>
        </div>
      </div>
      <ProductForm />
    </div>
  );
}
