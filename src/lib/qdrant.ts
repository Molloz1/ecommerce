import { QdrantClient } from "@qdrant/js-client-rest";
import { getVectorSize } from "@/lib/embeddings/config";

export const qdrant = new QdrantClient({
  url: process.env.QDRANT_URL ?? "http://localhost:6333",
  apiKey: process.env.QDRANT_API_KEY, // optional, for Qdrant Cloud
});

export const COLLECTION_NAME = "products";
export const VECTOR_SIZE = getVectorSize();

/** Create the products collection if it doesn't exist yet */
export async function ensureCollection() {
  const collections = await qdrant.getCollections();
  const exists = collections.collections.some((c) => c.name === COLLECTION_NAME);

  if (!exists) {
    await qdrant.createCollection(COLLECTION_NAME, {
      vectors: {
        // Separate named vectors for text and image embeddings
        text: { size: VECTOR_SIZE, distance: "Cosine" },
        image: { size: VECTOR_SIZE, distance: "Cosine" },
      },
    });

    // Payload indices for fast filtering
    await qdrant.createPayloadIndex(COLLECTION_NAME, {
      field_name: "category",
      field_schema: "keyword",
    });
    await qdrant.createPayloadIndex(COLLECTION_NAME, {
      field_name: "price",
      field_schema: "float",
    });
  }
}

export interface ProductPayload {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  rating?: number;
}

/** Upsert a single product's vectors into Qdrant */
export async function upsertProduct(
  product: ProductPayload,
  textVector: number[],
  imageVector: number[]
) {
  await qdrant.upsert(COLLECTION_NAME, {
    wait: true,
    points: [
      {
        id: hashId(product.id),
        payload: product,
        vector: { text: textVector, image: imageVector },
      },
    ],
  });
}

/** Semantic text search */
export async function searchByText(
  queryVector: number[],
  options: { limit?: number; category?: string; minPrice?: number; maxPrice?: number } = {}
) {
  const { limit = 12, category, minPrice, maxPrice } = options;

  const filter = buildFilter({ category, minPrice, maxPrice });

  const results = await qdrant.search(COLLECTION_NAME, {
    vector: { name: "text", vector: queryVector },
    limit,
    filter: filter ?? undefined,
    with_payload: true,
    score_threshold: 0.3,
  });

  return results.map((r) => ({ ...(r.payload as ProductPayload), score: r.score }));
}

/** Reverse image search */
export async function searchByImage(
  queryVector: number[],
  options: { limit?: number; category?: string } = {}
) {
  const { limit = 12, category } = options;
  const filter = buildFilter({ category });

  const results = await qdrant.search(COLLECTION_NAME, {
    vector: { name: "image", vector: queryVector },
    limit,
    filter: filter ?? undefined,
    with_payload: true,
    score_threshold: 0.2,
  });

  return results.map((r) => ({ ...(r.payload as ProductPayload), score: r.score }));
}

// ── helpers ──────────────────────────────────────────────────────────────────

function buildFilter(opts: { category?: string; minPrice?: number; maxPrice?: number }) {
  const must: object[] = [];

  if (opts.category) {
    must.push({ key: "category", match: { value: opts.category } });
  }
  if (opts.minPrice !== undefined || opts.maxPrice !== undefined) {
    must.push({
      key: "price",
      range: {
        ...(opts.minPrice !== undefined && { gte: opts.minPrice }),
        ...(opts.maxPrice !== undefined && { lte: opts.maxPrice }),
      },
    });
  }

  return must.length ? { must } : null;
}

/** Convert a string ID to a stable 53-bit integer Qdrant can use */
export function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = Math.imul(31, h) + id.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}