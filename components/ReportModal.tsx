"use client";

import { useState } from "react";
import Modal from "./Modal";
import type { ReportReason } from "@/lib/types";

// Fælles dialog til at rapportere et event eller anmelde en deltager.
// Brugeren vælger en fast grund; onSubmit laver selve kaldet til backenden.
export default function ReportModal({
  title,
  intro,
  reasons,
  onSubmit,
  onClose,
}: {
  title: string;
  intro: React.ReactNode;
  reasons: { value: ReportReason; label: string }[];
  onSubmit: (reason: ReportReason) => Promise<void>;
  onClose: () => void;
}) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(reason);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunne ikke sende rapporten");
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="text-sm text-zinc-600">{intro}</p>
        <fieldset className="mt-4 space-y-2">
          <legend className="label">Hvad er problemet?</legend>
          {reasons.map((r) => (
            <label
              key={r.value}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                reason === r.value ? "border-rose-300 bg-rose-50 text-rose-800" : "border-zinc-200 hover:border-zinc-300"
              }`}
            >
              <input
                type="radio"
                name="reason"
                value={r.value}
                checked={reason === r.value}
                onChange={() => setReason(r.value)}
                className="h-4 w-4 accent-rose-600"
              />
              {r.label}
            </label>
          ))}
        </fieldset>
        {error && <p className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">{error}</p>}
        <p className="mt-4 text-xs text-zinc-500">Rapporten er anonym og ses kun af administratorer.</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Annuller
          </button>
          <button type="submit" className="btn bg-rose-600 text-white hover:bg-rose-700" disabled={!reason || busy}>
            {busy ? "Sender…" : "Send rapport"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
