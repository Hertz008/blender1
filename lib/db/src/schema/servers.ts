import { pgTable, text, jsonb, timestamp, uuid } from "drizzle-orm/pg-core";

export const serversTable = pgTable("servers", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  hostname: text("hostname").notNull(),
  region: text("region").notNull(),
  shell: text("shell", { enum: ["bash", "sh", "pwsh"] }).notNull().default("bash"),
  status: text("status", { enum: ["online", "offline", "degraded"] }).notNull().default("online"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ServerRow = typeof serversTable.$inferSelect;
export type InsertServerRow = typeof serversTable.$inferInsert;
