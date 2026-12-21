"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, BedDouble, Home, LifeBuoy, Users, Wallet } from "lucide-react";
import { Crest } from "@/components/crest";
import { initials } from "@/components/student/avatar";
import { StudentTitleContext, type BarTitle } from "@/components/student/page-title";
import { cx } from "@/components/ui/primitives";
import { useStore } from "@/lib/store";

const TABS = [
  { href: "/student", label: "Home", icon: Home },
  { href: "/student/group", label: "My group", icon: Users },
  { href: "/student/pay", label: "Payments", icon: Wallet },
  { href: "/student/room", label: "My room", icon: BedDouble },
  { href: "/student/help", label: "Help", icon: LifeBuoy },
];

/** Pages that live under a tab without being its own route. Profile opens from the avatar. */
const SECTIONS: Record<string, string[]> = {
  "/student/group": ["/student/rooms", "/student/waitlist"],
  "/student/room": ["/student/letter", "/student/swap", "/student/renew"],
  "/student/help": ["/student/requests", "/student/visitors", "/student/complaints"],
};

export function StudentShell({ children }: { children: ReactNode }) {
  const { state, ix } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname.startsWith("/student/login");
  const signedIn = !!state.studentSession;
  const [bar, setBar] = useState<BarTitle | null>(null);

  useEffect(() => {
    if (!signedIn && !isLogin) router.replace("/student/login");
  }, [signedIn, isLogin, router]);

  if (isLogin) return <div className="min-h-dvh bg-background">{children}</div>;
  if (!signedIn) return null;

  const active = (href: string) =>
    href === "/student"
      ? pathname === "/student"
      : pathname === href || pathname.startsWith(`${href}/`) || (SECTIONS[href] ?? []).some((p) => pathname.startsWith(p));

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 bg-primary text-white shadow-[0_1px_0_rgb(0_0_0/0.08)] print:hidden">
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-2.5 px-4">
          {bar ? (
            <div className="flex min-w-0 flex-1 items-center gap-1">
              {bar.back && (
                <Link href={bar.back.href} aria-label={`Back to ${bar.back.label}`} className="-ml-2 grid size-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-white/12">
                  <ArrowLeft className="size-5" aria-hidden />
                </Link>
              )}
              <div className="min-w-0 leading-tight">
                <h1 className="truncate text-[15px] font-semibold">{bar.title}</h1>
                {bar.sub && <p className="truncate text-[11.5px] text-white/70">{bar.sub}</p>}
              </div>
            </div>
          ) : (
            // Hall name on pages without their own title (Home).
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <Crest className="size-8" />
              <div className="min-w-0 leading-tight">
                <p className="text-sm font-semibold">Superannuation Hall</p>
                <p className="text-[11px] text-white/65">Room allocation · {state.settings.academicYear}</p>
              </div>
            </div>
          )}
          <Link
            href="/student/profile"
            aria-label="Your profile"
            className="grid size-9 place-items-center rounded-full bg-white/12 text-xs font-semibold ring-1 ring-white/20 transition-colors hover:bg-white/20"
          >
            {initials(ix.studentById.get(state.studentSession!)?.name ?? "")}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 pb-28 pt-6">
        <StudentTitleContext.Provider value={setBar}>{children}</StudentTitleContext.Provider>
      </main>
      <nav aria-label="Student" className="print:hidden fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <ul className="mx-auto grid max-w-2xl grid-cols-5 px-1">
          {TABS.map((t) => {
            const on = active(t.href);
            return (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  className={cx("flex flex-col items-center gap-1 pb-2 pt-2 text-[11px] transition-colors", on ? "font-semibold text-primary" : "text-text-secondary hover:text-text")}
                >
                  <span className={cx("grid h-7 w-14 place-items-center rounded-full transition-colors", on && "bg-primary-soft")}>
                    <t.icon className="size-[18px]" strokeWidth={on ? 2.25 : 1.75} aria-hidden />
                  </span>
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
