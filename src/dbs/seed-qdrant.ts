/**
 * scripts/seed-qdrant.ts
 *
 * Run once to index all existing products into Qdrant.
 * Usage:  npx tsx scripts/seed-qdrant.ts
 *
 * Set env vars first:
 *   QDRANT_URL=http://localhost:6333
 *   OPENAI_API_KEY=sk-...
 */

import { embedProduct, embedImage } from "../lib/embeddings";
import { upsertProduct, ensureCollection, ProductPayload } from "../lib/qdrant";

// ── Replace this with a real fetch from your database ────────────────────────
async function getAllProducts(): Promise<ProductPayload[]> {
  // Example: return await db.product.findMany();
  return [
    {
      id: "prod_1",
      name: "Wireless Noise-Cancelling Headphones",
      description: "Premium over-ear headphones with 30h battery and ANC.",
      price: 199.99,
      category: "electronics",
      imageUrl: "https://example.com/headphones.jpg",
      rating: 4.7,
    },
    {
      id: "prod_2",
      name: "Linen Summer Dress",
      description: "Breathable flowy linen dress, perfect for beach days.",
      price: 49.99,
      category: "fashion",
      imageUrl: "https://example.com/dress.jpg",
      rating: 4.3,
    },
  ];
}
// ─────────────────────────────────────────────────────────────────────────────

async function seed() {
  console.log("⏳  Ensuring Qdrant collection…");
  await ensureCollection();

  const products = await getAllProducts();
  console.log(`📦  Indexing ${products.length} products…`);

  // Process in batches to avoid rate limits
  const BATCH_SIZE = 5;
  for (let i = 0; i < products.length; i += BATCH_SIZE) {
    const batch = products.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (product) => {
        try {
          const [textVec, imageVec] = await Promise.all([
            embedProduct(product.name, product.description),
            product.imageUrl
              ? embedImage(product.imageUrl)
              : embedProduct(product.name, product.description),
          ]);
          await upsertProduct(product, textVec, imageVec);
          console.log(`  ✓  ${product.name}`);
        } catch (err) {
          console.error(`  ✗  ${product.name}:`, err);
        }
      })
    );
  }

  console.log("✅  Done!");
}

seed().catch(console.error);