/**
 * Re-index all active products into Qdrant.
 * Usage: bun run scripts/reindex-qdrant.ts
 */
import "dotenv/config"
import { db } from "../src/db"
import { product } from "../src/dbs/schema"
import { eq } from "drizzle-orm"
import { indexProductInQdrant } from "../src/lib/index-product"

async function main() {
  const products = await db
    .select()
    .from(product)
    .where(eq(product.isActive, true))

  console.log(`Indexing ${products.length} products…`)

  for (const p of products) {
    try {
      await indexProductInQdrant(p)
      console.log(`  ✓ ${p.name}`)
    } catch (err) {
      console.error(`  ✗ ${p.name}:`, err)
    }
  }

  console.log("Done.")
}

main().catch(console.error)
