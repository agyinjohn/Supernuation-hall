"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  CalendarCheck,
  ContactRound,
  ListOrdered,
  MessageSquareWarning,
  Banknote,
  BedDouble,
  Bell,
  Building2,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  RotateCcw,
  Search,
  ShieldCheck,
  Shuffle,
  UserCog,
  Users,
  UsersRound,
  X,
  type LucideIcon,
  DoorOpen,
  History,
  Megaphone,
  Wrench,
} from "lucide-react";
import { Wordmark } from "@/components/crest";
import { cx, PageTitleSlot } from "@/components/ui/primitives";
import { useStore } from "@/lib/store";
import { can, ROLE_LABEL } from "@/lib/roles";
import type { Module } from "@/lib/types";
import { useAlerts } from "./alerts";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  module: Module;
}

/** Sidebar groups from the UI/UX build guide, section 02 (Release 1 items). */
const NAV: { group: string; items: NavItem[] }[] = [
  { group: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, module: "dashboard" }] },
  {
    group: "Accommodation",
    items: [
      { href: "/admin/blocks", label: "Blocks & floors", icon: Building2, module: "blocks" },
      { href: "/admin/rooms", label: "Rooms & beds", icon: BedDouble, module: "rooms" },
    ],
  },
  {
    group: "People",
    items: [
      { href: "/admin/students", label: "Students", icon: Users, module: "students" },
      { href: "/admin/groups", label: "Groups & pairing", icon: UsersRound, module: "groups" },
    ],
  },
  {
    group: "Allocation",
    items: [
      { href: "/admin/window", label: "Pairing window", icon: CalendarClock, module: "window" },
      { href: "/admin/allocations", label: "Allocations", icon: Shuffle, module: "allocations" },
      { href: "/admin/waitlist", label: "Waitlist", icon: ListOrdered, module: "waitlist" },
      { href: "/admin/swaps", label: "Swaps", icon: ArrowLeftRight, module: "swaps" },
      { href: "/admin/renewals", label: "Renewals", icon: CalendarCheck, module: "renewals" },
    ],
  },
  { group: "Finance", items: [{ href: "/admin/payments", label: "Payments", icon: Banknote, module: "payments" }] },
  {
    group: "Residence",
    items: [
      { href: "/admin/checkin", label: "Check-in & out", icon: DoorOpen, module: "checkin" },
      { href: "/admin/maintenance", label: "Maintenance", icon: Wrench, module: "maintenance" },
      { href: "/admin/visitors", label: "Visitors", icon: ContactRound, module: "visitors" },
      { href: "/admin/complaints", label: "Complaints", icon: MessageSquareWarning, module: "complaints" },
      { href: "/admin/notices", label: "Notices", icon: Megaphone, module: "notices" },
      { href: "/admin/history", label: "Resident history", icon: History, module: "history" },
    ],
  },
  {
    group: "Administration",
    items: [
      { href: "/admin/fees", label: "Fees & deadline", icon: Receipt, module: "fees" },
      { href: "/admin/staff", label: "Staff & permissions", icon: UserCog, module: "staff" },
      { href: "/admin/audit", label: "Audit log", icon: ClipboardList, module: "audit" },
    ],
  },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const { staff, state, actions } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);
  const [titleSlot, setTitleSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!staff) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [staff, router, pathname]);

  const nav = useMemo(
    () => (staff ? NAV.map((g) => ({ ...g, items: g.items.filter((i) => can(staff.permissions, i.module)) })).filter((g) => g.items.length) : []),
    [staff],
  );

  // Porters and technicians have no dashboard: land them on their first allowed page.
  const home = nav[0]?.items[0]?.href;
  useEffect(() => {
    if (staff && pathname === "/admin" && !can(staff.permissions, "dashboard") && home) router.replace(home);
  }, [staff, pathname, home, router]);

  if (!staff) return null;

  const current = NAV.flatMap((g) => g.items).find((i) => (i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href)));
  const allowed = !current || can(staff.permissions, current.module);

  const initials = staff.name.replace(/^(Dr|Mr|Mrs|Ms|Prof)\.\s*/, "").split(" ").map((p) => p[0]).slice(0, 2).join("");

  const sidebar = (
    <nav aria-label="Main" className="flex h-full flex-col bg-primary text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Wordmark inverted compact />
        <button className="rounded p-1 text-white/80 hover:bg-white/10 lg:hidden" onClick={() => setNavOpen(false)} aria-label="Close menu">
          <X className="size-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        {nav.map((g) => (
          <div key={g.group} className="mb-5 last:mb-0">
            <p className="px-3 pb-1.5 text-[11px] font-medium text-white/45">{g.group}</p>
            <ul className="space-y-0.5">
              {g.items.map((i) => {
                const active = current?.href === i.href;
                return (
                  <li key={i.href}>
                    <Link
                      href={i.href}
                      onClick={() => setNavOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors",
                        active ? "bg-white/12 font-medium text-white" : "text-white/75 hover:bg-white/6 hover:text-white",
                      )}
                    >
                      {active && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-accent" aria-hidden />}
                      <i.icon className={cx("size-4 shrink-0", active ? "text-accent" : "text-white/60")} aria-hidden />
                      {i.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 border-t border-white/10 px-5 py-4">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/12 text-xs font-semibold">{initials}</span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[13px] font-medium">{staff.name}</p>
          <p className="truncate text-[11px] text-white/55">{ROLE_LABEL[staff.role]} · {state.settings.academicYear}</p>
        </div>
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 lg:block">{sidebar}</aside>
      {navOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setNavOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header titleRef={setTitleSlot} onMenu={() => setNavOpen(true)} onSignOut={() => { actions.staffSignOut(); router.replace("/login"); }} />
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-7 sm:px-8">
          <PageTitleSlot.Provider value={titleSlot}>{allowed ? children : <NoAccess />}</PageTitleSlot.Provider>
        </main>
      </div>
    </div>
  );
}

function NoAccess() {
  return (
    <div className="mx-auto mt-16 max-w-md rounded-xl border border-border bg-surface p-8 text-center">
      <ShieldCheck className="mx-auto mb-3 size-8 text-text-muted" aria-hidden />
      <h1 className="text-base font-semibold">You don&apos;t have access to this page</h1>
      <p className="mt-2 text-sm text-text-secondary">Your role doesn&apos;t include this module. Ask the Hall Master if you need it.</p>
    </div>
  );
}

function Header({ titleRef, onMenu, onSignOut }: { titleRef: (el: HTMLElement | null) => void; onMenu: () => void; onSignOut: () => void }) {
  const { staff, state, actions } = useStore();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [menu, setMenu] = useState<"none" | "alerts" | "user">("none");
  const alerts = useAlerts();
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setMenu("none");
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    const upper = term.toUpperCase();
    if (/^GRP-\d+$/.test(upper)) router.push(`/admin/groups?q=${encodeURIComponent(upper)}`);
    else if (state.rooms.some((r) => r.number === upper)) router.push(`/admin/rooms?room=${upper}`);
    else router.push(`/admin/students?q=${encodeURIComponent(term)}`);
    setQ("");
    setSearchOpen(false);
  };

  if (!staff) return null;
  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-border bg-surface/90 px-4 py-2.5 backdrop-blur-md sm:px-8">
      <button className="rounded-md p-2 text-text-secondary hover:bg-neutral-soft lg:hidden" onClick={onMenu} aria-label="Open menu">
        <Menu className="size-5" />
      </button>
      <div ref={titleRef} className={cx("min-w-0 flex-1", searchOpen && "max-lg:hidden")} />
      <form onSubmit={search} className={cx("relative w-64 shrink-0 xl:w-80", searchOpen ? "max-lg:flex-1" : "max-lg:hidden")} role="search">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" aria-hidden />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onBlur={() => !q && setSearchOpen(false)}
          autoFocus={searchOpen}
          placeholder="Search ID, name, room or group"
          aria-label="Search students, rooms and groups"
          className="h-10 w-full rounded-lg border border-transparent bg-background pl-9 pr-3 text-sm transition-colors placeholder:text-text-muted hover:border-border focus:border-primary focus:bg-surface focus:outline-none focus:ring-3 focus:ring-primary/12"
        />
      </form>
      {!searchOpen && (
        <button className="rounded-lg p-2 text-text-secondary hover:bg-neutral-soft lg:hidden" onClick={() => setSearchOpen(true)} aria-label="Search">
          <Search className="size-5" />
        </button>
      )}
      <div ref={wrap} className="flex shrink-0 items-center gap-1">
        <span className="mr-2 hidden items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-text-secondary 2xl:inline-flex"><span className="size-1.5 rounded-full bg-success" aria-hidden />Academic year {state.settings.academicYear}</span>
        <div className="relative">
          <button
            onClick={() => setMenu(menu === "alerts" ? "none" : "alerts")}
            className="relative rounded-lg p-2 text-text-secondary hover:bg-neutral-soft"
            aria-label={`Alerts, ${alerts.length} active`}
            aria-expanded={menu === "alerts"}
          >
            <Bell className="size-5" />
            {alerts.length > 0 && (
              <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">{alerts.length}</span>
            )}
          </button>
          {menu === "alerts" && (
            <div className="absolute right-0 top-11 w-80 rounded-xl border border-border bg-surface p-2 shadow-lg">
              <p className="px-2 py-1.5 text-xs font-medium text-text-secondary">Alerts</p>
              {alerts.length === 0 && <p className="px-2 py-3 text-sm text-text-secondary">Nothing needs attention.</p>}
              {alerts.map((a) => (
                <Link key={a.id} href={a.href} onClick={() => setMenu("none")} className="flex gap-2 rounded-lg px-2 py-2 text-sm hover:bg-neutral-soft">
                  <a.icon className={cx("mt-0.5 size-4 shrink-0", a.tone === "danger" ? "text-danger" : "text-warning")} aria-hidden />
                  <span>{a.text}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
        <div className="relative">
          <button
            onClick={() => setMenu(menu === "user" ? "none" : "user")}
            className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 hover:bg-neutral-soft"
            aria-expanded={menu === "user"}
          >
            <span className="grid size-8 place-items-center rounded-full bg-primary text-xs font-semibold text-white">
              {staff.name.replace(/^(Dr|Mr|Mrs|Ms|Prof)\.\s*/, "").split(" ").map((p) => p[0]).slice(0, 2).join("")}
            </span>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-xs font-medium text-text">{staff.name}</span>
              <span className="block text-[11px] text-text-secondary">{ROLE_LABEL[staff.role]}</span>
            </span>
            <ChevronDown className="size-4 text-text-muted" aria-hidden />
          </button>
          {menu === "user" && (
            <div className="absolute right-0 top-11 w-64 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
              <p className="px-2.5 pb-2 pt-1.5 text-xs text-text-secondary">Demo: switch role to see what each officer sees.</p>
              {state.staff.filter((s) => s.active).map((s) => (
                <button
                  key={s.id}
                  onClick={() => { actions.staffSignIn(s.id); setMenu("none"); }}
                  className={cx("flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-neutral-soft", s.id === staff.id && "font-medium text-primary")}
                >
                  {ROLE_LABEL[s.role]}
                  <span className="text-[11px] text-text-muted">{s.name.split(" ").slice(-1)}</span>
                </button>
              ))}
              <div className="my-1 border-t border-border" />
              <button onClick={() => { actions.resetDemo(); setMenu("none"); }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm hover:bg-neutral-soft">
                <RotateCcw className="size-4 text-text-muted" aria-hidden /> Reset demo data
              </button>
              <button onClick={onSignOut} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-danger hover:bg-danger-soft">
                <LogOut className="size-4" aria-hidden /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
