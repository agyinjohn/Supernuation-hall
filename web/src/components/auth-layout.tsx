"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowLeft, ChevronDown, Lock, type LucideIcon } from "lucide-react";
import { Crest, Wordmark } from "@/components/crest";
import { cx } from "@/components/ui/primitives";

/**
 * Shared frame for the staff and student sign-in pages: a brand panel on
 * wide screens, a plain top bar on phones, and the form centred on the right.
 */
export function AuthLayout({
  heading,
  intro,
  points,
  switchTo,
  children,
}: {
  heading: string;
  intro: string;
  points: { icon: LucideIcon; title: string; text: string }[];
  switchTo: { prompt: string; label: string; href: string };
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="relative hidden flex-col overflow-hidden bg-primary px-12 py-10 text-white lg:flex">
        {/* Watermark crest, far right, so the panel doesn't read as empty. */}
        <Crest className="pointer-events-none absolute -bottom-24 -right-28 size-[420px] opacity-[0.06]" />
        <Link href="/" className="relative">
          <Wordmark inverted />
        </Link>
        <div className="relative my-auto max-w-md py-12">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">{heading}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-white/70">{intro}</p>
          <ul className="mt-10 space-y-6">
            {points.map((p) => (
              <li key={p.title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <p.icon className="size-5 text-accent" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-medium">{p.title}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-white/65">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/50">© 2026 Superannuation Hall</p>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-border px-5 sm:px-8 lg:border-none">
          <Link href="/" className="lg:hidden" aria-label="Superannuation Hall home">
            <Wordmark compact />
          </Link>
          <Link href="/" className="hidden items-center gap-1.5 text-sm text-text-secondary hover:text-text lg:inline-flex">
            <ArrowLeft className="size-4" aria-hidden /> Back to home
          </Link>
          <p className="text-sm text-text-secondary">
            <span className="hidden sm:inline">{switchTo.prompt} </span>
            <Link href={switchTo.href} className="font-medium text-primary hover:underline">{switchTo.label}</Link>
          </p>
        </header>
        <main className="flex flex-1 items-start justify-center px-5 py-10 sm:items-center sm:px-8">
          <div className="w-full max-w-[400px]">{children}</div>
        </main>
        <footer className="px-5 pb-6 text-center text-xs text-text-muted">
          <Lock className="mr-1.5 inline size-3.5 -translate-y-px align-middle" aria-hidden />
          Two-step sign-in. We never ask for your code by phone or email.
        </footer>
      </div>
    </div>
  );
}

/** Heading block above a sign-in form. */
export function AuthHeading({ icon: Icon, title, text }: { icon?: LucideIcon; title: string; text: ReactNode }) {
  return (
    <div className="mb-7">
      {Icon && (
        <span className="mb-4 grid size-11 place-items-center rounded-full bg-primary-soft text-primary">
          <Icon className="size-5" aria-hidden />
        </span>
      )}
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-text-secondary">{text}</p>
    </div>
  );
}

/** Collapsible list of demo accounts, kept out of the way of the real form. */
export function DemoAccounts({
  hint,
  items,
  selected,
  onPick,
}: {
  hint: string;
  items: { key: string; name: string; detail: string }[];
  selected?: string;
  onPick: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-8 rounded-xl border border-border">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
        <span>
          <span className="block text-sm font-medium">Try a demo account</span>
          <span className="block text-xs text-text-secondary">{hint}</span>
        </span>
        <ChevronDown className={cx("size-4 shrink-0 text-text-muted transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul className="max-h-64 divide-y divide-border overflow-y-auto border-t border-border">
          {items.map((d) => (
            <li key={d.key}>
              <button
                type="button"
                onClick={() => onPick(d.key)}
                className={cx("flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-neutral-soft", selected === d.key && "bg-primary-soft")}
              >
                <span className="font-medium">{d.name}</span>
                <span className="text-xs text-text-secondary">{d.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
