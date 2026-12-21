"use client";

import { useRouter } from "next/navigation";
import { History, LogOut, RotateCcw } from "lucide-react";
import { useMe } from "@/components/student/use-me";
import { Button, Card } from "@/components/ui/primitives";
import { PaymentStatusBadge, StudentStatusBadge } from "@/components/ui/status";
import { CHANNEL_LABEL, fmtDate, fmtDateTime, ghs } from "@/lib/format";
import { staysFor } from "@/lib/derive";
import { StudentTitle } from "@/components/student/page-title";

export default function Profile() {
  const { me, status, payments, actions, state, ix } = useMe();
  const stays = staysFor(state, ix, me.id);
  const router = useRouter();
  return (
    <div className="space-y-4">
      <StudentTitle title="Profile" back={{ href: "/student", label: "Home" }} />
      <Card className="p-5 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-primary-soft text-xl font-semibold text-primary">
          {me.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
        </span>
        <p className="mt-3 text-lg font-semibold">{me.name}</p>
        <p className="text-sm text-text-secondary">{me.id}</p>
        <div className="mt-2"><StudentStatusBadge status={status} /></div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 text-sm font-semibold">My details</h2>
        <dl className="space-y-2.5 text-sm">
          {[
            ["Phone", me.phone],
            ["Email", me.email],
            ["Programme", me.programme],
            ["Level", String(me.level)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <dt className="text-text-secondary">{k}</dt>
              <dd className="text-right">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-text-secondary">These come from your university record. Contact the hall office to correct them.</p>
      </Card>

      <section aria-labelledby="stays">
        <h2 id="stays" className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><History className="size-4" aria-hidden /> My stays in the hall</h2>
        {stays.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface px-4 py-4 text-sm text-text-secondary">Your stays appear here once you have a secured bed.</p>
        ) : (
          <Card className="divide-y divide-border">
            {stays.map((s, i) => (
              <div key={s.id} className="flex items-center gap-3 px-4 py-3">
                <span className="w-[74px] shrink-0 text-xs font-medium text-text-secondary">{s.academicYear}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">Room {s.roomId}{i === 0 && s.academicYear === state.settings.academicYear && <span className="ml-2 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">Current</span>}</span>
                  <span className="block truncate text-xs text-text-secondary">
                    {s.checkInAt ? `${fmtDate(s.checkInAt)} – ${s.checkOutAt ? fmtDate(s.checkOutAt) : "now"}` : "Not checked in yet"}{s.receiptNo ? ` · ${s.receiptNo}` : ""}
                  </span>
                </span>
                <span className="text-sm font-medium tabular">{ghs(s.amountPaid)}</span>
              </div>
            ))}
          </Card>
        )}
        <p className="mt-2 px-1 text-xs text-text-secondary">Use this as proof of residence. The hall office can certify a printed copy.</p>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Receipts this year</h2>
        {payments.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface px-4 py-4 text-sm text-text-secondary">No payments yet.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>
                  <span className="font-medium tabular">{ghs(p.amount)}</span> · {CHANNEL_LABEL[p.channel]}
                  <span className="block text-xs text-text-secondary">{fmtDateTime(p.createdAt)}{p.receiptNo ? ` · ${p.receiptNo}` : ""}</span>
                </span>
                <PaymentStatusBadge status={p.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="space-y-2 pt-2">
        <Button variant="secondary" className="w-full" icon={<LogOut className="size-4" aria-hidden />} onClick={() => { actions.studentSignOut(); router.replace("/student/login"); }}>
          Sign out
        </Button>
        <Button variant="ghost" className="w-full" icon={<RotateCcw className="size-4" aria-hidden />} onClick={() => { actions.resetDemo(); router.replace("/student/login"); }}>
          Reset demo data
        </Button>
      </div>
    </div>
  );
}
