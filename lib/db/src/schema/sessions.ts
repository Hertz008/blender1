import { pgTable, text, integer, timestamp, uuid } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { serversTable } from "./servers";

export const terminalSessionsTable = pgTable("terminal_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  serverId: uuid("server_id").notNull().references(() => serversTable.id, { onDelete: "cascade" }),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  lastActivityAt: timestamp("last_activity_at", { withTimezone: true }).notNull().defaultNow(),
  commandCount: integer("command_count").notNull().default(0),
  status: text("status", { enum: ["active", "idle", "closed"] }).notNull().default("active"),
});

export type TerminalSessionRow = typeof terminalSessionsTable.$inferSelect;
export type InsertTerminalSessionRow = typeof terminalSessionsTable.$inferInsert;

export const refreshTokensTable = pgTable("refresh_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
});

export type RefreshTokenRow = typeof refreshTokensTable.$inferSelect;
export type InsertRefreshTokenRow = typeof refreshTokensTable.$inferInsert;
