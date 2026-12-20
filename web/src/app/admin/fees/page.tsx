"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { useRun } from "@/components/ui/overlays";
import { Button, Card, CardHeader, Field, Input, PageHeader } from "@/components/ui/primitives";
import { fmtDateTime, fromLocalInput, ghs, toLocalInput } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { RoomType } from "@/lib/types";

const TYPES: RoomType[] = [1, 2, 3, 4];

export default function FeesPage() {
  const { state, staff, actions } = useStore();
  const run = useRun();
  const canEdit = !!staff && can(staff.permissions, "fees", "edit");
  const [fees, setFees] = useState<Record<RoomType, string>>(
    Object.fromEntries(TYPES.map((t) => [t, String(state.settings.fees[t])])) as Record<RoomType, string>,
  );
  const [deadline, setDeadline] = useState(toLocalInput(state.settings.paymentDeadline));
  const bedsOf = (t: RoomType) => state.rooms.filter((r) => r.type === t).length * t;

  return (
    <>
      <PageHeader title="Fees & deadline" description="Students see these fees before they pair (RA-02). Unpaid beds are released at the deadline (RA-16)." />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(actions.setFees(Object.fromEntries(TYPES.map((t) => [t, Number(fees[t])])) as Record<RoomType, number>, fromLocalInput(deadline)));
        }}
        className="grid gap-5 lg:grid-cols-[1fr_380px]"
      >
        <Card>
          <CardHeader title="Fee per bed, by room type" description={`Academic year ${state.settings.academicYear}`} />
          <div className="mx-5 mt-3 flex gap-2 rounded-lg bg-info-soft px-3 py-2 text-xs text-info">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            Open question for the hall: is the fee charged per bed or per room? This screen assumes per bed.
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {TYPES.map((t) => (
              <Field key={t} label={`${t} in 1`} hint={`${bedsOf(t)} beds · ${ghs(Number(fees[t] || 0) * t)} per room`}>
                {(id) => (
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-text-muted">GHS</span>
                    <Input id={id} type="number" min={1} className="pl-12 tabular" value={fees[t]} onChange={(e) => setFees({ ...fees, [t]: e.target.value })} disabled={!canEdit} />
                  </div>
                )}
              </Field>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Payment deadline" description="Times are Ghana time (GMT)." />
          <div className="space-y-4 p-5">
            <Field label="Deadline" hint={`Pairing window closes ${fmtDateTime(state.window.closesAt)}`}>
              {(id) => <Input id={id} type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} disabled={!canEdit} />}
            </Field>
            <ul className="space-y-1.5 text-xs text-text-secondary">
              <li>Reminders go out 48 and 24 hours before the deadline.</li>
              <li>At the deadline, each unpaid member&apos;s bed is released. Paid members keep their beds.</li>
              <li className="text-warning">Still to confirm with the hall: what happens to the rest of a partly paid group.</li>
            </ul>
          </div>
        </Card>
        {canEdit && (
          <div className="flex justify-end lg:col-span-2">
            <Button type="submit">Save fees and deadline</Button>
          </div>
        )}
      </form>
    </>
  );
}
