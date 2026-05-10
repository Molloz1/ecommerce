import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { product } from "./products"

// ─── productImage ─────────────────────────────────────────────────────────────
// Stores product images directly in Postgres as base64-encoded text.
// Served back via GET /api/images/[id].
// This keeps everything in your existing Docker Postgres container — no S3 needed.
export const productImage = p.pgTable("product_images", {
  id: p.uuid("id").primaryKey().defaultRandom(),

  // The full base64-encoded file content (e.g. "iVBORw0KGgo...")
  // Split from the data-URI prefix — only the raw base64 is stored.
  data: p.text("data").notNull(),

  mimeType: p.varchar("mime_type", { length: 50 }).notNull(), // e.g. "image/jpeg"
  originalName: p.varchar("original_name", { length: 255 }),
  size: p.integer("size").notNull(),                          // bytes

  // Optional link back to a product — null while the product is being created
  productId: p.uuid("product_id")
    .references(() => product.id, { onDelete: "cascade" }),

  createdAt: p.timestamp("created_at").defaultNow().notNull(),
})

export const productImageRelations = relations(productImage, ({ one }) => ({
  product: one(product, {
    fields: [productImage.productId],
    references: [product.id],
  }),
}))
