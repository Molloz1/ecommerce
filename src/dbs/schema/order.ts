import * as p from "drizzle-orm/pg-core"

export const order = p.pgTable("order", {
    id: p.uuid("id").primaryKey(),

})