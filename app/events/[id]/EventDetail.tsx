
"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";
import { useParticipation } from "@/lib/participation";

import {
  deletedEventIds,
  formatDate,
  normalizeEvent,
} from "@/lib/events";

import {
  EVENT_REPORT_REASONS,
  TAG_EMOJI,
  TAG_LABELS,
  type EventInput,
  type JoinInEvent,
  type ReportReason,
  type ReportResult,
} from "@/lib/types";

import EventForm from "@/components/EventForm";
import Modal from "@/components/Modal";
import ParticipantsModal from "@/components/ParticipantsModal";
import ReportModal from "@/components/ReportModal";
import { useToast } from "@/components/Toast";

type Dialog = "edit" | "delete" | "participants" | "report" | null;

export default function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { session, isAdmin, ready, request } = useAuth();
  const toast = useToast();
  const { isParticipating, toggle } = useParticipation();

  const [event, setEvent] = useState<JoinInEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  // Related events
  const [relatedEvents, setRelatedEvents] = useState<JoinInEvent[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(true);

  // GET /events/:id – kræver login, så tokenet skal med (request).
  // Vent til tokenet er læst fra localStorage (ready), ellers sendes første kald uden token.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    request<JoinInEvent>(`/events/${id}`)
      .then((data) => {
        if (cancelled) return;

        setEvent(normalizeEvent(data));
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey, ready, request]);

  // GET /events/related/:id
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    setRelatedLoading(true);
    setRelatedEvents([]);

    request<JoinInEvent[]>(`/events/related/${id}`)
      .then((data) => {
        if (cancelled) return;

        setRelatedEvents(data.map(normalizeEvent));
      })
      .catch((err) => {
        console.error("Could not fetch related events:", err);

        if (!cancelled) {
          setRelatedEvents([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setRelatedLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, ready, request]);

  if (error) {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-2xl border border-zinc-200 bg-white p-10 text-center shadow-sm">
        <div className="text-4xl">🔍</div>

        <h1 className="mt-3 text-xl font-bold">
          Eventet blev ikke fundet
        </h1>

        <p className="mt-1 text-sm text-zinc-500">
          {error}
        </p>

        <Link href="/" className="btn btn-primary mt-6">
          Tilbage til events
        </Link>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="h-96 animate-pulse rounded-3xl bg-white/70 ring-1 ring-zinc-200" />
    );
  }

  const isHost = !!session && event.host?.id === session.id;
  const canJoin = !!session && !isHost;
  const participating = isParticipating(event.id);

  async function updateEvent(input: EventInput) {
    await request(`/events/${event!.id}`, {
      method: "PATCH",
      body: input,
    });

    setDialog(null);
    toast("Event opdateret");
    setReloadKey((k) => k + 1);
  }

  async function deleteEvent() {
    setBusy(true);

    try {
      await request(`/events/${event!.id}`, {
        method: "DELETE",
      });

      deletedEventIds.add(event!.id);
      toast("Event slettet");
      router.push("/");
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Kunne ikke slette",
        "error"
      );

      setBusy(false);
    }
  }

  // POST /events/report/:id
  async function reportEvent(reason: ReportReason) {
    const result = await request<ReportResult>(`/events/report/${event!.id}`, { method: "POST", body: { reason } });
    setDialog(null);
    toast(result.alreadyReported ? "Du havde allerede rapporteret eventet – grunden er opdateret" : "Tak – eventet er rapporteret");
  }

  // Join / leave event
  async function toggleJoin() {
    setBusy(true);

    try {
      const nowParticipating = await toggle(event!.id);

      setEvent((e) =>
        e
          ? {
              ...e,
              participantCount: Math.max(
                0,
                e.participantCount + (nowParticipating ? 1 : -1)
              ),
            }
          : e
      );

      toast(
        nowParticipating
          ? `Du deltager i "${event!.title}"`
          : `Du er afmeldt "${event!.title}"`
      );
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Noget gik galt",
        "error"
      );
    } finally {
      setBusy(false);
    }
  }

  const info = [
    {
      icon: "📅",
      label: "Hvornår",
      value: formatDate(event.date),
    },
    {
      icon: "📍",
      label: "Hvor",
      value: event.address,
    },
    {
      icon: "🙋",
      label: "Vært",
      value: event.host?.name ?? "Ukendt",
    },
    {
      icon: "👥",
      label: "Deltagere",
      value: `${event.participantCount} tilmeldt`,
    },
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-zinc-500 hover:text-violet-700"
      >
        ← Alle events
      </Link>

      {/* Main event */}
      <article className="overflow-hidden rounded-3xl border border-zinc-200/80 bg-white shadow-sm">

        {/* Image */}
        <div className="relative h-64 bg-gradient-to-br from-violet-500 to-fuchsia-500 sm:h-80">
          {event.image && !imgFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={event.image}
              alt={event.title}
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="grid h-full place-items-center text-7xl opacity-80">
              {TAG_EMOJI[event.tags[0]] ?? "📅"}
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

          <div className="absolute right-0 bottom-0 left-0 p-6 sm:p-8">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {event.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-zinc-800"
                >
                  {TAG_EMOJI[tag]} {TAG_LABELS[tag] ?? tag}
                </span>
              ))}
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white drop-shadow sm:text-4xl">
              {event.title}
            </h1>
          </div>
        </div>

        <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-[1fr_260px]">

          {/* Description */}
          <div>
            <h2 className="label">Om eventet</h2>

            <p className="leading-relaxed whitespace-pre-line text-zinc-700">
              {event.description}
            </p>
          </div>

          {/* Info and actions */}
          <aside className="space-y-4">
            <dl className="space-y-3 rounded-2xl bg-zinc-50 p-4">
              {info.map((row) => (
                <div key={row.label} className="flex gap-3">
                  <span className="text-lg">{row.icon}</span>

                  <div>
                    <dt className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                      {row.label}
                    </dt>

                    <dd className="text-sm font-medium text-zinc-800">
                      {row.value}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-2">
              {canJoin && (
                <>
                  {participating && (
                    <p className="rounded-xl bg-emerald-50 px-3 py-2 text-center text-sm font-medium text-emerald-700">
                      ✓ Du deltager i dette event
                    </p>
                  )}

                  <button
                    className={`btn w-full py-2.5 ${
                      participating ? "btn-ghost" : "btn-primary"
                    }`}
                    disabled={busy}
                    onClick={toggleJoin}
                  >
                    {busy
                      ? "Vent…"
                      : participating
                        ? "Afmeld"
                        : "Deltag"}
                  </button>
                </>
              )}

              {!session && (
                <Link
                  href="/login"
                  className="btn btn-primary w-full py-2.5"
                >
                  Log ind for at deltage
                </Link>
              )}

              {(isAdmin || isHost) && (
                <button
                  className="btn btn-ghost w-full"
                  onClick={() => setDialog("participants")}
                >
                  Se deltagere
                </button>
              )}

              {isHost && (
                <div className="flex gap-2">
                  <button
                    className="btn btn-ghost flex-1"
                    onClick={() => setDialog("edit")}
                  >
                    Rediger
                  </button>

                  <button
                    className="btn btn-danger flex-1"
                    onClick={() => setDialog("delete")}
                  >
                    Slet
                  </button>
                </div>
              )}

              {canJoin && (
                <button
                  className="btn w-full text-zinc-500 hover:text-rose-700"
                  onClick={() => setDialog("report")}
                >
                  ⚑ Rapportér event
                </button>
              )}
            </div>
          </aside>
        </div>
      </article>

      {/* Related events */}
      <section className="mt-10">
        <h2 className="mb-2 text-2xl font-bold text-zinc-900">
          Andre events du måske vil synes om
        </h2>

        <p className="mb-5 text-sm text-zinc-500">
          Events som andre deltagere også deltager i.
        </p>

        {relatedLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-2xl bg-zinc-100"
              />
            ))}
          </div>
        ) : relatedEvents.length === 0 ? (
          <p className="rounded-2xl bg-zinc-50 p-6 text-center text-sm text-zinc-500">
            Ingen relaterede events fundet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedEvents.map((relatedEvent) => (
              <Link
                key={relatedEvent.id}
                href={`/events/${relatedEvent.id}`}
                className="group overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="relative h-36 bg-gradient-to-br from-violet-500 to-fuchsia-500">
                  {relatedEvent.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={relatedEvent.image}
                      alt={relatedEvent.title}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="p-4">
                  <h3 className="font-bold text-zinc-900 group-hover:text-violet-700">
                    {relatedEvent.title}
                  </h3>

                  <p className="mt-2 text-sm text-zinc-500">
                    📅 {formatDate(relatedEvent.date)}
                  </p>

                  <p className="mt-1 text-sm text-zinc-500">
                    📍 {relatedEvent.address}
                  </p>

                  <p className="mt-2 text-xs font-medium text-violet-600">
                    👥 {relatedEvent.participantCount} deltagere
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Edit dialog */}
      {dialog === "edit" && (
        <Modal
          title="Rediger event"
          wide
          onClose={() => setDialog(null)}
        >
          <EventForm
            initial={event}
            submitLabel="Gem ændringer"
            onSubmit={updateEvent}
            onCancel={() => setDialog(null)}
          />
        </Modal>
      )}

      {/* Delete dialog */}
      {dialog === "delete" && (
        <Modal
          title="Slet event?"
          onClose={() => setDialog(null)}
        >
          <p className="text-sm text-zinc-600">
            Er du sikker på at du vil slette{" "}
            <strong className="text-zinc-900">
              {event.title}
            </strong>
            ? Alle tilmeldinger slettes også.
            Det kan ikke fortrydes.
          </p>

          <div className="mt-6 flex justify-end gap-2">
            <button
              className="btn btn-ghost"
              onClick={() => setDialog(null)}
            >
              Annuller
            </button>

            <button
              className="btn bg-rose-600 text-white hover:bg-rose-700"
              disabled={busy}
              onClick={deleteEvent}
            >
              {busy ? "Sletter…" : "Slet event"}
            </button>
          </div>
        </Modal>
      )}

      {/* Participants dialog */}
      {dialog === "participants" && (
        <ParticipantsModal
          event={event}
          canReport={isHost}
          onClose={() => setDialog(null)}
        />
      )}

      {/* Report dialog */}
      {dialog === "report" && (
        <ReportModal
          title="Rapportér event"
          intro={
            <>
              Hvad er der galt med <strong className="text-zinc-900">{event.title}</strong>?
            </>
          }
          reasons={EVENT_REPORT_REASONS}
          onSubmit={reportEvent}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
