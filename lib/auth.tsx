"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { api, ApiError } from "./api";
import type { LoginResponse, SignupInput, User, UserRole } from "./types";

// Det backenden lægger i JWT'en (se AuthService.signIn)
export interface Session {
  token: string;
  id: string;
  name: string;
  email: string;
  role: UserRole;
  exp: number; // sekunder siden 1970
}

const STORAGE_KEY = "joinin_token";
const CHANGE_EVENT = "joinin-auth-change";

// --- token i localStorage, læst via useSyncExternalStore -----------------

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

const getToken = () => localStorage.getItem(STORAGE_KEY);
const getServerToken = () => null;

function setToken(token: string | null) {
  if (token) localStorage.setItem(STORAGE_KEY, token);
  else localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

// Afkoder JWT-payloaden (uden at verificere – det gør backenden)
function decodeToken(token: string): Session | null {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(part), (c) => c.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    if (!payload.exp || payload.exp * 1000 < Date.now()) return null;
    return {
      token,
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

// --- context --------------------------------------------------------------

interface AuthContextValue {
  session: Session | null;
  isAdmin: boolean;
  /** false under server-render/hydrering, true når localStorage er læst */
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  /** Opretter brugeren. Logger IKKE ind – emailen skal bekræftes først. */
  signup: (input: SignupInput) => Promise<{ verificationEmailSent: boolean }>;
  logout: () => void;
  /** api-kald med brugerens token. Logger ud automatisk ved 401. */
  request: <T>(path: string, opts?: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown }) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const token = useSyncExternalStore(subscribe, getToken, getServerToken);
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const session = useMemo(() => (token ? decodeToken(token) : null), [token]);

  const logout = useCallback(() => setToken(null), []);

  // Ryd et ugyldigt/udløbet token, og log ud når tokenet udløber (30 min i backenden)
  useEffect(() => {
    if (token && !session) {
      setToken(null);
      return;
    }
    if (!session) return;
    const ms = session.exp * 1000 - Date.now();
    const timer = setTimeout(() => setToken(null), Math.max(ms, 0));
    return () => clearTimeout(timer);
  }, [token, session]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<LoginResponse>("/auth/login", { method: "POST", body: { email, password } });
    setToken(res.accesToken);
  }, []);

  const signup = useCallback(
    async (input: SignupInput) => {
      const res = await api<User & { verificationEmailSent: boolean }>("/auth/signup", { method: "POST", body: input });
      return { verificationEmailSent: res.verificationEmailSent };
    },
    [],
  );

  const request = useCallback(
    async <T,>(path: string, opts: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown } = {}) => {
      try {
        return await api<T>(path, { ...opts, token: session?.token });
      } catch (err) {
        if (err instanceof ApiError && err.status === 401 && session) {
          setToken(null);
          throw new ApiError("Din session er udløbet – log ind igen.", 401);
        }
        throw err;
      }
    },
    [session],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ session, isAdmin: session?.role === "ADMIN", ready, login, signup, logout, request }),
    [session, ready, login, signup, logout, request],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth skal bruges inden i <AuthProvider>");
  return ctx;
}
