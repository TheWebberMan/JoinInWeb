"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

// Et token kan kun bruges én gang. React kører effects to gange i dev (Strict Mode),
// så samme kald genbruges i stedet for at sende tokenet to gange.
const requests = new Map<string, Promise<unknown>>();
function verifyOnce(token: string) {
  if (!requests.has(token)) requests.set(token, api(`/auth/verify?token=${encodeURIComponent(token)}`));
  return requests.get(token)!;
}

type Status = { kind: "loading" } | { kind: "ok" } | { kind: "error"; message: string };

// Sender tokenet fra URL'en til GET /auth/verify?token=... i backenden
export default function VerifyEmail() {
  const token = useSearchParams().get("token");
  const [status, setStatus] = useState<Status>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    const request = token
      ? verifyOnce(token)
      : Promise.reject(new Error("Linket mangler et token."));
    request
      .then(() => !cancelled && setStatus({ kind: "ok" }))
      .catch(
        (err) =>
          !cancelled &&
          setStatus({
            kind: "error",
            message:
              err?.message === "The verification link is invalid or has expired"
                ? "Linket er ugyldigt, allerede brugt eller udløbet."
                : (err?.message ?? "Noget gik galt."),
          }),
      );
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="mx-auto mt-12 max-w-md rounded-3xl border border-zinc-200/80 bg-white p-10 text-center shadow-xl shadow-violet-500/5">
      {status.kind === "loading" && (
        <>
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
          <h1 className="mt-5 text-xl font-bold">Bekræfter din email…</h1>
        </>
      )}

      {status.kind === "ok" && (
        <>
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-emerald-100 text-3xl">✅</div>
          <h1 className="mt-5 text-2xl font-bold">Email bekræftet!</h1>
          <p className="mt-2 text-sm text-zinc-600">Din konto er aktiv. Du kan nu logge ind.</p>
          <Link href="/login" className="btn btn-primary mt-6 w-full py-2.5">
            Log ind
          </Link>
        </>
      )}

      {status.kind === "error" && (
        <>
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-rose-100 text-3xl">⚠️</div>
          <h1 className="mt-5 text-2xl font-bold">Kunne ikke bekræfte</h1>
          <p className="mt-2 text-sm text-zinc-600">{status.message}</p>
          <p className="mt-1 text-sm text-zinc-500">Prøv at logge ind – så kan du få tilsendt en ny mail.</p>
          <Link href="/login" className="btn btn-primary mt-6 w-full py-2.5">
            Gå til log ind
          </Link>
        </>
      )}
    </div>
  );
}
