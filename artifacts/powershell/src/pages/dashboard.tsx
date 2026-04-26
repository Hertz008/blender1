import { useGetDashboardSummary, useGetSystemMetrics, useGetRecentActivity, useListServers } from "@workspace/api-client-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Terminal, Users, Server, Activity, ArrowRight, Cpu, HardDrive, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { data: summary } = useGetDashboardSummary({ query: { refetchInterval: 5000 } });
  const { data: metrics } = useGetSystemMetrics({ query: { refetchInterval: 5000 } });
  const { data: activity } = useGetRecentActivity({ query: { refetchInterval: 5000 } });
  const { data: servers } = useListServers();

  const firstServerId = servers?.[0]?.id;

  const stats = [
    { title: "Total Servers", value: summary?.totalServers ?? "-", icon: Server },
    { title: "Active Sessions", value: summary?.activeSessions ?? "-", icon: Terminal },
    { title: "Total Users", value: summary?.totalUsers ?? "-", icon: Users },
    { title: "Cmds Today", value: summary?.commandsToday ?? "-", icon: Activity },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      {/* Hero CTA */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-xl border border-primary/20 bg-card/50 p-8 sm:p-10 backdrop-blur-md"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Command Center Ready</h1>
            <p className="text-muted-foreground max-w-lg font-mono text-sm">
              All systems operational. {summary?.onlineServers ?? 0} servers online and awaiting instructions.
            </p>
          </div>
          <Link href={firstServerId ? `/terminal?serverId=${firstServerId}` : "/servers"} className="shrink-0">
            <Button size="lg" className="font-mono uppercase tracking-wider group">
              <Terminal className="mr-2 h-5 w-5" />
              {firstServerId ? "Open Terminal" : "Add Server"}
              <ArrowRight className="ml-2 h-4 w-4 opacity-70 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="bg-card/40 backdrop-blur border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider font-mono">
                  {stat.title}
                </CardTitle>
                <stat.icon className="h-4 w-4 text-primary/70" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono">{stat.value}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Metrics */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }} className="lg:col-span-2">
          <Card className="bg-card/40 backdrop-blur border-border/50 h-full">
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase tracking-wider flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                Control Plane Telemetry
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {metrics ? (
                <>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-muted-foreground flex items-center gap-1"><Cpu className="w-3 h-3"/> CPU Usage</span>
                      <span>{metrics.cpuPercent.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 bg-sidebar-accent rounded-full overflow-hidden border border-border">
                      <div className={`h-full ${metrics.cpuPercent > 80 ? "bg-destructive" : "bg-primary"} transition-all duration-500`} style={{ width: `${metrics.cpuPercent}%` }} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-muted-foreground flex items-center gap-1"><HardDrive className="w-3 h-3"/> Memory ({Math.round(metrics.memoryTotalMb / 1024)}GB)</span>
                      <span>{((metrics.memoryUsedMb / metrics.memoryTotalMb) * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-2 bg-sidebar-accent rounded-full overflow-hidden border border-border">
                      <div className="h-full bg-accent transition-all duration-500" style={{ width: `${(metrics.memoryUsedMb / metrics.memoryTotalMb) * 100}%` }} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border/50">
                    <div>
                      <div className="text-xs text-muted-foreground font-mono mb-1 flex items-center gap-1"><Clock className="w-3 h-3"/> Uptime</div>
                      <div className="font-mono text-sm">{Math.floor(metrics.uptimeSeconds / 3600)}h {Math.floor((metrics.uptimeSeconds % 3600) / 60)}m</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground font-mono mb-1">Load Avg</div>
                      <div className="font-mono text-sm">{metrics.loadAvg1.toFixed(2)}, {metrics.loadAvg5.toFixed(2)}</div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="animate-pulse flex flex-col gap-4">
                  <div className="h-8 bg-sidebar-accent rounded w-full" />
                  <div className="h-8 bg-sidebar-accent rounded w-full" />
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Activity Feed */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}>
          <Card className="bg-card/40 backdrop-blur border-border/50 h-full flex flex-col">
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase tracking-wider flex items-center gap-2">
                <ScrollText className="h-4 w-4 text-primary" />
                Live Feed
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto">
              <div className="space-y-4">
                {activity?.map((entry, i) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 * i }}
                    className="flex gap-3 text-sm border-l-2 border-primary/20 pl-3"
                  >
                    <div className="flex-1">
                      <div className="font-mono text-xs text-muted-foreground mb-0.5">
                        {new Date(entry.createdAt).toLocaleTimeString()} · {entry.userName}
                      </div>
                      <div className="text-foreground/90">{entry.message}</div>
                    </div>
                  </motion.div>
                ))}
                {!activity?.length && (
                  <div className="text-muted-foreground font-mono text-sm text-center py-8">
                    No recent activity.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}