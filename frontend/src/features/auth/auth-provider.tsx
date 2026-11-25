"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  clearToken,
  decodeToken,
  readStoredUser,
  setToken,
  type AuthUser,
} from "@/features/auth/session";

export type AuthStatus = "checking" | "authenticated" | "unauthenticated";

type AuthContextValue = {
  status: AuthStatus;
  user: AuthUser | null;
  setSession: (token: string) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>("checking");
  const [user, setUser] = useState<AuthUser | null>(null);

  // Accepted on purpose: localStorage does not exist on the server, so the
  // session can only be read after mount. Server and first client render both
  // start as "checking" (no hydration mismatch); this effect runs once and
  // the one extra render is the intended "checking" -> final status switch.
  useEffect(() => {
    const stored = readStoredUser();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUser(stored);
    setStatus(stored ? "authenticated" : "unauthenticated");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      setSession: (token: string) => {
        const decoded = decodeToken(token);
        if (!decoded) {
          clearToken();
          setUser(null);
          setStatus("unauthenticated");
          return;
        }
        setToken(token);
        setUser(decoded);
        setStatus("authenticated");
      },
      logout: () => {
        clearToken();
        queryClient.clear();
        setUser(null);
        setStatus("unauthenticated");
        router.replace("/login");
      },
    }),
    [status, user, queryClient, router]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
