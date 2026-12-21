"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BedDouble,
  CalendarClock,
  CheckCircle2,
  Clock,
  DoorOpen,
  ShieldCheck,
  Shuffle,
  Users,
  Wallet,
  LogIn,
  type LucideIcon,
} from "lucide-react";
import { useAlerts } from "@/components/admin/alerts";
import { BarList, ColumnChart } from "@/components/admin/charts";
import { Kpi } from "@/components/admin/kpi";
import { RoomDrawer } from "@/components/admin/room-drawer";
import { RoomLegend, RoomMap } from "@/components/admin/room-map";
import { Button, Card, CardHeader, PageHeader, Segmented, Select, cx } from "@/components/ui/primitives";
import { acceptedMembers, hasPaid, isFull, isOpenJob, isOverdue, roomStatus, totals, windowState, type Totals } from "@/lib/derive";
import { CHANNEL_LABEL, fmtDate, fmtDateTime, fmtDuration, fmtNum, fmtTime, ghs, pct, splitDuration, timeAgo } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { HallState, PaymentChannel, RoomStatus } from "@/lib/types";

const DAY = 86_400_000;

export default function Dashboard() {
  const { state, ix, now, staff } = useStore();
  const [block, setBlock] = useState("all");
  const [mapTab, setMapTab] = useState(state.blocks[0]?.id ?? "");
  const [roomId, setRoomId] = useState<string | null>(null);
  const alerts = useAlerts();

  // Filter the whole dashboard by block.
  const scoped: HallState = useMemo(() => {
    if (block === "all") return state;
    const rooms = state.rooms.filter((r) => r.blockId === block);
    const ids = new Set(rooms.map((r) => r.id));
    const groups = state.groups.filter((g) => (g.roomId && ids.has(g.roomId)) || (g.hold && ids.has(g.hold.roomId)));
    const studentIds = new Set(groups.flatMap((g) => g.members.map((m) => m.studentId)));
    return { ...state, rooms, groups, payments: state.payments.filter((p) => studentIds.has(p.studentId)) };
  }, [state, block]);

  const t = useMemo(() => totals(scoped, ix), [scoped, ix]);
  const mapBlock = block === "all" ? mapTab : block;
  const mapRooms = useMemo(() => state.rooms.filter((r) => r.blockId === mapBlock), [state.rooms, mapBlock]);
  const counts = useMemo(() => {
    const c: Partial<Record<RoomStatus, number>> = {};
    for (const r of mapRooms) {
      const s = roomStatus(ix, r);
      c[s] = (c[s] ?? 0) + 1;
    }
    return c;
  }, [mapRooms, ix]);

  const canFinance = staff && can(staff.permissions, "payments");

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={
          <span className="inline-flex items-center gap-1.5">
            <span className="relative flex size-2" aria-hidden>
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
            Live overview of beds, payments and pairing · updated {fmtTime(now)}
          </span>
        }
        actions={
          <>
            <Select aria-label="Academic year" className="w-auto" value={state.settings.academicYear} onChange={() => {}}>
              <option>{state.settings.academicYear}</option>
            </Select>
            <Select aria-label="Block" className="w-auto" value={block} onChange={(e) => setBlock(e.target.value)}>
              <option value="all">All blocks</option>
              {state.blocks.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </Select>
          </>
        }
      />

      <section aria-label="Headline numbers" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="Total beds" value={fmtNum(t.beds)} context={`${fmtNum(scoped.rooms.length)} rooms in ${block === "all" ? `${state.blocks.length} blocks` : "this block"}`} icon={BedDouble} href="/admin/rooms" />
        <Kpi label="Secured (paid)" value={fmtNum(t.secured)} context={`${pct(t.secured, t.beds)} occupancy`} meter={t.beds ? t.secured / t.beds : 0} icon={ShieldCheck} tone="success" href="/admin/allocations?view=secured" />
        <Kpi label="Grouped, not paid" value={fmtNum(t.awaitingPayment)} context={`Deadline in ${fmtDuration(state.settings.paymentDeadline - now)}`} icon={Clock} tone="warning" href="/admin/allocations?view=unpaid" />
        <Kpi label="Free beds" value={fmtNum(t.free + t.held)} context={`${t.held} on hold · ${t.reserved + t.maintenance} reserved or in repair`} icon={DoorOpen} tone="info" href="/admin/rooms?status=available" />
      </section>

      <div className={cx("mt-4 grid gap-4", canFinance && "lg:grid-cols-[1fr_380px]")}>
        <BedStatus t={t} />
        {canFinance && <FeesSummary t={t} />}
      </div>

      <div className="mt-4 grid gap-4 items-start xl:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader
            title="Room map"
            description="Select a room to see its occupants and payments."
            actions={<Link href="/admin/rooms" className="text-xs font-medium text-primary hover:underline">All rooms</Link>}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
            {block === "all" ? (
              <Segmented label="Block" value={mapTab} onChange={setMapTab} options={state.blocks.map((b) => ({ value: b.id, label: b.name }))} />
            ) : (
              <p className="text-sm font-medium">{state.blocks.find((b) => b.id === block)?.name}</p>
            )}
          </div>
          <div className="px-5 pb-2 pt-4">
            <RoomMap rooms={mapRooms} onSelect={setRoomId} bare />
          </div>
          <div className="border-t border-border px-5 py-3">
            <RoomLegend counts={counts} />
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <WindowTracker />
          <Card>
            <CardHeader title="Needs attention" description={alerts.length ? `${alerts.length} alert${alerts.length > 1 ? "s" : ""}` : "Nothing right now"} />
            <ul className="space-y-1 p-3">
              {alerts.map((a) => (
                <li key={a.id}>
                  <Link href={a.href} className="flex items-start gap-2.5 rounded-lg px-2 py-2 text-sm hover:bg-neutral-soft">
                    <span className={cx("grid size-7 shrink-0 place-items-center rounded-md", a.tone === "danger" ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning")}>
                      <a.icon className="size-4" aria-hidden />
                    </span>
                    <span className="pt-1">{a.text}</span>
                  </Link>
                </li>
              ))}
              {alerts.length === 0 && (
                <li className="flex items-center gap-2 px-2 py-2 text-sm text-text-secondary">
                  <CheckCircle2 className="size-4 text-success" aria-hidden /> All clear
                </li>
              )}
            </ul>
          </Card>
        </div>
      </div>

      <div className={cx("mt-4 grid gap-4", canFinance ? "lg:grid-cols-3" : "lg:grid-cols-1")}>
        {canFinance && <Collections scoped={scoped} />}
        {canFinance && <Channels scoped={scoped} />}
        <OccupancyByBlock />
      </div>

      {staff && can(staff.permissions, "maintenance") && (
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_1fr]">
          <MaintenanceSummary />
          <ResidenceSummary />
        </div>
      )}

      <div className="mt-4 grid gap-4 items-start lg:grid-cols-2">
        {canFinance && <UnpaidList scoped={scoped} />}
        <ActivityFeed />
      </div>

      <RoomDrawer roomId={roomId} onClose={() => setRoomId(null)} />
    </>
  );
}

const BED_SEGMENTS = [
  { key: "secured", label: "Secured", cls: "bg-info" },
  { key: "awaitingPayment", label: "Awaiting payment", cls: "bg-warning" },
  { key: "held", label: "On hold", cls: "bg-warning/45" },
  { key: "free", label: "Free", cls: "bg-success" },
  { key: "blocked", label: "Unavailable", cls: "bg-text-muted/50" },
] as const;

/** Part-to-whole view of every bed, in the room map's status colours. */
function BedStatus({ t }: { t: Totals }) {
  const values: Record<(typeof BED_SEGMENTS)[number]["key"], number> = {
    secured: t.secured,
    awaitingPayment: t.awaitingPayment,
    held: t.held,
    free: t.free,
    blocked: t.reserved + t.maintenance,
  };
  return (
    <Card>
      <CardHeader title="Bed status" description={`All ${fmtNum(t.beds)} beds by allocation stage. Unavailable means reserved or under maintenance.`} />
      <div className="px-5 pb-5 pt-4">
        <div className="flex h-3 gap-[2px] overflow-hidden rounded-full" role="img" aria-label={BED_SEGMENTS.map((s) => `${s.label} ${values[s.key]}`).join(", ")}>
          {BED_SEGMENTS.map((s) =>
            values[s.key] > 0 ? <div key={s.key} className={s.cls} style={{ width: `${(values[s.key] / t.beds) * 100}%` }} title={`${s.label}: ${values[s.key]}`} /> : null,
          )}
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-5">
          {BED_SEGMENTS.map((s) => (
            <div key={s.key}>
              <dt className="flex items-center gap-1.5 text-xs text-text-secondary">
                <span className={cx("size-2 rounded-full", s.cls)} aria-hidden />
                {s.label}
              </dt>
              <dd className="mt-0.5 text-lg font-semibold tabular">
                {fmtNum(values[s.key])}
                <span className="ml-1.5 text-xs font-normal text-text-secondary">{pct(values[s.key], t.beds)}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}

function FeesSummary({ t }: { t: Totals }) {
  const { state } = useStore();
  const share = t.expected ? t.collected / t.expected : 0;
  return (
    <Card>
      <CardHeader title="Fees" description={`Academic year ${state.settings.academicYear}`} actions={<Link href="/admin/payments" className="text-xs font-medium text-primary hover:underline">Payments</Link>} />
      <div className="px-5 pb-5 pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[26px] font-semibold leading-none tracking-tight tabular">{ghs(t.collected)}</p>
          <p className="text-xs text-text-secondary">{(share * 100).toFixed(1)}% collected</p>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-grid" aria-hidden>
          <div className="h-full rounded-full bg-chart" style={{ width: `${share * 100}%` }} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-text-secondary">Expected</dt>
            <dd className="mt-0.5 font-medium tabular">{ghs(t.expected)}</dd>
          </div>
          <div>
            <dt className="text-xs text-text-secondary">Outstanding</dt>
            <dd className="mt-0.5 font-medium tabular text-warning">{ghs(t.outstanding)}</dd>
          </div>
        </dl>
      </div>
    </Card>
  );
}

/** ED-03 live view of the pairing window. */
function WindowTracker() {
  const { state, ix, now, staff } = useStore();
  const ws = windowState(state, now);
  const remaining = ws === "scheduled" ? state.window.opensAt - now : state.window.closesAt - now;
  const d = splitDuration(remaining);
  const formed = state.groups.length;
  const full = state.groups.filter(isFull).length;
  const ungrouped = state.students.filter((s) => s.registered && s.eligible && !ix.groupByStudent.has(s.id)).length;

  const label = { open: "Open", scheduled: "Scheduled", closed: "Closed" }[ws];
  const tone = { open: "bg-success-soft text-success", scheduled: "bg-info-soft text-info", closed: "bg-neutral-soft text-neutral" }[ws];

  return (
    <Card>
      <CardHeader
        title="Pairing window"
        actions={<span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", tone)}><CalendarClock className="size-3.5" aria-hidden />{label}{state.window.extended && ws === "open" ? " · extended" : ""}</span>}
      />
      <div className="px-5 pb-5 pt-3">
        {ws !== "closed" ? (
          <>
            <p className="text-xs text-text-secondary">{ws === "open" ? "Closes in" : "Opens in"}</p>
            <div className="mt-1 flex items-baseline gap-3 tabular" aria-live="off">
              {[["d", d.days], ["h", d.hours], ["m", d.minutes], ["s", d.seconds]].map(([u, v]) => (
                <span key={u as string} className="text-2xl font-semibold">
                  {String(v).padStart(2, "0")}
                  <span className="ml-0.5 text-xs font-normal text-text-secondary">{u}</span>
                </span>
              ))}
            </div>
            <p className="mt-1 text-xs text-text-secondary">{ws === "open" ? `Closes ${fmtDateTime(state.window.closesAt)} GMT` : `Opens ${fmtDateTime(state.window.opensAt)} GMT`}</p>
          </>
        ) : (
          <p className="text-sm text-text-secondary">Closed {fmtDateTime(state.window.closesAt)} GMT</p>
        )}
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            ["Groups", formed],
            ["Full", full],
            ["No group", ungrouped],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-background py-2">
              <dt className="text-[11px] text-text-secondary">{k}</dt>
              <dd className="text-base font-semibold tabular">{v}</dd>
            </div>
          ))}
        </dl>
        {staff && can(staff.permissions, "window", "edit") && (
          <Link href="/admin/window" className="mt-4 block">
            <Button variant="secondary" className="w-full" icon={<CalendarClock className="size-4" aria-hidden />}>Manage window</Button>
          </Link>
        )}
      </div>
    </Card>
  );
}

function Collections({ scoped }: { scoped: HallState }) {
  const { now } = useStore();
  const data = useMemo(() => {
    const days = 14;
    const start = new Date(now);
    start.setUTCHours(0, 0, 0, 0);
    const out = Array.from({ length: days }, (_, i) => {
      const from = start.getTime() - (days - 1 - i) * DAY;
      const list = scoped.payments.filter((p) => p.status === "success" && p.createdAt >= from && p.createdAt < from + DAY);
      const sum = list.reduce((a, p) => a + p.amount, 0);
      return { label: fmtDate(from).replace(/ \d{4}$/, ""), value: sum, display: ghs(sum), sub: `${list.length} payments` };
    });
    return out;
  }, [scoped, now]);
  const today = data[data.length - 1].value;
  const week = data.slice(-7).reduce((a, d) => a + d.value, 0);
  return (
    <Card>
      <CardHeader title="Collections, last 14 days" description={`Today ${ghs(today)} · last 7 days ${ghs(week)}`} />
      <div className="px-5 pb-5 pt-2">
        <ColumnChart data={data} title="Fees collected per day, last 14 days" />
      </div>
    </Card>
  );
}

function Channels({ scoped }: { scoped: HallState }) {
  const data = (["momo", "card", "bank", "manual"] as PaymentChannel[]).map((c) => {
    const list = scoped.payments.filter((p) => p.status === "success" && p.channel === c);
    const sum = list.reduce((a, p) => a + p.amount, 0);
    return { label: CHANNEL_LABEL[c], value: sum, display: ghs(sum), sub: `${list.length} payments` };
  });
  const failed = scoped.payments.filter((p) => p.status === "failed").length;
  return (
    <Card>
      <CardHeader title="Payments by channel" description={`${failed} failed or reversed`} actions={<Link href="/admin/payments" className="text-xs font-medium text-primary hover:underline">Payments</Link>} />
      <div className="px-5 pb-5 pt-2">
        <BarList data={data} title="Amount collected by payment channel" valueHeader="Amount" />
      </div>
    </Card>
  );
}

/** ED-05 occupancy by block (secured beds as a share of beds). */
function OccupancyByBlock() {
  const { state, ix } = useStore();
  const data = state.blocks.map((b) => {
    const sub = { ...state, rooms: state.rooms.filter((r) => r.blockId === b.id) };
    const t = totals(sub, ix);
    const share = t.beds ? (t.secured / t.beds) * 100 : 0;
    return { label: `${b.name} (${b.gender === "male" ? "male" : b.gender === "female" ? "female" : "mixed"})`, value: share, display: `${share.toFixed(0)}%`, sub: `${t.secured} of ${t.beds} beds secured · ${t.awaitingPayment} unpaid` };
  });
  return (
    <Card>
      <CardHeader title="Occupancy by block" description="Secured beds as a share of all beds" />
      <div className="px-5 pb-5 pt-2">
        <BarList data={data} title="Secured beds as a share of beds, by block" max={100} valueHeader="Secured" />
      </div>
    </Card>
  );
}

/** ED-07: maintenance figures, by block and by technician. */
function MaintenanceSummary() {
  const { state, now } = useStore();
  const open = state.jobs.filter(isOpenJob);
  const overdue = open.filter((j) => isOverdue(j, now));
  const fixed = state.jobs.filter((j) => j.fixedAt);
  const avg = fixed.length ? fixed.reduce((a, j) => a + (j.fixedAt! - j.createdAt), 0) / fixed.length / 86_400_000 : 0;
  const byBlock = state.blocks.map((b) => {
    const n = open.filter((j) => j.roomId.startsWith(b.id)).length;
    return { label: b.name, value: n, display: String(n), sub: `${overdue.filter((j) => j.roomId.startsWith(b.id)).length} overdue` };
  });
  const techs = state.staff.filter((x) => x.role === "technician" && x.active);
  return (
    <Card>
      <CardHeader
        title="Maintenance"
        description={`${open.length} open · ${overdue.length} overdue · ${avg.toFixed(1)} days on average to fix`}
        actions={<Link href="/admin/maintenance" className="text-xs font-medium text-primary hover:underline">Job queue</Link>}
      />
      <div className="grid gap-6 px-5 pb-5 pt-3 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-medium text-text-secondary">Open jobs by block</p>
          <BarList data={byBlock} title="Open maintenance jobs by block" valueHeader="Open jobs" />
        </div>
        <div>
          <p className="mb-2 text-xs font-medium text-text-secondary">By technician</p>
          <ul className="divide-y divide-border text-sm">
            {techs.map((t) => {
              const mine = state.jobs.filter((j) => j.assigneeId === t.id);
              return (
                <li key={t.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="truncate">{t.name}</span>
                  <span className="shrink-0 text-xs text-text-secondary tabular"><span className="font-medium text-text">{mine.filter(isOpenJob).length}</span> open · {mine.filter((j) => j.fixedAt).length} fixed</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Card>
  );
}

function ResidenceSummary() {
  const { state, ix, now } = useStore();
  const allocated = state.students.filter((s) => ix.groupByStudent.get(s.id)?.roomId);
  const arriving = allocated.filter((s) => hasPaid(ix, s.id) && !s.checkIn).length;
  const inRes = allocated.filter((s) => s.checkIn && !s.checkOut);
  const recent = [...inRes].sort((a, b) => b.checkIn!.at - a.checkIn!.at).slice(0, 4);
  return (
    <Card>
      <CardHeader
        title="Check-in"
        description={`${inRes.length} in residence · ${arriving} paid students still to arrive`}
        actions={<Link href="/admin/checkin" className="text-xs font-medium text-primary hover:underline">Check-in desk</Link>}
      />
      <div className="px-5 pb-5 pt-3">
        <div className="mb-1 flex justify-between text-xs text-text-secondary"><span>Arrived</span><span className="tabular">{inRes.length} of {inRes.length + arriving}</span></div>
        <div className="h-1.5 overflow-hidden rounded-full bg-grid" aria-hidden>
          <div className="h-full rounded-full bg-chart" style={{ width: `${inRes.length + arriving ? (inRes.length / (inRes.length + arriving)) * 100 : 0}%` }} />
        </div>
        <ul className="mt-4 divide-y divide-border text-sm">
          {recent.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-2 py-2">
              <span className="truncate">{s.name} <span className="text-text-secondary">· {ix.groupByStudent.get(s.id)?.roomId}</span></span>
              <span className="shrink-0 text-xs text-text-secondary">{timeAgo(s.checkIn!.at, now)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function UnpaidList({ scoped }: { scoped: HallState }) {
  const { state, ix, now } = useStore();
  const rows = scoped.groups
    .filter((g) => g.roomId)
    .flatMap((g) => acceptedMembers(g).map((m) => ({ g, s: ix.studentById.get(m.studentId)! })))
    .filter(({ s }) => !hasPaid(ix, s.id));
  return (
    <Card>
      <CardHeader
        title="Paired but not paid"
        description={`${rows.length} students · deadline in ${fmtDuration(state.settings.paymentDeadline - now)}`}
        actions={<Link href="/admin/allocations?view=unpaid" className="text-xs font-medium text-primary hover:underline">View all</Link>}
      />
      <div className="overflow-x-auto pb-2 pt-3">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-text-secondary">
              <th className="py-2 pl-5 pr-3 font-medium">Student</th>
              <th className="px-3 py-2 font-medium">Room</th>
              <th className="py-2 pl-3 pr-5 text-right font-medium">Owes</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 6).map(({ g, s }) => (
              <tr key={s.id} className="border-b border-border/70 last:border-0">
                <td className="py-2.5 pl-5 pr-3">
                  <p className="font-medium">{s.name}</p>
                  <p className="text-xs text-text-secondary">{s.id} · {s.phone}</p>
                </td>
                <td className="px-3 py-2.5">{g.roomId} <span className="text-xs text-text-secondary">· {g.code}</span></td>
                <td className="py-2.5 pl-3 pr-5 text-right font-medium tabular">{ghs(state.settings.fees[g.type])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ActivityFeed() {
  const { state, ix, now } = useStore();
  const items = useMemo(() => {
    const out: { at: number; icon: LucideIcon; text: string; tone: string }[] = [];
    for (const p of state.payments.slice(0, 20)) {
      if (p.status !== "success") continue;
      out.push({ at: p.createdAt, icon: Wallet, tone: "text-success", text: `${ix.studentById.get(p.studentId)?.name} paid ${ghs(p.amount)} by ${CHANNEL_LABEL[p.channel]}` });
    }
    for (const g of state.groups) {
      if (g.confirmedAt) out.push({ at: g.confirmedAt, icon: Users, tone: "text-info", text: `${g.code} confirmed room ${g.roomId}` });
    }
    for (const st of state.students) {
      if (st.checkIn) out.push({ at: st.checkIn.at, icon: LogIn, tone: "text-success", text: `${st.name} checked in to ${ix.groupByStudent.get(st.id)?.roomId}` });
    }
    for (const a of state.audit.slice(0, 15)) {
      out.push({ at: a.at, icon: Shuffle, tone: "text-text-secondary", text: `${a.actor}: ${a.action.toLowerCase()} · ${a.target}` });
    }
    return out.sort((a, b) => b.at - a.at).slice(0, 8);
  }, [state, ix]);
  return (
    <Card>
      <CardHeader title="Recent activity" description="Payments, room confirmations, check-ins and staff actions" actions={<Link href="/admin/audit" className="text-xs font-medium text-primary hover:underline">Audit log</Link>} />
      <ul className="p-3">
        {items.map((i, n) => (
          <li key={n} className="flex items-start gap-3 rounded-lg px-2 py-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-md bg-background"><i.icon className={cx("size-4", i.tone)} aria-hidden /></span>
            <span className="flex-1 pt-1 text-sm">{i.text}</span>
            <span className="shrink-0 pt-1 text-xs text-text-muted">{timeAgo(i.at, now)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
