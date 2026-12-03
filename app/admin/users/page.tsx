"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { GENDER_LABELS, type User } from "@/lib/types";
import { useToast } from "@/components/Toast";
import Modal from "@/components/Modal";

type Confirm = { kind: "ban" | "admin"; user: User } | null;

// Brugeroversigt – kun synlig for admins.
export default function AdminUsersPage() {
  const { session, isAdmin, ready, request } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState<User[] | null>(null);
  const [reports, setReports] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    (async () => {
      try {
        const list = await request<User[]>("/users");
        if (cancelled) return;
        setUsers(list);
        setError(null);
        // Antal rapporteringer pr. bruger (GET /users/reports/:id)
        const counts = await Promise.all(
          list.map((u) => request<number>(`/users/reports/${u.id}`).then((n) => [u.id, n] as const).catch(() => [u.id, 0] as const)),
        );
        if (!cancelled) setReports(Object.fromEntries(counts));
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Kunne ikke hente brugere");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, request, reloadKey]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (users ?? []).filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [users, search]);

  const stats = useMemo(() => {
    const list = users ?? [];
    return {
      total: list.length,
      admins: list.filter((u) => u.role === "ADMIN").length,
      banned: list.filter((u) => u.profile_standing === "BANNED").length,
    };
  }, [users]);

  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    try {
      const { kind, user } = confirm;
      if (kind === "ban") {
        const updated = await request<User>(`/users/ban/${user.id}`);
        toast(updated.profile_standing === "BANNED" ? `${user.name} er bannet` : `${user.name} er ikke længere bannet`);
      } else {
        await request<User>(`/users/admins/${user.id}`);
        toast(`${user.name} er nu admin`);
      }
      setConfirm(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Handlingen fejlede", "error");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return null;

  if (!isAdmin) {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-2xl border border-zinc-200 bg-white p-10 text-center shadow-sm">
        <div className="text-4xl">🔒</div>
        <h1 className="mt-3 text-xl font-bold">Kun for admins</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {session ? "Din konto har ikke adgang til brugeroversigten." : "Log ind med en admin-konto for at se brugeroversigten."}
        </p>
        <Link href={session ? "/" : "/login"} className="btn btn-primary mt-6">
          {session ? "Tilbage til events" : "Log ind"}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1 text-sm font-semibold text-amber-600">Admin</p>
          <h1 className="text-3xl font-extrabold tracking-tight">Brugeroversigt</h1>
        </div>
        <input className="field sm:max-w-xs" placeholder="🔎 Søg navn eller email…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="mb-6 grid grid-cols-3 gap-4">
        {[
          { label: "Brugere", value: stats.total, color: "text-violet-700" },
          { label: "Admins", value: stats.admins, color: "text-amber-600" },
          { label: "Bannede", value: stats.banned, color: "text-rose-600" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">{s.label}</div>
            <div className={`mt-1 text-3xl font-extrabold ${s.color}`}>{users ? s.value : "–"}</div>
          </div>
        ))}
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700">{error}</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200/80 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-100 bg-zinc-50/70 text-xs tracking-wide text-zinc-500 uppercase">
              <tr>
                <th className="px-5 py-3 font-semibold">Bruger</th>
                <th className="px-5 py-3 font-semibold">Alder / køn</th>
                <th className="px-5 py-3 font-semibold">Rolle</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Rapporter</th>
                <th className="px-5 py-3 text-right font-semibold">Handlinger</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {users === null ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                    Henter brugere…
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                    Ingen brugere fundet.
                  </td>
                </tr>
              ) : (
                visible.map((u) => {
                  const isMe = u.id === session?.id;
                  const banned = u.profile_standing === "BANNED";
                  return (
                    <tr key={u.id} className="transition hover:bg-violet-50/30">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 font-bold text-white">
                            {u.name?.[0]?.toUpperCase()}
                          </span>
                          <div>
                            <div className="font-semibold">
                              {u.name} {isMe && <span className="text-xs font-normal text-zinc-400">(dig)</span>}
                            </div>
                            <div className="text-xs text-zinc-500">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-zinc-600">
                        {u.age} år · {GENDER_LABELS[u.gender] ?? u.gender}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold tracking-wide ${
                            u.role === "ADMIN" ? "bg-amber-100 text-amber-700" : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold tracking-wide ${
                            banned ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {banned ? "BANNET" : "OK"}
                        </span>
                      </td>
                      <td className="px-5 py-3 tabular-nums text-zinc-600">{reports[u.id] ?? "…"}</td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-2">
                          {u.role !== "ADMIN" && (
                            <button className="btn btn-ghost px-3 py-1.5 text-xs" onClick={() => setConfirm({ kind: "admin", user: u })}>
                              Gør til admin
                            </button>
                          )}
                          {!isMe && (
                            <button
                              className={`btn px-3 py-1.5 text-xs ${banned ? "btn-ghost" : "btn-danger"}`}
                              onClick={() => setConfirm({ kind: "ban", user: u })}
                            >
                              {banned ? "Fjern ban" : "Ban"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {confirm && (
        <Modal
          title={confirm.kind === "admin" ? "Gør til admin?" : confirm.user.profile_standing === "BANNED" ? "Fjern ban?" : "Ban bruger?"}
          onClose={() => setConfirm(null)}
        >
          <p className="text-sm text-zinc-600">
            {confirm.kind === "admin" ? (
              <>
                <strong className="text-zinc-900">{confirm.user.name}</strong> får fuld admin-adgang. Det kan ikke fjernes herfra.
              </>
            ) : confirm.user.profile_standing === "BANNED" ? (
              <>
                <strong className="text-zinc-900">{confirm.user.name}</strong> kan logge ind igen.
              </>
            ) : (
              <>
                <strong className="text-zinc-900">{confirm.user.name}</strong> vil ikke længere kunne logge ind.
              </>
            )}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={() => setConfirm(null)}>
              Annuller
            </button>
            <button className="btn btn-primary" disabled={busy} onClick={runConfirm}>
              {busy ? "Vent…" : "Bekræft"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
