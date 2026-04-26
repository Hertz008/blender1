import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AuthProvider, ProtectedRoute } from "@/lib/auth";
import { Layout } from "@/components/layout";

// Pages
import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import TerminalPage from "@/pages/terminal";
import Servers from "@/pages/servers";
import Sessions from "@/pages/sessions";
import Users from "@/pages/users";
import Logs from "@/pages/logs";
import Settings from "@/pages/settings";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      <Route path="/">
        <ProtectedLayout>
          <Dashboard />
        </ProtectedLayout>
      </Route>
      
      <Route path="/terminal">
        <ProtectedLayout>
          <TerminalPage />
        </ProtectedLayout>
      </Route>
      
      <Route path="/servers">
        <ProtectedLayout>
          <Servers />
        </ProtectedLayout>
      </Route>
      
      <Route path="/sessions">
        <ProtectedLayout>
          <Sessions />
        </ProtectedLayout>
      </Route>
      
      <Route path="/users">
        <ProtectedLayout>
          <Users />
        </ProtectedLayout>
      </Route>

      <Route path="/logs">
        <ProtectedLayout>
          <Logs />
        </ProtectedLayout>
      </Route>

      <Route path="/settings">
        <ProtectedLayout>
          <Settings />
        </ProtectedLayout>
      </Route>

      <Route>
        <ProtectedLayout>
          <NotFound />
        </ProtectedLayout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
