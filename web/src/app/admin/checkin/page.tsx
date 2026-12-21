"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  DoorOpen,
  KeyRound,
  LogIn,
  LogOut,
  QrCode,
  ScanLine,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { ConditionPicker, ConditionText, PhotoPicker } from "@/components/admin/condition";
import { Kpi } from "@/components/admin/kpi";
import { Avatar } from "@/components/student/avatar";
import { Dialog, useRun } from "@/components/ui/overlays";
import { Button, Card, CardHeader, Checkbox, EmptyState, Field, Input, PageHeader, SearchInput, Segmented, Select, Textarea, cx } from "@/components/ui/primitives";
import { StudentStatusBadge } from "@/components/ui/status";
import { DataTable, ExportButton, type Column } from "@/components/ui/table";
import { hasPaid, letterRef, studentStatus } from "@/lib/derive";
import { fmtDateTime, fmtTime, roomTypeLabel, timeAgo } from "@/lib/format";
import { INVENTORY } from "@/lib/inventory";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { CheckRecord, Condition, Student } from "@/lib/types";

const allGood = () => Object.fromEntries(INVENTORY.map((i) => [i, "good"])) as Record<string, Condition>;

export default function CheckInPage() {
  const { state, ix, staff, now } = useStore();
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [list, setList] = useState<"arriving" | "resident" | "left">("arriving");
  const [selectedId, setSelectedId] = useState<string | null>(params.get("student"));
  const [scanning, setScanning] = useState(false);
  const year = state.settings.academicYear;

  const allocated = useMemo(
    () => state.students.filter((s) => ix.groupByStudent.get(s.id)?.roomId),
    [state.students, ix],
  );
  const arriving = allocated.filter((s) => hasPaid(ix, s.id) && !s.checkIn);
  const resident = allocated.filter((s) => s.checkIn && !s.checkOut);
  const left = allocated.filter((s) => s.checkOut);
  const today = allocated.filter((s) => (s.checkIn && now - s.checkIn.at < 86_400_000) || (s.checkOut && now - s.checkOut.at < 86_400_000)).length;

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return { arriving, resident, left }[list];
    return allocated.filter((s) => {
      const room = ix.groupByStudent.get(s.id)?.roomId?.toLowerCase() ?? "";
      return s.id.includes(term) || s.name.toLowerCase().includes(term) || room === term || letterRef(s.id, year).toLowerCase() === term;
    });
  }, [q, list, allocated, arriving, resident, left, ix, year]);

  const selected = selectedId ? ix.studentById.get(selectedId) : undefined;
  const canEdit = !!staff && can(staff.permissions, "checkin", "create");

  // Activity: every check-in and check-out, newest first.
  type Move = { id: string; student: Student; kind: "in" | "out"; rec: CheckRecord };
  const moves: Move[] = useMemo(
    () =>
      allocated
        .flatMap((s) => [
          ...(s.checkIn ? [{ id: `${s.id}-in`, student: s, kind: "in" as const, rec: s.checkIn }] : []),
          ...(s.checkOut ? [{ id: `${s.id}-out`, student: s, kind: "out" as const, rec: s.checkOut }] : []),
        ])
        .sort((a, b) => b.rec.at - a.rec.at),
    [allocated],
  );
  const columns: Column<Move>[] = [
    { key: "at", header: "When", cell: (m) => <span className="whitespace-nowrap">{fmtDateTime(m.rec.at)}</span>, csv: (m) => fmtDateTime(m.rec.at) },
    { key: "kind", header: "", cell: (m) => m.kind === "in" ? <span className="inline-flex items-center gap-1 text-xs font-medium text-success"><LogIn className="size-3.5" aria-hidden />In</span> : <span className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary"><LogOut className="size-3.5" aria-hidden />Out</span>, csv: (m) => m.kind === "in" ? "Check-in" : "Check-out" },
    { key: "student", header: "Student", cell: (m) => <span><span className="block font-medium">{m.student.name}</span><span className="text-xs text-text-secondary">{m.student.id}</span></span>, csv: (m) => `${m.student.name} (${m.student.id})` },
    { key: "room", header: "Room", cell: (m) => ix.groupByStudent.get(m.student.id)?.roomId, csv: (m) => ix.groupByStudent.get(m.student.id)?.roomId ?? "" },
    { key: "keys", header: "Key", cell: (m) => <span className="font-mono text-xs">{m.rec.keyTag}{m.kind === "out" && m.rec.keys === 0 ? " · not returned" : ""}</span>, csv: (m) => m.rec.keyTag },
    { key: "by", header: "Recorded by", cell: (m) => m.rec.by, csv: (m) => m.rec.by },
  ];

  return (
    <>
      <PageHeader
        title="Check-in & check-out"
        description="Record arrivals and departures, keys and room condition. Only paid and secured students can check in."
        actions={<Button variant="secondary" icon={<ScanLine className="size-4" aria-hidden />} onClick={() => setScanning(true)}>Scan allocation letter</Button>}
      />

      <section aria-label="Check-in figures" className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="Expected arrivals" value={String(arriving.length)} context="Paid and secured, not checked in" icon={Users} tone="info" />
        <Kpi label="In residence" value={String(resident.length)} context={`${allocated.length ? Math.round((resident.length / allocated.length) * 100) : 0}% of allocated students`} icon={UserCheck} tone="success" meter={allocated.length ? resident.length / allocated.length : 0} />
        <Kpi label="Keys out" value={String(resident.reduce((a, s) => a + (s.checkIn?.keys ?? 0), 0))} context="Issued and not yet returned" icon={KeyRound} tone="primary" />
        <Kpi label="Moves in the last 24 hours" value={String(today)} context={`${left.length} checked out this year`} icon={ArrowLeftRight} tone="neutral" />
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[360px_1fr]">
        <Card className="overflow-hidden lg:sticky lg:top-24">
          <div className="space-y-3 border-b border-border p-4">
            <SearchInput value={q} onChange={setQ} placeholder="Student ID, name, room or letter ref" label="Find a student" className="w-full" />
            {!q && (
              <Segmented
                label="List"
                value={list}
                onChange={setList}
                className="w-full"
                options={[
                  { value: "arriving", label: `Arriving · ${arriving.length}` },
                  { value: "resident", label: `In residence · ${resident.length}` },
                  { value: "left", label: `Left · ${left.length}` },
                ]}
              />
            )}
          </div>
          {results.length === 0 ? (
            <EmptyState title={q ? "No allocated student matches" : "Nobody here yet"} body={q ? "Search by student ID, name, room number or the reference on the allocation letter." : undefined} />
          ) : (
            <ul className="max-h-[560px] divide-y divide-border overflow-y-auto">
              {results.slice(0, 60).map((s) => {
                const room = ix.groupByStudent.get(s.id)?.roomId;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(s.id)}
                      aria-current={selectedId === s.id ? "true" : undefined}
                      className={cx("flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors", selectedId === s.id ? "bg-primary-soft/60" : "hover:bg-background")}
                    >
                      <Avatar name={s.name} className="size-8 text-[11px]" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{s.name}</span>
                        <span className="block text-xs text-text-secondary">{s.id} · Room {room}</span>
                      </span>
                      <StudentStatusBadge status={studentStatus(ix, s)} short />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {selected ? (
          <StudentPanel key={selected.id + (selected.checkIn ? "i" : "") + (selected.checkOut ? "o" : "")} student={selected} canEdit={canEdit} />
        ) : (
          <Card>
            <EmptyState
              icon={<DoorOpen className="size-8" aria-hidden />}
              title="Choose a student to check in or out"
              body="Search, pick from the list, or scan the QR code on their allocation letter."
            />
          </Card>
        )}
      </div>

      <Card className="mt-6">
        <CardHeader title="Recent check-ins and check-outs" description={`${moves.length} records this academic year`} actions={<ExportButton rows={moves} columns={columns} filename="check-in-log" />} />
        <div className="mt-3">
          <DataTable rows={moves} columns={columns} rowKey={(m) => m.id} label="Check-in log" pageSize={8} onRowClick={(m) => setSelectedId(m.student.id)} />
        </div>
      </Card>

      <ScanDialog
        open={scanning}
        onClose={() => setScanning(false)}
        onFound={(id) => {
          setSelectedId(id);
          setScanning(false);
        }}
      />
    </>
  );
}

function ScanDialog({ open, onClose, onFound }: { open: boolean; onClose: () => void; onFound: (studentId: string) => void }) {
  const { state, ix } = useStore();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const check = () => {
    const m = code.trim().toUpperCase().match(/^AL-(\d{4})-(\d{8})$/);
    const s = m ? ix.studentById.get(m[2]) : undefined;
    if (!m || !s || letterRef(s.id, state.settings.academicYear) !== code.trim().toUpperCase()) return setError("This isn't a valid allocation letter for this year.");
    setError(null);
    setCode("");
    onFound(s.id);
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title="Scan allocation letter"
      description="Point the desk scanner or camera at the QR code. Scanners type the reference into the box below."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={check} disabled={!code.trim()}>Find student</Button>
        </>
      }
    >
      <div className="grid place-items-center rounded-xl border border-dashed border-border-strong bg-background py-8 text-text-muted">
        <QrCode className="size-12" aria-hidden />
        <p className="mt-2 text-xs">Waiting for scan…</p>
      </div>
      <Field label="Letter reference" error={error} className="mt-4">
        {(id) => (
          <Input
            id={id}
            autoFocus
            value={code}
            onChange={(e) => { setCode(e.target.value); setError(null); }}
            onKeyDown={(e) => e.key === "Enter" && check()}
            placeholder={`e.g. ${letterRef("10900004", state.settings.academicYear)}`}
            className="font-mono"
          />
        )}
      </Field>
    </Dialog>
  );
}

function StudentPanel({ student: s, canEdit }: { student: Student; canEdit: boolean }) {
  const { ix, state, now } = useStore();
  const g = ix.groupByStudent.get(s.id);
  const room = g?.roomId ? ix.roomById.get(g.roomId) : undefined;
  const block = state.blocks.find((b) => b.id === room?.blockId);
  const paid = hasPaid(ix, s.id);
  const roommates = g ? g.members.filter((m) => m.state === "accepted" && m.studentId !== s.id).map((m) => ix.studentById.get(m.studentId)!) : [];

  const checks = [
    { ok: !!room, label: room ? `Room ${room.number} confirmed` : "No confirmed room", block: true },
    { ok: paid, label: paid ? "Fee paid and verified" : "Fee not paid: bed is not secured", block: true },
    { ok: !!s.rulesAcceptedAt, label: s.rulesAcceptedAt ? "Hall rules accepted" : "Hall rules not accepted yet (ask them to accept in the app)", block: false },
  ];
  const blocked = checks.some((c) => c.block && !c.ok);

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar name={s.name} tone="solid" className="size-12 text-sm" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{s.name}</h2>
              <StudentStatusBadge status={studentStatus(ix, s)} />
            </div>
            <p className="text-sm text-text-secondary">{s.id} · Level {s.level} · {s.programme} · {s.phone}</p>
          </div>
          {room && (
            <div className="rounded-xl bg-primary px-4 py-2.5 text-right text-white">
              <p className="text-[11px] text-white/70">Room</p>
              <p className="text-xl font-semibold leading-tight">{room.number}</p>
              <p className="text-[11px] text-white/70">{block?.name} · Floor {room.floor} · {roomTypeLabel(room.type)}</p>
            </div>
          )}
        </div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-3">
          {checks.map((c) => (
            <li key={c.label} className={cx("flex items-start gap-2 rounded-lg px-3 py-2 text-xs", c.ok ? "bg-success-soft text-success" : c.block ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning")}>
              {c.ok ? <CheckCircle2 className="mt-px size-3.5 shrink-0" aria-hidden /> : c.block ? <XCircle className="mt-px size-3.5 shrink-0" aria-hidden /> : <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden />}
              <span>{c.label}</span>
            </li>
          ))}
        </ul>
        {roommates.length > 0 && (
          <p className="mt-3 text-xs text-text-secondary">
            Roommates: {roommates.map((r) => `${r.name}${r.checkIn ? " (in)" : ""}`).join(", ")}
          </p>
        )}
      </Card>

      {s.checkOut ? (
        <>
          <RecordCard title="Checked out" rec={s.checkOut} compare={s.checkIn} now={now} />
          {s.checkIn && <RecordCard title="Checked in" rec={s.checkIn} now={now} />}
        </>
      ) : s.checkIn ? (
        <>
          <RecordCard title="Checked in" rec={s.checkIn} now={now} />
          {canEdit && <CheckOutForm student={s} />}
        </>
      ) : blocked ? (
        <Card className="flex items-start gap-3 border-danger/30 p-5">
          <XCircle className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden />
          <div>
            <p className="font-semibold">This student can&apos;t be checked in yet</p>
            <p className="mt-1 text-sm text-text-secondary">Only students with a confirmed room and a verified payment can check in. Send them to the hall office to sort out their allocation or payment first.</p>
          </div>
        </Card>
      ) : canEdit ? (
        <CheckInForm student={s} />
      ) : (
        <Card className="p-5 text-sm text-text-secondary">You can view check-ins but not record them.</Card>
      )}
    </div>
  );
}

function RecordCard({ title, rec, compare, now }: { title: string; rec: CheckRecord; compare?: CheckRecord; now: number }) {
  return (
    <Card>
      <CardHeader title={title} description={`${fmtDateTime(rec.at)} · ${timeAgo(rec.at, now)} · by ${rec.by}`} />
      <dl className="grid grid-cols-2 gap-4 px-5 pt-4 text-sm sm:grid-cols-4">
        <div><dt className="text-xs text-text-secondary">{compare ? "Keys returned" : "Keys issued"}</dt><dd className="font-medium">{rec.keys}</dd></div>
        <div><dt className="text-xs text-text-secondary">Key tag</dt><dd className="font-mono text-xs font-medium">{rec.keyTag}</dd></div>
        <div><dt className="text-xs text-text-secondary">Photos</dt><dd className="font-medium">{rec.photos || "None"}</dd></div>
        <div><dt className="text-xs text-text-secondary">Time</dt><dd className="font-medium">{fmtTime(rec.at)}</dd></div>
      </dl>
      <div className="mx-5 mb-5 mt-4 overflow-hidden rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-background/60 text-left text-xs text-text-secondary">
            <tr><th className="px-3 py-2 font-medium">Item</th>{compare && <th className="px-3 py-2 font-medium">At check-in</th>}<th className="px-3 py-2 font-medium">{compare ? "At check-out" : "Condition"}</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {INVENTORY.map((item) => {
              const changed = compare && compare.condition[item] !== rec.condition[item];
              return (
                <tr key={item} className={cx(changed && "bg-warning-soft/50")}>
                  <td className="px-3 py-2">{item}</td>
                  {compare && <td className="px-3 py-2"><ConditionText value={compare.condition[item] ?? "good"} /></td>}
                  <td className="px-3 py-2"><ConditionText value={rec.condition[item] ?? "good"} />{changed && <span className="ml-2 text-xs text-text-secondary">changed</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rec.notes && <p className="-mt-2 px-5 pb-5 text-sm text-text-secondary">Notes: {rec.notes}</p>}
    </Card>
  );
}

function CheckInForm({ student: s }: { student: Student }) {
  const { actions } = useStore();
  const run = useRun();
  const [keys, setKeys] = useState("1");
  const [keyTag, setKeyTag] = useState("");
  const [condition, setCondition] = useState(allGood);
  const [photos, setPhotos] = useState(0);
  const [notes, setNotes] = useState("");
  const issues = Object.values(condition).filter((c) => c !== "good").length;

  return (
    <Card>
      <CardHeader title="Check in" description="Issue keys and record the room's condition before the student moves in." />
      <div className="space-y-5 p-5">
        <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
          <Field label="Keys issued">
            {(id) => (
              <Select id={id} value={keys} onChange={(e) => setKeys(e.target.value)}>
                <option value="1">1 key</option>
                <option value="2">2 keys</option>
              </Select>
            )}
          </Field>
          <Field label="Key tag number" hint="The number stamped on the key's seal tag.">
            {(id) => <Input id={id} value={keyTag} onChange={(e) => setKeyTag(e.target.value)} placeholder="e.g. K-214" className="font-mono" />}
          </Field>
        </div>

        <fieldset>
          <legend className="mb-2 flex w-full items-center justify-between text-xs font-medium">
            Room condition
            <button type="button" className="text-xs font-normal text-primary hover:underline" onClick={() => setCondition(allGood())}>Mark all good</button>
          </legend>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {INVENTORY.map((item) => (
              <li key={item} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                <span className="text-sm">{item}</span>
                <ConditionPicker item={item} value={condition[item]} onChange={(c) => setCondition({ ...condition, [item]: c })} />
              </li>
            ))}
          </ul>
        </fieldset>

        <div>
          <p className="mb-2 text-xs font-medium">Photos</p>
          <PhotoPicker onCount={setPhotos} />
          <p className="mt-1.5 text-xs text-text-secondary">A few shots of the room are enough. They&apos;re compared at check-out.</p>
        </div>

        <Field label="Notes (optional)">
          {(id) => <Textarea id={id} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything the next porter should know" />}
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background/50 px-5 py-4">
        <p className="text-xs text-text-secondary">{issues ? `${issues} item${issues > 1 ? "s" : ""} not in good condition` : "All items in good condition"}</p>
        <Button
          icon={<LogIn className="size-4" aria-hidden />}
          onClick={() => run(actions.checkIn(s.id, { keys: Number(keys), keyTag, condition, photos, notes: notes.trim() || undefined }))}
        >
          Check in {s.name.split(" ")[0]}
        </Button>
      </div>
    </Card>
  );
}

function CheckOutForm({ student: s }: { student: Student }) {
  const { actions } = useStore();
  const run = useRun();
  const before = s.checkIn!;
  const [keys, setKeys] = useState(String(before.keys));
  const [condition, setCondition] = useState<Record<string, Condition>>({ ...before.condition });
  const [photos, setPhotos] = useState(0);
  const [notes, setNotes] = useState("");
  const [logDamage, setLogDamage] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const flagged = INVENTORY.filter((i) => (condition[i] === "damaged" || condition[i] === "missing") && before.condition[i] !== condition[i]);
  const keyMissing = Number(keys) < before.keys;

  return (
    <Card>
      <CardHeader title="Check out" description="Collect keys and compare the room with how it was at check-in." />
      <div className="space-y-5 p-5">
        <Field label="Keys returned" hint={`Tag ${before.keyTag} · ${before.keys} issued`} className="max-w-xs">
          {(id) => (
            <Select id={id} value={keys} onChange={(e) => setKeys(e.target.value)}>
              {Array.from({ length: before.keys + 1 }, (_, n) => <option key={n} value={n}>{n} of {before.keys}</option>)}
            </Select>
          )}
        </Field>

        <fieldset>
          <legend className="mb-2 text-xs font-medium">Room condition now</legend>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {INVENTORY.map((item) => {
              const changed = before.condition[item] !== condition[item];
              return (
                <li key={item} className={cx("flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2", changed && "bg-warning-soft/40")}>
                  <span className="w-24 text-sm">{item}</span>
                  <span className="flex-1 text-xs text-text-secondary">At check-in: <ConditionText value={before.condition[item] ?? "good"} /></span>
                  <ConditionPicker item={item} value={condition[item] ?? "good"} onChange={(c) => setCondition({ ...condition, [item]: c })} />
                </li>
              );
            })}
          </ul>
        </fieldset>

        <div>
          <p className="mb-2 text-xs font-medium">Photos</p>
          <PhotoPicker onCount={setPhotos} />
        </div>

        <Field label="Notes (optional)">
          {(id) => <Textarea id={id} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Damage details, charges agreed with the student" />}
        </Field>

        {(flagged.length > 0 || keyMissing) && (
          <div className="rounded-lg border border-warning/30 bg-warning-soft p-3 text-sm">
            <p className="flex items-center gap-2 font-medium text-warning"><AlertTriangle className="size-4" aria-hidden /> Follow-up needed</p>
            <ul className="mt-1 list-disc pl-6 text-text-secondary">
              {flagged.map((i) => <li key={i}>{i}: {condition[i]} (was {before.condition[i]})</li>)}
              {keyMissing && <li>Key not returned</li>}
            </ul>
            {flagged.length > 0 && <div className="mt-2"><Checkbox label="Log a maintenance job for the damage" checked={logDamage} onChange={setLogDamage} /></div>}
          </div>
        )}
      </div>
      <div className="flex justify-end border-t border-border bg-background/50 px-5 py-4">
        <Button variant="secondary" icon={<LogOut className="size-4" aria-hidden />} onClick={() => setConfirming(true)}>Complete check-out</Button>
      </div>
      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        size="sm"
        title={`Check out ${s.name}?`}
        description="This closes their stay for the year and records the keys and room condition. It can't be undone here."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
            <Button
              onClick={() => {
                if (run(actions.checkOut(s.id, { keys: Number(keys), keyTag: before.keyTag, condition, photos, notes: notes.trim() || undefined }, logDamage))) setConfirming(false);
              }}
            >
              Check out
            </Button>
          </>
        }
      />
    </Card>
  );
}
