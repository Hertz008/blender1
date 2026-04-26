import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useLocation } from "wouter";
import {
  useLogin,
  useRegister,
  useLogout,
  useMe,
  User,
  LoginBody,
  RegisterBody,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  login: (data: LoginBody) => Promise<void>;
  register: (data: RegisterBody) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [accessToken, setAccessToken] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("psh_access");
    }
    return null;
  });

  const { data: user, isLoading: isUserLoading, refetch: refetchUser } = useMe({
    query: {
      enabled: !!accessToken,
      retry: false,
    },
  });

  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const logoutMutation = useLogout();

  const handleAuthSuccess = (newAccessToken: string, newRefreshToken: string) => {
    localStorage.setItem("psh_access", newAccessToken);
    localStorage.setItem("psh_refresh", newRefreshToken);
    setAccessToken(newAccessToken);
    refetchUser();
  };

  const login = async (data: LoginBody) => {
    try {
      const response = await loginMutation.mutateAsync({ data });
      handleAuthSuccess(response.accessToken, response.refreshToken);
      setLocation("/");
    } catch (error: any) {
      toast({
        title: "Login Failed",
        description: error?.message || "Invalid credentials",
        variant: "destructive",
      });
      throw error;
    }
  };

  const register = async (data: RegisterBody) => {
    try {
      const response = await registerMutation.mutateAsync({ data });
      handleAuthSuccess(response.accessToken, response.refreshToken);
      setLocation("/");
    } catch (error: any) {
      toast({
        title: "Registration Failed",
        description: error?.message || "Could not create account",
        variant: "destructive",
      });
      throw error;
    }
  };

  const logout = async () => {
    try {
      if (accessToken) {
        await logoutMutation.mutateAsync();
      }
    } catch (e) {
      console.error(e);
    } finally {
      localStorage.removeItem("psh_access");
      localStorage.removeItem("psh_refresh");
      setAccessToken(null);
      setLocation("/login");
    }
  };

  useEffect(() => {
    if (accessToken && !isUserLoading && !user) {
      // Token exists but user fetching failed (e.g. 401)
      localStorage.removeItem("psh_access");
      localStorage.removeItem("psh_refresh");
      setAccessToken(null);
      setLocation("/login");
    }
  }, [accessToken, isUserLoading, user, setLocation]);

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        accessToken,
        login,
        register,
        logout,
        isLoading: isUserLoading && !!accessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading, accessToken } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !accessToken) {
      setLocation("/login");
    }
  }, [isLoading, accessToken, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground font-mono text-sm">INITIALIZING_SESSION...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect
  }

  return <>{children}</>;
}
