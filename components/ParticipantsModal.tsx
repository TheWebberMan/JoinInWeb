"use client";

import { useEffect, useState } from "react";
import Modal from "./Modal";
import ReportModal from "./ReportModal";
import { useAuth } from "@/lib/auth";
import { USER_REPORT_REASONS, type JoinInEvent, type Participant, type ReportReason, type ReportResult } from "@/lib/types";
import { formatDate } from "@/lib/events";
import { useToast } from "./Toast";

// For admins og værten: GET /events/participants/:id
// canReport (kun værten): hver deltager får en "Anmeld"-knap → POST /events/participants/:id/report/:userId
export default function ParticipantsModal({
  event,
  canReport = false,
  onClose,
}: {
  event: JoinInEvent;
  canReport?: boolean;
  onClose: () => void;
}) {
  const { request } = useAuth();
  const toast = useToast();
  const [participants, setParticipants] = useState<Participant[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reporting, setReporting] = useState<Participant | null>(null);

  useEffect(() => {
    request<Participant[]>(`/events/participants/${event.id}`)
      .then(setParticipants)
      .catch((err) => setError(err.message));
  }, [event.id, request]);

  async function reportParticipant(p: Participant, reason: ReportReason) {
    const result = await request<ReportResult>(`/events/participants/${event.id}/report/${p.id}`, {
      method: "POST",
      body: { reason },
    });
    setParticipants((list) => list?.map((x) => (x.id === p.id ? { ...x, reportedByMe: true } : x)) ?? list);
    setReporting(null);
    toast(result.alreadyReported ? `Din anmeldelse af ${p.name} er opdateret` : `${p.name} er anmeldt`);
  }

  if (reporting) {
    return (
      <ReportModal
        title={`Anmeld ${reporting.name}`}
        intro={
          <>
            Anmeld <strong className="text-zinc-900">{reporting.name}</strong> for deres opførsel ved{" "}
            <strong className="text-zinc-900">{event.title}</strong>.
          </>
        }
        reasons={USER_REPORT_REASONS}
        onSubmit={(reason) => reportParticipant(reporting, reason)}
        onClose={() => setReporting(null)}
      />
    );
  }

  return (
    <Modal title={`Deltagere – ${event.title}`} onClose={onClose}>
      {error ? (
        <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">{error}</p>
      ) : !participants ? (
        <p className="text-sm text-zinc-500">Henter deltagere…</p>
      ) : participants.length === 0 ? (
        <p className="text-sm text-zinc-500">Ingen har tilmeldt sig endnu.</p>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {participants.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
                  {p.name?.[0]?.toUpperCase()}
                </span>
                <div className="min-w-0">
                  <div className="truncate font-medium">{p.name}</div>
                  <div className="text-xs text-zinc-500">{formatDate(p.joinedAt)}</div>
                </div>
              </div>
              {canReport &&
                (p.reportedByMe ? (
                  <span className="shrink-0 text-xs font-medium text-rose-600">⚑ Anmeldt</span>
                ) : (
                  <button className="btn btn-danger shrink-0 px-3 py-1.5 text-xs" onClick={() => setReporting(p)}>
                    Anmeld
                  </button>
                ))}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
