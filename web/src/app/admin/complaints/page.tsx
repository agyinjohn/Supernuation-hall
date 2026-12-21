"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, EyeOff, Inbox, MessageSquareText, Send, Timer, UserCheck } from "lucide-react";
import { Kpi } from "@/components/admin/kpi";
import { COMPLAINT_CATEGORY, COMPLAINT_STATUS, StatusBadge, complaintWhere } from "@/components/extras";
import { Drawer, useRun } from "@/components/ui/overlays";
import { Button, Card, Field, PageHeader, SearchInput, Select, Textarea, UnderlineTabs, cx } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/status";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { fmtDateTime, timeAgo } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { Complaint, ComplaintCategory } from "@/lib/types";

type Tab = "open" | "resolved" | "all";

export default function ComplaintsPage() {
  const { state, ix, staff, now } = useStore();
  const [tab, setTab] = useState<Tab>("open");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [owner, setOwner] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const staffName = (id?: string) => state.staff.find((x) => x.id === id)?.name;

  const open = state.complaints.filter((c) => c.status !== "resolved");
  const resolved = state.complaints.filter((c) => c.resolvedAt);
  const avgDays = resolved.length ? resolved.reduce((a, c) => a + (c.resolvedAt! - c.createdAt), 0) / resolved.length / 86_400_000 : 0;
  const anon = state.complaints.filter((c) => c.anonymous).length;

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return state.complaints
      .filter((c) => (tab === "open" ? c.status !== "resolved" : tab === "resolved" ? c.status === "resolved" : true))
      .filter((c) => category === "all" || c.category === category)
      .filter((c) => (owner === "all" ? true : owner === "none" ? !c.assigneeId : owner === "me" ? c.assigneeId === staff?.id : c.assigneeId === owner))
      .filter((c) => {
        const who = c.anonymous ? "" : ix.studentById.get(c.studentId)?.name ?? "";
        return !term || `${c.code} ${c.subject} ${who}`.toLowerCase().includes(term);
      })
      .sort((a, b) => (tab === "open" ? (a.status === b.status ? a.createdAt - b.createdAt : a.status === "received" ? -1 : 1) : b.updatedAt - a.updatedAt));
  }, [state.complaints, tab, q, category, owner, staff, ix]);

  const from = (c: Complaint) =>
    c.anonymous ? <Badge tone="neutral" icon={EyeOff}>Anonymous</Badge> : <span>{ix.studentById.get(c.studentId)?.name}</span>;

  const columns: Column<Complaint>[] = [
    {
      key: "subject",
      header: "Complaint",
      cell: (c) => (
        <span className="block max-w-[320px]">
          <span className="block truncate font-medium">{c.subject}</span>
          <span className="text-xs text-text-secondary">{c.code} · {COMPLAINT_CATEGORY[c.category].label}{complaintWhere(c) ? ` · ${complaintWhere(c)}` : ""}</span>
        </span>
      ),
      csv: (c) => `${c.code} ${c.subject}`,
    },
    { key: "from", header: "From", cell: from, csv: (c) => (c.anonymous ? "Anonymous" : ix.studentById.get(c.studentId)?.name ?? "") },
    { key: "owner", header: "Assigned to", cell: (c) => staffName(c.assigneeId) ?? <span className="text-text-muted">Nobody yet</span>, csv: (c) => staffName(c.assigneeId) ?? "" },
    { key: "status", header: "Status", cell: (c) => <StatusBadge meta={COMPLAINT_STATUS[c.status]} />, csv: (c) => COMPLAINT_STATUS[c.status].label },
    {
      key: "updated",
      header: "Last update",
      cell: (c) => {
        const last = c.messages[c.messages.length - 1];
        return (
          <span className="whitespace-nowrap">
            {timeAgo(c.updatedAt, now)}
            {last.from === "student" && c.status === "reviewing" && <span className="block text-xs text-warning">Student waiting</span>}
          </span>
        );
      },
      csv: (c) => fmtDateTime(c.updatedAt),
    },
  ];

  return (
    <>
      <PageHeader title="Complaints" description="Reports from students to hall management. Anonymous reports never show who sent them." />

      <section aria-label="Complaint figures" className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="New" value={String(state.complaints.filter((c) => c.status === "received").length)} context="Not yet picked up" icon={Inbox} tone="warning" />
        <Kpi label="Being looked at" value={String(state.complaints.filter((c) => c.status === "reviewing").length)} context={`${open.filter((c) => c.status === "reviewing" && c.messages[c.messages.length - 1].from === "student").length} waiting on a reply from staff`} icon={UserCheck} tone="info" />
        <Kpi label="Resolved" value={String(resolved.length)} context={`${avgDays.toFixed(1)} days on average`} icon={Timer} tone="success" />
        <Kpi label="Sent anonymously" value={`${state.complaints.length ? Math.round((anon / state.complaints.length) * 100) : 0}%`} context={`${anon} of ${state.complaints.length} complaints`} icon={EyeOff} tone="neutral" />
      </section>

      <div className="mb-4">
        <UnderlineTabs
          label="Complaint views"
          value={tab}
          onChange={setTab}
          options={[
            { value: "open", label: `Open · ${open.length}` },
            { value: "resolved", label: `Resolved · ${resolved.length}` },
            { value: "all", label: "All" },
          ]}
        />
      </div>

      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Subject, CP code or student" label="Search complaints" className="w-full sm:w-64" />
          <Select aria-label="Category" className="w-auto" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All categories</option>
            {(Object.keys(COMPLAINT_CATEGORY) as ComplaintCategory[]).map((c) => <option key={c} value={c}>{COMPLAINT_CATEGORY[c].label}</option>)}
          </Select>
          <Select aria-label="Assigned to" className="w-auto" value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="all">Anyone</option>
            <option value="me">Assigned to me</option>
            <option value="none">Not assigned</option>
          </Select>
          <div className="ml-auto"><ExportButton rows={rows} columns={columns} filename={`complaints-${tab}`} /></div>
        </Toolbar>
        <DataTable rows={rows} columns={columns} rowKey={(c) => c.id} label="Complaints" onRowClick={(c) => setSelected(c.id)} empty="No complaints here." />
      </Card>

      <ComplaintDrawer id={selected} onClose={() => setSelected(null)} />
    </>
  );
}

function ComplaintDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { state, ix, staff, actions } = useStore();
  const run = useRun();
  const [reply, setReply] = useState("");
  const c = state.complaints.find((x) => x.id === id);
  if (!c) return <Drawer open={false} onClose={onClose} title="" />;
  const canEdit = !!staff && can(staff.permissions, "complaints", "edit");
  const owners = state.staff.filter((x) => x.active && (x.role === "hall_master" || x.role === "hall_officer"));
  const st = c.anonymous ? undefined : ix.studentById.get(c.studentId);
  const close = () => { setReply(""); onClose(); };

  return (
    <Drawer
      open={!!id}
      onClose={close}
      title={c.subject}
      subtitle={`${c.code} · ${COMPLAINT_CATEGORY[c.category].label} · sent ${fmtDateTime(c.createdAt)}`}
      footer={
        canEdit && (
          <div className="flex w-full flex-col gap-2">
            <Field label={c.status === "resolved" ? "Note to the student" : "Reply or resolution note"}>
              {(fid) => <Textarea id={fid} rows={3} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={c.anonymous ? "The student sees this. They stay anonymous." : "The student sees this."} />}
            </Field>
            <div className="flex justify-end gap-2">
              {c.status === "resolved" ? (
                <Button variant="secondary" onClick={() => run(actions.setComplaintStatus(c.id, "reviewing", reply)) && setReply("")}>Reopen</Button>
              ) : (
                <Button variant="secondary" icon={<CheckCircle2 className="size-4" aria-hidden />} onClick={() => run(actions.setComplaintStatus(c.id, "resolved", reply)) && setReply("")}>Mark resolved</Button>
              )}
              <Button icon={<Send className="size-4" aria-hidden />} onClick={() => run(actions.staffReplyComplaint(c.id, reply)) && setReply("")}>Send reply</Button>
            </div>
          </div>
        )
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge meta={COMPLAINT_STATUS[c.status]} />
          {c.anonymous && <Badge tone="neutral" icon={EyeOff}>Anonymous</Badge>}
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border p-4 text-sm">
          <div>
            <dt className="text-xs text-text-secondary">From</dt>
            <dd className="font-medium">{st ? `${st.name} · ${st.id}` : "Anonymous student"}</dd>
          </div>
          <div>
            <dt className="text-xs text-text-secondary">Where</dt>
            <dd className="font-medium">{complaintWhere(c) || <span className="font-normal text-text-secondary">{c.anonymous ? "Not given. The student's block is hidden to keep them anonymous." : "Not given"}</span>}</dd>
          </div>
          <div className="col-span-2">
            <dt className="mb-1 text-xs text-text-secondary">Assigned to</dt>
            <dd>
              {canEdit ? (
                <Select aria-label="Assign to" value={c.assigneeId ?? ""} onChange={(e) => run(actions.assignComplaint(c.id, e.target.value))}>
                  <option value="">Nobody yet</option>
                  {owners.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </Select>
              ) : (
                <span className="font-medium">{state.staff.find((x) => x.id === c.assigneeId)?.name ?? "Nobody yet"}</span>
              )}
            </dd>
          </div>
        </dl>

        <section aria-labelledby="thread">
          <h3 id="thread" className="mb-3 flex items-center gap-1.5 text-sm font-semibold"><MessageSquareText className="size-4" aria-hidden /> Conversation</h3>
          <ol className="space-y-3">
            {c.messages.map((m, i) => (
              <li key={i} className={cx("max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm", m.from === "staff" ? "ml-auto bg-primary-soft" : "bg-background")}>
                <p className="whitespace-pre-line">{m.text}</p>
                <p className="mt-1 text-[11px] text-text-secondary">{m.from === "staff" ? m.author : st ? st.name : "Student"} · {fmtDateTime(m.at)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Drawer>
  );
}
