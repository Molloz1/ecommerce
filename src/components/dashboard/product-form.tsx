"use client"

import { useState, useRef } from "react"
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
import { Progress } from "@/components/ui/progress"
import {
  Loader2, Upload, X, ImageOff,
  ExternalLink, Star,
} from "lucide-react"
import { createProduct, updateProduct } from "@/app/dashboard/products/actions"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { getMinimumListPrice, minimumLabel, INTEGER_MAJOR_CURRENCIES } from "@/lib/currency"

const CATEGORIES = [
  "electronics", "clothing", "food", "home", "beauty",
  "sports", "books", "toys", "automotive", "other",
]

interface UploadedImage {
  id: string
  url: string          // /api/images/{id}
  name: string
  isThumbnail: boolean
}

interface ProductFormProps {
  /** Seller currency from onboarding (e.g. UGX, USD). */
  currency?: string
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

export function ProductForm({ product, currency = "USD" }: ProductFormProps) {
  const code = currency.toLowerCase()
  const isZeroDecimal = INTEGER_MAJOR_CURRENCIES.has(code)
  const minPrice = getMinimumListPrice(currency)
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isActive, setIsActive] = useState(product?.isActive ?? true)
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false)

  // Initialise from existing product URLs if editing
  const [images, setImages] = useState<UploadedImage[]>(() => {
    if (!product) return []
    const all: UploadedImage[] = []
    if (product.thumbnailUrl) {
      all.push({ id: "thumb", url: product.thumbnailUrl, name: "thumbnail", isThumbnail: true })
    }
    for (const url of product.images ?? []) {
      if (url !== product.thumbnailUrl) {
        all.push({ id: url, url, name: url.split("/").pop() ?? "image", isThumbnail: false })
      }
    }
    return all
  })

  const thumbnail = images.find((i) => i.isThumbnail)

  const setAsThumbnail = (id: string) => {
    setImages((prev) => prev.map((i) => ({ ...i, isThumbnail: i.id === id })))
  }

  const removeImage = (id: string) => {
    setImages((prev) => {
      const next = prev.filter((i) => i.id !== id)
      // If we removed the thumbnail, promote the first remaining image
      if (prev.find((i) => i.id === id)?.isThumbnail && next.length > 0) {
        next[0].isThumbnail = true
      }
      return next
    })
  }

  // Upload one file to /api/upload → Postgres → get back /api/images/{id}
  const uploadFile = async (file: File): Promise<UploadedImage | null> => {
    const fd = new FormData()
    fd.append("file", file)

    const res = await fetch("/api/upload", { method: "POST", body: fd })
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      toast.error(body.error ?? `Failed to upload ${file.name}`)
      return null
    }
    const { id, url } = await res.json()
    return { id, url, name: file.name, isThumbnail: false }
  }

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploading(true)
    setUploadProgress(0)

    const fileArr = Array.from(files)
    const uploaded: UploadedImage[] = []

    for (let i = 0; i < fileArr.length; i++) {
      const result = await uploadFile(fileArr[i])
      if (result) uploaded.push(result)
      setUploadProgress(Math.round(((i + 1) / fileArr.length) * 100))
    }

    setImages((prev) => {
      const next = [...prev, ...uploaded]
      // First image becomes thumbnail if none set yet
      if (!next.find((i) => i.isThumbnail) && next.length > 0) {
        next[0].isThumbnail = true
      }
      return next
    })

    setUploading(false)
    setUploadProgress(0)
    if (fileInputRef.current) fileInputRef.current.value = ""
    if (uploaded.length > 0) toast.success(`${uploaded.length} image${uploaded.length > 1 ? "s" : ""} uploaded`)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    handleFilesSelected(e.dataTransfer.files)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (images.length === 0) {
      toast.error("Add at least one product image")
      return
    }
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    formData.set("isActive", isActive.toString())
    formData.set("isFeatured", isFeatured.toString())
    formData.set("thumbnailUrl", thumbnail?.url ?? "")
    formData.set("images", images.map((i) => i.url).join(","))

    try {
      if (product) {
        await updateProduct(product.id, formData)
      } else {
        await createProduct(formData)
      }
      toast.success(product ? "Product updated" : "Product created")
    } catch (err: any) {
      if (err?.message?.includes("NEXT_REDIRECT")) return
      toast.error(err.message ?? "Something went wrong")
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Main info ──────────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-5">

          <Card className="border-border">
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Product Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product name *</Label>
                <Input id="name" name="name" defaultValue={product?.name} required placeholder="e.g. Wireless Headphones" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" defaultValue={product?.description ?? ""} placeholder="Describe your product…" rows={4} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Price ({currency}) *</Label>
                  <Input
                    id="price"
                    name="price"
                    type="number"
                    step={isZeroDecimal ? "1" : "0.01"}
                    min={minPrice}
                    defaultValue={product?.price}
                    required
                    placeholder={String(minPrice)}
                  />
                  <p className="text-xs text-muted-foreground">
                    {currency} from onboarding. Minimum {minimumLabel(currency)} (~$0.50 USD) so buyers can pay by card.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="compareAtPrice">Compare at ({currency})</Label>
                  <Input id="compareAtPrice" name="compareAtPrice" type="number" step="0.01" min="0" defaultValue={product?.compareAtPrice ?? ""} placeholder="0.00" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="stock">Stock quantity *</Label>
                  <Input id="stock" name="stock" type="number" min="0" defaultValue={product?.stock ?? 0} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sku">SKU</Label>
                  <Input id="sku" name="sku" defaultValue={product?.sku ?? ""} placeholder="e.g. PROD-001" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">Tags (comma separated)</Label>
                <Input id="tags" name="tags" defaultValue={product?.tags?.join(", ") ?? ""} placeholder="wireless, gaming, premium" />
              </div>
            </CardContent>
          </Card>

          {/* ── Image upload ───────────────────────────────────────── */}
          <Card className="border-border">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">
                  Product Images
                  {images.length > 0 && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {images.length} image{images.length !== 1 ? "s" : ""}
                    </span>
                  )}
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="gap-1.5"
                >
                  {uploading
                    ? <Loader2 className="size-3.5 animate-spin" />
                    : <Upload className="size-3.5" />}
                  Upload
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={(e) => handleFilesSelected(e.target.files)}
              />

              {/* Upload progress */}
              {uploading && (
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground">Uploading to database…</p>
                  <Progress value={uploadProgress} className="h-1.5" />
                </div>
              )}

              {/* Drop zone (shown when no images yet) */}
              {images.length === 0 && !uploading && (
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-border rounded-xl py-10 text-center cursor-pointer hover:border-primary/50 hover:bg-accent/20 transition-colors"
                >
                  <Upload className="size-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm font-medium">Drop images here or click to browse</p>
                  <p className="text-xs text-muted-foreground mt-1">JPEG, PNG, WebP, GIF · Max 5 MB each · Stored in your Postgres DB</p>
                </div>
              )}

              {/* Image grid */}
              {images.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {images.map((img) => (
                    <div
                      key={img.id}
                      className={cn(
                        "relative group aspect-square rounded-lg overflow-hidden border-2 transition-all bg-muted",
                        img.isThumbnail ? "border-primary" : "border-border hover:border-primary/40"
                      )}
                    >
                      <img
                        src={img.url}
                        alt={img.name}
                        className="w-full h-full object-cover"
                        onError={(e) => (e.currentTarget.style.display = "none")}
                      />

                      {/* Thumbnail badge */}
                      {img.isThumbnail && (
                        <div className="absolute top-1 left-1 flex items-center gap-0.5 bg-primary text-primary-foreground rounded px-1 py-0.5 text-[10px] font-medium">
                          <Star className="size-2 fill-current" /> Cover
                        </div>
                      )}

                      {/* Hover overlay */}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 p-1">
                        {!img.isThumbnail && (
                          <button
                            type="button"
                            onClick={() => setAsThumbnail(img.id)}
                            className="w-full text-[10px] bg-primary/90 hover:bg-primary text-primary-foreground rounded px-1.5 py-1 transition-colors"
                          >
                            Set cover
                          </button>
                        )}
                        <div className="flex gap-1">
                          <a
                            href={img.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 rounded bg-white/20 hover:bg-white/30 transition-colors"
                          >
                            <ExternalLink className="size-3 text-white" />
                          </a>
                          <button
                            type="button"
                            onClick={() => removeImage(img.id)}
                            className="p-1.5 rounded bg-white/20 hover:bg-red-500/80 transition-colors"
                          >
                            <X className="size-3 text-white" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Add more button inside grid */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="aspect-square rounded-lg border-2 border-dashed border-border hover:border-primary/50 hover:bg-accent/20 transition-colors flex flex-col items-center justify-center gap-1 text-muted-foreground/50 hover:text-muted-foreground"
                  >
                    <Upload className="size-5" />
                    <span className="text-[10px]">Add more</span>
                  </button>
                </div>
              )}

              <p className="text-xs text-muted-foreground">
                Click a cover image or hover → "Set cover" to choose the main listing image. Images are stored directly in your Postgres database.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* ── Sidebar ─────────────────────────────────────────────── */}
        <div className="space-y-4">

          {/* Live thumbnail preview */}
          <Card className="border-border overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Cover preview</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="aspect-square bg-muted">
                {thumbnail ? (
                  <img
                    src={thumbnail.url}
                    alt="Cover"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground/20 gap-2">
                    <ImageOff className="size-10" />
                    <span className="text-xs">No cover yet</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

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

          <div className="flex flex-col gap-2">
            <Button type="submit" disabled={loading || uploading} className="w-full">
              {loading && <Loader2 className="size-4 animate-spin mr-2" />}
              {product ? "Save changes" : "Create product"}
            </Button>
            <Button type="button" variant="outline" className="w-full" onClick={() => router.back()}>
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}
