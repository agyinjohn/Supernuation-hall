"use client";

import Link from "next/link";
import { ArrowRight, GraduationCap, ShieldCheck, type LucideIcon } from "lucide-react";
import { Crest, Wordmark } from "@/components/crest";
import { useStore } from "@/lib/store";

/** Simple welcome: the hall, one line, and a choice of sign-in. */
export default function Home() {
  const { state } = useStore();
  return (
    <div className="flex min-h-dvh flex-col bg-surface text-text">
      <header className="flex h-16 items-center border-b border-border px-5 sm:px-8">
        <Link href="/" aria-label="Superannuation Hall home">
          <Wordmark compact />
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-[440px]">
          <div className="flex flex-col items-center text-center">
            <Crest className="size-16" />
            <h1 className="mt-5 text-2xl font-semibold tracking-tight sm:text-[28px]">Superannuation Hall</h1>
            <p className="mt-2 text-[15px] text-text-secondary">Room allocation for {state.settings.academicYear}</p>
          </div>

          <div className="mt-10 space-y-3">
            <Choice href="/student/login" icon={GraduationCap} title="I'm a student" text="Form your group, choose a room and pay for your bed." />
            <Choice href="/login" icon={ShieldCheck} title="Hall staff" text="Hall Master, officers, finance, porters and technicians." />
          </div>
        </div>
      </main>

      <footer className="px-5 pb-6 text-center text-xs text-text-muted">© 2026 Superannuation Hall · Demo build with sample data</footer>
    </div>
  );
}

function Choice({ href, icon: Icon, title, text }: { href: string; icon: LucideIcon; title: string; text: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary hover:bg-primary-soft/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/20"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="mt-0.5 block text-sm text-text-secondary">{text}</span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
    </Link>
  );
}
