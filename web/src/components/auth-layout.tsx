"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ChevronDown, Lock, type LucideIcon } from "lucide-react";
import { Wordmark } from "@/components/crest";
import { cx } from "@/components/ui/primitives";

/** Shared single-panel frame for the staff and student sign-in pages. */
export function AuthLayout({ switchTo, children }: { switchTo: { prompt: string; label: string; href: string }; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="flex h-16 items-center justify-between gap-4 border-b border-border px-5 sm:px-8">
        <Link href="/" aria-label="Superannuation Hall home">
          <Wordmark compact />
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
