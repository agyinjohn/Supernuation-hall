"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, BedDouble, ChevronRight, Hourglass, Info, Lock } from "lucide-react";
import { useMe } from "@/components/student/use-me";
import { useRun } from "@/components/ui/overlays";
import { Button, Card, Segmented, cx } from "@/components/ui/primitives";
import { RoomStatusBadge } from "@/components/ui/status";
import { roomBlockReason, roomStatus } from "@/lib/derive";
import { fmtDuration, ghs, roomTypeLabel, splitDuration } from "@/lib/format";

export default function ChooseRoom() {
  const m = useMe();
  const { group, isLeader, full, hold, ws } = m;

  let blocker: string | null = null;
  if (!group) blocker = "Create or join a group first.";
  else if (group.roomId) blocker = `Your group already confirmed room ${group.roomId}.`;
  else if (!full) blocker = "Your group must be full before you can choose a room.";
  else if (!isLeader) blocker = "Only your group leader can choose the room.";
  else if (ws !== "open") blocker = "The pairing window is not open.";

  if (blocker)
    return (
      <div className="space-y-4">
        <BackLink />
        <Card className="px-6 py-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-neutral-soft text-text-secondary"><Info className="size-6" aria-hidden /></span>
          <p className="mx-auto mt-4 max-w-xs font-medium">{blocker}</p>
          <Link href={group?.roomId ? "/student/pay" : "/student/group"} className="mt-4 inline-block">
            <Button variant="secondary">{group?.roomId ? "Go to payment" : "Go to my group"}</Button>
          </Link>
        </Card>
      </div>
    );

  return hold ? <ReviewHold /> : <RoomList />;
}

function BackLink() {
  return (
    <Link href="/student/group" className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm text-text-secondary hover:text-text">
      <ArrowLeft className="size-4" aria-hidden /> My group
    </Link>
  );
}

function RoomList() {
  const { state, ix, group, now, actions } = useMe();
  const run = useRun();
  const leader = ix.studentById.get(group!.leaderId)!;
  const blocks = state.blocks.filter((b) => b.gender === "mixed" || b.gender === leader.gender);
  const [block, setBlock] = useState(blocks[0]?.id ?? "");
  const [onlyFree, setOnlyFree] = useState<"free" | "all">("free");

  const rooms = useMemo(
    () =>
      state.rooms
        .filter((r) => r.blockId === block && r.type === group!.type)
        .map((r) => ({ r, reason: roomBlockReason(ix, state, r, group, now) }))
        .filter((x) => onlyFree === "all" || !x.reason),
    [state, ix, group, block, onlyFree, now],
  );

  return (
    <div className="space-y-4">
      <BackLink />
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Choose a room</h1>
        <p className="mt-1 text-sm text-text-secondary">{roomTypeLabel(group!.type)} rooms for your group. Picking a room holds it for {state.settings.holdMinutes} minutes while you confirm.</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented label="Block" value={block} onChange={setBlock} options={blocks.map((b) => ({ value: b.id, label: b.name }))} />
        <Segmented label="Show" value={onlyFree} onChange={setOnlyFree} options={[{ value: "free", label: "Available" }, { value: "all", label: "All" }]} />
      </div>
      {rooms.length === 0 ? (
        <Card className="p-6 text-center text-sm text-text-secondary">No {roomTypeLabel(group!.type)} rooms are available in this block. Try another block.</Card>
      ) : (
        <ul className="space-y-2">
          {rooms.map(({ r, reason }) => (
            <li key={r.id}>
              <button
                type="button"
                disabled={!!reason}
                onClick={() => run(actions.holdRoom(r.id))}
                className={cx(
                  "flex w-full items-center gap-3 rounded-xl border bg-surface p-3 text-left transition-colors",
                  reason ? "cursor-not-allowed border-border bg-background/60" : "border-border shadow-[0_1px_2px_rgba(16,32,24,0.04)] hover:border-primary hover:shadow-[0_0_0_3px_rgb(23_77_58/0.08)]",
                )}
              >
                <span className={cx("grid size-12 shrink-0 place-items-center rounded-lg", reason ? "bg-neutral-soft text-text-muted" : "bg-primary-soft text-primary")}>
                  {reason ? <Lock className="size-5" aria-hidden /> : <BedDouble className="size-5" aria-hidden />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cx("block font-semibold", reason && "text-text-secondary")}>Room {r.number}</span>
                  <span className="block text-xs text-text-secondary">Floor {r.floor} · {roomTypeLabel(r.type)} · {ghs(state.settings.fees[r.type])} per bed</span>
                  {reason && <span className="mt-0.5 block text-xs text-text-secondary">{reason}</span>}
                </span>
                {reason ? <RoomStatusBadge status={roomStatus(ix, r)} /> : <ChevronRight className="size-5 text-text-muted" aria-label="Select" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReviewHold() {
  const { state, ix, group, hold, now, actions, fee } = useMe();
  const run = useRun();
  const router = useRouter();
  const room = ix.roomById.get(hold!.roomId)!;
  const left = hold!.expiresAt - now;
  const d = splitDuration(left);
  const urgent = left < 2 * 60_000;

  return (
    <div className="space-y-4">
      <BackLink />
      <div className={cx("flex items-center gap-3 rounded-xl px-4 py-3", urgent ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning")} role="timer" aria-live="off">
        <Hourglass className="size-5 shrink-0" aria-hidden />
        <div className="flex-1">
          <p className="text-sm font-medium">Room held for your group</p>
          <p className="text-xs opacity-90">Confirm before the timer runs out or the room is released.</p>
        </div>
        <span className="text-2xl font-semibold tabular">{d.minutes}:{String(d.seconds).padStart(2, "0")}</span>
      </div>

      <Card className="p-5">
        <p className="text-xs text-text-secondary">You picked</p>
        <h1 className="mt-1 text-2xl font-semibold">Room {room.number}</h1>
        <p className="text-sm text-text-secondary">{state.blocks.find((b) => b.id === room.blockId)?.name} · Floor {room.floor} · {roomTypeLabel(room.type)}</p>
        <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-text-secondary">Fee per bed</dt><dd className="font-medium tabular">{ghs(fee)}</dd></div>
          <div className="flex justify-between"><dt className="text-text-secondary">Roommates</dt><dd className="text-right">{group!.members.filter((x) => x.state === "accepted").map((x) => ix.studentById.get(x.studentId)?.name.split(" ")[0]).join(", ")}</dd></div>
        </dl>
      </Card>

      <div className="flex gap-2 rounded-xl border border-border bg-surface p-4 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden />
        <p>A hold is not a secured bed. After you confirm, <strong>each member must pay {ghs(fee)}</strong> to secure their own bed before the deadline ({fmtDuration(state.settings.paymentDeadline - now)} from now).</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" size="lg" onClick={() => actions.releaseHold()}>Pick another</Button>
        <Button size="lg" onClick={() => run(actions.confirmRoom()) && router.push("/student/pay")}>Confirm room</Button>
      </div>
    </div>
  );
}
