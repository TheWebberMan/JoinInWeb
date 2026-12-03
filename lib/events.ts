import type { EventTag, JoinInEvent } from "./types";

// Events der er slettet i denne session. Backenden svarer på DELETE før sletningen
// i databasen er færdig, så en ny hentning kan stadig indeholde eventet et øjeblik.
// Listen filtrerer dem fra, så et slettet event aldrig dukker op igen.
export const deletedEventIds = new Set<number>();

// Ældre events i databasen har ét "tag" i stedet for en "tags"-liste
export function normalizeEvent(e: JoinInEvent & { tag?: string }): JoinInEvent {
  return { ...e, tags: e.tags ?? (e.tag ? [e.tag as EventTag] : []) };
}

export function formatDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("da-DK", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
