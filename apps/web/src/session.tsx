import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch } from "./api";
import { USER_KEY, clearSession, getToken, saveSession } from "./auth";
import type { User } from "./types";

interface SessionContextType {
  user: User | null;
  loading: boolean;
  signIn: (token: string, user: User) => void;
  signOut: () => void;
}

const SessionContext = createContext<SessionContextType | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const token = getToken();
    const saved = localStorage.getItem(USER_KEY);

    if (!token || !saved) {
      setLoading(false);
      return;
    }

    let parsed: User | null = null;
    try {
      parsed = JSON.parse(saved);
    } catch {
      parsed = null;
    }
    if (!parsed) {
      clearSession();
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const me = await apiFetch<User>("/api/auth/me");
        if (mounted) setUser(me);
      } catch {
        if (mounted) clearSession();
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const signIn = useCallback((token: string, userData: User) => {
    saveSession(token, userData);
    setUser(userData);
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  return (
    <SessionContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextType {
  const context = useContext(SessionContext);
  if (context === null) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return context;
}
