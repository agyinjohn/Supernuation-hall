"use client";

import Link from "next/link";
import { BedDouble, Crown, QrCode, ShieldAlert, ShieldCheck } from "lucide-react";
import { useMe } from "@/components/student/use-me";
import { Button, Card } from "@/components/ui/primitives";
import { StudentStatusBadge } from "@/components/ui/status";
import { studentStatus } from "@/lib/derive";
import { roomTypeLabel } from "@/lib/format";

export default function MyRoom() {
  const { group, room, status, state, ix, me, fee } = useMe();

  if (!group?.roomId || !room)
    return (
      <div className="space-y-4">
        <h1 className="text-[22px] font-semibold tracking-tight">My room</h1>
        <Card className="p-6 text-center">
          <BedDouble className="mx-auto size-7 text-text-muted" aria-hidden />
          <p className="mt-3 font-medium">No room yet</p>
          <p className="mt-1 text-sm text-text-secondary">Your room appears here once your group confirms one.</p>
          <Link href="/student/group" className="mt-4 inline-block"><Button variant="secondary">Go to my group</Button></Link>
        </Card>
      </div>
    );

  const secured = status === "secured" || status === "checked_in";
  const block = state.blocks.find((b) => b.id === room.blockId);

  return (
    <div className="space-y-4">
      <h1 className="text-[22px] font-semibold tracking-tight">My room</h1>
      {secured ? (
        <Card className="p-6 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-success-soft text-success"><ShieldCheck className="size-8" aria-hidden /></span>
          <p className="mt-4 text-sm text-text-secondary">You are officially allocated</p>
          <p className="mt-1 text-3xl font-semibold">Room {room.number}</p>
          <p className="text-sm text-text-secondary">{block?.name} · Floor {room.floor} · {roomTypeLabel(room.type)}</p>
        </Card>
      ) : (
        <Card className="border-warning/40 p-5">
          <div className="flex gap-3">
            <ShieldAlert className="size-6 shrink-0 text-warning" aria-hidden />
            <div>
              <p className="font-semibold">Room {room.number} · not secured yet</p>
              <p className="mt-1 text-sm text-text-secondary">Your group chose this room, but your bed is only yours once you pay.</p>
              <Link href="/student/pay" className="mt-3 inline-block"><Button>Pay to secure</Button></Link>
            </div>
          </div>
        </Card>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold">Roommates</h2>
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {group.members.filter((x) => x.state === "accepted").map((x) => {
            const s = ix.studentById.get(x.studentId)!;
            return (
              <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="flex items-center gap-1.5 font-medium">
                  {s.name}{s.id === me.id && <span className="text-xs font-normal text-text-secondary">(you)</span>}
                  {group.leaderId === s.id && <Crown className="size-3.5 text-accent" aria-label="Group leader" />}
                </span>
                <StudentStatusBadge status={studentStatus(ix, s)} short />
              </li>
            );
          })}
        </ul>
      </section>

      <Card className="flex items-center gap-4 p-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-neutral-soft text-text-muted"><QrCode className="size-7" aria-hidden /></span>
        <div className="flex-1">
          <p className="font-medium">Allocation letter</p>
          <p className="text-xs text-text-secondary">
            {secured ? "A letter with a QR code the porters can scan is coming in the next release." : "Available once your bed is secured."}
          </p>
        </div>
      </Card>

      <p className="text-center text-xs text-text-muted">Fee {fee ? `GHS ${fee}` : ""} · {state.settings.academicYear}</p>
    </div>
  );
}
