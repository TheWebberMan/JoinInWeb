import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { ToastProvider } from "@/components/Toast";
import Header from "@/components/Header";
import AuthGate from "@/components/AuthGate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "JoinIn",
  description: "Find og opret events – JoinIn",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="da" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <AuthProvider>
          <ToastProvider>
            {/* Headeren læser URL'en (usePathname), som er runtime-data på dynamiske sider */}
            <Suspense fallback={<div className="h-16 border-b border-zinc-200/70 bg-white/75" />}>
              <Header />
            </Suspense>
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
              {/* Alle sider undtagen /login og /verify kræver et gyldigt JWT (se AuthGate) */}
              <Suspense fallback={null}>
                <AuthGate>{children}</AuthGate>
              </Suspense>
            </main>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
