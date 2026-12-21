"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, CheckCircle2, Clock, Hourglass, KeyRound, XCircle } from "lucide-react";
import { Kpi } from "@/components/admin/kpi";
import { SWAP_STATUS, StatusBadge } from "@/components/extras";
import { Drawer, useRun } from "@/components/ui/overlays";
import { Button, Card, Field, PageHeader, SearchInput, Textarea, UnderlineTabs, cx } from "@/components/ui/primitives";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { hasPaid, swapChecks } from "@/lib/derive";
import { fmtDateTime, roomTypeLabel, timeAgo } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { SwapRequest } from "@/lib/types";

type Tab = "approval" | "student" | "all";

export default function SwapsPage() {
  const { state, ix, now } = useStore();
  const [tab, setTab] = useState<Tab>("approval");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const name = (id: string) => ix.studentById.get(id)?.name ?? id;

  const count = (s: SwapRequest["status"]) => state.swaps.filter((x) => x.status === s).length;
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const nm = (id: string) => ix.studentById.get(id)?.name ?? id;
    return state.swaps
      .filter((x) => (tab === "approval" ? x.status === "awaiting_approval" : tab === "student" ? x.status === "awaiting_student" : true))
      .filter((x) => !term || `${x.code} ${nm(x.fromId)} ${nm(x.toId)} ${x.fromId} ${x.toId} ${x.fromRoomId} ${x.toRoomId}`.toLowerCase().includes(term))
      .sort((a, b) => (tab === "all" ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));
  }, [state.swaps, tab, q, ix]);

  const columns: Column<SwapRequest>[] = [
    { key: "code", header: "Request", cell: (x) => <span className="font-medium tabular">{x.code}</span>, csv: (x) => x.code },
    {
      key: "students",
      header: "Students",
      cell: (x) => (
        <span className="flex items-center gap-2">
          <span>
            <span className="block font-medium">{name(x.fromId)}</span>
            <span className="text-xs text-text-secondary">{x.fromRoomId}</span>
          </span>
          <ArrowLeftRight className="size-4 shrink-0 text-text-muted" aria-label="swaps with" />
          <span>
            <span className="block font-medium">{name(x.toId)}</span>
            <span className="text-xs text-text-secondary">{x.toRoomId}</span>
          </span>
        </span>
      ),
      csv: (x) => `${name(x.fromId)} (${x.fromRoomId}) <> ${name(x.toId)} (${x.toRoomId})`,
    },
    { key: "type", header: "Room type", cell: (x) => roomTypeLabel(ix.roomById.get(x.fromRoomId)!.type), csv: (x) => roomTypeLabel(ix.roomById.get(x.fromRoomId)!.type) },
    { key: "reason", header: "Reason", cell: (x) => <span className="block max-w-[280px] truncate text-text-secondary">{x.reason}</span>, csv: (x) => x.reason },
    { key: "status", header: "Status", cell: (x) => <StatusBadge meta={SWAP_STATUS[x.status]} />, csv: (x) => SWAP_STATUS[x.status].label },
    { key: "at", header: "Requested", cell: (x) => <span className="whitespace-nowrap">{timeAgo(x.createdAt, now)}</span>, csv: (x) => fmtDateTime(x.createdAt) },
  ];

  return (
    <>
      <PageHeader title="Swaps" description="Students can ask to swap beds after allocation. Both students must agree, then the hall office approves." />

      <section aria-label="Swap figures" className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="To approve" value={String(count("awaiting_approval"))} context="Both students have agreed" icon={Clock} tone={count("awaiting_approval") ? "warning" : "success"} />
        <Kpi label="Waiting for a student" value={String(count("awaiting_student"))} context="The other student hasn't replied" icon={Hourglass} tone="info" />
        <Kpi label="Approved" value={String(count("approved"))} context="Rooms already updated" icon={CheckCircle2} tone="success" />
        <Kpi label="Declined or rejected" value={String(count("declined") + count("rejected"))} context={`${count("cancelled")} cancelled by the student`} icon={XCircle} tone="neutral" />
      </section>

      <div className="mb-4">
        <UnderlineTabs
          label="Swap views"
          value={tab}
          onChange={setTab}
          options={[
            { value: "approval", label: `To approve · ${count("awaiting_approval")}` },
            { value: "student", label: `Waiting for student · ${count("awaiting_student")}` },
            { value: "all", label: `All requests · ${state.swaps.length}` },
          ]}
        />
      </div>

      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Name, ID, room or code" label="Search swaps" className="w-full sm:w-72" />
          <div className="ml-auto"><ExportButton rows={rows} columns={columns} filename="swap-requests" /></div>
        </Toolbar>
        <DataTable rows={rows} columns={columns} rowKey={(x) => x.id} label="Swap requests" onRowClick={(x) => setSelected(x.id)} empty={tab === "approval" ? "No swaps are waiting for approval." : "No swap requests here."} />
      </Card>

      <SwapDrawer swapId={selected} onClose={() => setSelected(null)} />
    </>
  );
}

