"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRight, UserMinus } from "lucide-react";
import { Drawer, useRun } from "@/components/ui/overlays";
import { Button, Card, Field, PageHeader, SearchInput, Segmented, Select, Textarea } from "@/components/ui/primitives";
import { STUDENT_STATUS, StudentStatusBadge } from "@/components/ui/status";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { acceptedMembers, roomStatus, studentStatus } from "@/lib/derive";
import { fmtDate, ghs, roomTypeLabel } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { Group, Student } from "@/lib/types";

type View = "all" | "unpaid" | "secured";
type Row = { s: Student; g: Group };

export default function AllocationsPage() {
  const { state, ix } = useStore();
  const params = useSearchParams();
  const [view, setView] = useState<View>((params.get("view") as View) ?? "all");
  const [q, setQ] = useState(params.get("q") ?? "");
  const [block, setBlock] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);

  const all: Row[] = useMemo(
    () => state.groups.filter((g) => g.roomId).flatMap((g) => acceptedMembers(g).map((m) => ({ s: ix.studentById.get(m.studentId)!, g }))),
    [state.groups, ix],
  );
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return all.filter(({ s, g }) => {
      const st = studentStatus(ix, s);
      if (view === "unpaid" && st === "secured") return false;
      if (view === "secured" && st !== "secured") return false;
      if (block !== "all" && ix.roomById.get(g.roomId!)?.blockId !== block) return false;
      return !term || s.name.toLowerCase().includes(term) || s.id.includes(term) || g.code.toLowerCase().includes(term) || g.roomId!.toLowerCase().includes(term);
    });
  }, [all, ix, q, view, block]);

  const columns: Column<Row>[] = [
    { key: "student", header: "Student", cell: ({ s }) => <span><span className="block font-medium">{s.name}</span><span className="text-xs text-text-secondary">{s.id}</span></span>, csv: ({ s }) => `${s.name} (${s.id})` },
    { key: "room", header: "Room", cell: ({ g }) => <span className="font-medium">{g.roomId}</span>, csv: ({ g }) => g.roomId! },
    { key: "type", header: "Type", cell: ({ g }) => roomTypeLabel(g.type), csv: ({ g }) => roomTypeLabel(g.type) },
    { key: "group", header: "Group", cell: ({ g }) => g.code, csv: ({ g }) => g.code },
    { key: "fee", header: "Fee", cell: ({ g }) => <span className="tabular">{ghs(state.settings.fees[g.type])}</span>, csv: ({ g }) => state.settings.fees[g.type] },
    { key: "status", header: "Status", cell: ({ s }) => <StudentStatusBadge status={studentStatus(ix, s)} short />, csv: ({ s }) => STUDENT_STATUS[studentStatus(ix, s)].label },
    { key: "date", header: "Room confirmed", cell: ({ g }) => fmtDate(g.confirmedAt!), csv: ({ g }) => fmtDate(g.confirmedAt!) },
  ];

  const unpaid = all.filter(({ s }) => studentStatus(ix, s) !== "secured").length;

  return (
    <>
      <PageHeader title="Allocations" description="Students with a confirmed room. A bed is secured only when its student has paid." />
      <Card>
        <Toolbar>
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "all", label: `All (${all.length})` },
              { value: "unpaid", label: `Awaiting payment (${unpaid})` },
              { value: "secured", label: `Paid and secured (${all.length - unpaid})` },
            ]}
          />
          <SearchInput value={q} onChange={setQ} placeholder="Student, room or group" label="Search allocations" className="w-full sm:w-56" />
          <Select aria-label="Block" className="w-auto" value={block} onChange={(e) => setBlock(e.target.value)}>
            <option value="all">All blocks</option>
            {state.blocks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
          <div className="ml-auto"><ExportButton rows={rows} columns={columns} filename={`allocations-${view}`} /></div>
        </Toolbar>
        <DataTable rows={rows} columns={columns} rowKey={({ s }) => s.id} onRowClick={({ s }) => setSelected(s.id)} label="Allocations" />
      </Card>
      <OverrideDrawer studentId={selected} onClose={() => setSelected(null)} />
    </>
  );
}

