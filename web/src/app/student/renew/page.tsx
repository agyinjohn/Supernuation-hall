"use client";

import Link from "next/link";
import { ArrowLeft, CalendarCheck, CheckCircle2, Clock, Lock, XCircle } from "lucide-react";
import { RENEWAL_STATUS, StatusBadge } from "@/components/extras";
import { useMe } from "@/components/student/use-me";
import { useRun } from "@/components/ui/overlays";
import { Button, Card, cx } from "@/components/ui/primitives";
import { renewalChecks, renewalState } from "@/lib/derive";
import { fmtDate, fmtDateTime, roomTypeLabel } from "@/lib/format";

export default function RenewPage() {
  const { me, group, room, state, ix, status, actions, now } = useMe();
  const run = useRun();
  const r = state.settings.renewal;
  const rs = renewalState(state, now);
  const request = state.renewals.find((x) => x.studentId === me.id && x.status !== "withdrawn");
  const checks = renewalChecks(state, ix, me.id);
  const allOk = checks.every((c) => c.ok);
  const secured = !!group?.roomId && (status === "secured" || status === "checked_in");

  return (
    <div className="space-y-5">
      <Link href="/student/room" className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm text-text-secondary hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> My room
      </Link>
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Keep your room for {r.nextYear}</h1>
        <p className="mt-0.5 text-sm text-text-secondary">Continuing students can ask to keep their bed before the next pairing window opens.</p>
      </div>

      {!secured ? (
        <Card className="px-6 py-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-neutral-soft text-text-secondary"><Lock className="size-6" aria-hidden /></span>
          <p className="mt-4 font-semibold">You need a secured bed this year to renew it</p>
        </Card>
      ) : request ? (
        <Card className="overflow-hidden">
          <div className={cx("px-5 py-5", request.status === "approved" ? "bg-primary text-white" : "bg-surface")}>
            <StatusBadge meta={RENEWAL_STATUS[request.status]} />
            <p className={cx("mt-3 text-sm", request.status === "approved" ? "text-white/75" : "text-text-secondary")}>Room</p>
            <p className="text-3xl font-semibold tracking-tight">{request.roomId}</p>
            <p className={cx("mt-1 text-sm", request.status === "approved" ? "text-white/75" : "text-text-secondary")}>for {r.nextYear}</p>
          </div>
          <div className="space-y-2 p-5 text-sm">
            {request.status === "pending" && (
              <p className="flex items-start gap-2"><Clock className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /> You asked on {fmtDateTime(request.createdAt)}. The hall office will reply before renewal closes on {fmtDate(r.closesAt)}.</p>
            )}
            {request.status === "approved" && (
              <p className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> Your bed is set aside. You&apos;ll pay the {r.nextYear} fee when payments open; you won&apos;t need to join a group in the pairing window.</p>
            )}
            {request.status === "declined" && (
              <>
                <p className="flex items-start gap-2"><XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /> {request.note ?? "The hall office declined this request."}</p>
                <p className="text-text-secondary">You can still form a group and choose a room in the next pairing window.</p>
              </>
            )}
          </div>
          {request.status === "pending" && (
            <div className="border-t border-border bg-background/50 p-4">
              <Button variant="secondary" className="w-full" onClick={() => run(actions.withdrawRenewal())}>Withdraw request</Button>
            </div>
          )}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="flex items-center gap-4 p-5">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><CalendarCheck className="size-6" aria-hidden /></span>
            <div>
              <p className="font-semibold">Room {room?.id} · {room && roomTypeLabel(room.type)}</p>
              <p className="text-sm text-text-secondary">
                {rs === "open" ? `Renewal is open until ${fmtDateTime(r.closesAt)} GMT.` : rs === "scheduled" ? `Renewal opens ${fmtDateTime(r.opensAt)} GMT.` : `Renewal closed on ${fmtDate(r.closesAt)}.`}
              </p>
            </div>
          </div>
          <div className="border-t border-border px-5 py-4">
            <h2 className="mb-2 text-sm font-semibold">To renew, you must</h2>
            <ul className="space-y-1.5">
              {checks.map((c) => (
                <li key={c.label} className="flex items-start gap-2 text-sm">
                  {c.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> : <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />}
                  <span className={cx(!c.ok && "text-danger")}>{c.label}<span className="sr-only">{c.ok ? ": yes" : ": no"}</span></span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-text-secondary">Your roommates renew separately. Beds that aren&apos;t renewed go back into the pairing window.</p>
          </div>
          <div className="border-t border-border bg-background/50 p-4">
            <Button className="w-full" disabled={rs !== "open" || !allOk} onClick={() => run(actions.requestRenewal())}>
              {rs !== "open" ? "Renewal isn't open" : allOk ? `Ask to keep room ${room?.id}` : "You can't renew this year"}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
