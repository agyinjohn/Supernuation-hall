"use client";

import { useMemo, useState } from "react";
import { CalendarClock, DoorOpen, LogIn, LogOut, UserPlus, Users } from "lucide-react";
import { Kpi } from "@/components/admin/kpi";
import { StatusBadge, VISITOR_STATUS } from "@/components/extras";
import { Dialog, useRun } from "@/components/ui/overlays";
import { Button, Card, Checkbox, Field, Input, PageHeader, SearchInput, Select, UnderlineTabs } from "@/components/ui/primitives";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { fmtDateTime, fmtStay, fmtTime, timeAgo } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { Visitor } from "@/lib/types";

type Tab = "in" | "expected" | "log";

/** Start of today in Ghana time (GMT, no daylight saving). */
const dayStart = (t: number) => t - (t % 86_400_000);

export default function VisitorsPage() {
  const { state, ix, staff, actions, now } = useStore();
  const run = useRun();
  const [tab, setTab] = useState<Tab>("in");
  const [q, setQ] = useState("");
  const [range, setRange] = useState("7");
  const [walkIn, setWalkIn] = useState(false);
  const [signingIn, setSigningIn] = useState<Visitor | null>(null);
  const canDesk = !!staff && can(staff.permissions, "visitors", "edit");
  const canCreate = !!staff && can(staff.permissions, "visitors", "create");

  const today = dayStart(now);
  const DAY = 86_400_000;
  const inHall = state.visitors.filter((v) => v.status === "in");
  const expected = state.visitors.filter((v) => v.status === "expected");
  const expectedSoon = expected.filter((v) => v.expectedAt < now + DAY);
  const recent = state.visitors.filter((v) => v.inAt && v.inAt >= now - DAY);
  const walkIns = recent.filter((v) => v.registeredBy !== "student").length;

  const host = (v: Visitor) => ix.studentById.get(v.hostId);
  const roomOf = (v: Visitor) => ix.groupByStudent.get(v.hostId)?.roomId ?? "";

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const from = range === "all" ? 0 : dayStart(now) - (Number(range) - 1) * 86_400_000;
    return state.visitors
      .filter((v) => (tab === "in" ? v.status === "in" : tab === "expected" ? v.status === "expected" : v.status !== "expected" && (v.inAt ?? v.expectedAt) >= from))
      .filter((v) => {
        const h = ix.studentById.get(v.hostId);
        return !term || `${v.code} ${v.name} ${v.phone} ${h?.name} ${v.hostId} ${ix.groupByStudent.get(v.hostId)?.roomId ?? ""}`.toLowerCase().includes(term);
      })
      .sort((a, b) => (tab === "expected" ? a.expectedAt - b.expectedAt : (b.inAt ?? b.expectedAt) - (a.inAt ?? a.expectedAt)));
  }, [state.visitors, tab, q, range, now, ix]);

  const visitorCol: Column<Visitor> = {
    key: "visitor",
    header: "Visitor",
    cell: (v) => (
      <span>
        <span className="block font-medium">{v.name}</span>
        <span className="text-xs text-text-secondary tabular">{v.code} · {v.phone}</span>
      </span>
    ),
    csv: (v) => `${v.name} (${v.code}, ${v.phone})`,
  };
  const hostCol: Column<Visitor> = {
    key: "host",
    header: "Visiting",
    cell: (v) => (
      <span>
        <span className="block">{host(v)?.name}</span>
        <span className="text-xs text-text-secondary">Room {roomOf(v)} · {v.purpose}</span>
      </span>
    ),
    csv: (v) => `${host(v)?.name} (${roomOf(v)})`,
  };
  const action = (label: string, icon: React.ReactNode, onClick: () => void) =>
    canDesk && <Button size="sm" variant="secondary" icon={icon} onClick={(e) => { e.stopPropagation(); onClick(); }}>{label}</Button>;

  const columns: Column<Visitor>[] =
    tab === "in"
      ? [
          visitorCol,
          hostCol,
          { key: "since", header: "Signed in", cell: (v) => <span className="whitespace-nowrap">{fmtTime(v.inAt!)} <span className="text-xs text-text-secondary">· {fmtStay(now - v.inAt!)} ago</span></span>, csv: (v) => fmtDateTime(v.inAt!) },
          { key: "act", header: "", cell: (v) => action("Sign out", <LogOut className="size-4" aria-hidden />, () => run(actions.signOutVisitor(v.id))), className: "text-right" },
        ]
      : tab === "expected"
        ? [
            visitorCol,
            hostCol,
            { key: "when", header: "Expected", cell: (v) => <span className="whitespace-nowrap">{v.expectedAt >= today && v.expectedAt < today + DAY ? `Today, ${fmtTime(v.expectedAt)}` : fmtDateTime(v.expectedAt)}</span>, csv: (v) => fmtDateTime(v.expectedAt) },
            { key: "act", header: "", cell: (v) => action("Sign in", <LogIn className="size-4" aria-hidden />, () => setSigningIn(v)), className: "text-right" },
          ]
        : [
            visitorCol,
            hostCol,
            { key: "in", header: "In", cell: (v) => (v.inAt ? <span className="whitespace-nowrap">{fmtDateTime(v.inAt)}</span> : <span className="text-text-muted">Didn&apos;t come</span>), csv: (v) => (v.inAt ? fmtDateTime(v.inAt) : "") },
            { key: "out", header: "Out", cell: (v) => (v.outAt ? <span className="whitespace-nowrap">{fmtTime(v.outAt)}</span> : ""), csv: (v) => (v.outAt ? fmtDateTime(v.outAt) : "") },
            { key: "by", header: "Registered by", cell: (v) => (v.registeredBy === "student" ? "Student" : v.registeredBy), csv: (v) => v.registeredBy },
            { key: "status", header: "Status", cell: (v) => <StatusBadge meta={VISITOR_STATUS[v.status]} />, csv: (v) => VISITOR_STATUS[v.status].label },
          ];

  return (
    <>
      <PageHeader
        title="Visitors"
        description="The porters' desk record of who is in the hall. Students register visitors in advance; walk-ins are signed in here."
        actions={canCreate && <Button icon={<UserPlus className="size-4" aria-hidden />} onClick={() => setWalkIn(true)}>Sign in a walk-in</Button>}
      />

      <section aria-label="Visitor figures" className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="In the hall now" value={String(inHall.length)} context={inHall.length ? `Longest stay so far ${fmtStay(now - Math.min(...inHall.map((v) => v.inAt!)))}` : "Nobody signed in"} icon={DoorOpen} tone="success" />
        <Kpi label="Expected in the next 24 hours" value={String(expectedSoon.length)} context={`${expected.length - expectedSoon.length} more registered for later`} icon={CalendarClock} tone="info" />
        <Kpi label="Visits in the last 24 hours" value={String(recent.length)} context={`${walkIns} walk-in${walkIns === 1 ? "" : "s"}`} icon={Users} tone="primary" />
        <Kpi label="Last sign-in" value={recent.length ? timeAgo(Math.max(...recent.map((v) => v.inAt!)), now) : "None today"} context="At the porters' desk" icon={LogIn} tone="neutral" />
      </section>

      <div className="mb-4">
        <UnderlineTabs
          label="Visitor views"
          value={tab}
          onChange={setTab}
          options={[
            { value: "in", label: `In the hall · ${inHall.length}` },
            { value: "expected", label: `Expected · ${expected.length}` },
            { value: "log", label: "Visitor log" },
          ]}
        />
      </div>

      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Pass code, visitor, student or room" label="Search visitors" className="w-full sm:w-72" />
          {tab === "log" && (
            <Select aria-label="Period" className="w-auto" value={range} onChange={(e) => setRange(e.target.value)}>
              <option value="1">Today</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="all">All time</option>
            </Select>
          )}
          <div className="ml-auto"><ExportButton rows={rows} columns={columns.filter((c) => c.key !== "act")} filename={`visitors-${tab}`} /></div>
        </Toolbar>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(v) => v.id}
          label="Visitors"
          empty={tab === "in" ? "No visitors are signed in." : tab === "expected" ? "No visitors are expected." : "No visits in this period."}
        />
      </Card>

      <SignInDialog visitor={signingIn} onClose={() => setSigningIn(null)} />
      <WalkInDialog open={walkIn} onClose={() => setWalkIn(false)} />
    </>
  );
}

