"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Upload } from "lucide-react";
import { StudentDrawer } from "@/components/admin/student-drawer";
import { Dialog, useRun } from "@/components/ui/overlays";
import { Button, Card, PageHeader, SearchInput, Select, Textarea } from "@/components/ui/primitives";
import { Badge, STUDENT_STATUS, StudentStatusBadge } from "@/components/ui/status";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { studentStatus } from "@/lib/derive";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { Student, StudentStatus } from "@/lib/types";
import { Ban } from "lucide-react";

export default function StudentsPage() {
  const { state, ix, staff } = useStore();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [level, setLevel] = useState("all");
  const [gender, setGender] = useState("all");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return state.students.filter(
      (s) =>
        (!term || s.id.includes(term) || s.name.toLowerCase().includes(term) || s.phone.includes(term)) &&
        (level === "all" || s.level === +level) &&
        (gender === "all" || s.gender === gender) &&
        (status === "all" || (status === "ineligible" ? !s.eligible : studentStatus(ix, s) === status)),
    );
  }, [state.students, ix, q, level, gender, status]);

  const columns: Column<Student>[] = [
    {
      key: "name",
      header: "Student",
      cell: (s) => (
        <span>
          <span className="block font-medium">{s.name}</span>
          <span className="text-xs text-text-secondary">{s.id}</span>
        </span>
      ),
      csv: (s) => s.name,
    },
    { key: "id", header: "Student ID", cell: (s) => s.id, className: "hidden", csv: (s) => s.id },
    { key: "phone", header: "Phone", cell: (s) => <span className="tabular">{s.phone}</span>, csv: (s) => s.phone },
    { key: "prog", header: "Programme", cell: (s) => s.programme, className: "hidden lg:table-cell", csv: (s) => s.programme },
    { key: "level", header: "Level", cell: (s) => s.level, csv: (s) => s.level },
    { key: "group", header: "Group", cell: (s) => ix.groupByStudent.get(s.id)?.code ?? <span className="text-text-muted">—</span>, csv: (s) => ix.groupByStudent.get(s.id)?.code ?? "" },
    { key: "room", header: "Room", cell: (s) => ix.groupByStudent.get(s.id)?.roomId ?? <span className="text-text-muted">—</span>, csv: (s) => ix.groupByStudent.get(s.id)?.roomId ?? "" },
    {
      key: "status",
      header: "Status",
      cell: (s) => (s.eligible ? <StudentStatusBadge status={studentStatus(ix, s)} short /> : <Badge tone="danger" icon={Ban}>Not eligible</Badge>),
      csv: (s) => (s.eligible ? STUDENT_STATUS[studentStatus(ix, s)].label : "Not eligible"),
    },
  ];

  return (
    <>
      <PageHeader
        title="Students"
        description={`${state.students.filter((s) => s.registered).length} registered of ${state.students.length} on record`}
        actions={staff && can(staff.permissions, "students", "edit") && <Button variant="secondary" icon={<Upload className="size-4" aria-hidden />} onClick={() => setImporting(true)}>Import eligible list</Button>}
      />
      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Name, student ID or phone" label="Search students" className="w-full sm:w-72" />
          <Select aria-label="Level" className="w-32" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="all">All levels</option>
            {[100, 200, 300, 400].map((l) => <option key={l} value={l}>Level {l}</option>)}
          </Select>
          <Select aria-label="Gender" className="w-32" value={gender} onChange={(e) => setGender(e.target.value)}>
            <option value="all">All genders</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </Select>
          <Select aria-label="Status" className="w-52" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            {(Object.keys(STUDENT_STATUS) as StudentStatus[]).filter((s) => !["checked_in", "checked_out"].includes(s)).map((s) => (
              <option key={s} value={s}>{STUDENT_STATUS[s].label}</option>
            ))}
            <option value="ineligible">Not eligible</option>
          </Select>
          <div className="ml-auto"><ExportButton rows={rows} columns={columns} filename="students" /></div>
        </Toolbar>
        <DataTable rows={rows} columns={columns} rowKey={(s) => s.id} onRowClick={(s) => setSelected(s.id)} label="Students" />
      </Card>
      <StudentDrawer studentId={selected} onClose={() => setSelected(null)} />
      <ImportEligibleDialog open={importing} onClose={() => setImporting(false)} />
    </>
  );
}

function ImportEligibleDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, actions } = useStore();
  const run = useRun();
  const [text, setText] = useState("");
  const ids = [...new Set(text.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean))];
  const known = new Set(state.students.map((s) => s.id));
  const unknown = ids.filter((id) => !known.has(id));
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Import eligible-student list"
      description="Only students on this list can register while the list is active (RA-07)."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button disabled={ids.length === unknown.length} onClick={() => run(actions.importEligible(ids)) && (setText(""), onClose())}>
            Mark {ids.length - unknown.length} eligible
          </Button>
        </>
      }
    >
      <Textarea aria-label="Student IDs" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste student IDs, one per line or separated by commas" className="min-h-40 font-mono text-xs" />
      {ids.length > 0 && (
        <p className="mt-3 text-sm">
          {ids.length} IDs found · <span className="text-success">{ids.length - unknown.length} match student records</span>
          {unknown.length > 0 && <span className="text-danger"> · {unknown.length} not found: {unknown.slice(0, 5).join(", ")}{unknown.length > 5 ? "…" : ""}</span>}
        </p>
      )}
    </Dialog>
  );
}
