import { Suspense } from "react";
import VerifyEmail from "./VerifyEmail";

// /verify?token=... – siden linket i verifikationsmailen peger på.
// Med Cache Components er search params runtime-data, så de læses inde i <Suspense>.
export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-12 h-72 max-w-md animate-pulse rounded-2xl bg-white/70 ring-1 ring-zinc-200" />}>
      <VerifyEmail />
    </Suspense>
  );
}