function SwapDrawer({ swapId, onClose }: { swapId: string | null; onClose: () => void }) {
  const { state, ix, staff, actions } = useStore();
  const run = useRun();
  const [note, setNote] = useState("");
  const sw = state.swaps.find((x) => x.id === swapId);
  if (!sw) return <Drawer open={false} onClose={onClose} title="" />;
  const canApprove = !!staff && can(staff.permissions, "swaps", "approve") && sw.status === "awaiting_approval";
  const checks = swapChecks(state, ix, sw);
  const allOk = checks.every((c) => c.ok);
  const a = ix.studentById.get(sw.fromId)!;
  const b = ix.studentById.get(sw.toId)!;
  const anyIn = !!a.checkIn || !!b.checkIn;
  const close = () => { setNote(""); onClose(); };
  const decide = (approve: boolean) => run(actions.decideSwap(sw.id, approve, note)) && close();

  const timeline = [
    { at: sw.createdAt, text: `${a.name} asked to swap` },
    sw.respondedAt && { at: sw.respondedAt, text: sw.status === "declined" ? `${b.name} declined` : `${b.name} agreed` },
    sw.decidedAt && { at: sw.decidedAt, text: `${sw.status === "approved" ? "Approved" : "Rejected"} by ${sw.decidedBy}${sw.decisionNote ? `: ${sw.decisionNote}` : ""}` },
  ].filter(Boolean) as { at: number; text: string }[];

  return (
    <Drawer
      open={!!swapId}
      onClose={close}
      title={`Swap ${sw.code}`}
      subtitle={`${roomTypeLabel(ix.roomById.get(sw.fromRoomId)!.type)} · requested ${fmtDateTime(sw.createdAt)}`}
      footer={
        canApprove && (
          <div className="flex w-full justify-end gap-2">
            <Button variant="secondary" onClick={() => decide(false)}>Reject</Button>
            <Button disabled={!allOk} onClick={() => decide(true)}>Approve swap</Button>
          </div>
        )
      }
    >
      <div className="space-y-6">
        <StatusBadge meta={SWAP_STATUS[sw.status]} />

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          {[{ st: a, room: sw.fromRoomId, who: "Asked" }, null, { st: b, room: sw.toRoomId, who: "Asked to swap" }].map((x, i) =>
            x ? (
              <div key={i} className="rounded-xl border border-border p-3">
                <p className="text-[11px] text-text-secondary">{x.who}</p>
                <p className="mt-0.5 font-medium leading-tight">{x.st.name}</p>
                <p className="text-xs text-text-secondary tabular">{x.st.id} · Level {x.st.level}</p>
                <p className="mt-2 text-lg font-semibold">{x.room}</p>
                <p className="text-xs text-text-secondary">{hasPaid(ix, x.st.id) ? "Paid" : "Not paid"}{x.st.checkIn ? " · checked in" : ""}</p>
              </div>
            ) : (
              <ArrowLeftRight key={i} className="size-5 text-text-muted" aria-hidden />
            ),
          )}
        </div>

        <section>
          <h3 className="mb-1 text-sm font-semibold">Reason</h3>
          <p className="text-sm">{sw.reason}</p>
        </section>

        {sw.status === "awaiting_approval" && (
          <section>
            <h3 className="mb-2 text-sm font-semibold">Checks</h3>
            <ul className="space-y-1.5">
              {checks.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-sm">
                  {c.ok ? <CheckCircle2 className="size-4 text-success" aria-hidden /> : <XCircle className="size-4 text-danger" aria-hidden />}
                  <span className={cx(!c.ok && "text-danger")}>{c.label}</span>
                  <span className="sr-only">{c.ok ? "passed" : "failed"}</span>
                </li>
              ))}
            </ul>
            {anyIn && (
              <p className="mt-3 flex items-start gap-2 rounded-lg bg-info-soft px-3 py-2 text-sm text-info">
                <KeyRound className="mt-0.5 size-4 shrink-0" aria-hidden /> {a.checkIn && b.checkIn ? "Both students are" : "One student is"} checked in. After approval, swap their keys at the porters&apos; desk.
              </p>
            )}
          </section>
        )}

        <section>
          <h3 className="mb-2 text-sm font-semibold">History</h3>
          <ol className="space-y-2 border-l border-border pl-4">
            {timeline.map((t) => (
              <li key={t.at} className="text-sm">
                <p>{t.text}</p>
                <p className="text-xs text-text-secondary">{fmtDateTime(t.at)}</p>
              </li>
            ))}
          </ol>
        </section>

        {canApprove && (
          <Field label="Note to the students" hint="Required when you reject. Both students see it.">
            {(id) => <Textarea id={id} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}
          </Field>
        )}
      </div>
    </Drawer>
  );
}