/** RA-19: move or remove a student. Reason required; impact shown first. */
function OverrideDrawer({ studentId, onClose }: { studentId: string | null; onClose: () => void }) {
  const { state, ix, staff, actions } = useStore();
  const run = useRun();
  const [mode, setMode] = useState<"move" | "remove">("move");
  const [target, setTarget] = useState("");
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const s = studentId ? ix.studentById.get(studentId) : undefined;
  const g = s ? ix.groupByStudent.get(s.id) : undefined;
  const canOverride = !!staff && can(staff.permissions, "allocations", "override");

  const options = useMemo(() => {
    if (!s) return [];
    return state.rooms.filter((r) => {
      if (r.id === g?.roomId || r.manualStatus !== "open") return false;
      if (r.gender !== "mixed" && r.gender !== s.gender) return false;
      const st = roomStatus(ix, r);
      if (st === "held") return false;
      const tg = ix.groupByRoom.get(r.id);
      return !tg || acceptedMembers(tg).length < r.type;
    });
  }, [state.rooms, ix, s, g]);

  const reset = () => {
    setTarget("");
    setReason("");
    setConfirming(false);
    setMode("move");
  };
  if (!s || !g) return <Drawer open={false} onClose={onClose} title="" />;
  const targetRoom = ix.roomById.get(target);
  const targetGroup = target ? ix.groupByRoom.get(target) : undefined;
  const oldRoom = ix.roomById.get(g.roomId!)!;

  const submit = () => {
    const r = mode === "move" ? actions.moveStudent(s.id, target, reason) : actions.removeFromAllocation(s.id, reason);
    if (run(r)) {
      reset();
      onClose();
    }
  };

  return (
    <Drawer
      open={!!studentId}
      onClose={() => { reset(); onClose(); }}
      title={s.name}
      subtitle={<span className="flex items-center gap-2">{s.id} · Room {g.roomId} · {g.code} <StudentStatusBadge status={studentStatus(ix, s)} short /></span>}
      footer={
        canOverride ? (
          confirming ? (
            <>
              <Button variant="ghost" onClick={() => setConfirming(false)}>Back</Button>
              <Button variant={mode === "remove" ? "danger" : "primary"} onClick={submit}>Confirm {mode === "move" ? "move" : "removal"}</Button>
            </>
          ) : (
            <Button disabled={!reason.trim() || (mode === "move" && !target)} onClick={() => setConfirming(true)}>Review change</Button>
          )
        ) : undefined
      }
    >
      {!canOverride ? (
        <p className="text-sm text-text-secondary">Your role can view allocations but not change them.</p>
      ) : !confirming ? (
        <div className="space-y-5">
          <Segmented label="Override type" value={mode} onChange={setMode} options={[{ value: "move", label: "Move to another room" }, { value: "remove", label: "Remove from allocation" }]} />
          {mode === "move" && (
            <Field label="New room" hint={`${options.length} rooms have a free ${s.gender} bed`}>
              {(id) => (
                <Select id={id} value={target} onChange={(e) => setTarget(e.target.value)}>
                  <option value="">Choose a room</option>
                  {options.map((r) => {
                    const tg = ix.groupByRoom.get(r.id);
                    return <option key={r.id} value={r.id}>{r.number} · {r.type} in 1 · {tg ? `${r.type - acceptedMembers(tg).length} free` : "empty"}</option>;
                  })}
                </Select>
              )}
            </Field>
          )}
          <Field label="Reason" hint="Required. Written to the audit log.">{(id) => <Textarea id={id} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Medical request approved by hall tutor" />}</Field>
        </div>
      ) : (
        <div className="space-y-4 text-sm">
          <h3 className="font-semibold">Check the impact</h3>
          {mode === "move" ? (
            <div className="flex items-stretch gap-3">
              <div className="flex-1 rounded-xl border border-border p-3">
                <p className="text-xs text-text-secondary">From</p>
                <p className="font-medium">{oldRoom.number} · {oldRoom.type} in 1</p>
                <p className="mt-1 text-xs text-text-secondary">{acceptedMembers(g).length - 1} of {oldRoom.type} beds left filled. The free bed goes back to the pool.</p>
              </div>
              <ArrowRight className="size-5 self-center text-text-muted" aria-hidden />
              <div className="flex-1 rounded-xl border border-primary/40 bg-primary-soft/40 p-3">
                <p className="text-xs text-text-secondary">To</p>
                <p className="font-medium">{targetRoom?.number} · {targetRoom?.type} in 1</p>
                <p className="mt-1 text-xs text-text-secondary">{(targetGroup ? acceptedMembers(targetGroup).length : 0) + 1} of {targetRoom?.type} beds filled{targetGroup ? `, joins ${targetGroup.code}` : ", new group"}.</p>
              </div>
            </div>
          ) : (
            <div className="flex gap-3 rounded-xl border border-danger/30 bg-danger-soft/40 p-3">
              <UserMinus className="size-5 shrink-0 text-danger" aria-hidden />
              <p>{s.name} leaves {g.code} and room {g.roomId}. Their bed returns to the pool. Any payment stays on record for a refund decision.</p>
            </div>
          )}
          {targetRoom && targetRoom.type !== oldRoom.type && mode === "move" && (
            <p className="rounded-lg bg-warning-soft px-3 py-2 text-warning">Fee changes from {ghs(state.settings.fees[oldRoom.type])} to {ghs(state.settings.fees[targetRoom.type])}. Finance will need to settle the difference.</p>
          )}
          <p><span className="text-text-secondary">Reason:</span> {reason}</p>
        </div>
      )}
    </Drawer>
  );
}
