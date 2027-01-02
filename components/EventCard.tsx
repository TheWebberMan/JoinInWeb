"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDate } from "@/lib/events";
import { TAG_EMOJI, TAG_LABELS, type JoinInEvent } from "@/lib/types";

const GRADIENTS = [
  "from-violet-500 to-fuchsia-500",
  "from-sky-500 to-indigo-500",
  "from-emerald-500 to-teal-500",
  "from-orange-500 to-rose-500",
];

export default function EventCard({
  event,
  canEdit,
  canJoin,
  participating,
  isAdmin,
  canSeeParticipants,
  canReport,
  onToggleJoin,
  onEdit,
  onDelete,
  onParticipants,
  onReport,
}: {
  event: JoinInEvent;
  canEdit: boolean;
  canJoin: boolean;
  participating: boolean;
  isAdmin: boolean;
  canSeeParticipants: boolean; // admin eller vært
  canReport: boolean; // alle indloggede undtagen værten
  onToggleJoin: () => Promise<void>;
  onEdit: () => void;
  onDelete: () => void;
  onParticipants: () => void;
  onReport: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [joining, setJoining] = useState(false);
  const gradient = GRADIENTS[event.id % GRADIENTS.length];

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-500/10">
      <Link href={`/events/${event.id}`} className={`relative block h-44 overflow-hidden bg-gradient-to-br ${gradient}`}>
        {event.image && !imgFailed ? (
          // Billeder kan komme fra vilkårlige domæner, derfor almindelig <img>
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.image}
            alt={event.title}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-5xl opacity-80">{TAG_EMOJI[event.tags?.[0]] ?? "📅"}</div>
        )}
        <div className="absolute top-3 left-3 rounded-lg bg-white/90 px-2.5 py-1 text-xs font-semibold text-zinc-800 shadow backdrop-blur">
          📅 {formatDate(event.date)}
        </div>
        <div className="absolute top-3 right-3 rounded-lg bg-zinc-900/70 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
          👥 {event.participantCount}
        </div>
        {isAdmin && !!event.reportCount && (
          <div className="absolute right-3 bottom-3 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white shadow">
            ⚑ {event.reportCount} {event.reportCount === 1 ? "rapport" : "rapporter"}
          </div>
        )}
        {participating && (
          <div className="absolute bottom-3 left-3 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-white shadow">
            ✓ Du deltager
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {event.tags?.map((tag) => (
            <span key={tag} className="rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">
              {TAG_EMOJI[tag]} {TAG_LABELS[tag] ?? tag}
            </span>
          ))}
        </div>

        <h3 className="text-lg leading-snug font-bold">
          <Link href={`/events/${event.id}`} className="hover:text-violet-700">
            {event.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-3 text-sm text-zinc-600">{event.description}</p>

        <div className="mt-4 space-y-1 text-sm text-zinc-500">
          <div className="truncate">📍 {event.address}</div>
          <div>
            🙋 Vært: <span className="font-medium text-zinc-700">{event.host?.name ?? "Ukendt"}</span>
          </div>
        </div>

        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          {canJoin && (
            <button
              className={`btn flex-1 ${participating ? "btn-ghost" : "btn-primary"}`}
              disabled={joining}
              onClick={async () => {
                setJoining(true);
                try {
                  await onToggleJoin();
                } finally {
                  setJoining(false);
                }
              }}
            >
              {joining ? "Vent…" : participating ? "Afmeld" : "Deltag"}
            </button>
          )}
          {canSeeParticipants && (
            <button className="btn btn-ghost" onClick={onParticipants}>
              Deltagere
            </button>
          )}
          {canEdit && (
            <>
              <button className="btn btn-ghost" onClick={onEdit}>
                Rediger
              </button>
              <button className="btn btn-danger" onClick={onDelete}>
                Slet
              </button>
            </>
          )}
          {canReport && (
            <button
              className="btn btn-ghost px-3 text-zinc-500 hover:text-rose-700"
              onClick={onReport}
              title="Rapportér event"
              aria-label={`Rapportér ${event.title}`}
            >
              ⚑
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
