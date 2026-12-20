"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Banknote, CheckCircle2, Clock, Plus, RotateCcw, XCircle } from "lucide-react";
import { Kpi } from "@/components/admin/kpi";
import { Dialog, Drawer, useRun } from "@/components/ui/overlays";
import { Button, Card, Field, Input, PageHeader, SearchInput, Select, Textarea } from "@/components/ui/primitives";
import { PAYMENT_STATUS, PaymentStatusBadge } from "@/components/ui/status";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { feeFor, totals } from "@/lib/derive";
import { CHANNEL_LABEL, fmtDateTime, ghs } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { Payment, PaymentChannel, PaymentStatus } from "@/lib/types";

export default function PaymentsPage() {
  const { state, ix, staff } = useStore();
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(params.get("status") ?? "all");
  const [channel, setChannel] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const t = totals(state, ix);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return state.payments.filter((p) => {
      if (status !== "all" && p.status !== status) return false;
      if (channel !== "all" && p.channel !== channel) return false;
      if (!term) return true;
      const s = ix.studentById.get(p.studentId);
      return p.studentId.includes(term) || p.reference.toLowerCase().includes(term) || (p.receiptNo ?? "").toLowerCase().includes(term) || (s?.name.toLowerCase().includes(term) ?? false);
    });
  }, [state.payments, ix, q, status, channel]);

  const sum = (st: PaymentStatus) => state.payments.filter((p) => p.status === st);
  const failed = [...sum("failed"), ...sum("reversed")];

  const columns: Column<Payment>[] = [
    { key: "student", header: "Student", cell: (p) => <span><span className="block font-medium">{ix.studentById.get(p.studentId)?.name}</span><span className="text-xs text-text-secondary">{p.studentId}</span></span>, csv: (p) => `${ix.studentById.get(p.studentId)?.name} (${p.studentId})` },
    { key: "amount", header: "Amount", cell: (p) => <span className="tabular">{ghs(p.amount)}</span>, className: "text-right", csv: (p) => p.amount },
    { key: "channel", header: "Channel", cell: (p) => CHANNEL_LABEL[p.channel], csv: (p) => CHANNEL_LABEL[p.channel] },
    { key: "date", header: "Date", cell: (p) => fmtDateTime(p.createdAt), csv: (p) => fmtDateTime(p.createdAt) },
    { key: "ref", header: "Receipt / reference", cell: (p) => <span className="font-mono text-xs">{p.receiptNo ?? p.reference}</span>, csv: (p) => p.receiptNo ?? p.reference },
    { key: "status", header: "Status", cell: (p) => <PaymentStatusBadge status={p.status} />, csv: (p) => PAYMENT_STATUS[p.status].label },
  ];

  return (
    <>
      <PageHeader
        title="Payments"
        description="A bed is secured only by a verified gateway confirmation or an authorised offline payment."
        actions={staff && can(staff.permissions, "payments", "create") && <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setRecording(true)}>Record bank or manual payment</Button>}
      />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
        <Kpi label="Expected" value={ghs(t.expected)} icon={Banknote} context="Beds with a confirmed room" />
        <Kpi label="Collected" value={ghs(t.collected)} icon={CheckCircle2} tone="success" context={`${sum("success").length} payments`} />
        <Kpi label="Outstanding" value={ghs(t.outstanding)} icon={Clock} tone="warning" context={`Deadline ${fmtDateTime(state.settings.paymentDeadline)}`} />
        <Kpi label="Failed or reversed" value={String(failed.length)} icon={XCircle} tone="neutral" context={ghs(failed.reduce((a, p) => a + p.amount, 0))} />
        <Kpi label="Refunded" value={String(sum("refunded").length)} icon={RotateCcw} tone="neutral" context={ghs(sum("refunded").reduce((a, p) => a + p.amount, 0))} />
      </div>
      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Student, receipt or reference" label="Search payments" className="w-full sm:w-64" />
          <Select aria-label="Status" className="w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            {(Object.keys(PAYMENT_STATUS) as PaymentStatus[]).map((s) => <option key={s} value={s}>{PAYMENT_STATUS[s].label}</option>)}
          </Select>
          <Select aria-label="Channel" className="w-auto" value={channel} onChange={(e) => setChannel(e.target.value)}>
            <option value="all">All channels</option>
            {(Object.keys(CHANNEL_LABEL) as PaymentChannel[]).map((c) => <option key={c} value={c}>{CHANNEL_LABEL[c]}</option>)}
          </Select>
          <div className="ml-auto"><ExportButton rows={rows} columns={columns} filename="payments" /></div>
        </Toolbar>
        <DataTable rows={rows} columns={columns} rowKey={(p) => p.id} onRowClick={(p) => setSelected(p.id)} label="Payments" />
      </Card>
      <PaymentDrawer paymentId={selected} onClose={() => setSelected(null)} />
      <RecordPaymentDialog open={recording} onClose={() => setRecording(false)} />
    </>
  );
}

