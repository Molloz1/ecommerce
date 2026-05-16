"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { SlidersHorizontal, Sparkles, Image as ImageIcon } from "lucide-react";

interface Props {
  currentCategory?: string;
  currentSort?: string;
  searchQuery?: string;
  searchMode?: "keyword" | "semantic" | "image";
}

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
];

export function MarketplaceFilters({
  currentSort,
  searchQuery,
  currentCategory,
  searchMode,
}: Props) {
  const router = useRouter();

  const applySort = (sort: string) => {
    const params = new URLSearchParams();
    if (searchQuery) params.set("q", searchQuery);
    if (currentCategory) params.set("category", currentCategory);
    if (searchMode) params.set("mode", searchMode);
    params.set("sort", sort);
    router.push(`/marketplace?${params.toString()}`);
  };

  const currentLabel = SORT_OPTIONS.find((o) => o.value === currentSort)?.label ?? "Sort";

  return (
    <div className="flex items-center gap-2">
      {/* Search mode badge */}
      {searchMode === "semantic" && (
        <Badge variant="secondary" className="gap-1.5 text-xs">
          <Sparkles className="size-3" />
          AI Search
        </Badge>
      )}
      {searchMode === "image" && (
        <Badge variant="secondary" className="gap-1.5 text-xs">
          <ImageIcon className="size-3" />
          Image Search
        </Badge>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="gap-2">
            <SlidersHorizontal className="size-4" />
            {currentLabel}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel>Sort by</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {SORT_OPTIONS.map((opt) => (
            <DropdownMenuItem
              key={opt.value}
              onClick={() => applySort(opt.value)}
              className={currentSort === opt.value ? "bg-accent" : ""}
            >
              {opt.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}