"use client";

import Link from "next/link";
import { ArrowRight, BadgeCheck, BedDouble, CreditCard, GraduationCap, Lock, ShieldCheck, Smartphone, UsersRound, type LucideIcon } from "lucide-react";
import { Wordmark } from "@/components/crest";
import { useStore } from "@/lib/store";

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Smartphone, title: "Sign in", text: "Student ID and phone" },
  { icon: UsersRound, title: "Form your group", text: "Invite your friends" },
  { icon: BedDouble, title: "Choose a room", text: "Free rooms in your block" },
  { icon: CreditCard, title: "Pay to secure", text: "Your bed is yours" },
];

export default function Home() {
  const { state } = useStore();
  return (
    <div className="flex min-h-dvh flex-col bg-surface text-text">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" aria-label="Superannuation Hall home">
            <Wordmark compact />
          </Link>
          <nav aria-label="Sign in" className="flex items-center gap-1 sm:gap-2">
            <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-text-secondary transition-colors hover:bg-neutral-soft hover:text-text">
              Staff
            </Link>
            <Link href="/student/login" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-hover">
              <span className="sm:hidden">Sign in</span>
              <span className="hidden sm:inline">Student sign in</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-14">
          {/* Words and the two ways in */}
          <div>
            <p className="text-sm font-medium text-primary">Room allocation {state.settings.academicYear}</p>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              Your room at Superannuation Hall, sorted online.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-text-secondary sm:text-[17px]">
              Pick the people you want to live with, choose a room in your block and pay for your bed, all from your phone.
            </p>

            <div className="mt-9 grid max-w-lg gap-3">
              <Link
                href="/student/login"
                className="group flex items-center gap-4 rounded-xl bg-primary p-4 pr-5 text-white shadow-[0_10px_24px_-12px_rgba(23,77,58,0.6)] transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/30"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-white/12">
                  <GraduationCap className="size-5 text-accent" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">I&apos;m a student</span>
                  <span className="block text-sm text-white/70">Sign in or register with your student ID</span>
                </span>
                <ArrowRight className="size-5 shrink-0 text-white/70 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
              <Link
                href="/login"
                className="group flex items-center gap-4 rounded-xl border border-border-strong bg-surface p-4 pr-5 transition-colors hover:border-primary hover:bg-primary-soft/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/20"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                  <ShieldCheck className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">Hall staff</span>
                  <span className="block text-sm text-text-secondary">Hall Master, officers, finance and porters</span>
                </span>
                <ArrowRight className="size-5 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
              </Link>
            </div>

            <p className="mt-6 flex items-center gap-2 text-xs text-text-muted">
              <Lock className="size-3.5" aria-hidden /> Two-step sign-in · Payments through the official gateway
            </p>
          </div>

          {/* Picture of the hall with a few moments from the app */}
          <HallScene />
        </div>

        {/* How it works, in one line */}
        <section aria-labelledby="steps" className="border-t border-border bg-background">
          <h2 id="steps" className="sr-only">How it works</h2>
          <ol className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-5 px-5 py-7 sm:px-8 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex items-center gap-3">
                <span className="relative grid size-10 shrink-0 place-items-center rounded-full border border-border bg-surface text-primary">
                  <s.icon className="size-[18px]" aria-hidden />
                  <span className="absolute -right-1 -top-1 grid size-[18px] place-items-center rounded-full bg-primary text-[10px] font-semibold text-white">{i + 1}</span>
                </span>
                <span className="leading-tight">
                  <span className="block text-sm font-medium">{s.title}</span>
                  <span className="block text-xs text-text-secondary">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-border">
        <p className="mx-auto max-w-6xl px-5 py-4 text-xs text-text-muted sm:px-8">© 2026 Superannuation Hall · Demo build with sample data</p>
      </footer>
    </div>
  );
}

