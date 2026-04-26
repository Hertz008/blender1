import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  Terminal,
  Server,
  Activity,
  Users,
  ScrollText,
  Settings,
  LogOut,
  Menu,
  MonitorDot
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useGetSystemMetrics } from "@workspace/api-client-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { motion } from "framer-motion";

const navItems = [
  { href: "/", label: "Dashboard", icon: Activity },
  { href: "/terminal", label: "Terminal", icon: Terminal },
  { href: "/servers", label: "Servers", icon: Server },
  { href: "/sessions", label: "Sessions", icon: MonitorDot },
  { href: "/users", label: "Users", icon: Users, adminOnly: true },
  { href: "/logs", label: "Logs", icon: ScrollText },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const { data: metrics } = useGetSystemMetrics({
    query: { refetchInterval: 5000 },
  });

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);

  const filteredNavItems = navItems.filter(
    (item) => !item.adminOnly || user?.role === "admin"
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground selection:bg-primary/30">
      {/* Sidebar */}
      <motion.aside
        initial={{ x: -300 }}
        animate={{ x: 0 }}
        className="w-64 flex-shrink-0 border-r border-border bg-sidebar flex flex-col z-20"
      >
        <div className="h-14 flex items-center px-6 border-b border-border">
          <Terminal className="h-5 w-5 text-primary mr-3" />
          <span className="font-mono font-bold tracking-tight text-sidebar-foreground">
            PSH_CLOUD
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {filteredNavItems.map((item, i) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;

            return (
              <motion.div
                key={item.href}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link href={item.href} className="block">
                  <div
                    className={`flex items-center px-3 py-2.5 rounded-md transition-all duration-200 group ${
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 mr-3 transition-colors ${
                        isActive ? "text-primary" : "text-muted-foreground group-hover:text-primary/70"
                      }`}
                    />
                    <span className="text-sm font-medium">{item.label}</span>
                    {isActive && (
                      <motion.div
                        layoutId="activeNav"
                        className="absolute left-0 w-1 h-8 bg-primary rounded-r-full"
                      />
                    )}
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="w-full justify-start px-2 py-6 h-auto hover:bg-sidebar-accent"
              >
                <Avatar className="h-9 w-9 mr-3 border border-border">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-mono">
                    {user ? getInitials(user.name) : "??"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col items-start text-left flex-1 min-w-0">
                  <span className="text-sm font-medium truncate w-full">
                    {user?.name}
                  </span>
                  <div className="flex items-center gap-2 mt-0.5 w-full">
                    <span className="text-xs text-muted-foreground truncate font-mono">
                      {user?.email}
                    </span>
                    <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 uppercase tracking-wider font-mono">
                      {user?.role}
                    </Badge>
                  </div>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-popover/95 backdrop-blur-md">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <Link href="/settings" className="w-full">
                <DropdownMenuItem className="cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
              </Link>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer"
                onClick={() => logout()}
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </motion.aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <header className="h-14 flex-shrink-0 flex items-center justify-between px-6 border-b border-border bg-background/80 backdrop-blur-sm z-10">
          <div className="flex items-center text-sm text-muted-foreground">
            <span className="font-mono">~{location === "/" ? "/dashboard" : location}</span>
          </div>

          <div className="flex items-center space-x-4">
            {metrics && (
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="text-muted-foreground">SYS_STATUS:</span>
                <div className="flex items-center gap-1.5 bg-sidebar-accent px-2 py-1 rounded border border-border">
                  <div
                    className={`h-2 w-2 rounded-full ${
                      metrics.cpuPercent < 80
                        ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"
                        : "bg-destructive shadow-[0_0_8px_rgba(239,68,68,0.5)]"
                    }`}
                  />
                  <span>{metrics.cpuPercent.toFixed(1)}% CPU</span>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden relative">
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/5 via-background to-background" />
          <div className="absolute inset-0 pointer-events-none opacity-[0.03] mix-blend-overlay bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMSIvPgo8cmVjdCB3aWR0aD0iMSIgaGVpZ2h0PSIxIiBmaWxsPSIjMDAwIiBmaWxsLW9wYWNpdHk9IjAuMiIvPgo8L3N2Zz4=')] bg-repeat" />
          
          <div className="relative z-0 min-h-full h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
