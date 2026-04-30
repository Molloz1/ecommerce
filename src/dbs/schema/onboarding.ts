import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { user } from "./auth-schema"
import { timestamps, userType } from "./helpers"


export const currency = p.pgTable("currency", {
    id: p.uuid("id").primaryKey().defaultRandom(),
    code: p.varchar("code", { length: 4 }).notNull(), 
    name: p.varchar("name", { length: 200 }).notNull(),
})


export const location = p.pgTable("location", {
    id: p.uuid("id").primaryKey().defaultRandom(),

    city: p.varchar("city", { length: 150 }).notNull(),
    country: p.varchar("country", { length: 150 }).notNull(),

    currencyId: p.uuid("currency_id")
        .notNull()
        .references(() => currency.id, { onDelete: "restrict" }),
})


export const organization = p.pgTable("organization", {
    id: p.uuid("id").primaryKey().defaultRandom(),

    name: p.text("name").notNull(),
    description: p.text("description"),

    locationId: p.uuid("location_id")
        .notNull()
        .references(() => location.id, { onDelete: "cascade" }),

    ...timestamps,
})


export const onboardingTable = p.pgTable("onboardingTable", {
    id: p.uuid("id").primaryKey().defaultRandom(),

    userId: p.text("user_id")
        .notNull()
        .references(() => user.id, { onDelete: "cascade" }),

    step: p.text("step").default("1"),
    isCompleted: p.boolean("is_completed").default(false),

    userType: userType(),

    ...timestamps,

    
},
(t) => [
  p.uniqueIndex("onboarding_user_id_unique").on(t.userId),
]
)



export const currencyRelations = relations(currency, ({ many }) => ({
    locations: many(location),
}))


export const locationRelations = relations(location, ({ one, many }) => ({
    currency: one(currency, {
        fields: [location.currencyId],
        references: [currency.id],
    }),

    organizations: many(organization),
}))


export const organizationRelations = relations(organization, ({ one }) => ({
    location: one(location, {
        fields: [organization.locationId],
        references: [location.id],
    }),
}))


export const onboardingRelations = relations(onboardingTable, ({ one }) => ({
    user: one(user, {
        fields: [onboardingTable.userId],
        references: [user.id],
    }),
}))