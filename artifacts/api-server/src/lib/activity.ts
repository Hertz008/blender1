import { db, activityTable, type InsertActivityRow } from "@workspace/db";

export async function logActivity(entry: InsertActivityRow): Promise<void> {
  await db.insert(activityTable).values(entry);
}
