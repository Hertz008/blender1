# PowerShell Cloud

A professional SaaS-style remote terminal in the browser. Users log in, pick a server, and get a real shell session over WebSocket — backed by a Node/Express + PostgreSQL control plane with JWT auth, RBAC, multi-server management, session tracking and command logging.

## Architecture

Monorepo (pnpm workspaces) with two artifacts:

- **`artifacts/powershell`** (web, React + Vite + Tailwind v4 + shadcn + framer-motion + xterm.js) — frontend served at `/`.
- **`artifacts/api-server`** (Express 5, TypeScript) — REST API at `/api` and WebSocket terminal at `/ws/terminal`.

Shared packages:

- `lib/db` — Drizzle ORM schemas + Pool (PostgreSQL). Re-exports drizzle helpers (`eq`, `and`, `desc`, `sql`, `count`, …) so the api-server uses the same hydrated drizzle-orm instance.
- `lib/api-spec` — OpenAPI source of truth (`openapi.yaml`).
- `lib/api-zod` / `lib/api-client-react` — generated zod schemas and React Query hooks (orval).

## Backend

- `src/lib/env.ts` — env validation (`SESSION_SECRET`, `DATABASE_URL`, `PORT`).
- `src/lib/auth.ts` — bcrypt password hashing, JWT access (1h) + refresh tokens (30d, hashed in DB).
- `src/lib/terminal.ts` — spawns `bash`/`sh` via `child_process.spawn`, normalises common PowerShell aliases (`Get-ChildItem` → `ls`, `Get-Process` → `ps`, `Clear-Host` → `clear`, etc.), persists `terminal_sessions` and `command_logs`.
- `src/lib/wsTerminal.ts` — `ws` server attached to the HTTP server. Protocol: client `{type:init|input|resize|ping}` → server `{type:output|exit|pong}`. Token + serverId passed via query string.
- `src/lib/seed.ts` — idempotent seed: 3 demo users (admin/operator/viewer) + 3 demo servers.
- `src/middlewares/requireAuth.ts` — Bearer auth + `requireRole(...)` for RBAC.
- Routes: `auth`, `servers`, `sessions`, `users`, `dashboard` (summary/system/activity), `logs`.
- First registered user is automatically promoted to admin.

## Frontend

- `lib/auth.tsx` — context provider storing access/refresh tokens in localStorage (`psh_access`, `psh_refresh`), auto-fetches identity, exposes `ProtectedRoute`.
- `api-client-react/src/custom-fetch.ts` — adds Bearer header from localStorage and handles 401s.
- Pages: `login`, `register`, `dashboard`, `servers`, `terminal` (xterm.js wired to `/ws/terminal`), `sessions`, `users`, `logs`, `settings`.
- Layout shell with glassmorphic sidebar, framer-motion transitions, live system telemetry.

## Demo credentials

- `admin@demo.com / admin1234` (admin)
- `operator@demo.com / operator1234` (operator)
- `viewer@demo.com / viewer1234` (viewer, read-only)

## Notes

- Terminal uses `child_process.spawn` (not a real PTY). Native `node-pty` failed to build in this environment; the spawn-based shell still streams stdin/stdout/stderr in real time but doesn't support full TTY features (e.g. `htop` or interactive resize). Fine for typical command execution.
- Tailwind v4 with `@custom-variant dark`; dark mode is forced by adding `class="dark"` on `<html>` in `index.html`.
- The `lib/api-spec/fix-zod-index.mjs` post-codegen script normalises orval's duplicate exports.
