"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";

// Sider man kan åbne uden at være logget ind. Alle andre kræver et gyldigt JWT.
const PUBLIC_PATHS = ["/login", "/verify"];

function isPublic(pathname: string) {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

// Sender alle uden et gyldigt token til /login?next=<siden de ville ind på>.
// "Gyldigt" = session fra lib/auth.tsx: tokenet kan afkodes og er ikke udløbet.
// Udløber tokenet, eller svarer backenden 401, fjerner AuthProvider det, og så
// sender denne komponent brugeren til /login med det samme.
// Tokenet ligger i localStorage, så tjekket kan kun ske i browseren (ikke i proxy/middleware).
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { session, ready } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const allowed = isPublic(pathname) || !!session;

  useEffect(() => {
    if (ready && !allowed) {
      const next = `${pathname}${window.location.search}`;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    }
  }, [ready, allowed, pathname, router]);

  // Vis ikke en beskyttet side, før vi ved at brugeren er logget ind
  if (!allowed) return null;
  return <>{children}</>;
}
