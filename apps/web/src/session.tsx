import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { apiFetch } from "./api";
import { sharedPort } from "./sharedPort";
import { startSharedSync } from "./core/sharedSync";
import { USER_KEY, clearSession, getToken, saveSession } from "./auth";
import type { User } from "./types";
import type { UiStore } from "./core/ui/uiStore";

interface SessionContextType {
  user: User | null;
  loading: boolean;
  signIn: (token: string, user: User) => void;
  signOut: () => void;
}

const SessionContext = createContext<SessionContextType | null>(null);

export function SessionProvider({ children, uiStore }: { children: React.ReactNode; uiStore: UiStore }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const stopSync = useRef(() => {});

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
    // Sync the organization's copy with the server while the session lasts.
    stopSync.current = startSharedSync(uiStore, sharedPort);
  }, [uiStore]);

  const signOut = useCallback(() => {
    stopSync.current();
    stopSync.current = () => {};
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
