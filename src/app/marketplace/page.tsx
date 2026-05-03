import { db } from "@/db";
import { product, supplier, user } from "@/dbs/schema";
import { eq, ilike, and, or, SQL } from "drizzle-orm";
import { ProductCard } from "@/components/marketplace/product-card";
import { MarketplaceFilters } from "@/components/marketplace/marketplace-filters";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, SlidersHorizontal } from "lucide-react";

const CATEGORIES = [
  "electronics", "clothing", "food", "home", "beauty",
  "sports", "books", "toys", "automotive", "other",
];

interface SearchParams {
  q?: string;
  category?: string;
  sort?: string;
}

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const { q, category, sort } = params;

  const conditions: SQL[] = [eq(product.isActive, true)];
  if (q) {
    conditions.push(
      or(
        ilike(product.name, `%${q}%`),
        ilike(product.description, `%${q}%`)
      ) as SQL
    );
  }
  if (category && CATEGORIES.includes(category)) {
    conditions.push(eq(product.category, category as any));
  }

  const products = await db
    .select({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      thumbnailUrl: product.thumbnailUrl,
      images: product.images,
      rating: product.rating,
      totalReviews: product.totalReviews,
      category: product.category,
      stock: product.stock,
      supplierId: product.supplierId,
      storeName: supplier.storeName,
    })
    .from(product)
    .leftJoin(supplier, eq(product.supplierId, supplier.id))
    .where(and(...conditions))
    .limit(60);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight mb-1">Marketplace</h1>
        <p className="text-muted-foreground">Discover products from trusted suppliers</p>
      </div>

      {/* Search + Filters bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <form className="flex-1 relative" method="GET">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search products..."
            className="pl-9"
          />
          {category && <input type="hidden" name="category" value={category} />}
        </form>
        <MarketplaceFilters currentCategory={category} currentSort={sort} searchQuery={q} />
      </div>

      {/* Category pills */}
      <div className="flex flex-wrap gap-2 mb-8">
        <a href="/marketplace" className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium border transition-colors ${!category ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:text-foreground hover:border-foreground"}`}>
          All
        </a>
        {CATEGORIES.map((cat) => (
          <a
            key={cat}
            href={`/marketplace?category=${cat}${q ? `&q=${q}` : ""}`}
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium border transition-colors capitalize ${category === cat ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:text-foreground hover:border-foreground"}`}
          >
            {cat}
          </a>
        ))}
      </div>

      {/* Results count */}
      <p className="text-sm text-muted-foreground mb-6">
        {products.length} product{products.length !== 1 ? "s" : ""}{q ? ` for "${q}"` : ""}
      </p>

      {/* Product grid */}
      {products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Search className="size-12 text-muted-foreground/30 mb-4" />
          <h3 className="text-lg font-medium mb-1">No products found</h3>
          <p className="text-sm text-muted-foreground">
            {q ? `Try a different search term` : "No products available yet"}
          </p>
        </div>
      )}
    </div>
  );
}
