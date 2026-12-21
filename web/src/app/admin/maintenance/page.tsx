"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CalendarClock, Camera, Package, Plus, Repeat, Timer, Wrench } from "lucide-react";
import { Kpi } from "@/components/admin/kpi";
import { CATEGORY_LABEL, JOB_STATUS, JobStatusBadge, OverdueBadge, PRIORITY, PriorityBadge, SOURCE_LABEL } from "@/components/maintenance";
import { Dialog, Drawer, useRun } from "@/components/ui/overlays";
import { Button, Card, CardHeader, Checkbox, Field, Input, PageHeader, SearchInput, Select, Textarea, UnderlineTabs, cx } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/status";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { PRIORITY_RANK, TARGET_HOURS, isOpenJob, isOverdue } from "@/lib/derive";
import { fmtDate, fmtDateTime, fmtDuration, ghs, timeAgo } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { JobCategory, JobPriority, JobStatus, MaintenanceJob } from "@/lib/types";

const OPEN_STATUSES: JobStatus[] = ["open", "assigned", "in_progress", "waiting_parts"];

export default function MaintenancePage() {
  const { state, staff, now } = useStore();
  const params = useSearchParams();
  const isTech = staff?.role === "technician";
  const canManage = !!staff && can(staff.permissions, "maintenance", "approve");
  const canCreate = !!staff && can(staff.permissions, "maintenance", "create");
  const [tab, setTab] = useState<"queue" | "recurring">("queue");
  const [q, setQ] = useState(params.get("q") ?? "");
  const [block, setBlock] = useState("all");
  const [category, setCategory] = useState("all");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState(params.get("status") ?? "active");
  const [selected, setSelected] = useState<string | null>(null);
  const [logging, setLogging] = useState(false);

  const mine = useMemo(() => (isTech ? state.jobs.filter((j) => j.assigneeId === staff!.id) : state.jobs), [state.jobs, isTech, staff]);
  const active = mine.filter(isOpenJob);
  const overdue = active.filter((j) => isOverdue(j, now));
  const done = mine.filter((j) => j.fixedAt);
  const avgDays = done.length ? done.reduce((a, j) => a + (j.fixedAt! - j.createdAt), 0) / done.length / 86_400_000 : 0;
  const spend = mine.reduce((a, j) => a + j.parts.reduce((b, p) => b + p.cost, 0), 0);
  const staffName = (id?: string) => state.staff.find((x) => x.id === id)?.name ?? "";

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return mine
      .filter((j) => {
        if (status === "active" ? !OPEN_STATUSES.includes(j.status) : status === "overdue" ? !isOverdue(j, now) : status !== "all" && j.status !== status) return false;
        if (block !== "all" && !j.roomId.startsWith(block)) return false;
        if (category !== "all" && j.category !== category) return false;
        if (priority !== "all" && j.priority !== priority) return false;
        return !term || `${j.code} ${j.title} ${j.roomId} ${j.reporterName}`.toLowerCase().includes(term);
      })
      .sort((a, b) => (isOpenJob(a) === isOpenJob(b) ? PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.createdAt - b.createdAt : isOpenJob(a) ? -1 : 1));
  }, [mine, q, status, block, category, priority, now]);

  const columns: Column<MaintenanceJob>[] = [
    {
      key: "job",
      header: "Job",
      cell: (j) => (
        <span className="block max-w-[280px]">
          <span className="block truncate font-medium">{j.title}</span>
          <span className="text-xs text-text-secondary">{j.code} · {CATEGORY_LABEL[j.category]}{j.photos ? ` · ${j.photos} photo${j.photos > 1 ? "s" : ""}` : ""}</span>
        </span>
      ),
      csv: (j) => `${j.code} ${j.title}`,
    },
    { key: "room", header: "Room", cell: (j) => <span className="font-medium">{j.roomId}{j.roomUnusable && <span className="ml-1.5 text-xs font-normal text-danger">out of use</span>}</span>, csv: (j) => j.roomId },
    { key: "priority", header: "Priority", cell: (j) => <PriorityBadge priority={j.priority} />, csv: (j) => PRIORITY[j.priority].label },
    { key: "status", header: "Status", cell: (j) => <span className="flex flex-wrap gap-1"><JobStatusBadge status={j.status} />{isOverdue(j, now) && <OverdueBadge />}</span>, csv: (j) => JOB_STATUS[j.status].label },
    { key: "assignee", header: "Technician", cell: (j) => j.assigneeId ? staffName(j.assigneeId) : <span className="text-text-muted">Unassigned</span>, csv: (j) => staffName(j.assigneeId) },
    { key: "age", header: "Reported", cell: (j) => <span className={cx("whitespace-nowrap", isOverdue(j, now) && "font-medium text-danger")}>{timeAgo(j.createdAt, now)}</span>, csv: (j) => fmtDateTime(j.createdAt) },
  ];

  return (
    <>
      <PageHeader
        title={isTech ? "My jobs" : "Maintenance"}
        description={isTech ? "Jobs assigned to you, most urgent first. Update each one as you work." : "Every reported problem in one queue, sorted by priority and age."}
        actions={canCreate && <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setLogging(true)}>Log a job</Button>}
      />

      <section aria-label="Maintenance figures" className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="Open jobs" value={String(active.length)} context={isTech ? `${active.filter((j) => j.status === "assigned").length} not started yet` : `${active.filter((j) => j.status === "open").length} not yet assigned`} icon={Wrench} tone="info" />
        <Kpi label="Overdue" value={String(overdue.length)} context="Past the target time for their priority" icon={AlertTriangle} tone={overdue.length ? "warning" : "success"} />
        <Kpi label="Average time to fix" value={`${avgDays.toFixed(1)} days`} context={`${done.length} job${done.length === 1 ? "" : "s"} fixed`} icon={Timer} tone="primary" />
        <Kpi label="Parts and materials" value={ghs(spend)} context={`This academic year · ${active.filter((j) => j.status === "waiting_parts").length} waiting for parts`} icon={Package} tone="neutral" />
      </section>

      {!isTech && (
        <div className="mb-4">
          <UnderlineTabs label="Maintenance views" value={tab} onChange={setTab} options={[{ value: "queue", label: "Job queue" }, { value: "recurring", label: `Recurring jobs · ${state.recurring.length}` }]} />
        </div>
      )}

      {tab === "queue" || isTech ? (
        <Card>
          <Toolbar>
            <SearchInput value={q} onChange={setQ} placeholder="Job, room or reporter" label="Search jobs" className="w-full sm:w-60" />
            <Select aria-label="Status" className="w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="active">Open and in progress</option>
              <option value="overdue">Overdue</option>
              <option value="all">All jobs</option>
              {(Object.keys(JOB_STATUS) as JobStatus[]).map((s) => <option key={s} value={s}>{JOB_STATUS[s].label}</option>)}
            </Select>
            <Select aria-label="Priority" className="w-auto" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="all">All priorities</option>
              {(Object.keys(PRIORITY) as JobPriority[]).map((p) => <option key={p} value={p}>{PRIORITY[p].label}</option>)}
            </Select>
            <Select aria-label="Category" className="w-auto" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All categories</option>
              {(Object.keys(CATEGORY_LABEL) as JobCategory[]).map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
            </Select>
            <Select aria-label="Block" className="w-auto" value={block} onChange={(e) => setBlock(e.target.value)}>
              <option value="all">All blocks</option>
              {state.blocks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
            <div className="ml-auto"><ExportButton rows={rows} columns={columns} filename="maintenance-jobs" /></div>
          </Toolbar>
          <DataTable rows={rows} columns={isTech ? columns.filter((c) => c.key !== "assignee") : columns} rowKey={(j) => j.id} label="Maintenance jobs" onRowClick={(j) => setSelected(j.id)} empty={isTech ? "No jobs assigned to you match these filters." : "No jobs match these filters."} />
        </Card>
      ) : (
        <Recurring canManage={canManage} />
      )}

      <JobDrawer jobId={selected} onClose={() => setSelected(null)} />
      <LogJobDialog open={logging} onClose={() => setLogging(false)} canAssign={canManage} />
    </>
  );
}

