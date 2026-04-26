import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const activityTable = pgTable("activity", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => usersTable.id, { onDelete: "set null" }),
  type: text("type", {
    enum: [
      "login",
      "logout",
      "command",
      "server_created",
      "server_deleted",
      "session_terminated",
      "user_updated",
    ],
  }).notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ActivityRow = typeof activityTable.$inferSelect;
export type InsertActivityRow = typeof activityTable.$inferInsert;
