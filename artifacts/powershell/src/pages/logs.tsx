import { useState } from "react";
import { useListCommandLogs, useListServers } from "@workspace/api-client-react";
import { format } from "date-fns";
import { ScrollText, Filter } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";

export default function Logs() {
  const [serverIdFilter, setServerIdFilter] = useState<string>("all");
  const { data: servers } = useListServers();
  
  const { data: logs, isLoading } = useListCommandLogs({ 
    query: { 
      // Force query key to update when filter changes to trigger refetch
      queryKey: ["logs", serverIdFilter] 
    },
    // Type definition expects listCommandLogsParams as second param
    request: { query: { serverId: serverIdFilter === "all" ? undefined : serverIdFilter, limit: 100 } } as any
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 flex flex-col h-full overflow-hidden">
      <div className="flex justify-between items-end shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Audit Logs</h1>
          <p className="text-muted-foreground font-mono text-sm">Immutable history of all executed commands</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={serverIdFilter} onValueChange={setServerIdFilter}>
            <SelectTrigger className="w-[200px] h-9 font-mono text-xs bg-card/40 border-border/50">
              <SelectValue placeholder="All Servers" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Servers</SelectItem>
              {servers?.map(s => (
                <SelectItem key={s.id} value={s.id} className="font-mono text-xs">
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="bg-card/40 backdrop-blur border-border/50 flex-1 flex flex-col min-h-0">
        <CardHeader className="shrink-0">
          <CardTitle className="flex items-center gap-2 font-mono text-sm uppercase tracking-wider">
            <ScrollText className="h-4 w-4 text-primary" /> Command History
          </CardTitle>
          <CardDescription className="font-mono text-xs">Showing latest 100 executions.</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto p-0 min-h-0 relative">
          <Table>
            <TableHeader className="bg-sidebar-accent/50 sticky top-0 z-10 shadow-[0_1px_2px_rgba(0,0,0,0.1)]">
              <TableRow>
                <TableHead className="font-mono text-xs w-[180px]">TIMESTAMP</TableHead>
                <TableHead className="font-mono text-xs w-[140px]">OPERATOR</TableHead>
                <TableHead className="font-mono text-xs w-[140px]">SERVER</TableHead>
                <TableHead className="font-mono text-xs">COMMAND</TableHead>
                <TableHead className="font-mono text-xs w-[80px] text-right">EXIT</TableHead>
                <TableHead className="font-mono text-xs w-[100px] text-right">DURATION</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 15 }).map((_, i) => (
                  <TableRow key={i} className="animate-pulse">
                    <TableCell><div className="h-4 w-32 bg-sidebar-accent rounded" /></TableCell>
                    <TableCell><div className="h-4 w-24 bg-sidebar-accent rounded" /></TableCell>
                    <TableCell><div className="h-4 w-24 bg-sidebar-accent rounded" /></TableCell>
                    <TableCell><div className="h-4 w-64 bg-sidebar-accent rounded" /></TableCell>
                    <TableCell><div className="h-4 w-8 bg-sidebar-accent rounded ml-auto" /></TableCell>
                    <TableCell><div className="h-4 w-12 bg-sidebar-accent rounded ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : logs?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <ScrollText className="h-8 w-8 mb-2 opacity-50" />
                      <span className="font-mono text-sm">No command logs found.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                logs?.map((log, i) => (
                  <motion.tr
                    key={log.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(i * 0.02, 0.5) }} // Cap delay
                    className="group border-b border-border/50 hover:bg-sidebar-accent/30 transition-colors"
                  >
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {format(new Date(log.createdAt), "yyyy-MM-dd HH:mm:ss")}
                    </TableCell>
                    <TableCell className="text-sm">{log.userName}</TableCell>
                    <TableCell className="font-mono text-xs">{log.serverName}</TableCell>
                    <TableCell className="font-mono text-xs text-primary/90 max-w-md truncate">
                      {log.command}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-right">
                      {log.exitCode !== null && log.exitCode !== undefined ? (
                        <span className={log.exitCode === 0 ? "text-green-500" : "text-destructive font-bold"}>
                          {log.exitCode}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-right text-muted-foreground">
                      {log.durationMs !== null && log.durationMs !== undefined ? `${log.durationMs}ms` : "-"}
                    </TableCell>
                  </motion.tr>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}