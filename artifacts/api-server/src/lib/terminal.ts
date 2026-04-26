import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { randomUUID } from "node:crypto";
import { db, commandLogsTable, terminalSessionsTable } from "@workspace/db";
import { eq } from "@workspace/db";
import { logger } from "./logger";

export interface RunningSession {
  id: string;
  userId: string;
  serverId: string;
  shell: string;
  process: ChildProcessWithoutNullStreams;
  send: (data: string) => boolean;
  close: () => void;
}

const sessions = new Map<string, RunningSession>();

const COMMAND_ALIASES: Record<string, string> = {
  "Get-Process": "ps -ef",
  "Get-Service": "systemctl list-units --type=service --no-pager 2>/dev/null || service --status-all 2>/dev/null || echo 'no service manager'",
  "Get-ChildItem": "ls -la --color=auto",
  "Get-Location": "pwd",
  "Set-Location": "cd",
  "Get-Content": "cat",
  "Clear-Host": "clear",
  "Get-Host": "uname -a",
  "Get-Date": "date",
  "Get-ComputerInfo": "uname -a && cat /etc/os-release 2>/dev/null",
  "ipconfig": "ip addr 2>/dev/null || ifconfig",
  "systeminfo": "uname -a && cat /etc/os-release 2>/dev/null && uptime",
  "tasklist": "ps -ef",
  "dir": "ls -la --color=auto",
  "cls": "clear",
  "type": "cat",
  "del": "rm",
  "copy": "cp",
  "move": "mv",
  "ren": "mv",
  "md": "mkdir",
  "rd": "rmdir",
  "where": "which",
  "Test-Connection": "ping -c 4",
  "Get-NetIPAddress": "ip addr",
  "Get-NetTCPConnection": "ss -tnp 2>/dev/null || netstat -tn",
};

function translatePowerShellish(line: string): string {
  const trimmed = line.trim();
  if (!trimmed) return line;
  for (const [alias, replacement] of Object.entries(COMMAND_ALIASES)) {
    if (trimmed === alias || trimmed.startsWith(alias + " ")) {
      return replacement + trimmed.slice(alias.length);
    }
  }
  return line;
}

export function getSession(id: string): RunningSession | undefined {
  return sessions.get(id);
}

export function listSessionIds(): string[] {
  return Array.from(sessions.keys());
}

export interface CreateSessionOpts {
  userId: string;
  serverId: string;
  shell: string;
  cols: number;
  rows: number;
  onOutput: (data: string) => void;
  onExit: (code: number) => void;
}

export async function createTerminalSession(
  opts: CreateSessionOpts,
): Promise<RunningSession> {
  const sessionId = randomUUID();

  await db.insert(terminalSessionsTable).values({
    id: sessionId,
    userId: opts.userId,
    serverId: opts.serverId,
    status: "active",
    commandCount: 0,
  });

  const shellBin = opts.shell === "pwsh" ? "bash" : opts.shell === "sh" ? "sh" : "bash";

  const child = spawn(shellBin, ["-i"], {
    env: {
      ...process.env,
      TERM: "xterm-256color",
      COLUMNS: String(opts.cols),
      LINES: String(opts.rows),
      PS1: "\\u@\\h:\\w$ ",
    },
    stdio: ["pipe", "pipe", "pipe"],
  });

  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");

  child.stdout.on("data", (chunk: string) => {
    opts.onOutput(chunk);
  });

  child.stderr.on("data", (chunk: string) => {
    opts.onOutput(chunk);
  });

  child.on("exit", async (code) => {
    sessions.delete(sessionId);
    try {
      await db
        .update(terminalSessionsTable)
        .set({ status: "closed", lastActivityAt: new Date() })
        .where(eq(terminalSessionsTable.id, sessionId));
    } catch (err) {
      logger.error({ err }, "Failed to mark session closed");
    }
    opts.onExit(code ?? 0);
  });

  let lineBuffer = "";
  let pendingCommand: { cmd: string; startedAt: number } | null = null;

  const send = (data: string): boolean => {
    if (!child.stdin.writable) return false;

    lineBuffer += data;

    while (true) {
      const idx = lineBuffer.indexOf("\r");
      const idxN = lineBuffer.indexOf("\n");
      const breakIdx =
        idx === -1 ? idxN : idxN === -1 ? idx : Math.min(idx, idxN);
      if (breakIdx === -1) break;

      const rawLine = lineBuffer.slice(0, breakIdx);
      lineBuffer = lineBuffer.slice(breakIdx + 1);
      if (lineBuffer.startsWith("\n") && data.includes("\r\n")) {
        lineBuffer = lineBuffer.slice(1);
      }

      const translated = translatePowerShellish(rawLine);

      if (translated.trim().length > 0) {
        pendingCommand = { cmd: rawLine.trim(), startedAt: Date.now() };
        // Persist command + bump session counters fire-and-forget
        void db
          .insert(commandLogsTable)
          .values({
            userId: opts.userId,
            serverId: opts.serverId,
            command: rawLine.trim(),
          })
          .catch((err) => logger.error({ err }, "command log insert failed"));
        void db
          .update(terminalSessionsTable)
          .set({
            lastActivityAt: new Date(),
          })
          .where(eq(terminalSessionsTable.id, sessionId))
          .catch(() => undefined);
        // increment counter
        void db
          .execute(
            `UPDATE terminal_sessions SET command_count = command_count + 1 WHERE id = '${sessionId}'`,
          )
          .catch(() => undefined);
      }

      child.stdin.write(translated + "\n");
      void pendingCommand;
    }

    return true;
  };

  const close = (): void => {
    try {
      child.stdin.end();
    } catch {
      // ignore
    }
    try {
      child.kill("SIGTERM");
    } catch {
      // ignore
    }
  };

  const session: RunningSession = {
    id: sessionId,
    userId: opts.userId,
    serverId: opts.serverId,
    shell: shellBin,
    process: child,
    send,
    close,
  };

  sessions.set(sessionId, session);

  // Welcome banner
  setTimeout(() => {
    opts.onOutput(
      "\x1b[1;36m╭─ PowerShell Cloud ─────────────────────────────────────────╮\x1b[0m\r\n" +
        `\x1b[1;36m│\x1b[0m connected · shell=${shellBin} · session=${sessionId.slice(0, 8)}\r\n` +
        "\x1b[1;36m╰────────────────────────────────────────────────────────────╯\x1b[0m\r\n" +
        "\x1b[2mTip: PowerShell-style commands like Get-Process, dir, ipconfig are aliased to native shell.\x1b[0m\r\n",
    );
  }, 50);

  return session;
}

export async function terminateSession(id: string): Promise<boolean> {
  const session = sessions.get(id);
  if (!session) return false;
  session.close();
  return true;
}
