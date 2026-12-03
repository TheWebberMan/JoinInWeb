"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function Header() {
  const { session, isAdmin, ready, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const navLink = (href: string, label: string) => (
    <Link
      href={href}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
        pathname === href ? "bg-violet-100 text-violet-700" : "text-zinc-600 hover:bg-zinc-100"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/75 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-500 text-sm font-black text-white">
              J
            </span>
            <span className="text-lg font-bold tracking-tight">
              Join<span className="text-violet-600">In</span>
            </span>
          </Link>
          <nav className="flex items-center gap-1">
            {navLink("/", "Events")}
            {isAdmin && navLink("/admin/users", "Brugere")}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {!ready ? null : session ? (
            <>
              <div className="hidden text-right sm:block">
                <div className="text-sm font-semibold leading-tight">{session.name}</div>
                <div className="text-xs text-zinc-500">{session.email}</div>
              </div>
              {isAdmin && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold tracking-wide text-amber-700">
                  ADMIN
                </span>
              )}
              <button
                className="btn btn-ghost"
                onClick={() => {
                  logout();
                  router.push("/login");
                }}
              >
                Log ud
              </button>
            </>
          ) : (
            <Link href="/login" className="btn btn-primary">
              Log ind
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
