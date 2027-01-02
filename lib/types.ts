// Typer der matcher det JSON som JoinInNESTJS-backenden returnerer.

export type UserRole = "ADMIN" | "USER";
export type Gender = "MALE" | "FEMALE" | "OTHER";
export type ProfileStanding = "OKAY" | "BANNED";

export const EVENT_TAGS = [
  "sport",
  "nightlife",
  "music",
  "food",
  "culture",
  "games",
  "outdoor",
  "social",
] as const;

export type EventTag = (typeof EVENT_TAGS)[number];

// Backenden gemmer de engelske nøgler – her er de danske labels til visning
export const TAG_LABELS: Record<EventTag, string> = {
  sport: "Sport",
  nightlife: "Natteliv",
  music: "Musik",
  food: "Mad",
  culture: "Kultur",
  games: "Spil",
  outdoor: "Udendørs",
  social: "Socialt",
};

export const TAG_EMOJI: Record<EventTag, string> = {
  sport: "⚽",
  nightlife: "🌙",
  music: "🎵",
  food: "🍕",
  culture: "🎭",
  games: "🎲",
  outdoor: "🌲",
  social: "💬",
};

export const GENDER_LABELS: Record<Gender, string> = {
  MALE: "Mand",
  FEMALE: "Kvinde",
  OTHER: "Andet",
};

export interface EventHost {
  id: string;
  name: string;
}

export interface JoinInEvent {
  id: number;
  title: string;
  description: string;
  tags: EventTag[];
  image: string;
  date: string;
  address: string;
  minAge: number | null; // aldersgruppe – kun brugere i gruppen kan se eventet (null = ældre events uden grænse)
  maxAge: number | null;
  host: EventHost | null;
  participantCount: number;
  reportCount?: number; // kun med for admins
}

// Body til POST /events (PATCH sender en delmængde)
// minAge/maxAge er påkrævet af backenden (CreateEventDto)
export type EventInput = Omit<JoinInEvent, "id" | "host" | "participantCount" | "reportCount" | "minAge" | "maxAge"> & {
  minAge: number;
  maxAge: number;
};

export interface Participant {
  id: string;
  name: string;
  joinedAt: string;
  reportedByMe?: boolean; // værten har allerede anmeldt deltageren for dette event
}

// Grundene backenden accepterer (se ReportReason i JoinInNESTJS)
export type ReportReason = "INAPPROPRIATE" | "SPAM" | "HARASSMENT" | "NO_SHOW" | "OTHER";

export const EVENT_REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "INAPPROPRIATE", label: "Upassende indhold" },
  { value: "SPAM", label: "Spam, reklame eller svindel" },
  { value: "HARASSMENT", label: "Chikane eller trusler" },
  { value: "OTHER", label: "Andet" },
];

export const USER_REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "INAPPROPRIATE", label: "Upassende opførsel" },
  { value: "HARASSMENT", label: "Chikane eller trusler" },
  { value: "NO_SHOW", label: "Mødte ikke op" },
  { value: "SPAM", label: "Spam eller svindel" },
  { value: "OTHER", label: "Andet" },
];

export interface ReportResult {
  alreadyReported: boolean;
}

export interface User {
  id: string;
  name: string;
  gender: Gender;
  role: UserRole;
  age: number;
  email: string;
  profile_standing: ProfileStanding;
}

// Svaret fra POST /auth/login (bemærk stavemåden "accesToken" i backenden)
export interface LoginResponse {
  accesToken: string;
  id: string;
  email: string;
  name: string;
}

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  age: number;
  gender: Gender;
}
