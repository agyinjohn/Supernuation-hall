"use client";

import Link from "next/link";
import { ArrowLeftRight, ArrowRight, BedDouble, CalendarCheck, Clock, Crown, LogIn, QrCode, ShieldAlert, ShieldCheck, Wrench } from "lucide-react";
import { ActionRow } from "@/components/student/action-row";
import { Avatar } from "@/components/student/avatar";
import { useMe } from "@/components/student/use-me";
import { Button, Card, cx } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/status";
import { isOpenSwap, renewalState } from "@/lib/derive";
import { fmtDate, ghs, roomTypeLabel } from "@/lib/format";

export default function MyRoom() {
  const { group, room, status, state, ix, me, fee, now } = useMe();
  const incomingSwap = state.swaps.find((x) => x.toId === me.id && x.status === "awaiting_student");
  const mySwap = state.swaps.find((x) => isOpenSwap(x) && (x.fromId === me.id || x.toId === me.id));
  const renewal = state.renewals.find((x) => x.studentId === me.id && x.status !== "withdrawn");
  const renewalOpen = renewalState(state, now) === "open";
  const openRepairs = state.jobs.filter((j) => j.roomId === group?.roomId && j.status !== "closed").length;
  const toConfirm = state.jobs.filter((j) => j.reporterStudentId === me.id && j.status === "fixed").length;

  if (!group?.roomId || !room)
    return (
      <div className="space-y-5">
        <h1 className="text-[22px] font-semibold tracking-tight">My room</h1>
        <Card className="px-6 py-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-neutral-soft text-text-secondary"><BedDouble className="size-6" aria-hidden /></span>
          <p className="mt-4 font-semibold">No room yet</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-text-secondary">Your room appears here once your group confirms one and you have paid for your bed.</p>
          <Link href="/student/group" className="mt-5 inline-block"><Button variant="secondary">Go to my group</Button></Link>
        </Card>
      </div>
    );

  const secured = status === "secured" || status === "checked_in" || status === "checked_out";
  const block = state.blocks.find((b) => b.id === room.blockId);
  const roommates = group.members.filter((x) => x.state === "accepted").map((x) => ix.studentById.get(x.studentId)!);
  const hasPaid = (id: string) => !!ix.paymentsByStudent.get(id)?.some((p) => p.status === "success");
  const paidCount = roommates.filter((s) => hasPaid(s.id)).length;

  const details = [
    { label: "Block", value: block?.name ?? room.blockId },
    { label: "Floor", value: String(room.floor) },
    { label: "Room type", value: roomTypeLabel(room.type) },
    { label: "Your fee", value: ghs(fee) },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">My room</h1>
          <p className="mt-0.5 text-sm text-text-secondary">Academic year {state.settings.academicYear}</p>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className={cx("px-5 pb-6 pt-5", secured ? "bg-primary text-white" : "bg-surface")}>
          <span
            className={cx(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
              secured ? "bg-white/12 text-white ring-1 ring-white/20" : "bg-warning-soft text-warning ring-1 ring-inset ring-warning/20",
            )}
          >
            {secured ? <ShieldCheck className="size-3.5" aria-hidden /> : <ShieldAlert className="size-3.5" aria-hidden />}
            {secured ? "Officially allocated" : "Not secured yet"}
          </span>
          <p className={cx("mt-4 text-sm", secured ? "text-white/70" : "text-text-secondary")}>Room</p>
          <p className="text-[44px] font-semibold leading-none tracking-tight">{room.number}</p>
          <p className={cx("mt-2 text-sm", secured ? "text-white/75" : "text-text-secondary")}>
            {block?.name} · Floor {room.floor} · {roomTypeLabel(room.type)}
          </p>
        </div>
        <dl className="grid grid-cols-2 border-t border-border sm:grid-cols-4">
          {details.map((d, i) => (
            <div key={d.label} className={cx("px-5 py-3.5", i % 2 === 1 && "border-l border-border", i >= 2 && "border-t border-border sm:border-t-0", i >= 1 && "sm:border-l")}>
              <dt className="text-xs text-text-secondary">{d.label}</dt>
              <dd className="mt-0.5 font-medium tabular">{d.value}</dd>
            </div>
          ))}
        </dl>
        {!secured && (
          <div className="border-t border-warning/25 bg-warning-soft p-4">
            <p className="text-sm text-text">Your group chose this room, but your bed is only yours once you pay {ghs(fee)}.</p>
            <Link href="/student/pay" className="mt-3 block"><Button size="lg" className="w-full">Pay to secure <ArrowRight className="size-4" aria-hidden /></Button></Link>
          </div>
        )}
      </Card>

      <section aria-labelledby="roommates">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 id="roommates" className="text-sm font-semibold">Roommates</h2>
          <span className="text-xs text-text-secondary">{paidCount} of {roommates.length} paid</span>
        </div>
        <Card>
          <ul className="divide-y divide-border">
            {roommates.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                <Avatar name={s.name} tone={s.id === me.id ? "solid" : "primary"} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-medium">
                    <span className="truncate">{s.name}</span>
                    {s.id === me.id && <span className="text-xs font-normal text-text-secondary">(you)</span>}
                    {group.leaderId === s.id && <Crown className="size-3.5 shrink-0 text-accent" aria-label="Group leader" />}
                  </span>
                  <span className="block truncate text-xs text-text-secondary">Level {s.level} · {s.programme}</span>
                </span>
                {hasPaid(s.id) ? <Badge tone="success" icon={ShieldCheck}>Paid</Badge> : <Badge tone="warning" icon={Clock}>Not paid</Badge>}
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {me.checkIn && (
        <Card className="flex items-center gap-3 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-success-soft text-success"><LogIn className="size-5" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{me.checkOut ? `Checked out ${fmtDate(me.checkOut.at)}` : `Checked in ${fmtDate(me.checkIn.at)}`}</p>
            <p className="text-xs text-text-secondary">Key {me.checkIn.keyTag} · recorded by {me.checkIn.by}</p>
          </div>
        </Card>
      )}

      <Card className="divide-y divide-border">
        <ActionRow
          href="/student/letter"
          icon={QrCode}
          title="Allocation letter"
          body={!secured ? "Available once your bed is secured." : me.rulesAcceptedAt ? (me.checkIn ? "Your proof of allocation for this year." : "Show the QR code at the porters' lodge to check in.") : "Accept the hall rules to get your letter."}
          tag={!secured ? "After payment" : me.rulesAcceptedAt ? "Ready" : "Action needed"}
          tone={!secured ? "muted" : me.rulesAcceptedAt ? "success" : "warning"}
          disabled={!secured}
        />
        <ActionRow
          href="/student/requests"
          icon={Wrench}
          title="Repairs"
          body={toConfirm ? "A repair is waiting for you to confirm it's fixed." : openRepairs ? `${openRepairs} open job${openRepairs > 1 ? "s" : ""} in your room.` : "Report anything broken in your room."}
          tag={toConfirm ? "Confirm fix" : openRepairs ? `${openRepairs} open` : undefined}
          tone={toConfirm ? "warning" : "muted"}
          disabled={!secured}
        />
        <ActionRow
          href="/student/swap"
          icon={ArrowLeftRight}
          title="Swap rooms"
          body={incomingSwap ? `${ix.studentById.get(incomingSwap.fromId)?.name} asked to swap with you.` : mySwap ? "Your swap request is in progress." : "Swap beds with a student in a room of the same type."}
          tag={incomingSwap ? "Reply needed" : mySwap ? "In progress" : undefined}
          tone={incomingSwap ? "warning" : "muted"}
          disabled={!secured || status === "checked_out"}
        />
        <ActionRow
          href="/student/renew"
          icon={CalendarCheck}
          title="Keep my room next year"
          body={renewal?.status === "approved" ? "Your bed is set aside for next year." : renewal?.status === "pending" ? "The hall office is reviewing your request." : renewalOpen ? `For ${state.settings.renewal.nextYear}. Ask before ${fmtDate(state.settings.renewal.closesAt)}.` : "Renewal isn't open right now."}
          tag={renewal?.status === "approved" ? "Approved" : renewal?.status === "pending" ? "Pending" : renewalOpen ? "Open now" : undefined}
          tone={renewal?.status === "approved" ? "success" : renewalOpen && !renewal ? "warning" : "muted"}
          disabled={!secured || status === "checked_out"}
        />
      </Card>
    </div>
  );
}
