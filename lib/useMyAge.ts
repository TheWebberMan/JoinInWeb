import { useEffect, useRef, useState } from "react";
import { useAuth } from "./auth";
import type { User } from "./types";

// Den indloggede brugers alder (GET /users/:id). JWT'en indeholder ikke alderen.
// Bruges i EventForm: værten skal selv være i eventets aldersgruppe (tjekkes også i backenden).
// null = ikke hentet endnu, eller kunne ikke hentes.
// onLoad kaldes én gang, når alderen er hentet (fx for at justere formularens standardværdier).
export function useMyAge(onLoad?: (age: number) => void): number | null {
  const { session, request } = useAuth();
  const [age, setAge] = useState<number | null>(null);
  const onLoadRef = useRef(onLoad);
  useEffect(() => {
    onLoadRef.current = onLoad;
  });

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    request<User>(`/users/${session.id}`)
      .then((u) => {
        if (cancelled || typeof u.age !== "number") return;
        setAge(u.age);
        onLoadRef.current?.(u.age);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [session, request]);

  return age;
}
