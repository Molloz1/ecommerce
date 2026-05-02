"use client"

import { useRouter, usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

const CATEGORIES = [
  { label: "All", value: "" },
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
  currentParams: {
    category?: string
    minPrice?: string
    maxPrice?: string
    featured?: string
  }
}

export function ProductFilters({ currentParams }: Props) {
  const router = useRouter()
  const pathname = usePathname()

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(currentParams as any)
    if (value) {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-sm mb-3">Categories</h3>
        <div className="space-y-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => updateParam("category", cat.value)}
              className={cn(
                "w-full text-left px-3 py-1.5 text-sm rounded-md transition-colors hover:bg-accent",
                (currentParams.category === cat.value || (!currentParams.category && cat.value === ""))
                  ? "bg-accent text-accent-foreground font-medium"
                  : "text-muted-foreground"
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <h3 className="font-semibold text-sm mb-3">Price Range</h3>
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <Label htmlFor="minPrice" className="text-xs text-muted-foreground">Min</Label>
            <Input
              id="minPrice"
              type="number"
              placeholder="0"
              defaultValue={currentParams.minPrice}
              className="h-8 text-sm"
              onBlur={(e) => updateParam("minPrice", e.target.value)}
            />
          </div>
          <span className="text-muted-foreground mt-4">—</span>
          <div className="flex-1">
            <Label htmlFor="maxPrice" className="text-xs text-muted-foreground">Max</Label>
            <Input
              id="maxPrice"
              type="number"
              placeholder="∞"
              defaultValue={currentParams.maxPrice}
              className="h-8 text-sm"
              onBlur={(e) => updateParam("maxPrice", e.target.value)}
            />
          </div>
        </div>
      </div>

      <Separator />

      <div>
        <button
          onClick={() => updateParam("featured", currentParams.featured === "true" ? "" : "true")}
          className={cn(
            "w-full text-left px-3 py-1.5 text-sm rounded-md transition-colors hover:bg-accent",
            currentParams.featured === "true"
              ? "bg-accent text-accent-foreground font-medium"
              : "text-muted-foreground"
          )}
        >
          ⭐ Featured only
        </button>
      </div>

      {Object.keys(currentParams).some((k) => (currentParams as any)[k]) && (
        <>
          <Separator />
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-destructive hover:text-destructive"
            onClick={() => router.push("/products")}
          >
            Clear filters
          </Button>
        </>
      )}
    </div>
  )
}