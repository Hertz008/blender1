import { Router, type IRouter } from "express";
import os from "node:os";
import fs from "node:fs/promises";
import { db, usersTable, serversTable, terminalSessionsTable, commandLogsTable, activityTable } from "@workspace/db";
import { count, eq, gte, ne, sql, desc } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

let lastCpu = os.cpus();
let lastCpuAt = Date.now();
function cpuUsagePercent(): number {
  const current = os.cpus();
  const now = Date.now();
  let totalDiff = 0;
  let idleDiff = 0;
  for (let i = 0; i < current.length; i++) {
    const a = lastCpu[i]?.times;
    const b = current[i]?.times;
    if (!a || !b) continue;
    const at = a.user + a.nice + a.sys + a.idle + a.irq;
    const bt = b.user + b.nice + b.sys + b.idle + b.irq;
    totalDiff += bt - at;
    idleDiff += b.idle - a.idle;
  }
  lastCpu = current;
  lastCpuAt = now;
  if (totalDiff <= 0) return 0;
  return Math.max(0, Math.min(100, ((totalDiff - idleDiff) / totalDiff) * 100));
}

async function diskUsage(): Promise<{ usedGb: number; totalGb: number }> {
  try {
    const stat = await fs.statfs("/");
    const blockSize = stat.bsize;
    const totalBytes = stat.blocks * blockSize;
    const freeBytes = stat.bavail * blockSize;
    const usedBytes = totalBytes - freeBytes;
    return {
      usedGb: usedBytes / 1024 ** 3,
      totalGb: totalBytes / 1024 ** 3,
    };
  } catch {
    return { usedGb: 0, totalGb: 0 };
  }
}

router.get("/dashboard/summary", requireAuth, async (_req, res) => {
  const [{ totalUsers }] = await db
    .select({ totalUsers: count() })
    .from(usersTable);
  const [{ activeUsers }] = await db
    .select({ activeUsers: count() })
    .from(usersTable)
    .where(eq(usersTable.active, true));
  const [{ totalServers }] = await db
    .select({ totalServers: count() })
    .from(serversTable);
  const [{ onlineServers }] = await db
    .select({ onlineServers: count() })
    .from(serversTable)
    .where(eq(serversTable.status, "online"));
  const [{ activeSessions }] = await db
    .select({ activeSessions: count() })
    .from(terminalSessionsTable)
    .where(ne(terminalSessionsTable.status, "closed"));

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const [{ commandsToday }] = await db
    .select({ commandsToday: count() })
    .from(commandLogsTable)
    .where(gte(commandLogsTable.createdAt, todayStart));
  const [{ commandsTotal }] = await db
    .select({ commandsTotal: count() })
    .from(commandLogsTable);

  const avgRow = await db
    .select({ avg: sql<number>`COALESCE(AVG(duration_ms), 0)::float` })
    .from(commandLogsTable);

  res.json({
    totalUsers,
    activeUsers,
    totalServers,
    onlineServers,
    activeSessions,
    commandsToday,
    commandsTotal,
    avgCommandLatencyMs: Number(avgRow[0]?.avg ?? 0),
  });
});

router.get("/dashboard/system", requireAuth, async (_req, res) => {
  const cpuPercent = cpuUsagePercent();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const disk = await diskUsage();
  const load = os.loadavg();
  res.json({
    cpuPercent,
    memoryUsedMb: usedMem / 1024 ** 2,
    memoryTotalMb: totalMem / 1024 ** 2,
    diskUsedGb: disk.usedGb,
    diskTotalGb: disk.totalGb,
    uptimeSeconds: Math.floor(os.uptime()),
    loadAvg1: load[0] ?? 0,
    loadAvg5: load[1] ?? 0,
    loadAvg15: load[2] ?? 0,
    platform: `${os.type()} ${os.release()}`,
    hostname: os.hostname(),
    nodeVersion: process.version,
  });
});

router.get("/dashboard/activity", requireAuth, async (_req, res) => {
  const rows = await db
    .select({
      id: activityTable.id,
      type: activityTable.type,
      message: activityTable.message,
      createdAt: activityTable.createdAt,
      userName: usersTable.name,
    })
    .from(activityTable)
    .leftJoin(usersTable, eq(usersTable.id, activityTable.userId))
    .orderBy(desc(activityTable.createdAt))
    .limit(40);

  res.json(
    rows.map((r) => ({
      id: r.id,
      type: r.type,
      userName: r.userName ?? "system",
      message: r.message,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

export default router;
// keep variable referenced to avoid unused warning
void lastCpuAt;
