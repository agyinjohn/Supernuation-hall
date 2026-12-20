"use client";

import Link from "next/link";
import { useState } from "react";
import { Crown } from "lucide-react";
import { Drawer } from "@/components/ui/overlays";
import { UnderlineTabs } from "@/components/ui/primitives";
import { PaymentStatusBadge, StudentStatusBadge } from "@/components/ui/status";
import { acceptedMembers, studentStatus } from "@/lib/derive";
import { CHANNEL_LABEL, fmtDateTime, ghs, roomTypeLabel } from "@/lib/format";
import { useStore } from "@/lib/store";

/** Student profile (guide screen 6). Tabs: overview, group, payments. */
export function StudentDrawer({ studentId, onClose }: { studentId: string | null; onClose: () => void }) {
  const { state, ix } = useStore();
  const [tab, setTab] = useState<"overview" | "group" | "payments" | "history">("overview");
  const s = studentId ? ix.studentById.get(studentId) : undefined;
  if (!s) return <Drawer open={false} onClose={onClose} title="" />;
  const g = ix.groupByStudent.get(s.id);
  const invites = ix.invitesByStudent.get(s.id) ?? [];
  const payments = ix.paymentsByStudent.get(s.id) ?? [];
  const audit = state.audit.filter((a) => a.target.includes(s.id));

  return (
    <Drawer
      open={!!studentId}
      onClose={() => { setTab("overview"); onClose(); }}
      title={s.name}
      subtitle={<span className="flex flex-wrap items-center gap-2">{s.id} · Level {s.level} <StudentStatusBadge status={studentStatus(ix, s)} /></span>}
    >
      <UnderlineTabs
        label="Student profile"
        value={tab}
        onChange={setTab}
        options={[
          { value: "overview", label: "Overview" },
          { value: "group", label: "Group" },
          { value: "payments", label: `Payments (${payments.length})` },
          { value: "history", label: "Notes & history" },
        ]}
      />
      <div className="pt-4">
        {tab === "overview" && (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {[
              ["Phone", s.phone],
              ["Email", s.email],
              ["Programme", s.programme],
              ["Gender", s.gender === "male" ? "Male" : "Female"],
              ["Eligible", s.eligible ? "Yes, on this year's list" : "No, not on the eligible list"],
              ["Registered", s.registered ? "Yes" : "Not yet"],
              ["Room", g?.roomId ?? "None"],
              ["Group", g?.code ?? "None"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-text-secondary">{k}</dt>
                <dd className="mt-0.5 break-words">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {tab === "group" &&
          (g ? (
            <div className="space-y-3">
              <p className="text-sm">
                <Link href={`/admin/groups?q=${g.code}`} className="font-medium text-primary hover:underline">{g.code}</Link> · {roomTypeLabel(g.type)} · {acceptedMembers(g).length} of {g.type} members · {g.roomId ? `Room ${g.roomId}` : g.hold ? `Holding ${g.hold.roomId}` : "No room yet"}
              </p>
              <ul className="divide-y divide-border rounded-xl border border-border">
                {g.members.map((m) => {
                  const ms = ix.studentById.get(m.studentId)!;
                  return (
                    <li key={m.studentId} className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm">
                      <span className="flex items-center gap-1.5">
                        {ms.name}
                        {g.leaderId === ms.id && <Crown className="size-3.5 text-accent" aria-label="Leader" />}
                        {m.state === "invited" && <span className="text-xs text-text-muted">(invited)</span>}
                      </span>
                      {m.state === "accepted" && <StudentStatusBadge status={studentStatus(ix, ms)} short />}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-text-secondary">
              Not in a group.{invites.length > 0 && ` Has ${invites.length} pending invitation${invites.length > 1 ? "s" : ""} (${invites.map((i) => i.code).join(", ")}).`}
            </p>
          ))}
        {tab === "payments" &&
          (payments.length ? (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm">
                  <span>
                    <span className="font-medium tabular">{ghs(p.amount)}</span> · {CHANNEL_LABEL[p.channel]}
                    <span className="block text-xs text-text-secondary">{fmtDateTime(p.createdAt)} · {p.receiptNo ?? p.reference}</span>
                  </span>
                  <PaymentStatusBadge status={p.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text-secondary">No payments yet.</p>
          ))}
        {tab === "history" &&
          (audit.length ? (
            <ul className="space-y-2 text-sm">
              {audit.map((a) => (
                <li key={a.id} className="rounded-lg bg-background px-3 py-2">
                  <p>{a.action}: {a.target}</p>
                  <p className="text-xs text-text-secondary">{a.actor} · {fmtDateTime(a.at)}{a.reason ? ` · ${a.reason}` : ""}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text-secondary">No staff actions on this student. Allocation history across years arrives with Release 2.</p>
          ))}
      </div>
    </Drawer>
  );
}
