import { Router, type IRouter } from "express";
import { db, commandLogsTable, usersTable, serversTable } from "@workspace/db";
import { eq, desc, and } from "@workspace/db";
import { ListCommandLogsQueryParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/logs/commands", requireAuth, async (req, res) => {
  const parsed = ListCommandLogsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query" });
    return;
  }
  const limit = parsed.data.limit ?? 100;
  const serverId = parsed.data.serverId;

  const conditions = [];
  if (serverId) conditions.push(eq(commandLogsTable.serverId, serverId));

  const rows = await db
    .select({
      id: commandLogsTable.id,
      userId: commandLogsTable.userId,
      serverId: commandLogsTable.serverId,
      command: commandLogsTable.command,
      exitCode: commandLogsTable.exitCode,
      durationMs: commandLogsTable.durationMs,
      createdAt: commandLogsTable.createdAt,
      userName: usersTable.name,
      serverName: serversTable.name,
    })
    .from(commandLogsTable)
    .leftJoin(usersTable, eq(usersTable.id, commandLogsTable.userId))
    .leftJoin(serversTable, eq(serversTable.id, commandLogsTable.serverId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(commandLogsTable.createdAt))
    .limit(Math.min(500, Math.max(1, limit)));

  res.json(
    rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.userName ?? "(deleted)",
      serverId: r.serverId,
      serverName: r.serverName ?? "(removed)",
      command: r.command,
      exitCode: r.exitCode,
      durationMs: r.durationMs,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

export default router;
