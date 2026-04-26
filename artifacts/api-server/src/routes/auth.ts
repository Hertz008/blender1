import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq, count } from "@workspace/db";
import {
  RegisterBody,
  LoginBody,
} from "@workspace/api-zod";
import {
  hashPassword,
  verifyPassword,
  signAccessToken,
  issueRefreshToken,
  consumeRefreshToken,
  revokeRefreshToken,
  serializeUser,
} from "../lib/auth";
import { requireAuth } from "../middlewares/requireAuth";
import { logActivity } from "../lib/activity";

const router: IRouter = Router();

router.post("/auth/register", async (req, res) => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid registration payload" });
    return;
  }
  const { email, password, name } = parsed.data;
  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters" });
    return;
  }

  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email.toLowerCase()));
  if (existing) {
    res.status(400).json({ error: "Email already registered" });
    return;
  }

  const [{ value: userCount }] = await db
    .select({ value: count() })
    .from(usersTable);
  const role = userCount === 0 ? "admin" : "viewer";

  const passwordHash = await hashPassword(password);
  const [user] = await db
    .insert(usersTable)
    .values({
      email: email.toLowerCase(),
      passwordHash,
      name,
      role,
      lastLoginAt: new Date(),
    })
    .returning();

  if (!user) {
    res.status(500).json({ error: "Failed to create user" });
    return;
  }

  const accessToken = signAccessToken(user);
  const refreshToken = await issueRefreshToken(user.id);

  await logActivity({
    userId: user.id,
    type: "login",
    message: `${user.name} created an account`,
  });

  res.json({ accessToken, refreshToken, user: serializeUser(user) });
});

router.post("/auth/login", async (req, res) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid login payload" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, parsed.data.email.toLowerCase()));
  if (!user || !user.active) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const ok = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  await db
    .update(usersTable)
    .set({ lastLoginAt: new Date() })
    .where(eq(usersTable.id, user.id));

  const accessToken = signAccessToken(user);
  const refreshToken = await issueRefreshToken(user.id);

  await logActivity({
    userId: user.id,
    type: "login",
    message: `${user.name} signed in`,
  });

  res.json({
    accessToken,
    refreshToken,
    user: serializeUser({ ...user, lastLoginAt: new Date() }),
  });
});

router.post("/auth/refresh", async (req, res) => {
  const token: unknown = req.body?.refreshToken;
  if (typeof token !== "string") {
    res.status(401).json({ error: "Missing refresh token" });
    return;
  }
  const user = await consumeRefreshToken(token);
  if (!user || !user.active) {
    res.status(401).json({ error: "Invalid refresh token" });
    return;
  }

  await revokeRefreshToken(token);
  const accessToken = signAccessToken(user);
  const refreshToken = await issueRefreshToken(user.id);
  res.json({ accessToken, refreshToken, user: serializeUser(user) });
});

router.post("/auth/logout", requireAuth, async (req, res) => {
  const token: unknown = req.body?.refreshToken;
  if (typeof token === "string") {
    await revokeRefreshToken(token);
  }
  if (req.auth) {
    await logActivity({
      userId: req.auth.userId,
      type: "logout",
      message: `${req.auth.name} signed out`,
    });
  }
  res.json({ ok: true });
});

router.get("/auth/me", requireAuth, async (req, res) => {
  if (!req.auth) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, req.auth.userId));
  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  res.json(serializeUser(user));
});

export default router;
