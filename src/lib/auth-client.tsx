"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getSession, signIn, signOut, useSession } from "next-auth/react";

export type AuthUser = {
  id?: string;
  name?: string | null;
  email?: string | null;
};

type StoredAuth = {
  token: string;
  user: AuthUser;
};

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
};

const AUTH_STORAGE_KEY = "hightech-auth";
const AUTH_CHANGED_EVENT = "hightech-auth-changed";

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredAuth(): StoredAuth | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredAuth) : null;
  } catch {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

function writeStoredAuth(auth: StoredAuth | null) {
  if (typeof window === "undefined") {
    return;
  }

  if (auth) {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  } else {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  }

  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

function userFromSession(sessionUser: unknown): AuthUser | null {
  if (!sessionUser || typeof sessionUser !== "object") {
    return null;
  }

  const user = sessionUser as AuthUser;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const [storedAuth, setStoredAuth] = useState<StoredAuth | null>(null);

  useEffect(() => {
    setStoredAuth(readStoredAuth());

    const syncStoredAuth = () => setStoredAuth(readStoredAuth());
    window.addEventListener(AUTH_CHANGED_EVENT, syncStoredAuth);
    window.addEventListener("storage", syncStoredAuth);

    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, syncStoredAuth);
      window.removeEventListener("storage", syncStoredAuth);
    };
  }, []);

  useEffect(() => {
    const sessionUser = userFromSession(session?.user);

    if (sessionUser) {
      const nextAuth = {
        token: storedAuth?.token ?? `session-${Date.now()}`,
        user: sessionUser,
      };

      setStoredAuth(nextAuth);
      writeStoredAuth(nextAuth);
    } else if (status === "unauthenticated") {
      setStoredAuth(null);
      writeStoredAuth(null);
    }
  }, [session?.user, status, storedAuth?.token]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      return { ok: false, error: "Email ou mot de passe incorrect" };
    }

    const nextSession = await getSession();
    const sessionUser = userFromSession(nextSession?.user) ?? { email };
    const nextAuth = {
      token: `session-${Date.now()}`,
      user: sessionUser,
    };

    setStoredAuth(nextAuth);
    writeStoredAuth(nextAuth);

    return { ok: true };
  }, []);

  const register = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
      });

      const data = await response.json();

      if (!response.ok) {
        return { ok: false, error: data.message || "Erreur lors de l'inscription" };
      }

      return login(input.email, input.password);
    },
    [login]
  );

  const logout = useCallback(async () => {
    setStoredAuth(null);
    writeStoredAuth(null);
    await signOut({ redirect: false });
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const sessionUser = userFromSession(session?.user);
    const user = sessionUser ?? storedAuth?.user ?? null;
    const token = storedAuth?.token ?? null;

    return {
      user,
      token,
      isAuthenticated: Boolean(user),
      isLoading: status === "loading",
      login,
      register,
      logout,
    };
  }, [login, logout, register, session?.user, status, storedAuth]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