function PaymentDrawer({ paymentId, onClose }: { paymentId: string | null; onClose: () => void }) {
  const { state, ix } = useStore();
  const p = state.payments.find((x) => x.id === paymentId);
  if (!p) return <Drawer open={false} onClose={onClose} title="" />;
  const s = ix.studentById.get(p.studentId)!;
  const g = ix.groupByStudent.get(s.id);
  const offline = p.channel === "bank" || p.channel === "manual";
  return (
    <Drawer open={!!paymentId} onClose={onClose} title={<span className="flex items-center gap-2"><span className="tabular">{ghs(p.amount)}</span> <PaymentStatusBadge status={p.status} /></span>} subtitle={`${s.name} · ${s.id}`}>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        {[
          ["Channel", CHANNEL_LABEL[p.channel]],
          [offline ? "Bank / slip reference" : "Gateway reference", p.reference],
          ["Receipt number", p.receiptNo ?? "Issued on success"],
          ["Date", fmtDateTime(p.createdAt)],
          ["Room", g?.roomId ?? "None"],
          ["Group", g?.code ?? "None"],
          ...(p.recordedBy ? [["Recorded by", p.recordedBy]] : []),
          ...(p.note ? [["Note", p.note]] : []),
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-text-secondary">{k}</dt>
            <dd className="mt-0.5 break-words">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 rounded-xl border border-border p-4 text-sm">
        <p className="font-medium">Reconciliation</p>
        {offline ? (
          <p className="mt-1 text-text-secondary">Recorded by staff. Match against the bank statement during reconciliation.</p>
        ) : p.status === "success" ? (
          <p className="mt-1 flex items-center gap-1.5 text-success"><CheckCircle2 className="size-4" aria-hidden /> Confirmed by gateway webhook and matches the statement.</p>
        ) : p.status === "pending" ? (
          <p className="mt-1 text-text-secondary">Waiting for the gateway. Unconfirmed payments are re-checked every night.</p>
        ) : (
          <p className="mt-1 text-text-secondary">The gateway reported this payment as {p.status}. The student&apos;s bed was not secured by it.</p>
        )}
      </div>
    </Drawer>
  );
}

function RecordPaymentDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, ix, actions } = useStore();
  const run = useRun();
  const [studentId, setStudentId] = useState("");
  const [amount, setAmount] = useState("");
  const [channel, setChannel] = useState<"bank" | "manual">("bank");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const s = ix.studentById.get(studentId.trim());
  const g = s ? ix.groupByStudent.get(s.id) : undefined;
  const due = s ? feeFor(state, ix, s.id) : 0;

  const close = () => {
    setStudentId(""); setAmount(""); setReference(""); setNote("");
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Record a bank or manual payment"
      description="Use only with a deposit slip or bank statement line. This secures the student's bed."
      footer={
        <>
          <Button variant="ghost" onClick={close}>Cancel</Button>
          <Button type="submit" form="record-pay">Record payment</Button>
        </>
      }
    >
      <form
        id="record-pay"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (run(actions.recordManualPayment({ studentId: studentId.trim(), amount: Number(amount), channel, reference, note }))) close();
        }}
      >
        <Field
          label="Student ID"
          className="sm:col-span-2"
          error={studentId.length >= 8 && !s ? "No student with that ID." : null}
          hint={s ? `${s.name} · ${g?.roomId ? `Room ${g.roomId}, owes ${ghs(due)}` : "No confirmed room yet"}` : undefined}
        >
          {(id) => <Input id={id} value={studentId} onChange={(e) => { setStudentId(e.target.value); const st = ix.studentById.get(e.target.value.trim()); if (st && !amount) setAmount(String(feeFor(state, ix, st.id) || "")); }} inputMode="numeric" required />}
        </Field>
        <Field label="Amount (GHS)">{(id) => <Input id={id} type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} required />}</Field>
        <Field label="Channel">
          {(id) => (
            <Select id={id} value={channel} onChange={(e) => setChannel(e.target.value as "bank" | "manual")}>
              <option value="bank">Bank deposit</option>
              <option value="manual">Manual (cash at bursary)</option>
            </Select>
          )}
        </Field>
        <Field label="Slip or bank reference" className="sm:col-span-2" hint="Checked for duplicates.">{(id) => <Input id={id} value={reference} onChange={(e) => setReference(e.target.value)} required />}</Field>
        <Field label="Note" className="sm:col-span-2">{(id) => <Textarea id={id} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />}</Field>
      </form>
    </Dialog>
  );
}
