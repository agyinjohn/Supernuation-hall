"use client";

import { useMemo, useState } from "react";
import { CalendarRange, CheckCircle2, Clock, Pencil, UserCheck, XCircle } from "lucide-react";
import { Kpi } from "@/components/admin/kpi";
import { RENEWAL_STATUS, StatusBadge } from "@/components/extras";
import { Dialog, Drawer, useRun } from "@/components/ui/overlays";
import { Button, Card, CardHeader, Checkbox, Field, Input, PageHeader, SearchInput, Select, Textarea, UnderlineTabs, cx } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/status";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { renewalChecks, renewalState } from "@/lib/derive";
import { fmtDate, fmtDateTime, fromLocalInput, roomTypeLabel, timeAgo, toLocalInput } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { Level, RenewalRequest } from "@/lib/types";

type Tab = RenewalRequest["status"] | "all";
const LEVELS: Level[] = [100, 200, 300, 400];

export default function RenewalsPage() {
  const { state, ix, staff, actions, now } = useStore();
  const run = useRun();
  const [tab, setTab] = useState<Tab>("pending");
  const [q, setQ] = useState("");
  const [block, setBlock] = useState("all");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [declining, setDeclining] = useState(false);
  const canApprove = !!staff && can(staff.permissions, "renewals", "approve");
  const canEdit = !!staff && can(staff.permissions, "renewals", "edit");
  const r = state.settings.renewal;
  const rs = renewalState(state, now);

  const checksFor = useMemo(() => {
    const m = new Map<string, ReturnType<typeof renewalChecks>>();
    for (const x of state.renewals) m.set(x.studentId, renewalChecks(state, ix, x.studentId));
    return m;
  }, [state, ix]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return state.renewals
      .filter((x) => tab === "all" || x.status === tab)
      .filter((x) => block === "all" || x.roomId.startsWith(block))
      .filter((x) => {
        const st = ix.studentById.get(x.studentId);
        return !term || `${st?.name} ${x.studentId} ${x.roomId}`.toLowerCase().includes(term);
      })
      .sort((a, b) => a.createdAt - b.createdAt);
  }, [state.renewals, tab, block, q, ix]);

  const count = (s: RenewalRequest["status"]) => state.renewals.filter((x) => x.status === s).length;
  const asked = new Set(state.renewals.filter((x) => x.status !== "withdrawn").map((x) => x.studentId));
  const eligibleNotAsked = state.students.filter((s) => !asked.has(s.id) && ix.groupByStudent.get(s.id)?.roomId && renewalChecks(state, ix, s.id).every((c) => c.ok)).length;
  const pendingRows = rows.filter((x) => x.status === "pending");
  const passing = pendingRows.filter((x) => checksFor.get(x.studentId)?.every((c) => c.ok));
  const pickedIds = [...picked].filter((id) => pendingRows.some((x) => x.id === id));
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allPicked = pendingRows.length > 0 && pendingRows.every((x) => picked.has(x.id));

  const columns: Column<RenewalRequest>[] = [
    ...(canApprove && tab === "pending"
      ? [{
          key: "pick",
          header: <input type="checkbox" aria-label="Select all pending" className="size-4 accent-primary" checked={allPicked} onChange={() => setPicked(allPicked ? new Set() : new Set(pendingRows.map((x) => x.id)))} />,
          cell: (x: RenewalRequest) => <input type="checkbox" aria-label={`Select ${ix.studentById.get(x.studentId)?.name}`} className="size-4 accent-primary" checked={picked.has(x.id)} onClick={(e) => e.stopPropagation()} onChange={() => toggle(x.id)} />,
          className: "w-10",
        }]
      : []),
    {
      key: "student",
      header: "Student",
      cell: (x) => {
        const st = ix.studentById.get(x.studentId)!;
        return (
          <span>
            <span className="block font-medium">{st.name}</span>
            <span className="text-xs text-text-secondary tabular">{st.id} · Level {st.level}</span>
          </span>
        );
      },
      csv: (x) => `${ix.studentById.get(x.studentId)?.name} (${x.studentId})`,
    },
    { key: "room", header: "Room", cell: (x) => <span><span className="font-medium">{x.roomId}</span> <span className="text-xs text-text-secondary">{roomTypeLabel(ix.roomById.get(x.roomId)!.type)}</span></span>, csv: (x) => x.roomId },
    {
      key: "checks",
      header: "Checks",
      cell: (x) => {
        const c = checksFor.get(x.studentId) ?? [];
        const bad = c.find((y) => !y.ok);
        return bad ? <Badge tone="danger" icon={XCircle}>{bad.label}</Badge> : <Badge tone="success" icon={CheckCircle2}>All {c.length} pass</Badge>;
      },
      csv: (x) => (checksFor.get(x.studentId)?.find((y) => !y.ok)?.label ?? "All pass"),
    },
    { key: "status", header: "Status", cell: (x) => <StatusBadge meta={RENEWAL_STATUS[x.status]} />, csv: (x) => RENEWAL_STATUS[x.status].label },
    { key: "at", header: "Asked", cell: (x) => <span className="whitespace-nowrap">{timeAgo(x.createdAt, now)}</span>, csv: (x) => fmtDateTime(x.createdAt) },
  ];

  return (
    <>
      <PageHeader title="Renewals" description={`Continuing students ask to keep their bed for ${r.nextYear}. Approved beds are set aside before the pairing window opens.`} />

      <Card className="mb-6">
        <CardHeader
          title={`Renewal for ${r.nextYear}`}
          description={rs === "open" ? `Open until ${fmtDateTime(r.closesAt)} GMT` : rs === "scheduled" ? `Opens ${fmtDateTime(r.opensAt)} GMT` : `Closed ${fmtDateTime(r.closesAt)} GMT`}
          actions={
            <span className="flex items-center gap-2">
              <Badge tone={rs === "open" ? "success" : rs === "scheduled" ? "info" : "neutral"} icon={CalendarRange}>{rs === "open" ? "Open" : rs === "scheduled" ? "Scheduled" : "Closed"}</Badge>
              {canEdit && <Button size="sm" variant="secondary" icon={<Pencil className="size-3.5" aria-hidden />} onClick={() => setEditing(true)}>Edit</Button>}
            </span>
          }
        />
        <dl className="grid grid-cols-2 gap-4 px-5 pb-5 pt-3 text-sm sm:grid-cols-4">
          <div><dt className="text-xs text-text-secondary">Opens</dt><dd className="font-medium">{fmtDate(r.opensAt)}</dd></div>
          <div><dt className="text-xs text-text-secondary">Closes</dt><dd className="font-medium">{fmtDate(r.closesAt)}</dd></div>
          <div><dt className="text-xs text-text-secondary">Who can renew</dt><dd className="font-medium">{r.levels.length ? r.levels.map((l) => `Level ${l}`).join(", ") : "Every level"}</dd></div>
          <div><dt className="text-xs text-text-secondary">Students must</dt><dd className="font-medium">Have paid this year, with no damage or conduct notes</dd></div>
        </dl>
      </Card>

      <section aria-label="Renewal figures" className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="Pending" value={String(count("pending"))} context={`${passing.length} pass every check`} icon={Clock} tone="warning" />
        <Kpi label="Beds set aside" value={String(count("approved"))} context={`For ${r.nextYear}`} icon={CheckCircle2} tone="success" />
        <Kpi label="Declined" value={String(count("declined"))} context={`${count("withdrawn")} withdrawn by the student`} icon={XCircle} tone="neutral" />
        <Kpi label="Could renew, haven't asked" value={String(eligibleNotAsked)} context="Pass every check today" icon={UserCheck} tone="info" />
      </section>

      <div className="mb-4">
        <UnderlineTabs
          label="Renewal views"
          value={tab}
          onChange={(t) => { setTab(t); setPicked(new Set()); }}
          options={[
            { value: "pending", label: `Pending · ${count("pending")}` },
            { value: "approved", label: `Approved · ${count("approved")}` },
            { value: "declined", label: `Declined · ${count("declined")}` },
            { value: "all", label: "All" },
          ]}
        />
      </div>

      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Name, student ID or room" label="Search renewals" className="w-full sm:w-60" />
          <Select aria-label="Block" className="w-auto" value={block} onChange={(e) => setBlock(e.target.value)}>
            <option value="all">All blocks</option>
            {state.blocks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
          {canApprove && tab === "pending" && (
            <>
              <Button size="sm" variant="secondary" disabled={!passing.length} onClick={() => setPicked(new Set(passing.map((x) => x.id)))}>Select all that pass ({passing.length})</Button>
              {pickedIds.length > 0 && (
                <>
                  <Button size="sm" onClick={() => run(actions.decideRenewals(pickedIds, true, "")) && setPicked(new Set())}>Approve {pickedIds.length}</Button>
                  <Button size="sm" variant="secondary" onClick={() => setDeclining(true)}>Decline {pickedIds.length}</Button>
                </>
              )}
            </>
          )}
          <div className="ml-auto"><ExportButton rows={rows} columns={columns.filter((c) => c.key !== "pick")} filename={`renewals-${tab}`} /></div>
        </Toolbar>
        <DataTable rows={rows} columns={columns} rowKey={(x) => x.id} label="Renewal requests" onRowClick={(x) => setSelected(x.id)} empty="No renewal requests here." />
      </Card>

      <RenewalDrawer id={selected} onClose={() => setSelected(null)} />
      <SettingsDialog open={editing} onClose={() => setEditing(false)} />
      <DeclineDialog open={declining} ids={pickedIds} onClose={(done) => { setDeclining(false); if (done) setPicked(new Set()); }} />
    </>
  );
}

