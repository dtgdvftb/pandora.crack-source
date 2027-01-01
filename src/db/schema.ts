import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const saves = pgTable("saves", {
  id: text("id").primaryKey(),
  state: jsonb("state").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
