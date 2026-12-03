"use client";

import { useEffect, useState } from "react";
import Modal from "./Modal";
import { useAuth } from "@/lib/auth";
import type { JoinInEvent, Participant } from "@/lib/types";
import { formatDate } from "@/lib/events";

// Kun for admins: GET /events/participants/:id
export default function ParticipantsModal({ event, onClose }: { event: JoinInEvent; onClose: () => void }) {
  const { request } = useAuth();
  const [participants, setParticipants] = useState<Participant[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    request<Participant[]>(`/events/participants/${event.id}`)
      .then(setParticipants)
      .catch((err) => setError(err.message));
  }, [event.id, request]);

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
            <li key={p.id} className="flex items-center justify-between py-2.5">
              <div className="flex items-center gap-3">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
                  {p.name?.[0]?.toUpperCase()}
                </span>
                <span className="font-medium">{p.name}</span>
              </div>
              <span className="text-xs text-zinc-500">{formatDate(p.joinedAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
