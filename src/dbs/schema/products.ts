import { relations } from "drizzle-orm"
import * as p from "drizzle-orm/pg-core"

export const product = p.pgTable("product", {
    id: p.uuid("id").primaryKey(),
    name: p.varchar("name", { length: 255 }),
    supplierId: p.uuid("supplier_id").references(() => supplier.id),
})

export const productRelations = relations(product, ({ one }) => ({
    supplier: one(supplier, {
        fields: [product.supplierId],
        references: [supplier.id],
    }),
}))