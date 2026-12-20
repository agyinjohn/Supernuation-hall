"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BedDouble,
  CalendarClock,
  CheckCircle2,
  Clock,
  DoorOpen,
  Gauge,
  Radio,
  ShieldCheck,
  Shuffle,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useAlerts } from "@/components/admin/alerts";
import { BarList, ColumnChart } from "@/components/admin/charts";
import { Kpi } from "@/components/admin/kpi";
import { RoomDrawer } from "@/components/admin/room-drawer";
import { RoomLegend, RoomMap } from "@/components/admin/room-map";
import { Button, Card, CardHeader, PageHeader, Select, cx } from "@/components/ui/primitives";
import { acceptedMembers, hasPaid, isFull, roomStatus, totals, windowState } from "@/lib/derive";
import { CHANNEL_LABEL, fmtDate, fmtDateTime, fmtDuration, fmtNum, fmtTime, ghs, pct, splitDuration, timeAgo } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { HallState, PaymentChannel, RoomStatus } from "@/lib/types";

const DAY = 86_400_000;

export default function Dashboard() {
  const { state, ix, now, staff } = useStore();
  const [block, setBlock] = useState("all");
  const [roomId, setRoomId] = useState<string | null>(null);
  const alerts = useAlerts();

  // Filter the whole dashboard by block (ED-10).
  const scoped: HallState = useMemo(() => {
    if (block === "all") return state;
    const rooms = state.rooms.filter((r) => r.blockId === block);
    const ids = new Set(rooms.map((r) => r.id));
    const groups = state.groups.filter((g) => (g.roomId && ids.has(g.roomId)) || (g.hold && ids.has(g.hold.roomId)));
    const studentIds = new Set(groups.flatMap((g) => g.members.map((m) => m.studentId)));
    return { ...state, rooms, groups, payments: state.payments.filter((p) => studentIds.has(p.studentId)) };
  }, [state, block]);

  const t = useMemo(() => totals(scoped, ix), [scoped, ix]);
  const counts = useMemo(() => {
    const c: Partial<Record<RoomStatus, number>> = {};
    for (const r of scoped.rooms) {
      const s = roomStatus(ix, r);
      c[s] = (c[s] ?? 0) + 1;
    }
    return c;
  }, [scoped, ix]);

  const canFinance = staff && can(staff.permissions, "payments");

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={
          <span className="inline-flex items-center gap-1.5">
            <Radio className="size-3.5 text-success" aria-hidden /> Live · updated {fmtTime(now)}
          </span>
        }
        actions={
          <>
            <Select aria-label="Academic year" className="w-36" value={state.settings.academicYear} onChange={() => {}}>
              <option>{state.settings.academicYear}</option>
            </Select>
            <Select aria-label="Block" className="w-36" value={block} onChange={(e) => setBlock(e.target.value)}>
              <option value="all">All blocks</option>
              {state.blocks.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </Select>
          </>
        }
      />

      {/* ED-01 headline numbers */}
      <section aria-label="Headline numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Total beds" value={fmtNum(t.beds)} context={`${fmtNum(scoped.rooms.length)} rooms`} icon={BedDouble} href="/admin/rooms" />
        <Kpi label="Secured (paid)" value={fmtNum(t.secured)} context={pct(t.secured, t.beds)} icon={ShieldCheck} tone="success" href="/admin/allocations?view=secured" />
        <Kpi label="Grouped, not paid" value={fmtNum(t.awaitingPayment)} context={pct(t.awaitingPayment, t.beds)} icon={Clock} tone="warning" href="/admin/allocations?view=unpaid" />
        <Kpi label="Free beds" value={fmtNum(t.free + t.held)} context={`${pct(t.free + t.held, t.beds)} · ${t.held} on hold`} icon={DoorOpen} tone="info" href="/admin/rooms?status=available" />
        <Kpi label="Occupancy rate" value={pct(t.secured, t.beds)} context={`${fmtNum(t.reserved + t.maintenance)} beds reserved or in repair`} icon={Gauge} tone="neutral" />
      </section>

      {canFinance && (
        <section aria-label="Fees" className="mt-3 grid gap-3 sm:grid-cols-3">
          <FinanceStat label="Fees expected" value={ghs(t.expected)} note="Beds with a confirmed room" />
          <FinanceStat label="Collected" value={ghs(t.collected)} note={pct(t.collected, t.expected) + " of expected"} />
          <FinanceStat label="Outstanding" value={ghs(t.outstanding)} note={`Deadline ${fmtDateTime(state.settings.paymentDeadline)}`} warn />
        </section>
      )}

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader title="Room map" description="Every room by block and floor. Select a room to see occupants and payments." actions={<Link href="/admin/rooms" className="text-xs font-medium text-primary hover:underline">All rooms</Link>} />
          <div className="px-5 pt-3">
            <RoomLegend counts={counts} />
          </div>
          <div className="p-5">
            <RoomMap rooms={scoped.rooms} onSelect={setRoomId} />
          </div>
        </Card>

        <div className="flex flex-col gap-5">
          <WindowTracker />
          <Card>
            <CardHeader title="Alerts" description={alerts.length ? `${alerts.length} need attention` : "Nothing needs attention"} />
            <ul className="space-y-1 p-3">
              {alerts.map((a) => (
                <li key={a.id}>
                  <Link href={a.href} className="flex gap-2.5 rounded-lg px-2 py-2 text-sm hover:bg-neutral-soft">
                    <a.icon className={cx("mt-0.5 size-4 shrink-0", a.tone === "danger" ? "text-danger" : "text-warning")} aria-hidden />
                    {a.text}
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

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {canFinance && <Collections scoped={scoped} />}
        {canFinance && <Channels scoped={scoped} />}
        <OccupancyByBlock />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {canFinance && <UnpaidList scoped={scoped} />}
        <ActivityFeed />
      </div>

      <RoomDrawer roomId={roomId} onClose={() => setRoomId(null)} />
    </>
  );
}

function FinanceStat({ label, value, note, warn }: { label: string; value: string; note: string; warn?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3">
      <Wallet className={cx("size-5", warn ? "text-warning" : "text-primary")} aria-hidden />
      <div>
        <p className="text-xs text-text-secondary">{label}</p>
        <p className="text-lg font-semibold tabular">{value}</p>
        <p className="text-[11px] text-text-secondary">{note}</p>
      </div>
    </div>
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
      <div className="overflow-x-auto px-2 pb-3 pt-2">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-text-secondary">
              <th className="px-3 py-2 font-medium">Student</th>
              <th className="px-3 py-2 font-medium">Room</th>
              <th className="px-3 py-2 text-right font-medium">Owes</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 6).map(({ g, s }) => (
              <tr key={s.id} className="border-t border-border">
                <td className="px-3 py-2">
                  <p className="font-medium">{s.name}</p>
                  <p className="text-xs text-text-secondary">{s.id} · {s.phone}</p>
                </td>
                <td className="px-3 py-2">{g.roomId} <span className="text-xs text-text-secondary">· {g.code}</span></td>
                <td className="px-3 py-2 text-right tabular">{ghs(state.settings.fees[g.type])}</td>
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
    for (const a of state.audit.slice(0, 15)) {
      out.push({ at: a.at, icon: Shuffle, tone: "text-text-secondary", text: `${a.actor}: ${a.action.toLowerCase()} · ${a.target}` });
    }
    return out.sort((a, b) => b.at - a.at).slice(0, 8);
  }, [state, ix]);
  return (
    <Card>
      <CardHeader title="Recent activity" description="Payments, room confirmations and staff actions" actions={<Link href="/admin/audit" className="text-xs font-medium text-primary hover:underline">Audit log</Link>} />
      <ul className="p-3">
        {items.map((i, n) => (
          <li key={n} className="flex items-start gap-2.5 rounded-lg px-2 py-2">
            <i.icon className={cx("mt-0.5 size-4 shrink-0", i.tone)} aria-hidden />
            <span className="flex-1 text-sm">{i.text}</span>
            <span className="shrink-0 text-xs text-text-muted">{timeAgo(i.at, now)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
