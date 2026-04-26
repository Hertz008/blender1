import { Router, type IRouter } from "express";
import { db, terminalSessionsTable, usersTable, serversTable } from "@workspace/db";
import { eq, ne } from "@workspace/db";
import { requireAuth, requireRole } from "../middlewares/requireAuth";
import { terminateSession } from "../lib/terminal";
import { logActivity } from "../lib/activity";

const router: IRouter = Router();

router.get("/sessions", requireAuth, async (_req, res) => {
  const rows = await db
    .select({
      id: terminalSessionsTable.id,
      userId: terminalSessionsTable.userId,
      serverId: terminalSessionsTable.serverId,
      startedAt: terminalSessionsTable.startedAt,
      lastActivityAt: terminalSessionsTable.lastActivityAt,
      commandCount: terminalSessionsTable.commandCount,
      status: terminalSessionsTable.status,
      userName: usersTable.name,
      userEmail: usersTable.email,
      serverName: serversTable.name,
    })
    .from(terminalSessionsTable)
    .leftJoin(usersTable, eq(usersTable.id, terminalSessionsTable.userId))
    .leftJoin(serversTable, eq(serversTable.id, terminalSessionsTable.serverId))
    .where(ne(terminalSessionsTable.status, "closed"))
    .orderBy(terminalSessionsTable.startedAt);

  res.json(
    rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.userName ?? "(deleted)",
      userEmail: r.userEmail ?? "",
      serverId: r.serverId,
      serverName: r.serverName ?? "(removed)",
      startedAt: r.startedAt.toISOString(),
      lastActivityAt: r.lastActivityAt.toISOString(),
      commandCount: r.commandCount,
      status: r.status,
    })),
  );
});

router.delete(
  "/sessions/:id",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    const id = String(req.params.id);
    await terminateSession(id);
    await db
      .update(terminalSessionsTable)
      .set({ status: "closed" })
      .where(eq(terminalSessionsTable.id, id));
    if (req.auth) {
      await logActivity({
        userId: req.auth.userId,
        type: "session_terminated",
        message: `${req.auth.name} terminated a session`,
      });
    }
    res.json({ ok: true });
  },
);

export default router;
