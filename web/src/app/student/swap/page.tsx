"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowLeftRight, Check, Lock } from "lucide-react";
import { SWAP_STATUS, StatusBadge } from "@/components/extras";
import { useMe } from "@/components/student/use-me";
import { useRun } from "@/components/ui/overlays";
import { Button, Card, Field, Input, Textarea, cx } from "@/components/ui/primitives";
import { hasPaid, isOpenSwap } from "@/lib/derive";
import { fmtDateTime, roomTypeLabel, timeAgo } from "@/lib/format";
import type { SwapRequest } from "@/lib/types";

export default function SwapPage() {
  const { me, group, state, status } = useMe();
  const secured = !!group?.roomId && (status === "secured" || status === "checked_in");
  const mine = state.swaps.filter((x) => x.fromId === me.id || x.toId === me.id);
  const incoming = mine.find((x) => x.toId === me.id && x.status === "awaiting_student");
  const active = mine.find((x) => isOpenSwap(x) && x !== incoming);
  const past = mine.filter((x) => !isOpenSwap(x));

  return (
    <div className="space-y-5">
      <Link href="/student/room" className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm text-text-secondary hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> My room
      </Link>
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Swap rooms</h1>
        <p className="mt-0.5 text-sm text-text-secondary">Swap beds with a student in another room of the same type. Both of you must agree, then the hall office approves.</p>
      </div>

      {!secured ? (
        <Card className="px-6 py-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-neutral-soft text-text-secondary"><Lock className="size-6" aria-hidden /></span>
          <p className="mt-4 font-semibold">Swaps open once your bed is secured</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-text-secondary">Pay for your bed first. Then you can ask to swap with another student.</p>
        </Card>
      ) : (
        <>
          {incoming && <Incoming sw={incoming} />}
          {active ? <Active sw={active} /> : !incoming && <NewSwap />}
        </>
      )}

      {past.length > 0 && (
        <section aria-labelledby="past">
          <h2 id="past" className="mb-2 text-sm font-semibold">Earlier requests</h2>
          <Card className="divide-y divide-border">
            {past.map((x) => {
              const other = state.students.find((s) => s.id === (x.fromId === me.id ? x.toId : x.fromId));
              return (
                <div key={x.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0 text-sm"><span className="font-medium">{x.fromRoomId} ↔ {x.toRoomId}</span> <span className="text-text-secondary">with {other?.name}</span></span>
                    <StatusBadge meta={SWAP_STATUS[x.status]} />
                  </div>
                  {x.decisionNote && <p className="mt-1 text-xs text-text-secondary">Hall office: {x.decisionNote}</p>}
                </div>
              );
            })}
          </Card>
        </section>
      )}
    </div>
  );
}

function Incoming({ sw }: { sw: SwapRequest }) {
  const { ix, actions, now } = useMe();
  const run = useRun();
  const from = ix.studentById.get(sw.fromId)!;
  return (
    <Card className="overflow-hidden ring-1 ring-warning/30">
      <div className="bg-warning-soft px-5 py-3 text-sm font-medium text-warning">{from.name} asked to swap with you · {timeAgo(sw.createdAt, now)}</div>
      <div className="space-y-4 p-5">
        <RoomPair mine={sw.toRoomId} theirs={sw.fromRoomId} theirName={from.name} />
        <blockquote className="rounded-lg bg-background px-3.5 py-2.5 text-sm">&ldquo;{sw.reason}&rdquo;</blockquote>
        <p className="text-xs text-text-secondary">If you accept, the hall office checks and approves it. You keep your payment; the fee is the same.</p>
      </div>
      <div className="grid grid-cols-2 gap-2 border-t border-border bg-background/50 p-4">
        <Button variant="secondary" onClick={() => run(actions.respondSwap(sw.id, false))}>Decline</Button>
        <Button onClick={() => run(actions.respondSwap(sw.id, true))}>Accept swap</Button>
      </div>
    </Card>
  );
}

function RoomPair({ mine, theirs, theirName }: { mine: string; theirs: string; theirName: string }) {
  const { ix } = useMe();
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
      <div className="rounded-xl border border-border p-3">
        <p className="text-[11px] text-text-secondary">Your room now</p>
        <p className="text-lg font-semibold">{mine}</p>
        <p className="text-xs text-text-secondary">{roomTypeLabel(ix.roomById.get(mine)!.type)}</p>
      </div>
      <ArrowLeftRight className="size-5 text-text-muted" aria-hidden />
      <div className="rounded-xl border border-primary/30 bg-primary-soft/50 p-3">
        <p className="text-[11px] text-text-secondary">{theirName.split(" ")[0]}&apos;s room</p>
        <p className="text-lg font-semibold">{theirs}</p>
        <p className="text-xs text-text-secondary">{roomTypeLabel(ix.roomById.get(theirs)!.type)}</p>
      </div>
    </div>
  );
}

