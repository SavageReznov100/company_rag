"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { connectApi } from "@/api/connect.api";
import type { UserRead } from "@/api/connect.types";
import { clearLocalData } from "@/lib/auth";

interface AuthContextValue {
  user: UserRead | null;
  isAuthenticated: boolean;
  hydrated: boolean;
  /** Call after the login request has set the auth cookie. */
  setUser: (user: UserRead) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUserState] = useState<UserRead | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Wipe everything the previous user left in the browser.
  const resetLocalState = useCallback(() => {
    clearLocalData();
    queryClient.clear();
    setUserState(null);
  }, [queryClient]);

  // The cookie is unreadable from JS, so ask the server who we are.
  useEffect(() => {
    let cancelled = false;
    connectApi
      .getMe()
      .then((me) => {
        if (!cancelled) setUserState(me);
      })
      .catch(() => {
        // 401 → not signed in; the unauthorized handler cleans up.
      })
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    window.addEventListener("rag:unauthorized", resetLocalState);
    return () => window.removeEventListener("rag:unauthorized", resetLocalState);
  }, [resetLocalState]);

  const setUser = useCallback((next: UserRead) => setUserState(next), []);

  const signOut = useCallback(async () => {
    try {
      await connectApi.signOut(); // server clears the httpOnly cookie
    } catch {
      // Already expired / offline: still clear local state below.
    }
    resetLocalState();
  }, [resetLocalState]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user,
      hydrated,
      setUser,
      signOut,
    }),
    [user, hydrated, setUser, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
