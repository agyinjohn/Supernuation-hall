"use client";

import Link from "next/link";
import { ArrowRight, BedDouble, ChevronRight, Clock, Crown, LogIn, QrCode, ShieldAlert, ShieldCheck, Wrench } from "lucide-react";
import { Avatar } from "@/components/student/avatar";
import { useMe } from "@/components/student/use-me";
import { Button, Card, cx } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/status";
import { fmtDate, ghs, roomTypeLabel } from "@/lib/format";

export default function MyRoom() {
  const { group, room, status, state, ix, me, fee } = useMe();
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
      </Card>
    </div>
  );
}

function ActionRow({ href, icon: Icon, title, body, tag, tone, disabled }: { href: string; icon: typeof Wrench; title: string; body: string; tag?: string; tone: "success" | "warning" | "muted"; disabled?: boolean }) {
  const tagCls = { success: "bg-success-soft text-success", warning: "bg-warning-soft text-warning", muted: "bg-neutral-soft text-text-secondary" }[tone];
  const inner = (
    <>
      <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl", disabled ? "bg-background text-text-muted" : "bg-primary-soft text-primary")}><Icon className="size-5" aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-medium">{title}{tag && <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-medium", tagCls)}>{tag}</span>}</span>
        <span className="block text-xs text-text-secondary">{body}</span>
      </span>
      {!disabled && <ChevronRight className="size-5 text-text-muted" aria-hidden />}
    </>
  );
  return disabled ? <div className="flex items-center gap-3 p-4">{inner}</div> : <Link href={href} className="flex items-center gap-3 p-4 transition-colors hover:bg-background/60">{inner}</Link>;
}
