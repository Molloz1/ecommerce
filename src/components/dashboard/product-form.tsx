"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, Plus, X, ImageOff, ExternalLink } from "lucide-react"
import { createProduct, updateProduct } from "@/app/dashboard/products/actions"
import { toast } from "sonner"

const CATEGORIES = [
  "electronics", "clothing", "food", "home", "beauty",
  "sports", "books", "toys", "automotive", "other",
]

interface ProductFormProps {
  product?: {
    id: string
    name: string
    description: string | null
    price: string
    compareAtPrice: string | null
    stock: number
    category: string | null
    sku: string | null
    tags: string[] | null
    thumbnailUrl: string | null
    images: string[] | null
    isActive: boolean | null
    isFeatured: boolean | null
  }
}

export function ProductForm({ product }: ProductFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [isActive, setIsActive] = useState(product?.isActive ?? true)
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false)

  // Thumbnail state
  const [thumbnailUrl, setThumbnailUrl] = useState(product?.thumbnailUrl ?? "")
  const [thumbnailInput, setThumbnailInput] = useState(product?.thumbnailUrl ?? "")

  // Extra images state — stored as array of URLs
  const [images, setImages] = useState<string[]>(product?.images ?? [])
  const [imageInput, setImageInput] = useState("")

  const addImage = () => {
    const url = imageInput.trim()
    if (!url) return
    if (!url.startsWith("http")) { toast.error("Enter a valid URL starting with http"); return }
    if (images.includes(url)) { toast.error("Image already added"); return }
    setImages((prev) => [...prev, url])
    setImageInput("")
  }

  const removeImage = (url: string) =>
    setImages((prev) => prev.filter((i) => i !== url))

  const applyThumbnail = () => {
    const url = thumbnailInput.trim()
    if (url && !url.startsWith("http")) { toast.error("Enter a valid URL"); return }
    setThumbnailUrl(url)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    formData.set("isActive", isActive.toString())
    formData.set("isFeatured", isFeatured.toString())
    // Inject managed image values
    formData.set("thumbnailUrl", thumbnailUrl)
    formData.set("images", images.join(","))

    try {
      if (product) {
        await updateProduct(product.id, formData)
      } else {
        await createProduct(formData)
      }
      toast.success(product ? "Product updated" : "Product created")
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong")
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Main info (left 2/3) ─────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Core product info */}
          <Card className="border-border">
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Product Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product name *</Label>
                <Input
                  id="name" name="name"
                  defaultValue={product?.name}
                  required placeholder="e.g. Wireless Headphones"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description" name="description"
                  defaultValue={product?.description ?? ""}
                  placeholder="Describe your product…" rows={4}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Price *</Label>
                  <Input
                    id="price" name="price" type="number"
                    step="0.01" min="0"
                    defaultValue={product?.price}
                    required placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="compareAtPrice">Compare at price</Label>
                  <Input
                    id="compareAtPrice" name="compareAtPrice"
                    type="number" step="0.01" min="0"
                    defaultValue={product?.compareAtPrice ?? ""}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="stock">Stock quantity *</Label>
                  <Input
                    id="stock" name="stock" type="number" min="0"
                    defaultValue={product?.stock ?? 0} required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sku">SKU</Label>
                  <Input
                    id="sku" name="sku"
                    defaultValue={product?.sku ?? ""}
                    placeholder="e.g. PROD-001"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">Tags (comma separated)</Label>
                <Input
                  id="tags" name="tags"
                  defaultValue={product?.tags?.join(", ") ?? ""}
                  placeholder="wireless, gaming, premium"
                />
              </div>
            </CardContent>
          </Card>

          {/* ── Thumbnail ─────────────────────────────────────────────── */}
          <Card className="border-border">
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Thumbnail</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                {/* Preview */}
                <div className="w-24 h-24 rounded-xl overflow-hidden bg-muted border border-border flex-shrink-0 flex items-center justify-center">
                  {thumbnailUrl ? (
                    <img
                      src={thumbnailUrl}
                      alt="Thumbnail preview"
                      className="w-full h-full object-cover"
                      onError={() => setThumbnailUrl("")}
                    />
                  ) : (
                    <ImageOff className="size-6 text-muted-foreground/30" />
                  )}
                </div>

                {/* URL input */}
                <div className="flex-1 space-y-2">
                  <Label>Image URL</Label>
                  <div className="flex gap-2">
                    <Input
                      value={thumbnailInput}
                      onChange={(e) => setThumbnailInput(e.target.value)}
                      placeholder="https://example.com/image.jpg"
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyThumbnail())}
                    />
                    <Button type="button" variant="outline" onClick={applyThumbnail} className="shrink-0">
                      Apply
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Main image shown on product cards and listings
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ── Extra images ──────────────────────────────────────────── */}
          <Card className="border-border">
            <CardHeader className="pb-4">
              <CardTitle className="text-base">
                Product Images
                {images.length > 0 && (
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    {images.length} image{images.length !== 1 ? "s" : ""}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Add image row */}
              <div className="flex gap-2">
                <Input
                  value={imageInput}
                  onChange={(e) => setImageInput(e.target.value)}
                  placeholder="https://example.com/photo.jpg"
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addImage())}
                />
                <Button type="button" variant="outline" onClick={addImage} className="shrink-0 gap-1.5">
                  <Plus className="size-3.5" /> Add
                </Button>
              </div>

              {/* Image grid */}
              {images.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {images.map((url, i) => (
                    <div key={i} className="relative group aspect-square rounded-lg overflow-hidden bg-muted border border-border">
                      <img
                        src={url}
                        alt={`Product image ${i + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => (e.currentTarget.style.display = "none")}
                      />
                      {/* Overlay actions */}
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-md bg-white/20 hover:bg-white/30 transition-colors"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ExternalLink className="size-3 text-white" />
                        </a>
                        <button
                          type="button"
                          onClick={() => removeImage(url)}
                          className="p-1.5 rounded-md bg-white/20 hover:bg-destructive/80 transition-colors"
                        >
                          <X className="size-3 text-white" />
                        </button>
                      </div>
                      {/* Index badge */}
                      <div className="absolute top-1 left-1 size-4 rounded bg-black/60 flex items-center justify-center text-[10px] text-white font-medium">
                        {i + 1}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border-2 border-dashed border-border rounded-xl py-8 text-center">
                  <ImageOff className="size-8 text-muted-foreground/20 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">No images added yet</p>
                  <p className="text-xs text-muted-foreground">Add URLs above — shown in the product gallery</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Sidebar (right 1/3) ──────────────────────────────────────── */}
        <div className="space-y-4">

          {/* Category */}
          <Card className="border-border">
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Category</CardTitle>
            </CardHeader>
            <CardContent>
              <Select name="category" defaultValue={product?.category ?? ""}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat} className="capitalize">
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Visibility toggles */}
          <Card className="border-border">
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Visibility</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Active</p>
                  <p className="text-xs text-muted-foreground">Visible in marketplace</p>
                </div>
                <Switch checked={isActive} onCheckedChange={setIsActive} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Featured</p>
                  <p className="text-xs text-muted-foreground">Highlighted in listings</p>
                </div>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              </div>
            </CardContent>
          </Card>

          {/* Thumbnail mini-preview in sidebar */}
          {thumbnailUrl && (
            <Card className="border-border overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Preview</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <img
                  src={thumbnailUrl}
                  alt="Thumbnail"
                  className="w-full aspect-square object-cover"
                />
              </CardContent>
            </Card>
          )}

          {/* Submit / Cancel */}
          <div className="flex flex-col gap-2">
            <Button type="submit" disabled={loading} className="w-full">
              {loading && <Loader2 className="size-4 animate-spin mr-2" />}
              {product ? "Save changes" : "Create product"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}
