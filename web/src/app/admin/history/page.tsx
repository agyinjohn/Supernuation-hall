"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BedDouble, CalendarRange, FileWarning, History, Repeat2, Users, Wrench } from "lucide-react";
import { Kpi } from "@/components/admin/kpi";
import { CATEGORY_LABEL, JobStatusBadge } from "@/components/maintenance";
import { Avatar } from "@/components/student/avatar";
import { Drawer } from "@/components/ui/overlays";
import { Card, CardHeader, EmptyState, Input, PageHeader, SearchInput, Select, UnderlineTabs, cx } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/status";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { currentResidents, staysFor } from "@/lib/derive";
import { fmtDate, fmtNum, ghs, roomTypeLabel } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Residency } from "@/lib/types";

export default function HistoryPage() {
  const { state, ix } = useStore();
  const current = state.settings.academicYear;
  const live = useMemo(() => currentResidents(state, ix), [state, ix]);
  const years = useMemo(() => [current, ...Array.from(new Set(state.residents.map((r) => r.academicYear))).sort().reverse()], [state.residents, current]);
  const params = useSearchParams();
  const [tab, setTab] = useState<"residents" | "rooms">(params.get("room") ? "rooms" : "residents");
  const [year, setYear] = useState(current);
  const [q, setQ] = useState("");
  const [block, setBlock] = useState("all");
  const [type, setType] = useState("all");
  const [level, setLevel] = useState("all");
  const [programme, setProgramme] = useState("all");
  const [studentId, setStudentId] = useState<string | null>(null);
  const [roomQ, setRoomQ] = useState(params.get("room") ?? "C103");

  const all = useMemo(() => (year === current ? live : state.residents.filter((r) => r.academicYear === year)), [year, current, live, state.residents]);
  const programmes = useMemo(() => Array.from(new Set(all.map((r) => r.programme))).sort(), [all]);
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return all
      .filter((r) => {
        const room = ix.roomById.get(r.roomId);
        if (block !== "all" && room?.blockId !== block) return false;
        if (type !== "all" && String(room?.type) !== type) return false;
        if (level !== "all" && String(r.level) !== level) return false;
        if (programme !== "all" && r.programme !== programme) return false;
        return !term || r.name.toLowerCase().includes(term) || r.studentId.includes(term) || r.roomId.toLowerCase() === term;
      })
      .sort((a, b) => a.roomId.localeCompare(b.roomId) || a.name.localeCompare(b.name));
  }, [all, q, block, type, level, programme, ix]);

  const prevYear = years[years.indexOf(year) + 1];
  const prevIds = new Set(state.residents.filter((r) => r.academicYear === prevYear).map((r) => r.studentId));
  const returning = all.filter((r) => prevIds.has(r.studentId)).length;

  const filterNote = [year, block !== "all" && `Block ${block}`, type !== "all" && `${type} in 1`, level !== "all" && `Level ${level}`, programme !== "all" && programme].filter(Boolean).join(" · ");
  const columns: Column<Residency>[] = [
    {
      key: "name",
      header: "Resident",
      cell: (r) => (
        <span className="flex items-center gap-3">
          <Avatar name={r.name} className="size-8 text-[11px]" />
          <span><span className="block font-medium">{r.name}</span><span className="text-xs text-text-secondary">{r.studentId}</span></span>
        </span>
      ),
      csv: (r) => r.name,
    },
    { key: "id", header: "Student ID", cell: () => null, className: "hidden", csv: (r) => r.studentId },
    { key: "room", header: "Room", cell: (r) => <span className="font-medium">{r.roomId}</span>, csv: (r) => r.roomId },
    { key: "level", header: "Level", cell: (r) => r.level, csv: (r) => r.level },
    { key: "programme", header: "Programme", cell: (r) => <span className="text-text-secondary">{r.programme}</span>, csv: (r) => r.programme },
    { key: "in", header: "Checked in", cell: (r) => (r.checkInAt ? fmtDate(r.checkInAt) : <span className="text-text-muted">Not yet</span>), csv: (r) => (r.checkInAt ? fmtDate(r.checkInAt) : "") },
    { key: "out", header: "Checked out", cell: (r) => (r.checkOutAt ? fmtDate(r.checkOutAt) : <span className="text-text-muted">—</span>), csv: (r) => (r.checkOutAt ? fmtDate(r.checkOutAt) : "") },
    { key: "paid", header: "Paid", cell: (r) => <span className="tabular">{ghs(r.amountPaid)}</span>, csv: (r) => r.amountPaid },
    { key: "notes", header: "", cell: (r) => (r.notes.length ? <Badge tone="warning" icon={FileWarning}>Note</Badge> : null), csv: (r) => r.notes.join("; ") },
  ];

  return (
    <>
      <PageHeader title="Resident history" description="Everyone who has lived in the hall, year by year. Open a resident or a room to see their full history." />

      <section aria-label="Year figures" className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label={`Residents ${year}`} value={fmtNum(all.length)} context={year === current ? "Paid and secured so far" : "Checked in that year"} icon={Users} tone="primary" />
        <Kpi label="Rooms used" value={fmtNum(new Set(all.map((r) => r.roomId)).size)} context={`of ${state.rooms.length} rooms`} icon={BedDouble} tone="info" />
        <Kpi label="Fees paid" value={ghs(all.reduce((a, r) => a + r.amountPaid, 0))} context={year === current ? "Collected this year" : `For ${year}`} icon={CalendarRange} tone="success" />
        <Kpi label="Returning residents" value={prevYear ? `${all.length ? Math.round((returning / all.length) * 100) : 0}%` : "—"} context={prevYear ? `${fmtNum(returning)} also lived here in ${prevYear}` : "No earlier year on record"} icon={Repeat2} tone="neutral" />
      </section>

      <div className="mb-4">
        <UnderlineTabs label="History views" value={tab} onChange={setTab} options={[{ value: "residents", label: "Residents by year" }, { value: "rooms", label: "Room history" }]} />
      </div>

      {tab === "residents" ? (
        <Card>
          <Toolbar>
            <Select aria-label="Academic year" className="w-auto" value={year} onChange={(e) => setYear(e.target.value)}>
              {years.map((y) => <option key={y} value={y}>{y}{y === current ? " (current)" : ""}</option>)}
            </Select>
            <SearchInput value={q} onChange={setQ} placeholder="Name, student ID or room" label="Search residents" className="w-full sm:w-56" />
            <Select aria-label="Block" className="w-auto" value={block} onChange={(e) => setBlock(e.target.value)}>
              <option value="all">All blocks</option>
              {state.blocks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
            <Select aria-label="Room type" className="w-auto" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="all">All room types</option>
              {[1, 2, 3, 4].map((t) => <option key={t} value={t}>{t} in 1</option>)}
            </Select>
            <Select aria-label="Level" className="w-auto" value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="all">All levels</option>
              {[100, 200, 300, 400].map((l) => <option key={l} value={l}>Level {l}</option>)}
            </Select>
            <Select aria-label="Programme" className="w-auto max-w-52" value={programme} onChange={(e) => setProgramme(e.target.value)}>
              <option value="all">All programmes</option>
              {programmes.map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
            <div className="ml-auto"><ExportButton rows={rows} columns={columns} filename={`residents-${year.replace("/", "-")}`} /></div>
          </Toolbar>
          <p className="border-b border-border px-5 py-2 text-xs text-text-secondary">{fmtNum(rows.length)} residents · {filterNote}. The export includes these filters in its file name.</p>
          <DataTable rows={rows} columns={columns} rowKey={(r) => r.id} label="Residents" pageSize={15} onRowClick={(r) => setStudentId(r.studentId)} />
        </Card>
      ) : (
        <RoomHistory roomQ={roomQ} setRoomQ={setRoomQ} live={live} onStudent={setStudentId} />
      )}

      <StudentHistoryDrawer studentId={studentId} onClose={() => setStudentId(null)} />
    </>
  );
}

function RoomHistory({ roomQ, setRoomQ, live, onStudent }: { roomQ: string; setRoomQ: (v: string) => void; live: Residency[]; onStudent: (id: string) => void }) {
  const { state, ix } = useStore();
  const room = ix.roomById.get(roomQ.trim().toUpperCase());
  const stays = room ? [...live, ...state.residents].filter((r) => r.roomId === room.id) : [];
  const byYear = Array.from(new Set(stays.map((r) => r.academicYear))).sort().reverse();
  const jobs = room ? state.jobs.filter((j) => j.roomId === room.id) : [];

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_360px]">
      <Card>
        <CardHeader
          title={room ? `Room ${room.number}` : "Room history"}
          description={room ? `${state.blocks.find((b) => b.id === room.blockId)?.name} · Floor ${room.floor} · ${roomTypeLabel(room.type)} · ${stays.length} stays on record` : "Every student who held the room, year by year."}
          actions={
            <>
              <Input aria-label="Room number" list="history-rooms" value={roomQ} onChange={(e) => setRoomQ(e.target.value)} placeholder="Room, e.g. C103" className="w-36 font-medium" />
              <datalist id="history-rooms">{state.rooms.map((r) => <option key={r.id} value={r.id} />)}</datalist>
            </>
          }
        />
        {!room ? (
          <EmptyState icon={<History className="size-8" aria-hidden />} title="Enter a room number" body="For example C103 or A205." />
        ) : byYear.length === 0 ? (
          <EmptyState icon={<History className="size-8" aria-hidden />} title="Nobody on record for this room" />
        ) : (
          <ol className="mt-4 space-y-5 px-5 pb-5">
            {byYear.map((y) => (
              <li key={y}>
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-text-secondary">
                  {y}
                  {y === state.settings.academicYear && <Badge tone="info">Current</Badge>}
                </p>
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {stays.filter((r) => r.academicYear === y).map((r) => (
                    <li key={r.id}>
                      <button type="button" onClick={() => onStudent(r.studentId)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-background">
                        <Avatar name={r.name} className="size-8 text-[11px]" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">{r.name}</span>
                          <span className="block text-xs text-text-secondary">{r.studentId} · Level {r.level} · {r.programme}</span>
                        </span>
                        <span className="text-right text-xs text-text-secondary">
                          {r.checkInAt ? fmtDate(r.checkInAt) : "Not checked in"}
                          {r.checkOutAt && <span className="block">to {fmtDate(r.checkOutAt)}</span>}
                        </span>
                        {r.notes.length > 0 && <FileWarning className="size-4 text-warning" aria-label="Has notes" />}
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
      </Card>
      <Card>
        <CardHeader title="Maintenance on this room" description={`${jobs.length} job${jobs.length === 1 ? "" : "s"} this year`} />
        {jobs.length === 0 ? (
          <p className="px-5 py-6 text-sm text-text-muted">No maintenance jobs recorded.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border border-t border-border">
            {jobs.map((j) => (
              <li key={j.id} className="flex items-start gap-3 px-5 py-3">
                <Wrench className="mt-0.5 size-4 shrink-0 text-text-muted" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{j.title}</span>
                  <span className="text-xs text-text-secondary">{j.code} · {CATEGORY_LABEL[j.category]} · {fmtDate(j.createdAt)}</span>
                </span>
                <JobStatusBadge status={j.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function StudentHistoryDrawer({ studentId, onClose }: { studentId: string | null; onClose: () => void }) {
  const { state, ix } = useStore();
  if (!studentId) return <Drawer open={false} onClose={onClose} title="" />;
  const stays = staysFor(state, ix, studentId);
  const st = ix.studentById.get(studentId);
  const first = stays[0];
  const payments = (ix.paymentsByStudent.get(studentId) ?? []).filter((p) => p.status === "success");
  const notes = stays.flatMap((s) => s.notes.map((n) => ({ year: s.academicYear, n })));

  return (
    <Drawer open onClose={onClose} title={st?.name ?? first?.name ?? studentId} subtitle={`${studentId} · ${st ? `${st.programme} · Level ${st.level} now` : `${first?.programme} · former resident`}`}>
      <div className="space-y-6">
        <section>
          <h3 className="mb-3 text-sm font-semibold">Rooms held</h3>
          <ol className="relative space-y-4 border-l border-border pl-5">
            {stays.map((s, i) => (
              <li key={s.id} className="relative">
                <span className={cx("absolute -left-[25px] top-1.5 size-2.5 rounded-full ring-4 ring-surface", i === 0 ? "bg-primary" : "bg-border-strong")} aria-hidden />
                <div className="rounded-lg border border-border p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-medium">Room {s.roomId} <span className="font-normal text-text-secondary">· {s.academicYear}</span></p>
                    <span className="text-sm tabular">{ghs(s.amountPaid)}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    Level {s.level} · {s.checkInAt ? `In ${fmtDate(s.checkInAt)}` : "Not checked in yet"}{s.checkOutAt ? ` · Out ${fmtDate(s.checkOutAt)}` : ""}{s.receiptNo ? ` · ${s.receiptNo}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Damage and disciplinary notes</h3>
          {notes.length ? (
            <ul className="space-y-2">
              {notes.map((x, i) => (
                <li key={i} className="flex gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm">
                  <FileWarning className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                  <span><span className="font-medium">{x.year}:</span> {x.n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text-muted">None on record.</p>
          )}
        </section>

        {payments.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-semibold">Payments this year</h3>
            <ul className="divide-y divide-border rounded-lg border border-border text-sm">
              {payments.map((p) => (
                <li key={p.id} className="flex justify-between px-3 py-2"><span>{fmtDate(p.createdAt)} · <span className="font-mono text-xs">{p.receiptNo}</span></span><span className="tabular">{ghs(p.amount)}</span></li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Drawer>
  );
}
