import { useListSessions, useTerminateSession, getListSessionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { MonitorDot, Power, ShieldAlert, Activity } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";

export default function Sessions() {
  const { data: sessions, isLoading } = useListSessions({ query: { refetchInterval: 5000 } });
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const terminateSession = useTerminateSession();

  const handleTerminate = async (id: string) => {
    if (confirm("Terminate this session immediately?")) {
      try {
        await terminateSession.mutateAsync({ id });
        queryClient.invalidateQueries({ queryKey: getListSessionsQueryKey() });
        toast({ title: "Session terminated" });
      } catch (e: any) {
        toast({ title: "Failed to terminate session", description: e.message, variant: "destructive" });
      }
    }
  };

  const isAdmin = user?.role === "admin";

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Active Sessions</h1>
        <p className="text-muted-foreground font-mono text-sm">Monitor and manage connected terminals</p>
      </div>

      <Card className="bg-card/40 backdrop-blur border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-mono text-sm uppercase tracking-wider">
            <MonitorDot className="h-4 w-4 text-primary" /> Current Connections
          </CardTitle>
          <CardDescription className="font-mono text-xs">Real-time view of all operator sessions.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-border/50 overflow-hidden">
            <Table>
              <TableHeader className="bg-sidebar-accent/50">
                <TableRow>
                  <TableHead className="font-mono text-xs">OPERATOR</TableHead>
                  <TableHead className="font-mono text-xs">TARGET SERVER</TableHead>
                  <TableHead className="font-mono text-xs">STATUS</TableHead>
                  <TableHead className="font-mono text-xs">STARTED</TableHead>
                  <TableHead className="font-mono text-xs text-right">CMDS</TableHead>
                  {isAdmin && <TableHead className="font-mono text-xs text-right">ACTIONS</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i} className="animate-pulse">
                      <TableCell><div className="h-4 w-24 bg-sidebar-accent rounded" /></TableCell>
                      <TableCell><div className="h-4 w-32 bg-sidebar-accent rounded" /></TableCell>
                      <TableCell><div className="h-4 w-16 bg-sidebar-accent rounded" /></TableCell>
                      <TableCell><div className="h-4 w-20 bg-sidebar-accent rounded" /></TableCell>
                      <TableCell><div className="h-4 w-8 bg-sidebar-accent rounded ml-auto" /></TableCell>
                      {isAdmin && <TableCell><div className="h-8 w-8 bg-sidebar-accent rounded ml-auto" /></TableCell>}
                    </TableRow>
                  ))
                ) : sessions?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isAdmin ? 6 : 5} className="h-24 text-center">
                      <span className="text-muted-foreground font-mono text-sm">No active sessions.</span>
                    </TableCell>
                  </TableRow>
                ) : (
                  sessions?.map((session, i) => (
                    <motion.tr
                      key={session.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="group border-b border-border/50 hover:bg-sidebar-accent/30 transition-colors"
                    >
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-sm">{session.userName}</span>
                          <span className="text-[10px] font-mono text-muted-foreground">{session.userEmail}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{session.serverName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`font-mono text-[10px] ${
                          session.status === 'active' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 
                          session.status === 'idle' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                          'bg-muted text-muted-foreground'
                        }`}>
                          <Activity className="w-3 h-3 mr-1" />
                          {session.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(session.startedAt), { addSuffix: true })}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-right">
                        {session.commandCount}
                      </TableCell>
                      {isAdmin && (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleTerminate(session.id)}
                            disabled={session.status === 'closed' || terminateSession.isPending}
                            className="h-8 text-destructive hover:text-destructive hover:bg-destructive/10 font-mono text-xs uppercase tracking-wider"
                          >
                            <Power className="mr-2 h-3 w-3" /> Terminate
                          </Button>
                        </TableCell>
                      )}
                    </motion.tr>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}