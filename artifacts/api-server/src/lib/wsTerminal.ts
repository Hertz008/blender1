import type { Server as HttpServer, IncomingMessage } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { db, serversTable } from "@workspace/db";
import { eq } from "@workspace/db";
import { verifyAccessToken } from "./auth";
import { createTerminalSession } from "./terminal";
import { logger } from "./logger";

interface ClientMessage {
  type: "init" | "input" | "resize" | "ping";
  data?: string;
  cols?: number;
  rows?: number;
}

export function attachTerminalWs(server: HttpServer, wsBasePath: string): void {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const url = req.url ?? "";
    if (!url.startsWith(wsBasePath)) return;

    wss.handleUpgrade(req, socket, head, (ws) => {
      void handleConnection(ws, req);
    });
  });

  logger.info({ wsBasePath }, "Terminal WebSocket attached");
}

async function handleConnection(ws: WebSocket, req: IncomingMessage): Promise<void> {
  try {
    const url = new URL(req.url ?? "", "http://localhost");
    const token = url.searchParams.get("token");
    const serverId = url.searchParams.get("serverId");

    if (!token || !serverId) {
      ws.close(1008, "Missing token or serverId");
      return;
    }

    const payload = verifyAccessToken(token);
    if (!payload) {
      ws.close(1008, "Invalid token");
      return;
    }

    const [srv] = await db
      .select()
      .from(serversTable)
      .where(eq(serversTable.id, serverId));
    if (!srv) {
      ws.close(1008, "Server not found");
      return;
    }

    let initialized = false;

    const sessionPromise = new Promise<Awaited<ReturnType<typeof createTerminalSession>> | null>(
      (resolve) => {
        const initHandler = (raw: Buffer | ArrayBuffer | Buffer[]): void => {
          let msg: ClientMessage;
          try {
            const text = raw.toString();
            msg = JSON.parse(text);
          } catch {
            return;
          }
          if (msg.type !== "init") return;
          ws.off("message", initHandler);
          const cols = msg.cols ?? 100;
          const rows = msg.rows ?? 30;

          createTerminalSession({
            userId: payload.sub,
            serverId,
            shell: srv.shell,
            cols,
            rows,
            onOutput: (data) => {
              if (ws.readyState === ws.OPEN) {
                ws.send(JSON.stringify({ type: "output", data }));
              }
            },
            onExit: (code) => {
              if (ws.readyState === ws.OPEN) {
                ws.send(JSON.stringify({ type: "exit", code }));
                ws.close();
              }
            },
          })
            .then((s) => {
              initialized = true;
              resolve(s);
            })
            .catch((err) => {
              logger.error({ err }, "Failed to create terminal session");
              ws.close(1011, "Terminal init failed");
              resolve(null);
            });
        };
        ws.on("message", initHandler);

        // Timeout if init never arrives
        setTimeout(() => {
          if (!initialized) {
            ws.close(1008, "init timeout");
            resolve(null);
          }
        }, 10000);
      },
    );

    const session = await sessionPromise;
    if (!session) return;

    ws.on("message", (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (msg.type === "input" && typeof msg.data === "string") {
        session.send(msg.data);
      } else if (msg.type === "ping") {
        ws.send(JSON.stringify({ type: "pong" }));
      }
      // resize is best-effort; we don't have a true PTY so it's a no-op
    });

    ws.on("close", () => {
      session.close();
    });

    ws.on("error", (err) => {
      logger.warn({ err }, "WebSocket error");
      session.close();
    });
  } catch (err) {
    logger.error({ err }, "WS handler crashed");
    try {
      ws.close(1011, "Internal error");
    } catch {
      // ignore
    }
  }
}
