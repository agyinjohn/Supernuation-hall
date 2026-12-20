"use client";

import Link from "next/link";
import { ArrowRight, Bell, CalendarClock, Clock, Mail, ShieldAlert, ShieldCheck, Users } from "lucide-react";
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

  const next = (() => {
    if (status === "secured")
      return { tone: "success", icon: ShieldCheck, title: "Your bed is secured", body: `Room ${group?.roomId}. Your payment is confirmed.`, cta: "View my room", href: "/student/room" };
    if (status === "payment_processing")
      return { tone: "warning", icon: Clock, title: "Payment processing", body: "We're waiting for the payment provider to confirm. Your bed is not secured yet.", cta: "Check payment", href: "/student/pay" };
    if (status === "awaiting_payment")
      return { tone: "warning", icon: ShieldAlert, title: "Pay to secure your bed", body: `Your group chose room ${group?.roomId}, but your bed is not secured until you pay ${ghs(fee)}. Unpaid beds are released at the deadline.`, cta: `Pay ${ghs(fee)}`, href: "/student/pay" };
    if (ws === "scheduled")
      return { tone: "info", icon: CalendarClock, title: "Pairing opens soon", body: `You can form a group from ${fmtDateTime(state.window.opensAt)}.`, cta: "See room types", href: "/student/group" };
    if (ws === "closed")
      return { tone: "neutral", icon: CalendarClock, title: "Pairing has closed", body: "Contact the hall office if you still need a room. A waitlist is coming in a later release.", cta: "Profile", href: "/student/profile" };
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

  const toneCls = { success: "border-success/30 bg-success-soft", warning: "border-warning/30 bg-warning-soft", info: "border-info/20 bg-info-soft", neutral: "border-border bg-neutral-soft" }[next.tone]!;
  const iconCls = { success: "text-success", warning: "text-warning", info: "text-info", neutral: "text-neutral" }[next.tone]!;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-text-secondary">Welcome back,</p>
          <h1 className="text-xl font-semibold">{me.name.split(" ")[0]}</h1>
        </div>
        <StudentStatusBadge status={status} short />
      </div>

      <Card className="p-4">
        <PhaseTracker status={status} full={full} />
      </Card>

      <section className={cx("rounded-2xl border p-5", toneCls)}>
        <next.icon className={cx("size-7", iconCls)} aria-hidden />
        <h2 className="mt-3 text-lg font-semibold">{next.title}</h2>
        <p className="mt-1 text-sm text-text-secondary">{next.body}</p>
        <Link href={next.href} className="mt-4 block">
          <Button size="lg" className="w-full">{next.cta} <ArrowRight className="size-4" aria-hidden /></Button>
        </Link>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4">
          <p className="text-xs text-text-secondary">Phase 1 · Pairing</p>
          <p className="mt-1 font-semibold">{ws === "open" ? "Open" : ws === "scheduled" ? "Not open yet" : "Closed"}</p>
          <p className="mt-0.5 text-xs text-text-secondary">
            {ws === "open" ? `Closes in ${fmtDuration(toClose)}` : ws === "scheduled" ? `Opens in ${fmtDuration(toOpen)}` : `Closed ${fmtDate(state.window.closesAt)}`}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-text-secondary">Phase 2 · Payment</p>
          <p className="mt-1 font-semibold">{status === "secured" ? "Paid" : group?.roomId ? ghs(fee) + " due" : "After choosing a room"}</p>
          <p className="mt-0.5 text-xs text-text-secondary">{toDeadline > 0 ? `Deadline in ${fmtDuration(toDeadline)}` : "Deadline passed"}</p>
        </Card>
      </div>

      {group?.roomId && (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Room {group.roomId} · {roomTypeLabel(group.type)}</p>
            <span className="text-xs text-text-secondary">{paidCount} of {members.length} paid</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-grid">
            <div className="h-2 rounded-full bg-chart" style={{ width: `${(paidCount / group.type) * 100}%` }} />
          </div>
          <p className="mt-2 text-xs text-text-secondary">Each roommate pays for their own bed. Only paid beds are secured.</p>
        </Card>
      )}

      <section>
        <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Bell className="size-4" aria-hidden /> Notices</h2>
        <ul className="space-y-2">
          {state.notices.map((n) => (
            <li key={n.id}>
              <Card className="p-4">
                <p className="font-medium">{n.title}</p>
                <p className="mt-1 text-sm text-text-secondary">{n.body}</p>
                <p className="mt-2 text-xs text-text-muted">{timeAgo(n.at, now)}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
