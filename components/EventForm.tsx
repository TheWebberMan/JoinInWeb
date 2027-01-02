"use client";

import { useState } from "react";
import { useMyAge } from "@/lib/useMyAge";
import { EVENT_TAGS, TAG_EMOJI, TAG_LABELS, type EventInput, type EventTag, type JoinInEvent } from "@/lib/types";

const EMPTY: EventInput = {
  title: "",
  description: "",
  tags: [],
  image: "",
  date: "",
  address: "",
  minAge: 18,
  maxAge: 99,
};

// datetime-local vil have "YYYY-MM-DDTHH:mm"
function toInputDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function EventForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: JoinInEvent;
  submitLabel: string;
  onSubmit: (input: EventInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<EventInput>(() =>
    initial
      ? {
          title: initial.title,
          description: initial.description,
          tags: initial.tags ?? [],
          image: initial.image,
          date: toInputDate(initial.date),
          address: initial.address,
          minAge: initial.minAge ?? 0,
          maxAge: initial.maxAge ?? 120,
        }
      : EMPTY,
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Nyt event: udvid standardintervallet (18–99), så det altid inkluderer værtens egen alder
  const myAge = useMyAge((age) => {
    if (initial) return;
    setForm((f) => ({ ...f, minAge: Math.min(f.minAge, age), maxAge: Math.max(f.maxAge, age) }));
  });

  const set = <K extends keyof EventInput>(key: K, value: EventInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  const toggleTag = (tag: EventTag) =>
    set("tags", form.tags.includes(tag) ? form.tags.filter((t) => t !== tag) : [...form.tags, tag]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.tags.length === 0) {
      setError("Vælg mindst ét tag.");
      return;
    }
    if (form.minAge > form.maxAge) {
      setError("Min. alder kan ikke være højere end maks. alder.");
      return;
    }
    if (myAge !== null && (myAge < form.minAge || myAge > form.maxAge)) {
      setError(`Aldersgruppen skal inkludere din egen alder (${myAge} år).`);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Noget gik galt.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="title">Titel</label>
        <input id="title" className="field" required value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Fx Fredagsbar på Nørrebro" />
      </div>

      <div>
        <label className="label" htmlFor="description">Beskrivelse</label>
        <textarea id="description" className="field min-h-24 resize-y" required value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Hvad skal der ske?" />
      </div>

      <div>
        <span className="label">Tags</span>
        <div className="flex flex-wrap gap-2">
          {EVENT_TAGS.map((tag) => {
            const active = form.tags.includes(tag);
            return (
              <button
                type="button"
                key={tag}
                onClick={() => toggleTag(tag)}
                className={`rounded-full border px-3 py-1 text-sm transition ${
                  active ? "border-violet-500 bg-violet-600 text-white" : "border-zinc-200 bg-white text-zinc-600 hover:border-violet-300"
                }`}
              >
                {TAG_EMOJI[tag]} {TAG_LABELS[tag]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="date">Dato og tid</label>
          <input id="date" type="datetime-local" className="field" required value={form.date} onChange={(e) => set("date", e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="address">Adresse</label>
          <input id="address" className="field" required value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="Gade 1, 2200 København N" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label" htmlFor="minAge">Min. alder</label>
          <input
            id="minAge"
            type="number"
            inputMode="numeric"
            min={0}
            max={120}
            step={1}
            className="field"
            required
            value={Number.isNaN(form.minAge) ? "" : form.minAge}
            onChange={(e) => set("minAge", e.target.valueAsNumber)}
          />
        </div>
        <div>
          <label className="label" htmlFor="maxAge">Maks. alder</label>
          <input
            id="maxAge"
            type="number"
            inputMode="numeric"
            min={0}
            max={120}
            step={1}
            className="field"
            required
            value={Number.isNaN(form.maxAge) ? "" : form.maxAge}
            onChange={(e) => set("maxAge", e.target.valueAsNumber)}
          />
        </div>
        <p className="col-span-2 -mt-2 text-xs text-zinc-500">Kun brugere i denne aldersgruppe kan se og deltage i eventet.
          {myAge !== null && ` Du er ${myAge} år, så din alder skal være med i intervallet.`}
        </p>
      </div>

      <div>
        <label className="label" htmlFor="image">Billede-URL</label>
        <input id="image" type="url" className="field" required value={form.image} onChange={(e) => set("image", e.target.value)} placeholder="https://..." />
      </div>

      {error && <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Annuller
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Gemmer…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
