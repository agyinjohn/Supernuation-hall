"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { CheckCircle2, Crown, Hourglass, Users, UserX, XCircle } from "lucide-react";
import { Kpi } from "@/components/admin/kpi";
import { Drawer } from "@/components/ui/overlays";
import { Card, PageHeader, SearchInput, Segmented } from "@/components/ui/primitives";
import { Badge, PaidProgress, StudentStatusBadge } from "@/components/ui/status";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { acceptedMembers, isFull, paidCount, studentStatus } from "@/lib/derive";
import { fmtDateTime, fmtDuration, roomTypeLabel } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Group } from "@/lib/types";

type Filter = "all" | "incomplete" | "full" | "room" | "hold" | "unpaid";

export default function GroupsPage() {
  const { state, ix, now } = useStore();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string | null>(params.get("q")?.startsWith("GRP-") ? state.groups.find((g) => g.code === params.get("q"))?.id ?? null : null);

  const ungrouped = state.students.filter((s) => s.registered && s.eligible && !ix.groupByStudent.has(s.id)).length;
  const full = state.groups.filter(isFull).length;

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return state.groups
      .filter((g) => {
        if (term) {
          const names = g.members.map((m) => `${m.studentId} ${ix.studentById.get(m.studentId)?.name ?? ""}`.toLowerCase()).join(" ");
          if (!g.code.toLowerCase().includes(term) && !names.includes(term) && !(g.roomId ?? "").toLowerCase().includes(term)) return false;
        }
        switch (filter) {
          case "incomplete": return !isFull(g);
          case "full": return isFull(g);
          case "room": return !!g.roomId;
          case "hold": return !!g.hold && g.hold.expiresAt > now;
          case "unpaid": return !!g.roomId && paidCount(ix, g) < acceptedMembers(g).length;
          default: return true;
        }
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [state.groups, ix, q, filter, now]);

  const columns: Column<Group>[] = [
    { key: "code", header: "Group", cell: (g) => <span className="font-medium">{g.code}</span>, csv: (g) => g.code },
    { key: "type", header: "Room type", cell: (g) => roomTypeLabel(g.type), csv: (g) => roomTypeLabel(g.type) },
    { key: "leader", header: "Leader", cell: (g) => ix.studentById.get(g.leaderId)?.name, csv: (g) => ix.studentById.get(g.leaderId)?.name ?? "" },
    {
      key: "members",
      header: "Members",
      cell: (g) => {
        const n = acceptedMembers(g).length;
        const invited = g.members.length - n;
        return (
          <span className="tabular">
            {n} / {g.type}
            {invited > 0 && <span className="ml-1 text-xs text-text-secondary">+{invited} invited</span>}
          </span>
        );
      },
      csv: (g) => `${acceptedMembers(g).length}/${g.type}`,
    },
    {
      key: "room",
      header: "Room",
      cell: (g) =>
        g.roomId ? (
          g.roomId
        ) : g.hold && g.hold.expiresAt > now ? (
          <Badge tone="warning" icon={Hourglass}>{g.hold.roomId} · {fmtDuration(g.hold.expiresAt - now)}</Badge>
        ) : (
          <span className="text-text-muted">Not chosen</span>
        ),
      csv: (g) => g.roomId ?? "",
    },
    {
      key: "pay",
      header: "Payment",
      cell: (g) => (g.roomId ? <PaidProgress paid={paidCount(ix, g)} total={acceptedMembers(g).length} /> : <span className="text-xs text-text-muted">After room is chosen</span>),
      csv: (g) => (g.roomId ? `${paidCount(ix, g)}/${acceptedMembers(g).length} paid` : ""),
    },
  ];

  return (
    <>
      <PageHeader title="Groups & pairing" description="Phase 1: students form groups that match a room type, then choose a room." />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Groups formed" value={String(state.groups.length)} icon={Users} />
        <Kpi label="Full groups" value={String(full)} icon={CheckCircle2} tone="success" />
        <Kpi label="Incomplete" value={String(state.groups.length - full)} icon={Hourglass} tone="warning" />
        <Kpi label="Registered, no group" value={String(ungrouped)} icon={UserX} tone="neutral" href="/admin/students?q=" />
      </div>
      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Group code, student or room" label="Search groups" className="w-full sm:w-64" />
          <Segmented
            label="Quick filters"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "incomplete", label: "Incomplete" },
              { value: "full", label: "Full" },
              { value: "hold", label: "Hold active" },
              { value: "room", label: "Room chosen" },
              { value: "unpaid", label: "Unpaid members" },
            ]}
          />
          <div className="ml-auto"><ExportButton rows={rows} columns={columns} filename="groups" /></div>
        </Toolbar>
        <DataTable rows={rows} columns={columns} rowKey={(g) => g.id} onRowClick={(g) => setSelected(g.id)} label="Groups" />
      </Card>
      <GroupDrawer groupId={selected} onClose={() => setSelected(null)} />
    </>
  );
}

