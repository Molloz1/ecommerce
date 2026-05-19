import Link from "next/link";
import { Search } from "lucide-react";
import {
  and,
  eq,
  ilike,
  inArray,
  or,
  SQL,
} from "drizzle-orm";

import { db } from "@/db";
import { product, supplier } from "@/dbs/schema";

import { embedText } from "@/lib/embeddings";
import {
  ensureCollection,
  searchByText,
} from "@/lib/qdrant";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getUserPreferredCurrency } from "@/lib/user-currency";
import { SemanticSearchBar } from "@/components/layout/Semanticsearchbar";
import { MarketplaceFilters } from "@/components/marketplace/marketplace-filters";
import { ProductCard } from "@/components/marketplace/product-card";

// ─────────────────────────────────────────────────────────────
// Categories
// ─────────────────────────────────────────────────────────────

const CATEGORIES = [
  "electronics",
  "clothing",
  "food",
  "home",
  "beauty",
  "sports",
  "books",
  "toys",
  "automotive",
  "other",
] as const;

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

interface SearchParams {
  q?: string;
  mode?: "semantic" | "image" | "keyword";
  category?: string;
  sort?: string;
  imageResults?: string;
}

interface PageProps {
  searchParams: Promise<SearchParams>;
}

// ─────────────────────────────────────────────────────────────
// Shared Product Select
// ─────────────────────────────────────────────────────────────

const productSelect = {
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
  currency: supplier.currency,
};

// ─────────────────────────────────────────────────────────────
// Get Products
// ─────────────────────────────────────────────────────────────

async function getProducts(params: SearchParams) {
  const {
    q,
    mode,
    category,
    imageResults,
  } = params;

  // ── Image search
  if (imageResults) {
    const ids = imageResults
      .split(",")
      .filter(Boolean);

    const products = await db
      .select(productSelect)
      .from(product)
      .leftJoin(
        supplier,
        eq(product.supplierId, supplier.id),
      )
      .where(
        and(
          eq(product.isActive, true),
          inArray(product.id, ids),
        ),
      )
      .limit(60);

    return products;
  }

  // ── Semantic search (Qdrant → hydrate from DB)
  if (q && mode === "semantic") {
    try {
      await ensureCollection();

      const vector = await embedText(q);
      const hits = await searchByText(vector, {
        limit: 60,
        category,
      });

      const ids = hits.map((h) => h.id).filter(Boolean);
      if (ids.length === 0) return [];

      return db
        .select(productSelect)
        .from(product)
        .leftJoin(supplier, eq(product.supplierId, supplier.id))
        .where(
          and(eq(product.isActive, true), inArray(product.id, ids)),
        )
        .limit(60);
    } catch (err) {
      console.error("[marketplace] semantic search failed, using keyword:", err);
      // Fall through to keyword search below
    }
  }

  // ── Keyword search / browse
  const conditions: SQL<unknown>[] = [
    eq(product.isActive, true),
  ];

  // keyword matching
  if (q) {
    conditions.push(
      or(
        ilike(product.name, `%${q}%`),
        ilike(product.description, `%${q}%`),
      )!,
    );
  }

  // category filter
  if (
    category &&
    CATEGORIES.includes(category as any)
  ) {
    conditions.push(
      eq(product.category, category as any),
    );
  }

  // query DB
  const products = await db
    .select(productSelect)
    .from(product)
    .leftJoin(
      supplier,
      eq(product.supplierId, supplier.id),
    )
    .where(and(...conditions))
    .limit(60);

  return products;
}

// ─────────────────────────────────────────────────────────────
// Marketplace Page
// ─────────────────────────────────────────────────────────────

export default async function MarketplacePage({
  searchParams,
}: PageProps) {
  const params = await searchParams;

  const {
    q,
    mode,
    category,
    sort,
  } = params;

  const products = await getProducts(params);

  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null);
  const displayCurrency = session?.user
    ? await getUserPreferredCurrency(session.user.id)
    : "USD";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight mb-1">
          Marketplace
        </h1>

        <p className="text-muted-foreground">
          Discover products from trusted suppliers
          {session?.user && (
            <> · Approx. prices in {displayCurrency} · checkout uses seller currency</>
          )}
        </p>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">

        <SemanticSearchBar
          defaultValue={q}
          placeholder="Search by description or upload a photo…"
          className="flex-1"
        />

        <MarketplaceFilters
          currentCategory={category}
          currentSort={sort}
          searchQuery={q}
          searchMode={mode}
        />

      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2 mb-8">

        <Link
          href="/marketplace"
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
            !category
              ? "bg-primary text-primary-foreground border-primary"
              : "border-border text-muted-foreground hover:text-foreground hover:border-foreground"
          }`}
        >
          All
        </Link>

        {CATEGORIES.map((cat) => (
          <Link
            key={cat}
            href={`/marketplace?category=${cat}${
              q ? `&q=${encodeURIComponent(q)}` : ""
            }${
              mode ? `&mode=${mode}` : ""
            }`}
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium border transition-colors capitalize ${
              category === cat
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border text-muted-foreground hover:text-foreground hover:border-foreground"
            }`}
          >
            {cat}
          </Link>
        ))}

      </div>

      {/* Results Count */}
      <div className="mb-6">
        <p className="text-sm text-muted-foreground">
          {products.length} product
          {products.length !== 1 ? "s" : ""}

          {q ? ` for "${q}"` : ""}

          {mode && mode !== "keyword"
            ? ` · ${mode} search`
            : ""}
        </p>
      </div>

      {/* Products */}
      {products.length > 0 ? (

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">

          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              displayCurrency={displayCurrency}
            />
          ))}

        </div>

      ) : (

        <div className="flex flex-col items-center justify-center py-24 text-center">

          <Search className="size-12 text-muted-foreground/30 mb-4" />

          <h3 className="text-lg font-medium mb-1">
            No products found
          </h3>

          <p className="text-sm text-muted-foreground">
            {q
              ? "Try a different search term or switch search mode"
              : "No products available yet"}
          </p>

        </div>

      )}

    </div>
  );
}