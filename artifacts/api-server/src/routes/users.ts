import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "@workspace/db";
import { UpdateUserBody } from "@workspace/api-zod";
import { requireAuth, requireRole } from "../middlewares/requireAuth";
import { serializeUser } from "../lib/auth";
import { logActivity } from "../lib/activity";

const router: IRouter = Router();

router.get(
  "/users",
  requireAuth,
  requireRole("admin"),
  async (_req, res) => {
    const rows = await db.select().from(usersTable).orderBy(usersTable.createdAt);
    res.json(rows.map(serializeUser));
  },
);

router.patch(
  "/users/:id",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    const parsed = UpdateUserBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid update payload" });
      return;
    }
    const updates: Record<string, unknown> = {};
    if (parsed.data.role !== undefined) updates["role"] = parsed.data.role;
    if (parsed.data.active !== undefined) updates["active"] = parsed.data.active;

    const [row] = await db
      .update(usersTable)
      .set(updates)
      .where(eq(usersTable.id, String(req.params.id)))
      .returning();
    if (!row) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    if (req.auth) {
      await logActivity({
        userId: req.auth.userId,
        type: "user_updated",
        message: `${req.auth.name} updated ${row.name}`,
      });
    }
    res.json(serializeUser(row));
  },
);

export default router;
