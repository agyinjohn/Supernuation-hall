"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BedDouble,
  Building2,
  CalendarClock,
  ChevronDown,
  CreditCard,
  DoorOpen,
  KeyRound,
  LayoutDashboard,
  Lock,
  Menu,
  ShieldCheck,
  Smartphone,
  UsersRound,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { Crest, Wordmark } from "@/components/crest";
import { buttonClass, cx } from "@/components/ui/primitives";
import { windowState } from "@/lib/derive";
import { fmtDate, fmtDateTime, fmtDuration, fmtNum, ghs, roomTypeLabel } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { RoomType } from "@/lib/types";

const NAV = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#dates", label: "Dates and fees" },
  { href: "#staff", label: "For staff" },
  { href: "#questions", label: "Questions" },
];

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Smartphone, title: "Sign in", text: "Use your student ID and the phone number on your university record. We text you a code." },
  { icon: UsersRound, title: "Form your group", text: "Start a group for the room size you want and invite friends, or share your group code." },
  { icon: BedDouble, title: "Choose a room", text: "Once your group is full, the leader picks a free room in your block. It's held while you pay." },
  { icon: CreditCard, title: "Pay to secure", text: "Each member pays in the app. Your bed is secured the moment the payment is confirmed." },
];

const STAFF: { icon: LucideIcon; text: string }[] = [
  { icon: LayoutDashboard, text: "Live view of beds, groups and payments by block" },
  { icon: CalendarClock, text: "Open, extend or close the pairing window" },
  { icon: DoorOpen, text: "Check-in, keys, visitors and room condition" },
  { icon: Wrench, text: "Repairs, complaints and notices in one place" },
];

