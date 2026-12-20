"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Drawer, useRun } from "@/components/ui/overlays";
import { Button, Card, Checkbox, Field, Input, PageHeader, Select } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/status";
import { DataTable, Toolbar, type Column } from "@/components/ui/table";
import { fmtDateTime } from "@/lib/format";
import { ALL_ACTIONS, ALL_MODULES, MODULE_LABEL, ROLE_LABEL, can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { Action, Module, PermissionSet, Staff, StaffRole } from "@/lib/types";
import { CheckCircle2, CircleSlash } from "lucide-react";

export default function StaffPage() {
  const { state, staff } = useStore();
  const [editing, setEditing] = useState<Staff | "new" | null>(null);
  const canEdit = !!staff && can(staff.permissions, "staff", "edit");

  const columns: Column<Staff>[] = [
    { key: "name", header: "Name", cell: (s) => <span><span className="block font-medium">{s.name}</span><span className="text-xs text-text-secondary">{s.email}</span></span> },
    { key: "role", header: "Role", cell: (s) => ROLE_LABEL[s.role] },
    { key: "blocks", header: "Blocks", cell: (s) => (s.blocks.length ? s.blocks.map((b) => `Block ${b}`).join(", ") : "All blocks") },
    { key: "status", header: "Account", cell: (s) => (s.active ? <Badge tone="success" icon={CheckCircle2}>Active</Badge> : <Badge tone="muted" icon={CircleSlash}>Deactivated</Badge>) },
    { key: "last", header: "Last active", cell: (s) => (s.lastActiveAt ? fmtDateTime(s.lastActiveAt) : "Never signed in") },
  ];

  return (
    <>
      <PageHeader
        title="Staff & permissions"
        description="Each officer sees only the modules, actions and blocks assigned here (RA-18). The server enforces the same rules."
        actions={canEdit && <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setEditing("new")}>Add staff</Button>}
      />
      <Card>
        <Toolbar><p className="text-xs text-text-secondary">{state.staff.filter((s) => s.active).length} active accounts</p></Toolbar>
        <DataTable rows={state.staff} columns={columns} rowKey={(s) => s.id} onRowClick={canEdit ? (s) => setEditing(s) : undefined} label="Staff accounts" />
      </Card>
      {editing && <StaffEditor initial={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function StaffEditor({ initial, onClose }: { initial: Staff | null; onClose: () => void }) {
  const { state, staff: me, actions } = useStore();
  const run = useRun();
  const [name, setName] = useState(initial?.name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [role, setRole] = useState<StaffRole>(initial?.role ?? "hall_officer");
  const [blocks, setBlocks] = useState<string[]>(initial?.blocks ?? []);
  const [active, setActive] = useState(initial?.active ?? true);
  const [perms, setPerms] = useState<PermissionSet>(initial?.permissions ?? actions.roleTemplate("hall_officer"));
  const isSelf = initial?.id === me?.id;
  const locked = role === "hall_master";

  const toggle = (m: Module, a: Action, v: boolean) => {
    const cur = perms[m] ?? [];
    let next = v ? [...new Set([...cur, a])] : cur.filter((x) => x !== a);
    if (v && a !== "view") next = [...new Set([...next, "view" as Action])];
    if (!v && a === "view") next = [];
    setPerms({ ...perms, [m]: next });
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title={initial ? `Edit ${initial.name}` : "Add staff account"}
      subtitle={initial ? ROLE_LABEL[initial.role] : "They get an email to set a password, then sign in with a one-time code."}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={() => run(actions.saveStaff({ id: initial?.id, name, email, role, blocks, active, permissions: perms })) && onClose()}>
            {initial ? "Save changes" : "Create account"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
          <Field label="Email">{(id) => <Input id={id} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
          <Field label="Role" hint="Choosing a role applies its permission template.">
            {(id) => (
              <Select id={id} value={role} disabled={isSelf} onChange={(e) => { const r = e.target.value as StaffRole; setRole(r); setPerms(actions.roleTemplate(r)); }}>
                {(Object.keys(ROLE_LABEL) as StaffRole[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </Select>
            )}
          </Field>
          <div className="flex items-end pb-2">
            <Checkbox label="Account active" checked={active} onChange={setActive} disabled={isSelf} />
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 text-xs font-medium">Blocks</legend>
          <div className="flex flex-wrap gap-4">
            <Checkbox label="All blocks" checked={blocks.length === 0} onChange={() => setBlocks([])} />
            {state.blocks.map((b) => (
              <Checkbox key={b.id} label={b.name} checked={blocks.includes(b.id)} onChange={(v) => setBlocks(v ? [...blocks, b.id] : blocks.filter((x) => x !== b.id))} />
            ))}
          </div>
        </fieldset>

        <div>
          <p className="mb-2 text-xs font-medium">Permissions</p>
          {locked && <p className="mb-2 text-xs text-text-secondary">The Hall Master always has full access.</p>}
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-background text-left text-text-secondary">
                  <th className="px-3 py-2 font-medium">Module</th>
                  {ALL_ACTIONS.map((a) => <th key={a} className="px-2 py-2 text-center font-medium capitalize">{a}</th>)}
                </tr>
              </thead>
              <tbody>
                {ALL_MODULES.map((m) => (
                  <tr key={m} className="border-t border-border">
                    <td className="px-3 py-1.5">{MODULE_LABEL[m]}</td>
                    {ALL_ACTIONS.map((a) => (
                      <td key={a} className="px-2 py-1.5 text-center">
                        <input
                          type="checkbox"
                          className="size-4 accent-[var(--primary)]"
                          aria-label={`${MODULE_LABEL[m]}: ${a}`}
                          checked={perms[m]?.includes(a) ?? false}
                          disabled={locked || (role === "executive" && a !== "view" && a !== "export")}
                          onChange={(e) => toggle(m, a, e.target.checked)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {role === "executive" && <p className="mt-2 text-xs text-text-secondary">Executive viewers are read-only: view and export only.</p>}
        </div>
      </div>
    </Drawer>
  );
}
