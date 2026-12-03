import { Suspense } from "react";
import EventDetail from "./EventDetail";

// /events/:id – underside for ét event.
// Med Cache Components er params runtime-data, så de skal læses inde i <Suspense>.
export default function EventPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white/70 ring-1 ring-zinc-200" />}>
      <EventDetail />
    </Suspense>
  );
}
