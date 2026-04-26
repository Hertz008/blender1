import { Router, type IRouter } from "express";
import { db, serversTable } from "@workspace/db";
import { eq } from "@workspace/db";
import { CreateServerBody, UpdateServerBody } from "@workspace/api-zod";
import { requireAuth, requireRole } from "../middlewares/requireAuth";
import { logActivity } from "../lib/activity";

const router: IRouter = Router();

function serialize(s: typeof serversTable.$inferSelect) {
  return {
    id: s.id,
    name: s.name,
    hostname: s.hostname,
    region: s.region,
    shell: s.shell,
    status: s.status,
    tags: s.tags ?? [],
    createdAt: s.createdAt.toISOString(),
  };
}

router.get("/servers", requireAuth, async (_req, res) => {
  const rows = await db.select().from(serversTable).orderBy(serversTable.createdAt);
  res.json(rows.map(serialize));
});

router.post(
  "/servers",
  requireAuth,
  requireRole("admin", "operator"),
  async (req, res) => {
    const parsed = CreateServerBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid server payload" });
      return;
    }
    const [row] = await db
      .insert(serversTable)
      .values({
        name: parsed.data.name,
        hostname: parsed.data.hostname,
        region: parsed.data.region,
        shell: parsed.data.shell,
        tags: parsed.data.tags ?? [],
      })
      .returning();
    if (!row) {
      res.status(500).json({ error: "Failed to create server" });
      return;
    }
    if (req.auth) {
      await logActivity({
        userId: req.auth.userId,
        type: "server_created",
        message: `${req.auth.name} added server "${row.name}"`,
      });
    }
    res.json(serialize(row));
  },
);

router.patch(
  "/servers/:id",
  requireAuth,
  requireRole("admin", "operator"),
  async (req, res) => {
    const parsed = UpdateServerBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid update payload" });
      return;
    }
    const updates: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updates["name"] = parsed.data.name;
    if (parsed.data.hostname !== undefined) updates["hostname"] = parsed.data.hostname;
    if (parsed.data.region !== undefined) updates["region"] = parsed.data.region;
    if (parsed.data.shell !== undefined) updates["shell"] = parsed.data.shell;
    if (parsed.data.tags !== undefined) updates["tags"] = parsed.data.tags;

    const [row] = await db
      .update(serversTable)
      .set(updates)
      .where(eq(serversTable.id, String(req.params.id)))
      .returning();
    if (!row) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(serialize(row));
  },
);

router.delete(
  "/servers/:id",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    const [row] = await db
      .delete(serversTable)
      .where(eq(serversTable.id, String(req.params.id)))
      .returning();
    if (req.auth && row) {
      await logActivity({
        userId: req.auth.userId,
        type: "server_deleted",
        message: `${req.auth.name} removed server "${row.name}"`,
      });
    }
    res.json({ ok: true });
  },
);

export default router;
