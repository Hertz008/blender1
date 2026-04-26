import { useAuth } from "@/lib/auth";
import { format } from "date-fns";
import { Settings as SettingsIcon, LogOut, User as UserIcon, Shield, Mail, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";

export default function Settings() {
  const { user, logout } = useAuth();

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground font-mono text-sm">Manage your operator profile</p>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="bg-card/40 backdrop-blur border-border/50 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-accent to-primary opacity-50" />
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-mono text-sm uppercase tracking-wider">
              <UserIcon className="h-4 w-4 text-primary" /> Identity Details
            </CardTitle>
            <CardDescription className="font-mono text-xs">Your current control plane access level.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-1">
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <UserIcon className="h-3 w-3" /> Name
                </span>
                <p className="font-medium text-lg">{user?.name}</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Mail className="h-3 w-3" /> Email
                </span>
                <p className="font-mono text-sm mt-1">{user?.email}</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Shield className="h-3 w-3" /> Clearance Level
                </span>
                <div className="mt-1">
                  <Badge variant="outline" className="font-mono uppercase tracking-wider border-primary/30 text-primary bg-primary/5">
                    {user?.role}
                  </Badge>
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> Identity Created
                </span>
                <p className="font-mono text-sm mt-1 text-muted-foreground">
                  {user?.createdAt ? format(new Date(user.createdAt), "PPP") : "-"}
                </p>
              </div>
            </div>

            <div className="pt-6 border-t border-border/50">
              <Button 
                variant="destructive" 
                onClick={() => logout()}
                className="font-mono uppercase tracking-wider bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive hover:text-destructive-foreground transition-colors"
              >
                <LogOut className="mr-2 h-4 w-4" /> Terminate Session
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}