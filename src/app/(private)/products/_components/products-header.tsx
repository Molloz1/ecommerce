"use client"

import { useRouter, usePathname } from "next/navigation"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useEffect, useState } from "react"
import { useDebounce } from "@/hooks/use-debounce"


interface Props {
  count: number
  params: { search?: string; category?: string }
}

export function ProductsHeader({ count, params }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [search, setSearch] = useState(params.search ?? "")
  const debouncedSearch = useDebounce(search, 400)

  useEffect(() => {
    const p = new URLSearchParams(params as any)
    if (debouncedSearch) {
      p.set("search", debouncedSearch)
    } else {
      p.delete("search")
    }
    router.push(`${pathname}?${p.toString()}`)
  }, [debouncedSearch])

  const title = params.category
    ? `${params.category.charAt(0).toUpperCase() + params.category.slice(1)}`
    : params.search
    ? `Results for "${params.search}"`
    : "All Products"

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sm text-muted-foreground">{count} products</p>
      </div>
      <div className="relative w-full sm:w-72">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="Search products..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
    </div>
  )
}   