function Recurring({ canManage }: { canManage: boolean }) {
  const { state, actions, now } = useStore();
  const run = useRun();
  return (
    <Card>
      <CardHeader title="Recurring jobs" description="Routine work the system creates on schedule, so nothing is forgotten." />
      <ul className="mt-3 divide-y divide-border border-t border-border">
        {state.recurring.map((r) => {
          const due = r.nextDue - now;
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><Repeat className="size-5" aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{r.title}</p>
                <p className="text-xs text-text-secondary">
                  {CATEGORY_LABEL[r.category]} · {r.scope} · every {r.every === "termly" ? "term" : r.every.replace("ly", "")}
                  {r.assigneeId && ` · ${state.staff.find((x) => x.id === r.assigneeId)?.name}`}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className={cx("font-medium", due < 0 && "text-danger")}>{due < 0 ? `Due ${fmtDuration(-due)} ago` : `Due in ${fmtDuration(due)}`}</p>
                <p className="text-xs text-text-secondary">{fmtDate(r.nextDue)}{r.lastDone ? ` · last done ${fmtDate(r.lastDone)}` : ""}</p>
              </div>
              {canManage && <Button size="sm" variant="secondary" icon={<CalendarClock className="size-4" aria-hidden />} onClick={() => run(actions.runRecurring(r.id))}>Create job now</Button>}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function JobDrawer({ jobId, onClose }: { jobId: string | null; onClose: () => void }) {
  const { state, ix, staff, actions, now } = useStore();
  const run = useRun();
  const j = state.jobs.find((x) => x.id === jobId);
  const canManage = !!staff && can(staff.permissions, "maintenance", "approve");
  const canUpdate = !!staff && can(staff.permissions, "maintenance", "edit") && (canManage || j?.assigneeId === staff.id);
  const technicians = state.staff.filter((s) => s.active && s.role === "technician");
  const [next, setNext] = useState<JobStatus | "">("");
  const [note, setNote] = useState("");
  const [part, setPart] = useState("");
  const [cost, setCost] = useState("");

  if (!j) return <Drawer open={false} onClose={onClose} title="" />;
  const room = ix.roomById.get(j.roomId);
  const partsTotal = j.parts.reduce((a, p) => a + p.cost, 0);
  const left = j.createdAt + TARGET_HOURS[j.priority] * 3_600_000 - now;
  const nextOptions: JobStatus[] = (["in_progress", "waiting_parts", "fixed", "closed", "open"] as JobStatus[]).filter((s) => s !== j.status && (canManage || !["closed", "open"].includes(s)));

  return (
    <Drawer
      open={!!jobId}
      onClose={() => { setNext(""); setNote(""); onClose(); }}
      title={<span className="flex items-center gap-2">{j.title}</span>}
      subtitle={`${j.code} · Room ${j.roomId} · ${CATEGORY_LABEL[j.category]}`}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-1.5">
          <JobStatusBadge status={j.status} />
          <PriorityBadge priority={j.priority} />
          {isOverdue(j, now) && <OverdueBadge />}
          {j.roomUnusable && <Badge tone="danger" icon={AlertTriangle}>Room out of use</Badge>}
        </div>

        <section>
          <p className="whitespace-pre-line text-sm">{j.description}</p>
          {j.photos > 0 && <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-text-secondary"><Camera className="size-3.5" aria-hidden /> {j.photos} photo{j.photos > 1 ? "s" : ""} attached</p>}
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border p-4 text-sm">
            <div><dt className="text-xs text-text-secondary">Reported by</dt><dd>{j.reporterName}</dd></div>
            <div><dt className="text-xs text-text-secondary">Source</dt><dd>{SOURCE_LABEL[j.source]}</dd></div>
            <div><dt className="text-xs text-text-secondary">Reported</dt><dd>{fmtDateTime(j.createdAt)}</dd></div>
            <div>
              <dt className="text-xs text-text-secondary">Target to fix</dt>
              <dd>{PRIORITY[j.priority].target}{isOpenJob(j) && <span className={cx("block text-xs", left < 0 ? "text-danger" : "text-text-secondary")}>{left < 0 ? `${fmtDuration(-left)} over` : `${fmtDuration(left)} left`}</span>}</dd>
            </div>
            <div><dt className="text-xs text-text-secondary">Room</dt><dd>{room ? `${room.number} · ${state.blocks.find((b) => b.id === room.blockId)?.name}, floor ${room.floor}` : j.roomId}</dd></div>
            <div><dt className="text-xs text-text-secondary">Occupants</dt><dd>{ix.groupByRoom.get(j.roomId)?.members.filter((m) => m.state === "accepted").length ?? 0}</dd></div>
          </dl>
        </section>

        {canManage && (
          <section className="grid gap-3 sm:grid-cols-2">
            <Field label="Priority">
              {(id) => (
                <Select id={id} value={j.priority} onChange={(e) => actions.setJobPriority(j.id, e.target.value as JobPriority)}>
                  {(Object.keys(PRIORITY) as JobPriority[]).map((p) => <option key={p} value={p}>{PRIORITY[p].label} · fix within {PRIORITY[p].target}</option>)}
                </Select>
              )}
            </Field>
            <Field label={j.assigneeId ? "Technician (reassign)" : "Assign to"}>
              {(id) => (
                <Select id={id} value={j.assigneeId ?? ""} onChange={(e) => e.target.value && run(actions.assignJob(j.id, e.target.value))}>
                  <option value="" disabled>Choose a technician</option>
                  {technicians.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} · {state.jobs.filter((x) => x.assigneeId === t.id && isOpenJob(x)).length} open
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </section>
        )}

        {canUpdate && j.status !== "closed" && (
          <section className="rounded-xl border border-border bg-background/50 p-4">
            <h3 className="text-sm font-semibold">Update status</h3>
            {j.status === "fixed" && j.reporterStudentId && (
              <p className="mt-1 text-xs text-text-secondary">Waiting for the student to confirm. It closes on its own after 3 days without a reply.</p>
            )}
            <div className="mt-3 grid gap-3 sm:grid-cols-[200px_1fr]">
              <Select aria-label="New status" value={next} onChange={(e) => setNext(e.target.value as JobStatus)}>
                <option value="">Choose…</option>
                {nextOptions.map((s) => <option key={s} value={s}>{s === "open" ? "Reopen" : JOB_STATUS[s].label}</option>)}
              </Select>
              <Input aria-label="Note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for the log (optional)" />
            </div>
            <div className="mt-3 flex justify-end">
              <Button size="sm" disabled={!next} onClick={() => { if (next && run(actions.setJobStatus(j.id, next, note))) { setNext(""); setNote(""); } }}>Save update</Button>
            </div>
          </section>
        )}

        <section>
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="text-sm font-semibold">Parts and cost</h3>
            <span className="text-sm font-medium tabular">{ghs(partsTotal)}</span>
          </div>
          {j.parts.length > 0 ? (
            <ul className="divide-y divide-border rounded-lg border border-border text-sm">
              {j.parts.map((p, i) => (
                <li key={i} className="flex justify-between px-3 py-2"><span>{p.item}</span><span className="tabular">{ghs(p.cost)}</span></li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text-muted">No parts recorded.</p>
          )}
          {canUpdate && (
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (run(actions.addJobPart(j.id, part, Number(cost)))) { setPart(""); setCost(""); }
              }}
            >
              <Input aria-label="Part" value={part} onChange={(e) => setPart(e.target.value)} placeholder="Part or material" />
              <Input aria-label="Cost in GHS" value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="GHS" className="w-24" />
              <Button type="submit" variant="secondary" disabled={!part || !cost}>Add</Button>
            </form>
          )}
        </section>

        <section>
          <h3 className="mb-3 text-sm font-semibold">History</h3>
          <ol className="relative space-y-4 border-l border-border pl-5">
            {[...j.events].reverse().map((e, i) => (
              <li key={i} className="relative">
                <span className={cx("absolute -left-[25px] top-1 size-2.5 rounded-full ring-4 ring-surface", i === 0 ? "bg-primary" : "bg-border-strong")} aria-hidden />
                <p className="text-sm">{e.text}</p>
                <p className="text-xs text-text-secondary">{e.actor} · {fmtDateTime(e.at)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Drawer>
  );
}

function LogJobDialog({ open, onClose, canAssign }: { open: boolean; onClose: () => void; canAssign: boolean }) {
  const { state, actions } = useStore();
  const run = useRun();
  const blank = { roomId: "", category: "plumbing" as JobCategory, priority: "normal" as JobPriority, title: "", description: "", unusable: false, assigneeId: "" };
  const [f, setF] = useState(blank);
  const technicians = state.staff.filter((s) => s.active && s.role === "technician");
  const submit = () => {
    if (run(actions.logJob({ ...f, roomId: f.roomId.trim().toUpperCase(), assigneeId: f.assigneeId || undefined }))) {
      setF(blank);
      onClose();
    }
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Log a maintenance job"
      description="For problems found during inspections or rounds. Students report their own from the app."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={submit}>Log job</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Room">
          {(id) => (
            <>
              <Input id={id} list="room-list" value={f.roomId} onChange={(e) => setF({ ...f, roomId: e.target.value })} placeholder="e.g. B204" />
              <datalist id="room-list">{state.rooms.map((r) => <option key={r.id} value={r.id} />)}</datalist>
            </>
          )}
        </Field>
        <Field label="Category">
          {(id) => (
            <Select id={id} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as JobCategory })}>
              {(Object.keys(CATEGORY_LABEL) as JobCategory[]).map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
            </Select>
          )}
        </Field>
        <Field label="What's wrong" className="sm:col-span-2">
          {(id) => <Input id={id} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Cracked window pane" />}
        </Field>
        <Field label="Details" className="sm:col-span-2">
          {(id) => <Textarea id={id} rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />}
        </Field>
        <Field label="Priority">
          {(id) => (
            <Select id={id} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as JobPriority })}>
              {(Object.keys(PRIORITY) as JobPriority[]).map((p) => <option key={p} value={p}>{PRIORITY[p].label} · within {PRIORITY[p].target}</option>)}
            </Select>
          )}
        </Field>
        {canAssign && (
          <Field label="Assign to (optional)">
            {(id) => (
              <Select id={id} value={f.assigneeId} onChange={(e) => setF({ ...f, assigneeId: e.target.value })}>
                <option value="">Assign later</option>
                {technicians.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            )}
          </Field>
        )}
        <div className="sm:col-span-2">
          <Checkbox label="The room can't be used until this is fixed" checked={f.unusable} onChange={(v) => setF({ ...f, unusable: v })} />
          <p className="mt-1 pl-6 text-xs text-text-secondary">An empty room is taken out of allocation and comes back automatically when the job is fixed.</p>
        </div>
      </div>
    </Dialog>
  );
}

