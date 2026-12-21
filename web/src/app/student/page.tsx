"use client";

import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Bell, ListOrdered, CalendarClock, Clock, DoorOpen, Mail, QrCode, ShieldAlert, ShieldCheck, Users, Wrench } from "lucide-react";
import { audienceStudentIds } from "@/lib/derive";
import { PhaseTracker } from "@/components/student/phase-tracker";
import { useMe } from "@/components/student/use-me";
import { Button, Card, cx } from "@/components/ui/primitives";
import { StudentStatusBadge } from "@/components/ui/status";
import { fmtDate, fmtDateTime, fmtDuration, ghs, roomTypeLabel, timeAgo } from "@/lib/format";

export default function StudentHome() {
  const m = useMe();
  const { me, group, status, state, now, ws, full, invites, fee, members, ix } = m;
  const toClose = state.window.closesAt - now;
  const toOpen = state.window.opensAt - now;
  const toDeadline = state.settings.paymentDeadline - now;
  const paidCount = members.filter((x) => ix.paymentsByStudent.get(x.studentId)?.some((p) => p.status === "success")).length;

  const paidUp = status === "secured" || status === "checked_in" || status === "checked_out";
  const toConfirm = state.jobs.find((j) => j.reporterStudentId === me.id && j.status === "fixed");
  const notices = state.notices.filter((n) => !n.scheduledFor && (n.audience.kind === "hall" || audienceStudentIds(state, n.audience).includes(me.id)));

  const incomingSwap = state.swaps.find((x) => x.toId === me.id && x.status === "awaiting_student");
  const waitEntry = state.waitlist.find((e) => e.studentId === me.id && e.status === "waiting");
  const waitPos = waitEntry ? state.waitlist.filter((e) => e.status === "waiting" && e.joinedAt <= waitEntry.joinedAt).length : 0;

  const next = (() => {
    if (incomingSwap)
      return { tone: "warning", icon: ArrowLeftRight, title: `${ix.studentById.get(incomingSwap.fromId)?.name} wants to swap rooms`, body: `They're in room ${incomingSwap.fromRoomId} and asked to swap with your bed in ${incomingSwap.toRoomId}. Accept or decline.`, cta: "Review request", href: "/student/swap" };
    if (toConfirm)
      return { tone: "warning", icon: Wrench, title: "Is your repair done?", body: `The technician marked "${toConfirm.title}" as fixed. Confirm it, or tell us it's still a problem.`, cta: "Check repair", href: "/student/requests" };
    if (status === "checked_out")
      return { tone: "neutral", icon: DoorOpen, title: "You've checked out", body: "Thanks for staying with us. Your stay and receipts stay on your profile.", cta: "View my history", href: "/student/profile" };
    if (status === "checked_in")
      return { tone: "success", icon: DoorOpen, title: `Welcome to room ${group?.roomId}`, body: `You checked in on ${fmtDate(me.checkIn!.at)}. If anything in your room breaks, report it with a photo.`, cta: "Report a problem", href: "/student/requests" };
    if (status === "secured" && !me.rulesAcceptedAt)
      return { tone: "success", icon: ShieldCheck, title: "Your bed is secured", body: `Room ${group?.roomId}. Accept the hall rules to get your allocation letter for check-in.`, cta: "Get allocation letter", href: "/student/letter" };
    if (status === "secured")
      return { tone: "success", icon: QrCode, title: "Ready to check in", body: `Show your allocation letter at the porters' lodge to collect the key to room ${group?.roomId}.`, cta: "Open allocation letter", href: "/student/letter" };
    if (status === "payment_processing")
      return { tone: "warning", icon: Clock, title: "Payment processing", body: "We're waiting for the payment provider to confirm. Your bed is not secured yet.", cta: "Check payment", href: "/student/pay" };
    if (status === "awaiting_payment")
      return { tone: "warning", icon: ShieldAlert, title: "Pay to secure your bed", body: `Your group chose room ${group?.roomId}, but your bed is not secured until you pay ${ghs(fee)}. Unpaid beds are released at the deadline.`, cta: `Pay ${ghs(fee)}`, href: "/student/pay" };
    if (ws === "scheduled")
      return { tone: "info", icon: CalendarClock, title: "Pairing opens soon", body: `You can form a group from ${fmtDateTime(state.window.opensAt)}.`, cta: "See room types", href: "/student/group" };
    if (!group && waitEntry)
      return { tone: "info", icon: ListOrdered, title: `You're number ${waitPos} on the waitlist`, body: `When the pairing window closes on ${fmtDateTime(state.window.closesAt)}, we place waitlisted students in free beds, in order.`, cta: "View waitlist", href: "/student/waitlist" };
    if (ws === "closed")
      return { tone: "neutral", icon: CalendarClock, title: "Pairing has closed", body: "Join the waitlist and we'll place you in a leftover bed if one is free.", cta: "Join the waitlist", href: "/student/waitlist" };
    if (group && full && m.isLeader)
      return { tone: "info", icon: Users, title: "Your group is full", body: "Choose a room for your group. You'll hold it for 10 minutes while you confirm.", cta: "Choose a room", href: "/student/rooms" };
    if (group && full)
      return { tone: "info", icon: Users, title: "Waiting for your leader", body: `${ix.studentById.get(group.leaderId)?.name} will choose the room.`, cta: "View group", href: "/student/group" };
    if (group)
      return { tone: "info", icon: Users, title: `${members.length} of ${group.type} members`, body: "Invite the rest of your roommates. You can choose a room once the group is full.", cta: "Invite roommates", href: "/student/group" };
    if (invites.length)
      return { tone: "info", icon: Mail, title: `You have ${invites.length} invitation${invites.length > 1 ? "s" : ""}`, body: `${ix.studentById.get(invites[0].leaderId)?.name} invited you to a ${roomTypeLabel(invites[0].type)} group.`, cta: "View invitation", href: "/student/group" };
    return { tone: "info", icon: Users, title: "Form your room group", body: "Create a group for the room type you want, or join a friend's group.", cta: "Get started", href: "/student/group" };
  })();

  const toneCls = { success: "bg-success-soft", warning: "bg-warning-soft", info: "bg-primary-soft/60", neutral: "bg-neutral-soft" }[next.tone]!;
  const iconCls = { success: "bg-success/15 text-success", warning: "bg-warning/15 text-warning", info: "bg-primary/10 text-primary", neutral: "bg-text-muted/15 text-neutral" }[next.tone]!;
  const hour = new Date(now).getUTCHours(); // Ghana is on GMT all year
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-text-secondary">{greeting},</p>
          <h1 className="text-[22px] font-semibold tracking-tight">{me.name.split(" ")[0]}</h1>
        </div>
        <StudentStatusBadge status={status} short />
      </div>

      <Card className="overflow-hidden">
        <div className="px-4 pb-4 pt-5">
          <PhaseTracker status={status} full={full} />
        </div>
        <section className={cx("border-t border-border p-5", toneCls)} aria-labelledby="next-step">
          <div className="flex items-start gap-3">
            <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl", iconCls)}>
              <next.icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 id="next-step" className="text-base font-semibold leading-snug">{next.title}</h2>
              <p className="mt-1 text-sm text-text-secondary">{next.body}</p>
            </div>
          </div>
          <Link href={next.href} className="mt-4 block">
            <Button size="lg" className="w-full">{next.cta} <ArrowRight className="size-4" aria-hidden /></Button>
          </Link>
        </section>
      </Card>

      {group?.roomId && (
        <Card className="p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-text-secondary">Your room</p>
              <p className="font-semibold">Room {group.roomId} · {roomTypeLabel(group.type)}</p>
            </div>
            <span className="text-sm font-medium tabular">{paidCount}<span className="font-normal text-text-secondary"> of {members.length} paid</span></span>
          </div>
          <div className="mt-3 flex gap-1" aria-hidden>
            {Array.from({ length: group.type }, (_, i) => (
              <span key={i} className={cx("h-1.5 flex-1 rounded-full", i < paidCount ? "bg-chart" : "bg-grid")} />
            ))}
          </div>
          <p className="mt-2.5 text-xs text-text-secondary">Each roommate pays for their own bed. Only paid beds are secured.</p>
        </Card>
      )}

      <section aria-labelledby="dates">
        <h2 id="dates" className="mb-2 text-sm font-semibold">Key dates</h2>
        <Card className="divide-y divide-border">
          <DateRow
            icon={CalendarClock}
            label="Phase 1 · Pairing window"
            value={ws === "open" ? `Closes ${fmtDateTime(state.window.closesAt)}` : ws === "scheduled" ? `Opens ${fmtDateTime(state.window.opensAt)}` : `Closed ${fmtDate(state.window.closesAt)}`}
            meta={ws === "open" ? `${fmtDuration(toClose)} left` : ws === "scheduled" ? `in ${fmtDuration(toOpen)}` : undefined}
            tone={ws === "open" ? "success" : "muted"}
            tag={ws === "open" ? "Open" : ws === "scheduled" ? "Soon" : "Closed"}
          />
          <DateRow
            icon={Clock}
            label="Phase 2 · Payment deadline"
            value={fmtDateTime(state.settings.paymentDeadline)}
            meta={paidUp ? undefined : toDeadline > 0 ? `${fmtDuration(toDeadline)} left` : "Passed"}
            tone={paidUp ? "success" : group?.roomId ? "warning" : "muted"}
            tag={paidUp ? "Paid" : group?.roomId ? `${ghs(fee)} due` : "After room"}
          />
        </Card>
      </section>

      <section aria-labelledby="notices">
        <h2 id="notices" className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Bell className="size-4" aria-hidden /> Notices</h2>
        <Card className="divide-y divide-border">
          {notices.map((n) => (
            <article key={n.id} className="p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-medium">{n.title}</h3>
                <span className="shrink-0 text-xs text-text-muted">{timeAgo(n.at, now)}</span>
              </div>
              <p className="mt-1 text-sm text-text-secondary">{n.body}</p>
            </article>
          ))}
        </Card>
      </section>
    </div>
  );
}

function DateRow({
  icon: Icon,
  label,
  value,
  meta,
  tag,
  tone,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  meta?: string;
  tag: string;
  tone: "success" | "warning" | "muted";
}) {
  const tagCls = { success: "bg-success-soft text-success", warning: "bg-warning-soft text-warning", muted: "bg-neutral-soft text-text-secondary" }[tone];
  return (
    <div className="flex items-center gap-3 p-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-background text-text-secondary"><Icon className="size-4" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-text-secondary">{label}</p>
        <p className="truncate text-sm font-medium">{value}</p>
        {meta && <p className="text-xs text-text-secondary tabular">{meta}</p>}
      </div>
      <span className={cx("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", tagCls)}>{tag}</span>
    </div>
  );
}
