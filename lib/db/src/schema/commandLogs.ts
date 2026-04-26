import { pgTable, text, integer, timestamp, uuid } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { serversTable } from "./servers";

export const commandLogsTable = pgTable("command_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  serverId: uuid("server_id").notNull().references(() => serversTable.id, { onDelete: "cascade" }),
  command: text("command").notNull(),
  exitCode: integer("exit_code"),
  durationMs: integer("duration_ms"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CommandLogRow = typeof commandLogsTable.$inferSelect;
export type InsertCommandLogRow = typeof commandLogsTable.$inferInsert;
