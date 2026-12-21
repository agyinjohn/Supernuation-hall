"use client";

import Link from "next/link";
import { Bell, ContactRound, MessageSquareWarning, UserRound, Wrench } from "lucide-react";
import { ActionRow } from "@/components/student/action-row";
import { useMe } from "@/components/student/use-me";
import { Card } from "@/components/ui/primitives";
import { audienceStudentIds } from "@/lib/derive";
import { fmtTime, timeAgo } from "@/lib/format";

export default function HelpPage() {
  const { me, group, state, status, now } = useMe();
  const inHall = !!group?.roomId && (status === "secured" || status === "checked_in");
  const repairs = state.jobs.filter((j) => j.reporterStudentId === me.id && j.status !== "closed");
  const toConfirm = repairs.find((j) => j.status === "fixed");
  const visitors = state.visitors.filter((v) => v.hostId === me.id && (v.status === "expected" || v.status === "in"));
  const nextVisitor = [...visitors].sort((a, b) => a.expectedAt - b.expectedAt)[0];
  const complaints = state.complaints.filter((c) => c.studentId === me.id && c.status !== "resolved");
  const replied = complaints.find((c) => c.messages[c.messages.length - 1].from === "staff");
  const notices = state.notices.filter((n) => !n.scheduledFor && (n.audience.kind === "hall" || audienceStudentIds(state, n.audience).includes(me.id)));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Help</h1>
        <p className="mt-0.5 text-sm text-text-secondary">Repairs, visitors and complaints, and the latest from the hall.</p>
      </div>

      <Card className="divide-y divide-border">
        <ActionRow
          href="/student/requests"
          icon={Wrench}
          title="Repairs"
          body={toConfirm ? "A repair is waiting for you to confirm it's fixed." : repairs.length ? `${repairs.length} open repair${repairs.length > 1 ? "s" : ""}.` : inHall ? "Report anything broken in your room, with a photo." : "Available once your bed is secured."}
          tag={toConfirm ? "Confirm fix" : repairs.length ? `${repairs.length} open` : undefined}
          tone={toConfirm ? "warning" : "muted"}
          disabled={!inHall && !repairs.length}
        />
        <ActionRow
          href="/student/visitors"
          icon={ContactRound}
          title="Visitors"
          body={nextVisitor ? (nextVisitor.status === "in" ? `${nextVisitor.name} is signed in now.` : `${nextVisitor.name} is expected at ${fmtTime(nextVisitor.expectedAt)}.`) : inHall ? "Register a visitor so the porters' desk expects them." : "Available once you have a room in the hall."}
          tag={visitors.length ? `${visitors.length} upcoming` : undefined}
          tone="muted"
          disabled={!inHall && !visitors.length}
        />
        <ActionRow
          href="/student/complaints"
          icon={MessageSquareWarning}
          title="Complaints"
          body={replied ? "The hall office replied to your complaint." : complaints.length ? `${complaints.length} open complaint${complaints.length > 1 ? "s" : ""}.` : "Tell hall management about a problem. You can stay anonymous."}
          tag={replied ? "New reply" : complaints.length ? `${complaints.length} open` : undefined}
          tone={replied ? "warning" : "muted"}
        />
        <ActionRow href="/student/profile" icon={UserRound} title="Profile" body="Your details, past stays and receipts." tone="muted" />
      </Card>

      <section aria-labelledby="notices">
        <h2 id="notices" className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Bell className="size-4" aria-hidden /> Notices</h2>
        <Card className="divide-y divide-border">
          {notices.map((n) => (
            <article key={n.id} className="px-4 py-3.5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-medium">{n.title}</h3>
                <span className="shrink-0 text-xs text-text-secondary">{timeAgo(n.at, now)}</span>
              </div>
              <p className="mt-1 text-sm text-text-secondary">{n.body}</p>
            </article>
          ))}
          {notices.length === 0 && <p className="px-4 py-6 text-center text-sm text-text-secondary">No notices yet.</p>}
        </Card>
      </section>

      <p className="text-center text-xs text-text-secondary">
        For an emergency, go to the porters&apos; lodge. <Link href="/student" className="font-medium text-primary hover:underline">Back to home</Link>
      </p>
    </div>
  );
}
