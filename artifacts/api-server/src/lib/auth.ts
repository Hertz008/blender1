import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { db, usersTable, refreshTokensTable, type UserRow } from "@workspace/db";
import { eq } from "@workspace/db";
import { env } from "./env";

export type Role = "admin" | "operator" | "viewer";

export interface JwtPayload {
  sub: string;
  role: Role;
  email: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signAccessToken(user: Pick<UserRow, "id" | "role" | "email">): string {
  const payload: JwtPayload = {
    sub: user.id,
    role: user.role as Role,
    email: user.email,
  };
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.accessTtlSec });
}

export function verifyAccessToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, env.jwtSecret) as JwtPayload;
  } catch {
    return null;
  }
}

export function generateRefreshToken(): string {
  return crypto.randomBytes(48).toString("hex");
}

export function hashRefreshToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function issueRefreshToken(userId: string): Promise<string> {
  const token = generateRefreshToken();
  const tokenHash = hashRefreshToken(token);
  const expiresAt = new Date(Date.now() + env.refreshTtlSec * 1000);
  await db.insert(refreshTokensTable).values({ userId, tokenHash, expiresAt });
  return token;
}

export async function consumeRefreshToken(token: string): Promise<UserRow | null> {
  const tokenHash = hashRefreshToken(token);
  const [row] = await db
    .select()
    .from(refreshTokensTable)
    .where(eq(refreshTokensTable.tokenHash, tokenHash));
  if (!row) return null;
  if (row.revokedAt) return null;
  if (row.expiresAt.getTime() < Date.now()) return null;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, row.userId));
  return user ?? null;
}

export async function revokeRefreshToken(token: string): Promise<void> {
  const tokenHash = hashRefreshToken(token);
  await db
    .update(refreshTokensTable)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokensTable.tokenHash, tokenHash));
}

export function serializeUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role as Role,
    active: u.active,
    createdAt: u.createdAt.toISOString(),
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
  };
}
