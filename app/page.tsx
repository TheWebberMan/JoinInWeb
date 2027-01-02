"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { deletedEventIds, normalizeEvent } from "@/lib/events";
import { useAuth } from "@/lib/auth";
import { useParticipation } from "@/lib/participation";
import {
  EVENT_REPORT_REASONS,
  EVENT_TAGS,
  TAG_EMOJI,
  TAG_LABELS,
  type EventInput,
  type EventTag,
  type JoinInEvent,
  type ReportReason,
  type ReportResult,
} from "@/lib/types";
import EventCard from "@/components/EventCard";
import EventForm from "@/components/EventForm";
import Modal from "@/components/Modal";
import ParticipantsModal from "@/components/ParticipantsModal";
import ReportModal from "@/components/ReportModal";
import { useToast } from "@/components/Toast";

type Dialog =
  | { kind: "create" }
  | { kind: "edit"; event: JoinInEvent }
  | { kind: "delete"; event: JoinInEvent }
  | { kind: "participants"; event: JoinInEvent }
  | { kind: "report"; event: JoinInEvent }
  | null;

export default function EventsPage() {
  const { session, isAdmin, ready, request } = useAuth();
  const toast = useToast();
  const { isParticipating, toggle } = useParticipation();

  const [events, setEvents] = useState<JoinInEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<EventTag | null>(null);
  const [onlyMine, setOnlyMine] = useState(false);

  const reload = () => setReloadKey((k) => k + 1);

  // GET /events kræver login (backenden filtrerer på brugerens alder), så tokenet skal med
  // Vent til tokenet er læst fra localStorage (ready), ellers sendes første kald uden token
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    request<(JoinInEvent & { tag?: string })[]>("/events")
      .then((data) => {
        if (cancelled) return;
        setEvents(data.filter((e) => !deletedEventIds.has(e.id)).map(normalizeEvent));
        setError(null);
      })
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [reloadKey, ready, request]);

  const visible = useMemo(() => {
    if (!events) return [];
    const q = search.trim().toLowerCase();
    return events
      .filter((e) => !tagFilter || e.tags?.includes(tagFilter))
      .filter((e) => !onlyMine || e.host?.id === session?.id)
      .filter(
        (e) =>
          !q ||
          e.title.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.address.toLowerCase().includes(q),
      )
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [events, search, tagFilter, onlyMine, session?.id]);

  async function createEvent(input: EventInput) {
    await request("/events", { method: "POST", body: input });
    setDialog(null);
    toast("Event oprettet");
    reload();
  }

  async function updateEvent(id: number, input: EventInput) {
    await request(`/events/${id}`, { method: "PATCH", body: input });
    setDialog(null);
    toast("Event opdateret");
    reload();
  }

  async function deleteEvent(event: JoinInEvent) {
    setDeleting(true);
    try {
      await request(`/events/${event.id}`, { method: "DELETE" });
      // Fjern eventet fra listen med det samme (se deletedEventIds i lib/events.ts)
      deletedEventIds.add(event.id);
      setEvents((prev) => prev?.filter((e) => e.id !== event.id) ?? prev);
      setDialog(null);
      toast("Event slettet");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Kunne ikke slette", "error");
    } finally {
      setDeleting(false);
    }
  }

  // POST /events/report/:id – én rapport pr. bruger pr. event
  async function reportEvent(event: JoinInEvent, reason: ReportReason) {
    const result = await request<ReportResult>(`/events/report/${event.id}`, { method: "POST", body: { reason } });
    setDialog(null);
    toast(result.alreadyReported ? "Du havde allerede rapporteret eventet – grunden er opdateret" : "Tak – eventet er rapporteret");
  }

  // Deltag/Afmeld: backenden skifter selv mellem de to (toggle)
  async function toggleJoin(event: JoinInEvent) {
    try {
      const nowParticipating = await toggle(event.id);
      setEvents(
        (prev) =>
          prev?.map((e) =>
            e.id === event.id ? { ...e, participantCount: Math.max(0, e.participantCount + (nowParticipating ? 1 : -1)) } : e,
          ) ?? prev,
      );
      toast(nowParticipating ? `Du deltager i "${event.title}"` : `Du er afmeldt "${event.title}"`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Noget gik galt", "error");
    }
  }

  return (
    <div>
      {/* Hero */}
      <section className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1 text-sm font-semibold text-violet-600">Hvad sker der?</p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Find dit næste event</h1>
          <p className="mt-2 max-w-lg text-zinc-600">
            Udforsk events fra fællesskabet, meld dig til – eller opret dit eget.
          </p>
        </div>
        {session ? (
          <button className="btn btn-primary px-5 py-2.5" onClick={() => setDialog({ kind: "create" })}>
            ＋ Opret event
          </button>
        ) : (
          <Link href="/login" className="btn btn-ghost">
            Log ind for at oprette og deltage
          </Link>
        )}
      </section>

      {/* Filtre */}
      <section className="mb-6 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            className="field sm:max-w-xs"
            placeholder="🔎 Søg i titel, beskrivelse, adresse…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {session && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-600 select-none">
              <input type="checkbox" className="h-4 w-4 accent-violet-600" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />
              Kun mine events
            </label>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTagFilter(null)}
            className={`rounded-full px-3 py-1 text-sm font-medium transition ${
              tagFilter === null ? "bg-zinc-900 text-white" : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:ring-zinc-300"
            }`}
          >
            Alle
          </button>
          {EVENT_TAGS.map((tag) => (
            <button
              key={tag}
              onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
              className={`rounded-full px-3 py-1 text-sm font-medium transition ${
                tagFilter === tag ? "bg-violet-600 text-white" : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:ring-violet-300"
              }`}
            >
              {TAG_EMOJI[tag]} {TAG_LABELS[tag]}
            </button>
          ))}
        </div>
      </section>

      {/* Indhold */}
      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700">
          <p className="font-semibold">Kunne ikke hente events</p>
          <p className="mt-1 text-sm">{error}</p>
          <button className="btn btn-danger mt-4" onClick={reload}>
            Prøv igen
          </button>
        </div>
      ) : events === null ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-96 animate-pulse rounded-2xl bg-white/70 ring-1 ring-zinc-200" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 p-12 text-center">
          <div className="text-4xl">🗓️</div>
          <p className="mt-3 font-semibold">Ingen events fundet</p>
          <p className="text-sm text-zinc-500">
            {events.length === 0 ? "Der er ingen events endnu – vær den første!" : "Prøv at ændre dine filtre."}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((event) => {
            const isHost = !!session && event.host?.id === session.id;
            return (
              <EventCard
                key={event.id}
                event={event}
                canEdit={isHost}
                canJoin={!!session && !isHost}
                participating={isParticipating(event.id)}
                isAdmin={isAdmin}
                canSeeParticipants={isAdmin || isHost}
                canReport={!!session && !isHost}
                onToggleJoin={() => toggleJoin(event)}
                onEdit={() => setDialog({ kind: "edit", event })}
                onDelete={() => setDialog({ kind: "delete", event })}
                onParticipants={() => setDialog({ kind: "participants", event })}
                onReport={() => setDialog({ kind: "report", event })}
              />
            );
          })}
        </div>
      )}

      {/* Dialoger */}
      {dialog?.kind === "create" && (
        <Modal title="Opret event" wide onClose={() => setDialog(null)}>
          <EventForm submitLabel="Opret event" onSubmit={createEvent} onCancel={() => setDialog(null)} />
        </Modal>
      )}

      {dialog?.kind === "edit" && (
        <Modal title="Rediger event" wide onClose={() => setDialog(null)}>
          <EventForm
            initial={dialog.event}
            submitLabel="Gem ændringer"
            onSubmit={(input) => updateEvent(dialog.event.id, input)}
            onCancel={() => setDialog(null)}
          />
        </Modal>
      )}

      {dialog?.kind === "delete" && (
        <Modal title="Slet event?" onClose={() => setDialog(null)}>
          <p className="text-sm text-zinc-600">
            Er du sikker på at du vil slette <strong className="text-zinc-900">{dialog.event.title}</strong>? Alle tilmeldinger
            slettes også. Det kan ikke fortrydes.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={() => setDialog(null)}>
              Annuller
            </button>
            <button
              className="btn bg-rose-600 text-white hover:bg-rose-700"
              disabled={deleting}
              onClick={() => deleteEvent(dialog.event)}
            >
              {deleting ? "Sletter…" : "Slet event"}
            </button>
          </div>
        </Modal>
      )}

      {dialog?.kind === "participants" && (
        <ParticipantsModal
          event={dialog.event}
          canReport={!!session && dialog.event.host?.id === session.id}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.kind === "report" && (
        <ReportModal
          title="Rapportér event"
          intro={
            <>
              Hvad er der galt med <strong className="text-zinc-900">{dialog.event.title}</strong>?
            </>
          }
          reasons={EVENT_REPORT_REASONS}
          onSubmit={(reason) => reportEvent(dialog.event, reason)}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
