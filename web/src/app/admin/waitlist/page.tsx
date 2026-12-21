"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, BedDouble, ListOrdered, Shuffle, Sparkles, UsersRound } from "lucide-react";
import { Kpi } from "@/components/admin/kpi";
import { StudentDrawer } from "@/components/admin/student-drawer";
import { StatusBadge, WAITLIST_STATUS } from "@/components/extras";
import { Dialog, useRun } from "@/components/ui/overlays";
import { Button, Card, PageHeader, SearchInput, Select, UnderlineTabs, cx } from "@/components/ui/primitives";
import { Badge, PaymentStatusBadge } from "@/components/ui/status";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { PROFILE_LABEL, freeBeds, typesLabel, hasPaid, planLeftovers, windowState } from "@/lib/derive";
import { fmtDateTime, timeAgo } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { WaitlistEntry } from "@/lib/types";

type Tab = "waiting" | "allocated" | "withdrawn";

export default function WaitlistPage() {
  const { state, ix, staff, now } = useStore();
  const [tab, setTab] = useState<Tab>("waiting");
  const [q, setQ] = useState("");
  const [gender, setGender] = useState("all");
  const [studentId, setStudentId] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const canRun = !!staff && can(staff.permissions, "waitlist", "approve");

  const plan = useMemo(() => planLeftovers(state, ix), [state, ix]);
  const likely = useMemo(() => new Map(plan.placements.map((p) => [p.entryId, p])), [plan]);
  const waiting = state.waitlist.filter((e) => e.status === "waiting");
  const position = new Map([...waiting].sort((a, b) => a.joinedAt - b.joinedAt).map((e, i) => [e.id, i + 1]));
  const beds = { male: 0, female: 0 };
  for (const room of state.rooms) if (room.gender !== "mixed") beds[room.gender] += freeBeds(ix, room);
  const byGender = (g: string) => waiting.filter((e) => ix.studentById.get(e.studentId)?.gender === g).length;
  const profiled = waiting.filter((e) => e.mode === "profile").length;

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return state.waitlist
      .filter((e) => e.status === tab)
      .filter((e) => {
        const st = ix.studentById.get(e.studentId);
        if (!st) return false;
        if (gender !== "all" && st.gender !== gender) return false;
        return !term || `${st.name} ${st.id} ${e.roomId ?? ""}`.toLowerCase().includes(term);
      })
      .sort((a, b) => (tab === "allocated" ? (b.allocatedAt ?? 0) - (a.allocatedAt ?? 0) : a.joinedAt - b.joinedAt));
  }, [state.waitlist, tab, q, gender, ix]);

  const student = (e: WaitlistEntry) => ix.studentById.get(e.studentId)!;
  const matching = (e: WaitlistEntry) =>
    e.mode === "random" || !e.profile ? "Random" : [PROFILE_LABEL.study[e.profile.study], PROFILE_LABEL.sleep[e.profile.sleep], PROFILE_LABEL.noise[e.profile.noise]].join(" · ");

  const columns: Column<WaitlistEntry>[] = [
    ...(tab === "waiting" ? [{ key: "pos", header: "#", cell: (e: WaitlistEntry) => <span className="tabular text-text-secondary">{position.get(e.id)}</span>, csv: (e: WaitlistEntry) => position.get(e.id) ?? "" }] : []),
    {
      key: "student",
      header: "Student",
      cell: (e) => (
        <span>
          <span className="block font-medium">{student(e).name}</span>
          <span className="text-xs text-text-secondary tabular">{e.studentId} · {student(e).gender === "male" ? "Male" : "Female"} · Level {student(e).level}</span>
        </span>
      ),
      csv: (e) => `${student(e).name} (${e.studentId})`,
    },
    { key: "types", header: "Will take", cell: (e) => <span className="whitespace-nowrap">{typesLabel(e.roomTypes)}</span>, csv: (e) => typesLabel(e.roomTypes) },
    {
      key: "match",
      header: "Matching",
      cell: (e) => (e.mode === "random" ? <span className="text-text-secondary">Random</span> : <span className="block max-w-[260px] text-xs leading-snug">{matching(e)}</span>),
      csv: matching,
    },
    ...(tab === "waiting"
      ? [
          { key: "joined", header: "Joined", cell: (e: WaitlistEntry) => <span className="whitespace-nowrap">{timeAgo(e.joinedAt, now)}</span>, csv: (e: WaitlistEntry) => fmtDateTime(e.joinedAt) },
          {
            key: "likely",
            header: "If run now",
            cell: (e: WaitlistEntry) => {
              const p = likely.get(e.id);
              return p ? <span className="font-medium">{p.roomId}</span> : <span className="text-xs text-warning">No bed yet</span>;
            },
            csv: (e: WaitlistEntry) => likely.get(e.id)?.roomId ?? "",
          },
        ]
      : tab === "allocated"
        ? [
            { key: "room", header: "Room", cell: (e: WaitlistEntry) => <span className="font-medium">{e.roomId}</span>, csv: (e: WaitlistEntry) => e.roomId ?? "" },
            { key: "at", header: "Placed", cell: (e: WaitlistEntry) => <span className="whitespace-nowrap">{e.allocatedAt ? timeAgo(e.allocatedAt, now) : ""}</span>, csv: (e: WaitlistEntry) => (e.allocatedAt ? fmtDateTime(e.allocatedAt) : "") },
            { key: "paid", header: "Payment", cell: (e: WaitlistEntry) => (hasPaid(ix, e.studentId) ? <PaymentStatusBadge status="success" /> : <Badge tone="warning">Not paid</Badge>), csv: (e: WaitlistEntry) => (hasPaid(ix, e.studentId) ? "Paid" : "Not paid") },
          ]
        : [{ key: "status", header: "Status", cell: (e: WaitlistEntry) => <StatusBadge meta={WAITLIST_STATUS[e.status]} />, csv: (e: WaitlistEntry) => WAITLIST_STATUS[e.status].label }]),
  ];

  const count = (s: Tab) => state.waitlist.filter((e) => e.status === s).length;

  return (
    <>
      <PageHeader
        title="Waitlist"
        description="Students without a full group. When the pairing window closes, leftover beds go to them, first come, first served."
        actions={canRun && <Button icon={<Shuffle className="size-4" aria-hidden />} onClick={() => setRunning(true)}>Allocate leftover beds</Button>}
      />

      <section aria-label="Waitlist figures" className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="Waiting" value={String(waiting.length)} context={`${byGender("male")} men · ${byGender("female")} women`} icon={ListOrdered} tone="warning" />
        <Kpi label="Free beds" value={String(beds.male + beds.female)} context={`${beds.male} for men · ${beds.female} for women`} icon={BedDouble} tone="success" />
        <Kpi label="Would be placed now" value={`${plan.placements.length} of ${waiting.length}`} context={plan.unplaced.length ? `${plan.unplaced.length} have no matching bed` : "Everyone has a bed"} icon={Sparkles} tone="primary" meter={waiting.length ? plan.placements.length / waiting.length : 0} />
        <Kpi label="Asked to be matched" value={String(profiled)} context={`${waiting.length - profiled} happy with random roommates`} icon={UsersRound} tone="info" />
      </section>

      <div className="mb-4">
        <UnderlineTabs
          label="Waitlist views"
          value={tab}
          onChange={setTab}
          options={[
            { value: "waiting", label: `Waiting · ${count("waiting")}` },
            { value: "allocated", label: `Placed · ${count("allocated")}` },
            { value: "withdrawn", label: `Left the list · ${count("withdrawn")}` },
          ]}
        />
      </div>

      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Name, student ID or room" label="Search the waitlist" className="w-full sm:w-64" />
          <Select aria-label="Gender" className="w-auto" value={gender} onChange={(e) => setGender(e.target.value)}>
            <option value="all">All students</option>
            <option value="male">Men</option>
            <option value="female">Women</option>
          </Select>
          <div className="ml-auto"><ExportButton rows={rows} columns={columns} filename={`waitlist-${tab}`} /></div>
        </Toolbar>
        <DataTable rows={rows} columns={columns} rowKey={(e) => e.id} label="Waitlist" onRowClick={(e) => setStudentId(e.studentId)} empty={tab === "waiting" ? "Nobody is waiting." : "Nothing here yet."} />
      </Card>

      <RunDialog open={running} onClose={() => setRunning(false)} />
      <StudentDrawer studentId={studentId} onClose={() => setStudentId(null)} />
    </>
  );
}

function RunDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, ix, actions, now } = useStore();
  const run = useRun();
  const plan = useMemo(() => planLeftovers(state, ix), [state, ix]);
  const ws = windowState(state, now);
  const joins = plan.placements.filter((p) => p.joinsGroup).length;
  const name = (id: string) => ix.studentById.get(id)?.name ?? id;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title="Allocate leftover beds"
      description="Each student gets the room type they ranked highest that still has a bed. Part-filled rooms are filled first, and students who asked to be matched go with the closest profile."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button disabled={!plan.placements.length} onClick={() => run(actions.runLeftovers()) && onClose()}>
            Place {plan.placements.length} student{plan.placements.length === 1 ? "" : "s"}
          </Button>
        </>
      }
    >
      {ws !== "closed" && (
        <p className="mb-4 flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2.5 text-sm text-warning">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>The pairing window is still open, so groups are still forming. This runs on its own when the window closes; run it now only if you need to.</span>
        </p>
      )}
      <dl className="mb-4 grid grid-cols-3 gap-2 text-center">
        {[
          ["Placed", plan.placements.length],
          ["Join a room with others", joins],
          ["Not placed", plan.unplaced.length],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-background py-2.5">
            <dt className="text-xs text-text-secondary">{k}</dt>
            <dd className="text-lg font-semibold tabular">{v}</dd>
          </div>
        ))}
      </dl>
      <h3 className="mb-2 text-sm font-semibold">Placements</h3>
      <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-lg border border-border text-sm">
        {plan.placements.map((p) => (
          <li key={p.entryId} className="flex items-center justify-between gap-3 px-3 py-2">
            <span className="min-w-0 truncate">{name(p.studentId)}</span>
            <span className="flex shrink-0 items-center gap-2 text-xs text-text-secondary">
              {p.match > 0 && <span>{p.match} of 3 match</span>}
              <span>{p.joinsGroup ? "Joins" : "New room"}</span>
              <span className="w-12 text-right font-medium text-text">{p.roomId}</span>
            </span>
          </li>
        ))}
        {plan.placements.length === 0 && <li className="px-3 py-3 text-text-secondary">No one can be placed right now.</li>}
      </ul>
      {plan.unplaced.length > 0 && (
        <>
          <h3 className="mb-2 mt-4 text-sm font-semibold">Not placed</h3>
          <ul className="divide-y divide-border rounded-lg border border-border text-sm">
            {plan.unplaced.map((u) => (
              <li key={u.entryId} className="flex items-center justify-between gap-3 px-3 py-2">
                <span>{name(u.studentId)}</span>
                <span className={cx("text-xs text-text-secondary")}>{u.reason}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-4 text-xs text-text-secondary">Placed students get an SMS and must pay by the payment deadline to secure their bed.</p>
    </Dialog>
  );
}
