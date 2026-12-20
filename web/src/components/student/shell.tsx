"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { BedDouble, Home, User, Users, Wallet } from "lucide-react";
import { Crest } from "@/components/crest";
import { cx } from "@/components/ui/primitives";
import { useStore } from "@/lib/store";

const TABS = [
  { href: "/student", label: "Home", icon: Home },
  { href: "/student/group", label: "My group", icon: Users },
  { href: "/student/pay", label: "Payments", icon: Wallet },
  { href: "/student/room", label: "My room", icon: BedDouble },
  { href: "/student/profile", label: "Profile", icon: User },
];

export function StudentShell({ children }: { children: ReactNode }) {
  const { state } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname.startsWith("/student/login");
  const signedIn = !!state.studentSession;

  useEffect(() => {
    if (!signedIn && !isLogin) router.replace("/student/login");
  }, [signedIn, isLogin, router]);

  if (isLogin) return <div className="min-h-dvh bg-background">{children}</div>;
  if (!signedIn) return null;

  const active = (href: string) =>
    href === "/student"
      ? pathname === "/student"
      : pathname === href || pathname.startsWith(`${href}/`) || (href === "/student/group" && pathname.startsWith("/student/rooms"));

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-primary text-white">
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-2.5 px-4">
          <Crest className="size-8" />
          <div className="leading-tight">
            <p className="text-sm font-semibold">Superannuation Hall</p>
            <p className="text-[11px] text-white/70">Room allocation {state.settings.academicYear}</p>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 pb-28 pt-5">{children}</main>
      <nav aria-label="Student" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-2xl grid-cols-5">
          {TABS.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active(t.href) ? "page" : undefined}
                className={cx("flex flex-col items-center gap-0.5 py-2.5 text-[11px]", active(t.href) ? "font-medium text-primary" : "text-text-secondary")}
              >
                <t.icon className="size-5" aria-hidden />
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
