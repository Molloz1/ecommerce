import * as p from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"
import { user } from "./auth-schema"
import { timestamps, userType, onboardingStep } from "./helpers"

// ─── currency ─────────────────────────────────────────────────────────────────
// Reference table — seeded once, shared across all locations.
export const currency = p.pgTable("currency", {
  id: p.uuid("id").primaryKey().defaultRandom(),
  code: p.varchar("code", { length: 4 }).notNull().unique(), // e.g. "UGX"
  name: p.varchar("name", { length: 200 }).notNull(),        // e.g. "Ugandan Shilling"
})

// ─── location ─────────────────────────────────────────────────────────────────
// Represents a city/country tied to a currency.
// Used by organizations and potentially supplier profiles.
export const location = p.pgTable("location", {
  id: p.uuid("id").primaryKey().defaultRandom(),
  city: p.varchar("city", { length: 150 }).notNull(),
  country: p.varchar("country", { length: 150 }).notNull(),
  currencyId: p.uuid("currency_id")
    .notNull()
    .references(() => currency.id, { onDelete: "restrict" }),
})

// ─── organization ─────────────────────────────────────────────────────────────
// Business entity created during supplier onboarding.
// One supplier maps to one organization.
export const organization = p.pgTable("organization", {
  id: p.uuid("id").primaryKey().defaultRandom(),
  name: p.text("name").notNull(),
  description: p.text("description"),
  locationId: p.uuid("location_id")
    .notNull()
    .references(() => location.id, { onDelete: "cascade" }),
  ...timestamps,
})

// ─── onboarding ───────────────────────────────────────────────────────────────
// Tracks each user's onboarding progress.
// One row per user, enforced by the unique index on userId.
// step uses the onboardingStep enum — starts at "profile", ends at "completed".
export const onboardingTable = p.pgTable(
  "onboarding",                         // ← snake_case SQL table name (was "onboardingTable")
  {
    id: p.uuid("id").primaryKey().defaultRandom(),

    userId: p.text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),

    step: onboardingStep("step").default("profile").notNull(),
    isCompleted: p.boolean("is_completed").default(false).notNull(),

    // buyer | seller — set during the role selection step
    userType: userType("user_type"),    // ← column name was missing (was userType())

    ...timestamps,
  },
  (t) => [
    p.uniqueIndex("onboarding_user_id_unique").on(t.userId),
  ],
)

// ─── Relations ────────────────────────────────────────────────────────────────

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
