"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { createProduct, updateProduct } from "../_actions/product-actions"
import type { Product, ProductCategory } from "@/types/onboarding"

const CATEGORIES: { label: string; value: ProductCategory }[] = [
  { label: "Electronics", value: "electronics" },
  { label: "Clothing", value: "clothing" },
  { label: "Food", value: "food" },
  { label: "Home", value: "home" },
  { label: "Beauty", value: "beauty" },
  { label: "Sports", value: "sports" },
  { label: "Books", value: "books" },
  { label: "Toys", value: "toys" },
  { label: "Automotive", value: "automotive" },
  { label: "Other", value: "other" },
]

interface Props {
  product?: Product
  mode: "create" | "edit"
}

export function ProductForm({ product, mode }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    price: product?.price ?? "",
    compareAtPrice: product?.compareAtPrice ?? "",
    stock: product?.stock ?? 0,
    sku: product?.sku ?? "",
    category: product?.category ?? "",
    thumbnailUrl: product?.thumbnailUrl ?? "",
    weight: product?.weight ?? "",
    isActive: product?.isActive ?? true,
    isFeatured: product?.isFeatured ?? false,
    tagsInput: (product?.tags ?? []).join(", "),
    imagesInput: (product?.images ?? []).join("\n"),
  })

  function update(field: string, value: any) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name || !form.price) {
      toast.error("Name and price are required")
      return
    }

    setLoading(true)
    try {
      const data = {
        name: form.name,
        description: form.description || undefined,
        price: form.price,
        compareAtPrice: form.compareAtPrice || undefined,
        stock: Number(form.stock),
        sku: form.sku || undefined,
        category: (form.category as ProductCategory) || undefined,
        thumbnailUrl: form.thumbnailUrl || undefined,
        weight: form.weight ? Number(form.weight) : undefined,
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        tags: form.tagsInput
          ? form.tagsInput.split(",").map((t) => t.trim()).filter(Boolean)
          : undefined,
        images: form.imagesInput
          ? form.imagesInput.split("\n").map((u) => u.trim()).filter(Boolean)
          : undefined,
      }

      if (mode === "create") {
        await createProduct(data)
      } else if (product) {
        await updateProduct(product.id, data)
        toast.success("Product updated")
        router.refresh()
      }
    } catch (err: any) {
      toast.error(err.message ?? "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      {/* Basic Info */}
      <div className="space-y-4">
        <h2 className="font-semibold">Basic Information</h2>
        <div className="space-y-2">
          <Label htmlFor="name">Product Name *</Label>
          <Input
            id="name"
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            placeholder="e.g. Wireless Bluetooth Headphones"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            placeholder="Describe your product..."
            rows={4}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select value={form.category} onValueChange={(v) => update("category", v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sku">SKU</Label>
            <Input
              id="sku"
              value={form.sku}
              onChange={(e) => update("sku", e.target.value)}
              placeholder="e.g. WBH-001"
            />
          </div>
        </div>
      </div>

      <Separator />

      {/* Pricing & Stock */}
      <div className="space-y-4">
        <h2 className="font-semibold">Pricing & Inventory</h2>
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="price">Price (USD) *</Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              min="0"
              value={form.price}
              onChange={(e) => update("price", e.target.value)}
              placeholder="0.00"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="compareAtPrice">Compare at Price</Label>
            <Input
              id="compareAtPrice"
              type="number"
              step="0.01"
              min="0"
              value={form.compareAtPrice}
              onChange={(e) => update("compareAtPrice", e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="stock">Stock *</Label>
            <Input
              id="stock"
              type="number"
              min="0"
              value={form.stock}
              onChange={(e) => update("stock", e.target.value)}
              required
            />
          </div>
        </div>
      </div>

      <Separator />

      {/* Media */}
      <div className="space-y-4">
        <h2 className="font-semibold">Media</h2>
        <div className="space-y-2">
          <Label htmlFor="thumbnailUrl">Thumbnail URL</Label>
          <Input
            id="thumbnailUrl"
            type="url"
            value={form.thumbnailUrl}
            onChange={(e) => update("thumbnailUrl", e.target.value)}
            placeholder="https://..."
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="imagesInput">Additional Image URLs (one per line)</Label>
          <Textarea
            id="imagesInput"
            value={form.imagesInput}
            onChange={(e) => update("imagesInput", e.target.value)}
            placeholder={"https://image1.jpg\nhttps://image2.jpg"}
            rows={3}
          />
        </div>
      </div>

      <Separator />

      {/* Tags & Shipping */}
      <div className="space-y-4">
        <h2 className="font-semibold">Details</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="tagsInput">Tags (comma-separated)</Label>
            <Input
              id="tagsInput"
              value={form.tagsInput}
              onChange={(e) => update("tagsInput", e.target.value)}
              placeholder="wireless, gaming, portable"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="weight">Weight (kg)</Label>
            <Input
              id="weight"
              type="number"
              step="0.01"
              min="0"
              value={form.weight}
              onChange={(e) => update("weight", e.target.value)}
              placeholder="0.5"
            />
          </div>
        </div>
      </div>

      <Separator />

      {/* Visibility */}
      <div className="space-y-3">
        <h2 className="font-semibold">Visibility</h2>
        <div className="flex items-center justify-between">
          <div>
            <Label>Active</Label>
            <p className="text-xs text-muted-foreground">Product is visible on the storefront</p>
          </div>
          <Switch
            checked={form.isActive}
            onCheckedChange={(v) => update("isActive", v)}
          />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <Label>Featured</Label>
            <p className="text-xs text-muted-foreground">Show on homepage featured section</p>
          </div>
          <Switch
            checked={form.isFeatured}
            onCheckedChange={(v) => update("isFeatured", v)}
          />
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="size-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              {mode === "create" ? "Creating..." : "Saving..."}
            </span>
          ) : mode === "create" ? "Create Product" : "Save Changes"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  )
}