/** Drawn hall facade on a green panel, with floating app cards. Decorative. */
function HallScene() {
  const wing = (x: number) =>
    Array.from({ length: 4 }, (_, r) =>
      Array.from({ length: 4 }, (_, c) => {
        const lit = (r * 5 + c * 3 + x) % 4 === 0;
        return <rect key={`${x}-${r}-${c}`} x={x + 16 + c * 33} y={146 + r * 34} width="20" height="22" rx="2" fill={lit ? "#e9c95a" : "#ffffff"} opacity={lit ? 0.95 : 0.16} />;
      }),
    );
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-[540px] select-none py-6">
      <div className="relative overflow-hidden rounded-3xl bg-primary">
        {/* Soft dot grid */}
        <svg className="absolute inset-0 size-full opacity-[0.08]">
          <defs>
            <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.2" fill="#fff" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots)" />
        </svg>
        <svg viewBox="0 0 480 340" className="relative block w-full">
          {/* Sun */}
          <circle cx="398" cy="66" r="26" fill="#c9a227" opacity="0.9" />
          {/* Wings */}
          <rect x="30" y="128" width="150" height="182" rx="4" fill="#24674e" />
          <rect x="300" y="128" width="150" height="182" rx="4" fill="#24674e" />
          <rect x="30" y="122" width="150" height="8" rx="2" fill="#2f7a5d" />
          <rect x="300" y="122" width="150" height="8" rx="2" fill="#2f7a5d" />
          {wing(30)}
          {wing(300)}
          {/* Centre block */}
          <rect x="170" y="92" width="140" height="218" rx="4" fill="#2f7a5d" />
          <path d="M160 94 240 46 320 94Z" fill="#c9a227" />
          <path d="M178 90 240 54 302 90Z" fill="#2f7a5d" />
          <path d="M240 60l12 5v8c0 7-5 12-12 15-7-3-12-8-12-15v-8l12-5Z" fill="#c9a227" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => <rect key={`m-${r}-${c}`} x={190 + c * 38} y={112 + r * 32} width="24" height="20" rx="2" fill={(r + c) % 3 === 1 ? "#e9c95a" : "#ffffff"} opacity={(r + c) % 3 === 1 ? 0.95 : 0.16} />),
          )}
          {/* Portico */}
          <rect x="182" y="212" width="116" height="8" rx="2" fill="#e8dcb0" />
          {[0, 1, 2, 3].map((i) => <rect key={`col-${i}`} x={190 + i * 30} y="220" width="10" height="82" fill="#e8dcb0" />)}
          <rect x="226" y="250" width="28" height="52" rx="2" fill="#153f30" />
          <rect x="176" y="302" width="128" height="8" rx="2" fill="#e8dcb0" />
          {/* Ground and trees */}
          <rect x="0" y="310" width="480" height="30" fill="#123e2f" />
          <circle cx="22" cy="282" r="22" fill="#1f8a5b" />
          <rect x="20" y="296" width="4" height="16" fill="#123e2f" />
          <circle cx="462" cy="278" r="26" fill="#1f8a5b" />
          <rect x="460" y="296" width="4" height="16" fill="#123e2f" />
        </svg>
      </div>

      {/* Floating cards */}
      <div className="absolute -left-3 top-0 flex items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-lg sm:-left-8 sm:top-10">
        <span className="flex -space-x-1.5">
          {["AB", "EM", "KA"].map((i) => (
            <span key={i} className="grid size-7 place-items-center rounded-full bg-primary-soft text-[10px] font-semibold text-primary ring-2 ring-surface">{i}</span>
          ))}
        </span>
        <span className="leading-tight">
          <span className="block text-xs font-medium">Group full</span>
          <span className="block text-[11px] text-text-secondary">3 of 3 joined</span>
        </span>
      </div>

      <div className="absolute -right-2 top-1/2 hidden -translate-y-1/2 items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-lg sm:flex lg:-right-6">
        <span className="grid size-8 place-items-center rounded-lg bg-info-soft text-info"><BedDouble className="size-4" /></span>
        <span className="leading-tight">
          <span className="block text-xs font-medium">Room B210</span>
          <span className="block text-[11px] text-text-secondary">Block B · 3 in 1</span>
        </span>
      </div>

      <div className="absolute -bottom-1 left-6 flex items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-lg sm:left-10">
        <span className="grid size-8 place-items-center rounded-full bg-success-soft text-success"><BadgeCheck className="size-4" /></span>
        <span className="leading-tight">
          <span className="block text-xs font-medium">Bed secured</span>
          <span className="block text-[11px] text-text-secondary">Payment confirmed</span>
        </span>
      </div>
    </div>
  );
}
