import { pgTable, text, jsonb, integer } from "drizzle-orm/pg-core";
export const spaces = pgTable("bill_spaces", {
  id: text("id").primaryKey(),
  records: jsonb("records").notNull(),
  version: integer("version").notNull(),
});
