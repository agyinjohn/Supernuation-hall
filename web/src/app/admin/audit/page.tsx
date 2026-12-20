"use client";

import { useMemo, useState } from "react";
import { Lock } from "lucide-react";
import { Card, PageHeader, SearchInput, Select } from "@/components/ui/primitives";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { fmtDateTime } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { AuditEntry } from "@/lib/types";

export default function AuditPage() {
  const { state } = useStore();
  const [q, setQ] = useState("");
  const [actor, setActor] = useState("all");
  const actors = [...new Set(state.audit.map((a) => a.actor))];

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return state.audit.filter(
      (a) => (actor === "all" || a.actor === actor) && (!term || `${a.action} ${a.target} ${a.reason ?? ""}`.toLowerCase().includes(term)),
    );
  }, [state.audit, q, actor]);

  const columns: Column<AuditEntry>[] = [
    { key: "at", header: "When", cell: (a) => <span className="whitespace-nowrap">{fmtDateTime(a.at)}</span>, csv: (a) => fmtDateTime(a.at) },
    {
      key: "actor",
      header: "Who",
      cell: (a) => <span className="whitespace-nowrap"><span className="block">{a.actor}</span><span className="text-xs text-text-secondary">{a.role === "system" ? "Automatic" : a.role === "student" ? "Student" : ROLE_LABEL[a.role]}</span></span>,
      csv: (a) => a.actor,
    },
    { key: "action", header: "Action", cell: (a) => <span className="font-medium">{a.action}</span>, csv: (a) => a.action },
    { key: "target", header: "Record", cell: (a) => a.target, csv: (a) => a.target },
    { key: "reason", header: "Reason", cell: (a) => a.reason ?? <span className="text-text-muted">—</span>, csv: (a) => a.reason ?? "" },
  ];

  return (
    <>
      <PageHeader
        title="Audit log"
        description={<span className="inline-flex items-center gap-1.5"><Lock className="size-3.5" aria-hidden /> Every staff action, newest first. Entries cannot be edited or deleted.</span>}
      />
      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Action, record or reason" label="Search audit log" className="w-full sm:w-72" />
          <Select aria-label="Staff member" className="w-auto" value={actor} onChange={(e) => setActor(e.target.value)}>
            <option value="all">Everyone</option>
            {actors.map((a) => <option key={a} value={a}>{a}</option>)}
          </Select>
          <div className="ml-auto"><ExportButton rows={rows} columns={columns} filename="audit-log" /></div>
        </Toolbar>
        <DataTable rows={rows} columns={columns} rowKey={(a) => a.id} label="Audit log" pageSize={25} />
      </Card>
    </>
  );
}