function Active({ sw }: { sw: SwapRequest }) {
  const { me, ix, actions } = useMe();
  const run = useRun();
  const mineIsFrom = sw.fromId === me.id;
  const other = ix.studentById.get(mineIsFrom ? sw.toId : sw.fromId)!;
  const steps = [
    { label: "Request sent", done: true, at: sw.createdAt },
    { label: `${mineIsFrom ? other.name.split(" ")[0] : "You"} agreed`, done: sw.status !== "awaiting_student", at: sw.respondedAt },
    { label: "Hall office approves", done: false },
  ];
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
        <span className="text-sm font-medium">Request {sw.code}</span>
        <StatusBadge meta={SWAP_STATUS[sw.status]} />
      </div>
      <div className="space-y-5 p-5">
        <RoomPair mine={mineIsFrom ? sw.fromRoomId : sw.toRoomId} theirs={mineIsFrom ? sw.toRoomId : sw.fromRoomId} theirName={other.name} />
        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="flex items-center gap-3 text-sm">
              <span className={cx("grid size-6 shrink-0 place-items-center rounded-full text-xs", s.done ? "bg-primary text-white" : "border border-border-strong text-text-muted")}>
                {s.done ? <Check className="size-3.5" aria-hidden /> : i + 1}
              </span>
              <span className={cx(!s.done && "text-text-secondary")}>{s.label}</span>
              {s.at && <span className="ml-auto text-xs text-text-secondary">{fmtDateTime(s.at)}</span>}
            </li>
          ))}
        </ol>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-background/50 px-4 py-3">
        {mineIsFrom && sw.status === "awaiting_student" ? (
          <Button size="sm" variant="ghost" onClick={() => run(actions.respondSwap(sw.id, true))} title="Demo only: pretend they accepted on their phone">Demo: {other.name.split(" ")[0]} accepts</Button>
        ) : (
          <span className="text-xs text-text-secondary">We&apos;ll send you an SMS when the hall office decides.</span>
        )}
        <Button size="sm" variant="secondary" onClick={() => run(actions.cancelSwap(sw.id))}>Cancel request</Button>
      </div>
    </Card>
  );
}

function NewSwap() {
  const { me, group, ix, actions } = useMe();
  const run = useRun();
  const [id, setId] = useState("");
  const [reason, setReason] = useState("");
  const other = ix.studentById.get(id.trim());
  const theirRoom = other ? ix.groupByStudent.get(other.id)?.roomId : undefined;
  const myRoom = ix.roomById.get(group!.roomId!)!;
  const problem = !id.trim()
    ? null
    : !other || other.id === me.id
      ? "We couldn't find that student ID."
      : other.gender !== me.gender
        ? "You can only swap with a student in a room for your gender."
        : !theirRoom || !hasPaid(ix, other.id)
          ? `${other.name} doesn't have a secured bed yet.`
          : theirRoom === myRoom.id
            ? "You're already in the same room."
            : ix.roomById.get(theirRoom)!.type !== myRoom.type
              ? `${other.name} is in a ${roomTypeLabel(ix.roomById.get(theirRoom)!.type)} room. Swaps must be between ${roomTypeLabel(myRoom.type)} rooms, so neither fee changes.`
              : null;

  return (
    <Card className="overflow-hidden">
      <div className="space-y-4 p-5">
        <h2 className="font-semibold">Ask to swap</h2>
        <Field label="Their student ID" error={problem} hint={!problem && other && theirRoom ? `${other.name} · Room ${theirRoom}` : "Ask them for it first. They'll get a request to accept."}>
          {(fid) => <Input id={fid} inputMode="numeric" value={id} onChange={(e) => setId(e.target.value)} placeholder="e.g. 10900123" />}
        </Field>
        <Field label="Why do you want to swap?" hint="The hall office and the other student both see this.">
          {(fid) => <Textarea id={fid} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
      </div>
      <div className="border-t border-border bg-background/50 p-4">
        <Button className="w-full" disabled={!!problem || !other} onClick={() => run(actions.requestSwap(id, reason)) && (setId(""), setReason(""))}>Send swap request</Button>
      </div>
    </Card>
  );
}
