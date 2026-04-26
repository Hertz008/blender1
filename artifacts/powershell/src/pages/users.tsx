import { useListUsers, useUpdateUser, getListUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Users as UsersIcon, Shield, User as UserIcon, ShieldAlert } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";

export default function Users() {
  const { data: users, isLoading } = useListUsers();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updateUser = useUpdateUser();

  const handleRoleChange = async (userId: string, newRole: "admin" | "operator" | "viewer") => {
    try {
      await updateUser.mutateAsync({ id: userId, data: { role: newRole } });
      queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
      toast({ title: "User role updated" });
    } catch (e: any) {
      toast({ title: "Failed to update role", description: e.message, variant: "destructive" });
    }
  };

  const handleActiveToggle = async (userId: string, active: boolean) => {
    try {
      await updateUser.mutateAsync({ id: userId, data: { active } });
      queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
      toast({ title: `User ${active ? 'activated' : 'deactivated'}` });
    } catch (e: any) {
      toast({ title: "Failed to update user", description: e.message, variant: "destructive" });
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Access Control</h1>
        <p className="text-muted-foreground font-mono text-sm">Manage operator identities and permissions</p>
      </div>

      <Card className="bg-card/40 backdrop-blur border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-mono text-sm uppercase tracking-wider">
            <UsersIcon className="h-4 w-4 text-primary" /> Directory
          </CardTitle>
          <CardDescription className="font-mono text-xs">All registered personnel in the control plane.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-border/50 overflow-hidden">
            <Table>
              <TableHeader className="bg-sidebar-accent/50">
                <TableRow>
                  <TableHead className="font-mono text-xs">IDENTITY</TableHead>
                  <TableHead className="font-mono text-xs">ROLE</TableHead>
                  <TableHead className="font-mono text-xs">JOINED</TableHead>
                  <TableHead className="font-mono text-xs text-right">ACTIVE</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i} className="animate-pulse">
                      <TableCell><div className="h-4 w-32 bg-sidebar-accent rounded" /></TableCell>
                      <TableCell><div className="h-8 w-24 bg-sidebar-accent rounded" /></TableCell>
                      <TableCell><div className="h-4 w-20 bg-sidebar-accent rounded" /></TableCell>
                      <TableCell><div className="h-4 w-10 bg-sidebar-accent rounded ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : (
                  users?.map((user, i) => (
                    <motion.tr
                      key={user.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className={`group border-b border-border/50 hover:bg-sidebar-accent/30 transition-colors ${!user.active ? "opacity-50" : ""}`}
                    >
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-sm">{user.name}</span>
                          <span className="text-[10px] font-mono text-muted-foreground">{user.email}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Select 
                          value={user.role} 
                          onValueChange={(val: any) => handleRoleChange(user.id, val)}
                          disabled={updateUser.isPending}
                        >
                          <SelectTrigger className="w-[130px] h-8 font-mono text-xs bg-background/50">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">
                              <div className="flex items-center gap-2 text-destructive"><ShieldAlert className="h-3 w-3"/> admin</div>
                            </SelectItem>
                            <SelectItem value="operator">
                              <div className="flex items-center gap-2 text-primary"><Shield className="h-3 w-3"/> operator</div>
                            </SelectItem>
                            <SelectItem value="viewer">
                              <div className="flex items-center gap-2"><UserIcon className="h-3 w-3"/> viewer</div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {format(new Date(user.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end items-center h-full">
                          <Switch 
                            checked={user.active} 
                            onCheckedChange={(checked) => handleActiveToggle(user.id, checked)}
                            disabled={updateUser.isPending}
                          />
                        </div>
                      </TableCell>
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