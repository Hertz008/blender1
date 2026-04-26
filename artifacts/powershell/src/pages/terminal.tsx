import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { useLocation } from "wouter";
import { useListServers } from "@workspace/api-client-react";
import { Terminal as TerminalIcon, ShieldAlert, CircleDot, Play, SquareSquare, RefreshCw } from "lucide-react";
import { Terminal } from "xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import "xterm/css/xterm.css";

import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export default function TerminalPage() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const initialServerId = searchParams.get("serverId");
  
  const { accessToken, user } = useAuth();
  const { data: servers } = useListServers();

  const [activeServerId, setActiveServerId] = useState<string | null>(initialServerId);
  const [status, setStatus] = useState<"disconnected" | "connecting" | "connected">("disconnected");
  
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const currentInputRef = useRef<string>("");

  const activeServer = useMemo(() => servers?.find(s => s.id === activeServerId), [servers, activeServerId]);

  // Load history
  useEffect(() => {
    try {
      const hist = localStorage.getItem("psh_history");
      if (hist) historyRef.current = JSON.parse(hist);
    } catch(e){}
  }, []);

  const connect = useCallback(() => {
    if (!activeServerId || !accessToken) return;

    if (wsRef.current) {
      wsRef.current.close();
    }

    setStatus("connecting");
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    // Extract base URL correctly for the WS connection
    const host = window.location.host;
    const wsUrl = `${proto}//${host}${import.meta.env.BASE_URL}ws/terminal?serverId=${activeServerId}&token=${accessToken}`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus("connected");
      
      if (xtermRef.current && fitAddonRef.current) {
        xtermRef.current.clear();
        xtermRef.current.writeln(`\x1b[1;36mPowerShell Cloud\x1b[0m — connected to \x1b[1m${activeServer?.name}\x1b[0m · \x1b[35m${user?.email}\x1b[0m@\x1b[35m${activeServer?.hostname}\x1b[0m\r\n`);
        
        ws.send(JSON.stringify({ 
          type: "init", 
          cols: xtermRef.current.cols, 
          rows: xtermRef.current.rows 
        }));
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "output" && xtermRef.current) {
          xtermRef.current.write(msg.data);
        } else if (msg.type === "exit") {
          xtermRef.current?.writeln(`\r\n\x1b[31mProcess exited with code ${msg.code}\x1b[0m`);
          setStatus("disconnected");
        }
      } catch (e) {
        console.error("WS Parse error", e);
      }
    };

    ws.onclose = () => {
      setStatus("disconnected");
    };

    ws.onerror = () => {
      setStatus("disconnected");
      xtermRef.current?.writeln(`\r\n\x1b[31mConnection error\x1b[0m`);
    };
  }, [activeServerId, accessToken, activeServer, user]);

  // Init XTerm
  useEffect(() => {
    if (!terminalRef.current) return;

    const term = new Terminal({
      cursorBlink: true,
      fontFamily: '"JetBrains Mono", "Fira Code", Menlo, monospace',
      fontSize: 14,
      theme: {
        background: 'rgba(0,0,0,0)', // Transparent for glassmorphism
        foreground: '#e2e8f0', // Neon cyan: #00ffff, but let's use a nice light slate and cyan for bold
        cursor: '#8b5cf6', // Violet accent
        cursorAccent: '#000000',
        selectionBackground: 'rgba(139, 92, 246, 0.3)',
        black: '#0f172a',
        red: '#ef4444',
        green: '#22c55e',
        yellow: '#f59e0b',
        blue: '#3b82f6',
        magenta: '#8b5cf6',
        cyan: '#06b6d4',
        white: '#f8fafc',
        brightBlack: '#334155',
        brightRed: '#f87171',
        brightGreen: '#4ade80',
        brightYellow: '#fbbf24',
        brightBlue: '#60a5fa',
        brightMagenta: '#a78bfa',
        brightCyan: '#22d3ee', // Neon cyan
        brightWhite: '#ffffff',
      },
      allowTransparency: true,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.loadAddon(new WebLinksAddon());

    term.open(terminalRef.current);
    fitAddon.fit();

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    term.onData((data) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "input", data }));
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      fitAddon.fit();
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ 
          type: "resize", 
          cols: term.cols, 
          rows: term.rows 
        }));
      }
    });
    
    resizeObserver.observe(terminalRef.current);

    return () => {
      resizeObserver.disconnect();
      term.dispose();
      wsRef.current?.close();
    };
  }, []);

  // Connect when server changes
  useEffect(() => {
    if (activeServerId) {
      connect();
    }
  }, [activeServerId, connect]);

  // Set initial server if not set
  useEffect(() => {
    if (!activeServerId && servers?.length && servers.length > 0) {
      setActiveServerId(servers[0].id);
    }
  }, [servers, activeServerId]);

  const handleDisconnect = () => {
    wsRef.current?.close();
  };

  const handleClear = () => {
    xtermRef.current?.clear();
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-card/40 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <TerminalIcon className="h-4 w-4 text-primary" />
            <Select value={activeServerId || ""} onValueChange={setActiveServerId}>
              <SelectTrigger className="w-[200px] h-8 font-mono text-xs bg-background/50 border-border/50">
                <SelectValue placeholder="Select Server" />
              </SelectTrigger>
              <SelectContent>
                {servers?.map(s => (
                  <SelectItem key={s.id} value={s.id} className="font-mono text-xs">
                    {s.name} <span className="text-muted-foreground opacity-50">({s.hostname})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {activeServer && (
            <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-muted-foreground border-l border-border/50 pl-4">
              <Badge variant="outline" className="text-[10px] h-5 bg-background border-border/50">{activeServer.shell}</Badge>
              <span className="flex items-center gap-1">
                <CircleDot className={`h-3 w-3 ${
                  status === 'connected' ? 'text-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)] rounded-full' :
                  status === 'connecting' ? 'text-yellow-500' : 'text-destructive'
                }`} />
                {status.toUpperCase()}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" className="h-8 w-8 border-border/50 bg-background/50" onClick={handleClear}>
                <SquareSquare className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="font-mono text-xs">Clear Terminal</p></TooltipContent>
          </Tooltip>
          
          {status === 'connected' ? (
            <Button variant="outline" size="sm" className="h-8 font-mono text-xs text-destructive border-destructive/20 hover:bg-destructive/10" onClick={handleDisconnect}>
              <ShieldAlert className="mr-2 h-3 w-3" /> Disconnect
            </Button>
          ) : (
            <Button variant="outline" size="sm" className="h-8 font-mono text-xs text-primary border-primary/20 hover:bg-primary/10" onClick={connect}>
              <Play className="mr-2 h-3 w-3" /> Reconnect
            </Button>
          )}
        </div>
      </div>

      {/* Terminal Area */}
      <div className="flex-1 relative overflow-hidden bg-black/40 backdrop-blur-sm p-4">
        {/* Terminal Container */}
        <div ref={terminalRef} className="w-full h-full" />
        
        {/* Overlay if disconnected */}
        {status !== 'connected' && (
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-10">
            <div className="text-center p-8 bg-card/80 border border-border/50 rounded-xl shadow-2xl max-w-sm">
              {status === 'connecting' ? (
                <>
                  <RefreshCw className="h-8 w-8 text-primary mx-auto mb-4 animate-spin" />
                  <h3 className="font-mono font-bold tracking-wider mb-2">NEGOTIATING CONNECTION</h3>
                  <p className="text-muted-foreground font-mono text-xs">Establishing secure WebSocket tunnel to {activeServer?.name}...</p>
                </>
              ) : (
                <>
                  <ShieldAlert className="h-8 w-8 text-destructive mx-auto mb-4" />
                  <h3 className="font-mono font-bold tracking-wider mb-2">CONNECTION TERMINATED</h3>
                  <p className="text-muted-foreground font-mono text-xs mb-6">Session to {activeServer?.name} was closed or lost.</p>
                  <Button onClick={connect} className="font-mono uppercase tracking-wider w-full">
                    <Play className="mr-2 h-4 w-4" /> Initialize Session
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}