function DeclineDialog({ open, ids, onClose }: { open: boolean; ids: string[]; onClose: (done: boolean) => void }) {
  const { actions } = useStore();
  const run = useRun();
  const [note, setNote] = useState("");
  return (
    <Dialog
      open={open}
      onClose={() => onClose(false)}
      size="sm"
      title={`Decline ${ids.length} request${ids.length === 1 ? "" : "s"}`}
      description="Each student sees this reason. They can still take part in the normal pairing window."
      footer={
        <>
          <Button variant="secondary" onClick={() => onClose(false)}>Cancel</Button>
          <Button variant="danger" onClick={() => run(actions.decideRenewals(ids, false, note)) && (setNote(""), onClose(true))}>Decline</Button>
        </>
      }
    >
      <Field label="Reason">{(id) => <Textarea id={id} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
    </Dialog>
  );
}

function RenewalDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { state, ix, staff, actions } = useStore();
  const run = useRun();
  const [note, setNote] = useState("");
  const x = state.renewals.find((y) => y.id === id);
  if (!x) return <Drawer open={false} onClose={onClose} title="" />;
  const st = ix.studentById.get(x.studentId)!;
  const checks = renewalChecks(state, ix, x.studentId);
  const canApprove = !!staff && can(staff.permissions, "renewals", "approve") && x.status === "pending";
  const past = state.residents.filter((r) => r.studentId === x.studentId).sort((a, b) => b.academicYear.localeCompare(a.academicYear));
  const close = () => { setNote(""); onClose(); };
  const decide = (approve: boolean) => run(actions.decideRenewals([x.id], approve, note)) && close();

  return (
    <Drawer
      open={!!id}
      onClose={close}
      title={st.name}
      subtitle={`${st.id} · Level ${st.level} · ${st.programme}`}
      footer={
        canApprove && (
          <div className="flex w-full justify-end gap-2">
            <Button variant="secondary" onClick={() => decide(false)}>Decline</Button>
            <Button disabled={!checks.every((c) => c.ok)} onClick={() => decide(true)}>Approve renewal</Button>
          </div>
        )
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <StatusBadge meta={RENEWAL_STATUS[x.status]} />
          <span className="text-sm text-text-secondary">asked {fmtDateTime(x.createdAt)}</span>
        </div>
        <section className="rounded-xl border border-border p-4">
          <p className="text-xs text-text-secondary">Wants to keep</p>
          <p className="text-lg font-semibold">Room {x.roomId} <span className="text-sm font-normal text-text-secondary">· {roomTypeLabel(ix.roomById.get(x.roomId)!.type)}</span></p>
          <p className="text-xs text-text-secondary">for {state.settings.renewal.nextYear}</p>
        </section>
        <section>
          <h3 className="mb-2 text-sm font-semibold">Checks</h3>
          <ul className="space-y-1.5">
            {checks.map((c) => (
              <li key={c.label} className="flex items-start gap-2 text-sm">
                {c.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> : <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />}
                <span className={cx(!c.ok && "text-danger")}>
                  {c.label}
                  {c.detail && <span className="block text-xs text-text-secondary">{c.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="mb-2 text-sm font-semibold">Past stays</h3>
          {past.length ? (
            <ul className="space-y-1.5 text-sm">
              {past.map((p) => (
                <li key={p.id} className="flex justify-between"><span>{p.academicYear}</span><span className="text-text-secondary">Room {p.roomId}</span></li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text-secondary">First year in the hall.</p>
          )}
        </section>
        {x.decidedAt && (
          <p className="text-sm text-text-secondary">
            {x.status === "approved" ? "Approved" : "Declined"} by {x.decidedBy}, {fmtDateTime(x.decidedAt)}{x.note ? `: ${x.note}` : ""}
          </p>
        )}
        {canApprove && <Field label="Note to the student" hint="Required when you decline.">{(fid) => <Textarea id={fid} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>}
      </div>
    </Drawer>
  );
}

function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, actions } = useStore();
  const run = useRun();
  const r = state.settings.renewal;
  const [opensAt, setOpensAt] = useState(toLocalInput(r.opensAt));
  const [closesAt, setClosesAt] = useState(toLocalInput(r.closesAt));
  const [levels, setLevels] = useState<Level[]>(r.levels);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Renewal settings"
      description={`When continuing students can ask to keep their bed for ${r.nextYear}.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={() => run(actions.saveRenewalSettings({ ...r, opensAt: fromLocalInput(opensAt), closesAt: fromLocalInput(closesAt), levels })) && onClose()}>Save</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Opens (GMT)">{(id) => <Input id={id} type="datetime-local" value={opensAt} onChange={(e) => setOpensAt(e.target.value)} />}</Field>
          <Field label="Closes (GMT)">{(id) => <Input id={id} type="datetime-local" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} />}</Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-xs font-medium">Levels that can renew</legend>
          <div className="flex flex-wrap gap-4">
            {LEVELS.map((l) => (
              <Checkbox key={l} label={`Level ${l}`} checked={levels.includes(l)} onChange={(v) => setLevels(v ? [...levels, l].sort() : levels.filter((x) => x !== l))} />
            ))}
          </div>
          <p className="mt-2 text-xs text-text-secondary">Leave all unticked to let every level renew.</p>
        </fieldset>
      </div>
    </Dialog>
  );
}