function SignInDialog({ visitor, onClose }: { visitor: Visitor | null; onClose: () => void }) {
  const { ix, actions } = useStore();
  const run = useRun();
  const [checked, setChecked] = useState(false);
  const close = () => { setChecked(false); onClose(); };
  const host = visitor ? ix.studentById.get(visitor.hostId) : undefined;
  return (
    <Dialog
      open={!!visitor}
      onClose={close}
      size="sm"
      title={`Sign in ${visitor?.name ?? ""}`}
      description={visitor && `Pass ${visitor.code} · visiting ${host?.name}, room ${ix.groupByStudent.get(visitor.hostId)?.roomId}`}
      footer={
        <>
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button disabled={!checked} onClick={() => visitor && run(actions.signInVisitor(visitor.id, checked)) && close()}>Sign in</Button>
        </>
      }
    >
      <Checkbox label="I checked the visitor's ID and the name matches" checked={checked} onChange={setChecked} />
    </Dialog>
  );
}

function WalkInDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { ix, actions } = useStore();
  const run = useRun();
  const [hostId, setHostId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [purpose, setPurpose] = useState("");
  const [checked, setChecked] = useState(false);
  const host = ix.studentById.get(hostId.trim());
  const room = host ? ix.groupByStudent.get(host.id)?.roomId : undefined;
  const close = () => { setHostId(""); setName(""); setPhone(""); setPurpose(""); setChecked(false); onClose(); };
  return (
    <Dialog
      open={open}
      onClose={close}
      title="Sign in a walk-in visitor"
      description="For visitors the student didn't register in advance."
      footer={
        <>
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button onClick={() => run(actions.walkInVisitor({ hostId, name, phone, purpose, idChecked: checked })) && close()}>Sign in</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Student they're visiting" hint={host ? (room ? `${host.name} · Room ${room}` : `${host.name} has no room in the hall`) : "Enter the student ID"}>
          {(id) => <Input id={id} inputMode="numeric" value={hostId} onChange={(e) => setHostId(e.target.value)} placeholder="e.g. 10900006" />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Visitor's full name">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
          <Field label="Phone">{(id) => <Input id={id} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0241234567" />}</Field>
        </div>
        <Field label="Purpose">{(id) => <Input id={id} value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Family visit" />}</Field>
        <Checkbox label="I checked the visitor's ID" checked={checked} onChange={setChecked} />
      </div>
    </Dialog>
  );
}