export default function Home() {
  const { state, now } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const w = state.window;
  const ws = windowState(state, now);
  const beds = state.rooms.reduce((a, r) => a + r.type, 0);
  const types = ([1, 2, 3, 4] as RoomType[]).filter((t) => state.rooms.some((r) => r.type === t));

  const status =
    ws === "open"
      ? { dot: "bg-success", text: `Pairing for ${state.settings.academicYear} is open`, sub: `closes in ${fmtDuration(w.closesAt - now)}` }
      : ws === "scheduled"
        ? { dot: "bg-warning", text: `Pairing for ${state.settings.academicYear} opens soon`, sub: fmtDateTime(w.opensAt) }
        : { dot: "bg-text-muted", text: `Pairing for ${state.settings.academicYear} has closed`, sub: "Join the waitlist after you sign in" };

  const dates = [
    { label: "Pairing window opens", at: w.opensAt },
    { label: "Pairing window closes", at: w.closesAt },
    { label: "Payment deadline", at: state.settings.paymentDeadline },
    { label: `Renewal for ${state.settings.renewal.nextYear} closes`, at: state.settings.renewal.closesAt },
  ];

  return (
    <div className="min-h-dvh bg-surface text-text">
      {/* Top navigation */}
      <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-8">
          <Link href="/" aria-label="Superannuation Hall home">
            <Wordmark compact />
          </Link>
          <nav aria-label="Main" className="hidden flex-1 items-center gap-1 md:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="rounded-md px-3 py-2 text-sm text-text-secondary transition-colors hover:text-text">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto hidden items-center gap-2 md:flex">
            <Link href="/login" className={buttonClass("ghost")}>Staff sign in</Link>
            <Link href="/student/login" className={buttonClass("primary")}>Student sign in</Link>
          </div>
          <button className="ml-auto rounded-md p-2 text-text-secondary hover:bg-neutral-soft md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        {menuOpen && (
          <div className="border-t border-border px-5 pb-5 pt-2 md:hidden">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className="block rounded-md py-2.5 text-[15px] text-text">
                {n.label}
              </a>
            ))}
            <div className="mt-3 grid gap-2">
              <Link href="/student/login" className={buttonClass("primary", "lg")}>Student sign in</Link>
              <Link href="/login" className={buttonClass("secondary", "lg")}>Staff sign in</Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="border-b border-border bg-background">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-text-secondary">
                <span className={cx("size-1.5 rounded-full", status.dot)} aria-hidden />
                <span className="font-medium text-text">{status.text}</span>
                <span aria-hidden>·</span>
                {status.sub}
              </p>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
                Choose who you live with. <span className="text-primary">Secure your bed online.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg">
                Superannuation Hall&apos;s room allocation system. Form a group with friends, pick a room in your block and pay in the app. No queues at the hall office.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/student/login" className={buttonClass("primary", "lg")}>
                  Sign in with your student ID <ArrowRight className="size-4" aria-hidden />
                </Link>
                <a href="#how-it-works" className={buttonClass("secondary", "lg")}>How it works</a>
              </div>
              <p className="mt-5 flex items-center gap-2 text-xs text-text-muted">
                <Lock className="size-3.5" aria-hidden /> Payments go through the university&apos;s official gateway.
              </p>
            </div>
            <AppPreview fee={state.settings.fees[3] ?? state.settings.fees[types[0]]} />
          </div>
        </section>

        {/* Live figures */}
        <section aria-label="The hall in numbers" className="border-b border-border">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 divide-border px-5 sm:px-8 md:grid-cols-4 md:divide-x">
            {[
              { k: "Blocks", v: fmtNum(state.blocks.length) },
              { k: "Rooms", v: fmtNum(state.rooms.length) },
              { k: "Beds", v: fmtNum(beds) },
              { k: "Room sizes", v: types.length ? `${types[0]} to ${types[types.length - 1]} in a room` : "None yet" },
            ].map((x) => (
              <div key={x.k} className="py-7 md:px-8 md:first:pl-0">
                <dt className="text-xs text-text-secondary">{x.k}</dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight">{x.v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-16">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
            <SectionHead title="How it works" text="Four steps from sign-in to a secured bed. Everything happens on your phone." />
            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-xl border border-border bg-surface p-5">
                  <div className="flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-lg bg-primary-soft text-primary">
                      <s.icon className="size-5" aria-hidden />
                    </span>
                    <span className="text-xs font-medium text-text-muted">Step {i + 1}</span>
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Dates and fees */}
        <section id="dates" className="scroll-mt-16 border-y border-border bg-background">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:py-20">
            <div>
              <SectionHead title={`Key dates for ${state.settings.academicYear}`} text="Times are Ghana time. The hall office announces any change in the app and by SMS." />
              <ul className="mt-8 divide-y divide-border rounded-xl border border-border bg-surface">
                {dates.map((d) => (
                  <li key={d.label} className="flex items-center justify-between gap-4 px-5 py-4">
                    <span className="flex items-center gap-3 text-sm">
                      <CalendarClock className="size-4 text-text-muted" aria-hidden />
                      {d.label}
                    </span>
                    <span className="text-right text-sm font-medium tabular-nums">
                      {fmtDate(d.at)}
                      <span className="block text-xs font-normal text-text-secondary">{d.at > now ? `in ${fmtDuration(d.at - now).replace(/ \d+m$/, "")}` : "Passed"}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <SectionHead title="Fees per bed" text="You pay for your own bed. The fee depends on how many people share the room." />
              <ul className="mt-8 divide-y divide-border rounded-xl border border-border bg-surface">
                {types.map((t) => (
                  <li key={t} className="flex items-center justify-between gap-4 px-5 py-4">
                    <span className="flex items-center gap-3 text-sm">
                      <BedDouble className="size-4 text-text-muted" aria-hidden />
                      {roomTypeLabel(t)} room
                    </span>
                    <span className="text-sm font-medium tabular-nums">{ghs(state.settings.fees[t])}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-text-secondary">
                A chosen room is held for {state.settings.holdMinutes} minutes while your group pays. Unpaid beds are released after the payment deadline.
              </p>
            </div>
          </div>
        </section>

        {/* Staff */}
        <section id="staff" className="scroll-mt-16">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
            <div className="grid items-center gap-10 overflow-hidden rounded-2xl bg-primary p-8 text-white sm:p-10 lg:grid-cols-[1fr_1fr] lg:p-12">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">For hall staff</h2>
                <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">
                  The Hall Master, officers, finance, porters and technicians each see the parts of the system their role needs.
                </p>
                <Link href="/login" className={buttonClass("secondary", "lg", "mt-7 border-transparent")}>
                  Staff sign in <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {STAFF.map((s) => (
                  <li key={s.text} className="flex gap-3 rounded-xl bg-white/8 p-4 ring-1 ring-white/12">
                    <s.icon className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
                    <span className="text-sm leading-snug text-white/90">{s.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Questions */}
        <section id="questions" className="scroll-mt-16 border-t border-border bg-background">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.6fr] lg:py-20">
            <SectionHead title="Common questions" text="Still stuck? Sign in and open Help, or visit the hall office." />
            <div className="divide-y divide-border rounded-xl border border-border bg-surface">
              <Faq q="Who can apply for a room?">
                Students on the hall&apos;s eligible list for {state.settings.academicYear}. Sign in with the student ID and phone number the university has for you. If you&apos;re not on the list, contact the hall office.
              </Faq>
              <Faq q="What if my friends and I can't fill a room?">
                A room can only be chosen by a full group. If you don&apos;t have one when pairing closes, join the waitlist. The hall places waitlisted students in leftover beds, first come, first served.
              </Faq>
              <Faq q="When is my bed actually mine?">
                Only when your payment is confirmed by the gateway or recorded by the hall office. Choosing a room holds it for {state.settings.holdMinutes} minutes; it does not secure it.
              </Faq>
              <Faq q="Can I keep my room next year?">
                Continuing students can ask to keep their bed during the renewal period. Approved beds are set aside before the next pairing window opens.
              </Faq>
              <Faq q="Can I change rooms after allocation?">
                Yes. Ask another resident to swap in the app. Once you both agree, the hall office approves it.
              </Faq>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Crest className="size-9" />
            <div className="leading-tight">
              <p className="text-sm font-semibold">Superannuation Hall</p>
              <p className="text-xs text-text-secondary">Room Allocation System</p>
            </div>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-text-secondary">
            <Link href="/student/login" className="hover:text-text">Student sign in</Link>
            <Link href="/login" className="hover:text-text">Staff sign in</Link>
            <a href="#questions" className="hover:text-text">Help</a>
          </nav>
        </div>
        <div className="border-t border-border">
          <p className="mx-auto max-w-6xl px-5 py-5 text-xs text-text-muted sm:px-8">© 2026 Superannuation Hall · Demo build with sample data</p>
        </div>
      </footer>
    </div>
  );
}

function SectionHead({ title, text }: { title: string; text: string }) {
  return (
    <div className="max-w-xl">
      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-text-secondary">{text}</p>
    </div>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <details className="group px-5 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium">
        {q}
        <ChevronDown className="size-4 shrink-0 text-text-muted transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <p className="-mt-1 pb-5 text-sm leading-relaxed text-text-secondary">{children}</p>
    </details>
  );
}

/** A static picture of the student app. Decorative: the steps below say the same in words. */
function AppPreview({ fee }: { fee: number }) {
  const people = [
    { i: "AB", name: "Abena Boateng", you: true },
    { i: "EM", name: "Esi Mensah" },
    { i: "KA", name: "Akosua Asante" },
  ];
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md select-none">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_24px_48px_-24px_rgba(16,32,24,0.25)] sm:pb-14">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Crest className="size-7" />
            <p className="text-sm font-semibold">My room</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success">
            <BadgeCheck className="size-3.5" /> Bed secured
          </span>
        </div>

        <div className="mt-5 rounded-xl bg-primary p-4 text-white">
          <p className="text-xs text-white/70">Room</p>
          <p className="mt-0.5 text-2xl font-semibold tracking-tight">B210</p>
          <div className="mt-3 flex gap-4 text-xs text-white/80">
            <span className="flex items-center gap-1.5"><Building2 className="size-3.5" /> Block B · 2nd floor</span>
            <span className="flex items-center gap-1.5"><BedDouble className="size-3.5" /> 3 in 1</span>
          </div>
        </div>

        <p className="mt-5 text-xs font-medium text-text-secondary">Your roommates</p>
        <ul className="mt-2 space-y-2">
          {people.map((p) => (
            <li key={p.i} className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-primary-soft text-[11px] font-semibold text-primary">{p.i}</span>
              <span className="flex-1 text-sm">{p.name}{p.you && <span className="text-text-muted"> · You</span>}</span>
              <span className="text-xs text-success">Paid</span>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex items-center justify-between rounded-lg bg-background px-3 py-2.5 text-sm">
          <span className="flex items-center gap-2 text-text-secondary"><KeyRound className="size-4" /> Allocation letter ready</span>
          <span className="font-medium tabular-nums">{ghs(fee)} paid</span>
        </div>
      </div>

      <div className="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-lg sm:flex">
        <span className="grid size-8 place-items-center rounded-full bg-success-soft text-success"><ShieldCheck className="size-4" /></span>
        <span className="leading-tight">
          <span className="block text-xs font-medium">Payment confirmed</span>
          <span className="block text-[11px] text-text-secondary">Mobile money · just now</span>
        </span>
      </div>
    </div>
  );
}
