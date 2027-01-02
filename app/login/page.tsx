"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { GENDER_LABELS, type Gender } from "@/lib/types";

type Mode = "login" | "signup";

// Hvor man skal hen efter login: ?next= fra AuthGate, men kun interne stier
// (ikke "//andet-domæne.dk" eller "https://..."), ellers forsiden.
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : "/";
}

// Backenden svarer 403 med denne besked, når emailen ikke er bekræftet (auth.service.ts)
const NOT_VERIFIED = "Please verify your email before logging in";

export default function LoginPage() {
  const { login, signup, session } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("login");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Sat efter signup, eller når login afvises fordi emailen ikke er bekræftet
  const [pendingEmail, setPendingEmail] = useState<{ email: string; sent: boolean } | null>(null);
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent">("idle");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender>("OTHER");

  // Allerede logget ind (eller lige logget ind) → videre til siden man ville ind på
  useEffect(() => {
    if (session) router.replace(nextPath());
  }, [session, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") {
        await login(email, password);
        // Selve videresendelsen sker i useEffect ovenfor, når session er sat
      } else {
        const res = await signup({ name, email, password, age: Number(age), gender });
        setPendingEmail({ email, sent: res.verificationEmailSent });
        setResendState("idle");
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 403 && err.message === NOT_VERIFIED) {
        setPendingEmail({ email, sent: true });
        setResendState("idle");
      } else {
        setError(err instanceof Error ? err.message : "Noget gik galt.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!pendingEmail) return;
    setResendState("sending");
    try {
      await api("/auth/resend-verification", { method: "POST", body: { email: pendingEmail.email } });
      setResendState("sent");
    } catch {
      setResendState("idle");
    }
  }

  return (
    <div className="mx-auto mt-6 grid max-w-4xl overflow-hidden rounded-3xl border border-zinc-200/80 bg-white shadow-xl shadow-violet-500/5 md:grid-cols-2">
      {/* Venstre: branding */}
      <div className="relative hidden flex-col justify-between bg-gradient-to-br from-violet-600 via-fuchsia-500 to-rose-400 p-10 text-white md:flex">
        <div className="text-2xl font-extrabold tracking-tight">JoinIn</div>
        <div>
          <h2 className="text-3xl leading-tight font-bold">Mød nye mennesker til ting du elsker.</h2>
          <p className="mt-3 text-white/80">Sport, musik, mad, brætspil og meget mere – find et event, eller lav dit eget.</p>
        </div>
        <div className="flex gap-2 text-2xl">⚽ 🎵 🍕 🎲 🌲</div>
      </div>

      {/* Højre */}
      <div className="p-8 sm:p-10">
        {pendingEmail ? (
          // --- "Tjek din email" ---------------------------------------------
          <div className="flex h-full flex-col justify-center text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-violet-100 text-3xl">📬</div>
            <h1 className="mt-5 text-2xl font-bold">Bekræft din email</h1>
            {pendingEmail.sent ? (
              <p className="mt-2 text-sm text-zinc-600">
                Vi har sendt et link til <strong className="text-zinc-900">{pendingEmail.email}</strong>. Tryk på linket i mailen for at
                aktivere din konto – derefter kan du logge ind.
              </p>
            ) : (
              <p className="mt-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">
                Kontoen er oprettet, men mailen kunne ikke sendes til <strong>{pendingEmail.email}</strong>. Uden et verificeret domæne
                kan Resend kun sende til kontoens egen email. Linket er skrevet i backendens terminal.
              </p>
            )}

            <div className="mt-6 flex flex-col gap-2">
              <button className="btn btn-ghost" disabled={resendState !== "idle"} onClick={resend}>
                {resendState === "sending" ? "Sender…" : resendState === "sent" ? "✓ Ny mail sendt" : "Send mailen igen"}
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setPendingEmail(null);
                  setMode("login");
                  setPassword("");
                }}
              >
                Tilbage til log ind
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6 flex rounded-xl bg-zinc-100 p-1">
              {(["login", "signup"] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMode(m);
                    setError(null);
                  }}
                  className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                    mode === m ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
                  }`}
                >
                  {m === "login" ? "Log ind" : "Opret konto"}
                </button>
              ))}
            </div>

            <h1 className="text-2xl font-bold">{mode === "login" ? "Velkommen tilbage 👋" : "Opret din konto"}</h1>
            <p className="mt-1 mb-6 text-sm text-zinc-500">
              {mode === "login" ? "Log ind med din email og adgangskode." : "Du får en mail med et link til at bekræfte din email."}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <label className="label" htmlFor="name">Brugernavn</label>
                  <input id="name" className="field" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="username" />
                </div>
              )}

              <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" type="email" className="field" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </div>

              <div>
                <label className="label" htmlFor="password">Adgangskode</label>
                <input
                  id="password"
                  type="password"
                  className="field"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
              </div>

              {mode === "signup" && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label" htmlFor="age">Alder</label>
                    <input id="age" type="number" min={1} max={120} step={1} className="field" required value={age} onChange={(e) => setAge(e.target.value)} />
                  </div>
                  <div>
                    <label className="label" htmlFor="gender">Køn</label>
                    <select id="gender" className="field" value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
                      {(Object.keys(GENDER_LABELS) as Gender[]).map((g) => (
                        <option key={g} value={g}>
                          {GENDER_LABELS[g]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {error && <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">{error}</p>}

              <button type="submit" className="btn btn-primary w-full py-2.5" disabled={busy}>
                {busy ? "Vent…" : mode === "login" ? "Log ind" : "Opret konto"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
