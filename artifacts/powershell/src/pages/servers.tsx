import { useState } from "react";
import { useListServers, useCreateServer, useUpdateServer, useDeleteServer, getListServersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Terminal, Server, Plus, MoreVertical, Trash2, Edit2, Globe, Activity } from "lucide-react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const serverSchema = z.object({
  name: z.string().min(1, "Name required"),
  hostname: z.string().min(1, "Hostname required"),
  region: z.string().min(1, "Region required"),
  shell: z.enum(["bash", "sh", "pwsh"]),
  tags: z.string().transform((val) => val.split(",").map((t) => t.trim()).filter(Boolean)),
});

export default function Servers() {
  const { data: servers, isLoading } = useListServers();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createServer = useCreateServer();
  const deleteServer = useDeleteServer();
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const form = useForm<z.infer<typeof serverSchema>>({
    resolver: zodResolver(serverSchema),
    defaultValues: {
      name: "",
      hostname: "",
      region: "us-east",
      shell: "bash",
      tags: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof serverSchema>) => {
    try {
      await createServer.mutateAsync({ data: values });
      queryClient.invalidateQueries({ queryKey: getListServersQueryKey() });
      setIsCreateOpen(false);
      form.reset();
      toast({ title: "Server created successfully" });
    } catch (e: any) {
      toast({ title: "Failed to create server", description: e.message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this server?")) {
      try {
        await deleteServer.mutateAsync({ id });
        queryClient.invalidateQueries({ queryKey: getListServersQueryKey() });
        toast({ title: "Server deleted" });
      } catch (e: any) {
        toast({ title: "Failed to delete server", description: e.message, variant: "destructive" });
      }
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Fleet Fleet</h1>
          <p className="text-muted-foreground font-mono text-sm">Manage registered remote servers</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="font-mono uppercase tracking-wider">
              <Plus className="mr-2 h-4 w-4" /> Add Server
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card/95 backdrop-blur-xl border-border">
            <DialogHeader>
              <DialogTitle className="font-mono uppercase tracking-wider">Register Server</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs">DISPLAY NAME</FormLabel>
                      <FormControl><Input placeholder="prod-db-01" className="font-mono bg-background/50" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="hostname"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs">HOSTNAME / IP</FormLabel>
                      <FormControl><Input placeholder="10.0.0.1" className="font-mono bg-background/50" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="region"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-mono text-xs">REGION</FormLabel>
                        <FormControl><Input placeholder="us-east" className="font-mono bg-background/50" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="shell"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-mono text-xs">DEFAULT SHELL</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="font-mono bg-background/50">
                              <SelectValue placeholder="Select shell" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="bash">bash</SelectItem>
                            <SelectItem value="sh">sh</SelectItem>
                            <SelectItem value="pwsh">pwsh</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="tags"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs">TAGS (comma separated)</FormLabel>
                      <FormControl><Input placeholder="prod, database, main" className="font-mono bg-background/50" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter className="mt-6">
                  <Button type="submit" disabled={createServer.isPending} className="font-mono uppercase tracking-wider w-full">
                    {createServer.isPending ? "Registering..." : "Register Server"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => (
            <Card key={i} className="h-48 animate-pulse bg-card/40 border-border/50" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {servers?.map((server, i) => (
            <motion.div
              key={server.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="bg-card/40 backdrop-blur border-border/50 hover:bg-card/60 transition-colors group">
                <CardHeader className="flex flex-row items-start justify-between pb-2">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2 text-base font-mono">
                      <Server className="h-4 w-4 text-primary" />
                      {server.name}
                    </CardTitle>
                    <CardDescription className="font-mono text-xs flex items-center gap-2">
                      <Globe className="h-3 w-3" /> {server.hostname}
                    </CardDescription>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 -mt-2 -mr-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer" onClick={() => handleDelete(server.id)}>
                        <Trash2 className="mr-2 h-4 w-4" /> Delete Server
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Badge variant="outline" className={`font-mono text-[10px] ${server.status === 'online' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-destructive/10 text-destructive border-destructive/20'}`}>
                      <Activity className="w-3 h-3 mr-1" />
                      {server.status}
                    </Badge>
                    <Badge variant="secondary" className="font-mono text-[10px] bg-secondary/50">
                      {server.region}
                    </Badge>
                    <Badge variant="secondary" className="font-mono text-[10px] bg-secondary/50">
                      {server.shell}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {server.tags.map(tag => (
                      <span key={tag} className="text-[10px] font-mono text-muted-foreground px-1.5 py-0.5 bg-background rounded-sm border border-border/50">
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <div className="pt-2">
                    <Link href={`/terminal?serverId=${server.id}`} className="w-full">
                      <Button variant="secondary" className="w-full font-mono text-xs uppercase tracking-wider bg-primary/10 text-primary hover:bg-primary/20">
                        <Terminal className="mr-2 h-3 w-3" /> Connect
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
          {servers?.length === 0 && (
            <div className="col-span-full py-12 text-center border-2 border-dashed border-border/50 rounded-xl">
              <Server className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-lg font-mono font-bold mb-1">No Servers Registered</h3>
              <p className="text-muted-foreground font-mono text-sm mb-4">Add a server to start operating your fleet.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}