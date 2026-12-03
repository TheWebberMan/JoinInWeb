"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { GENDER_LABELS, type Gender } from "@/lib/types";

type Mode = "login" | "signup";

export default function LoginPage() {
  const { login, signup, session } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("login");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender>("OTHER");

  // Allerede logget ind → videre til forsiden
  useEffect(() => {
    if (session) router.replace("/");
  }, [session, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await signup({ name, email, password, age: Number(age), gender });
      }
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Noget gik galt.");
    } finally {
      setBusy(false);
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

      {/* Højre: formular */}
      <div className="p-8 sm:p-10">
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
          {mode === "login" ? "Log ind med din email og adgangskode." : "Det tager under et minut."}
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
      </div>
    </div>
  );
}