function GroupDrawer({ groupId, onClose }: { groupId: string | null; onClose: () => void }) {
  const { state, ix, now } = useStore();
  const g = state.groups.find((x) => x.id === groupId);
  if (!g) return <Drawer open={false} onClose={onClose} title="" />;
  const leader = ix.studentById.get(g.leaderId)!;
  const room = g.roomId ? ix.roomById.get(g.roomId) : undefined;
  const checks = g.members.map((m) => {
    const s = ix.studentById.get(m.studentId)!;
    const problems: string[] = [];
    if (!s.eligible) problems.push("not on the eligible list");
    if (s.gender !== leader.gender) problems.push("different gender from leader");
    if (room && room.gender !== "mixed" && room.gender !== s.gender) problems.push("room is for a different gender");
    return { s, problems };
  });
  const failing = checks.filter((c) => c.problems.length);

  return (
    <Drawer
      open={!!groupId}
      onClose={onClose}
      title={`${g.code} · ${roomTypeLabel(g.type)}`}
      subtitle={`Created ${fmtDateTime(g.createdAt)} · share code ${g.shareCode}`}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-background p-3">
            <p className="text-xs text-text-secondary">Members</p>
            <p className="mt-0.5 font-medium">{acceptedMembers(g).length} of {g.type} accepted</p>
          </div>
          <div className="rounded-lg bg-background p-3">
            <p className="text-xs text-text-secondary">Room</p>
            <p className="mt-0.5 font-medium">
              {g.roomId ? `${g.roomId}, confirmed ${fmtDateTime(g.confirmedAt!)}` : g.hold && g.hold.expiresAt > now ? `Holding ${g.hold.roomId} (${fmtDuration(g.hold.expiresAt - now)} left)` : "Not chosen"}
            </p>
          </div>
        </div>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Members and payment</h3>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {g.members.map((m) => {
              const s = ix.studentById.get(m.studentId)!;
              return (
                <li key={m.studentId} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-medium">
                      {s.name}
                      {g.leaderId === s.id && <Crown className="size-3.5 text-accent" aria-label="Group leader" />}
                    </span>
                    <span className="text-xs text-text-secondary">{s.id} · Level {s.level}</span>
                  </span>
                  {m.state === "invited" ? <Badge tone="muted" icon={Hourglass}>Invitation pending</Badge> : <StudentStatusBadge status={studentStatus(ix, s)} short />}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-text-secondary">Each member pays for their own bed. A group is not secured until every member has paid.</p>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Eligibility checks</h3>
          {failing.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2 className="size-4" aria-hidden /> All members pass gender, level and eligibility rules.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {failing.map((c) => (
                <li key={c.s.id} className="flex items-start gap-2 text-danger"><XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{c.s.name}: {c.problems.join(", ")}</li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border p-4 text-sm">
          <p className="font-medium">Need to correct this group?</p>
          <p className="mt-1 text-text-secondary">Move or remove a member from the allocations page. Every override needs a reason and is written to the audit log.</p>
          <Link href={`/admin/allocations?q=${g.code}`} className="mt-2 inline-block text-xs font-medium text-primary hover:underline">Open in allocations</Link>
        </section>
      </div>
    </Drawer>
  );
}
