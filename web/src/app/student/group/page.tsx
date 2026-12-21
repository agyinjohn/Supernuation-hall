"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, ChevronRight, Copy, Crown, ListOrdered, LogOut, Mail, Plus, UserPlus, X } from "lucide-react";
import { Avatar } from "@/components/student/avatar";
import { useMe } from "@/components/student/use-me";
import { Dialog, useRun } from "@/components/ui/overlays";
import { Button, Card, Input, cx } from "@/components/ui/primitives";
import { Badge, StudentStatusBadge } from "@/components/ui/status";
import { studentStatus } from "@/lib/derive";
import { ghs, roomTypeLabel } from "@/lib/format";
import type { RoomType } from "@/lib/types";

export default function GroupPage() {
  const m = useMe();
  if (!m.group) return <NoGroup />;
  return <MyGroup />;
}

function WaitlistCard() {
  const { state, me, ws } = useMe();
  const entry = state.waitlist.find((e) => e.studentId === me.id && e.status === "waiting");
  const pos = entry ? state.waitlist.filter((e) => e.status === "waiting" && e.joinedAt <= entry.joinedAt).length : 0;
  return (
    <Link href="/student/waitlist" className="block">
      <Card className={cx("flex items-center gap-3 p-4 transition-colors hover:bg-background/60", entry && "border-warning/30")}>
        <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl", entry ? "bg-warning-soft text-warning" : "bg-primary-soft text-primary")}><ListOrdered className="size-5" aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{entry ? `You're number ${pos} on the waitlist` : "No roommates? Join the waitlist"}</span>
          <span className="block text-xs text-text-secondary">
            {entry ? "We'll place you in a free bed when the pairing window closes." : ws === "open" ? "We'll match you with other students and give you a leftover bed when the window closes." : "Leftover beds are given out from the waitlist."}
          </span>
        </span>
        <ChevronRight className="size-5 text-text-muted" aria-hidden />
      </Card>
    </Link>
  );
}

function NoGroup() {
  const { state, ix, invites, actions, ws } = useMe();
  const run = useRun();
  const [type, setType] = useState<RoomType | null>(null);
  const [code, setCode] = useState("");
  const closed = ws !== "open";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Form your room group</h1>
        <p className="mt-1 text-sm text-text-secondary">Your group size must match the room type. Everyone in a group must be the same gender and on the eligible list.</p>
      </div>
      {closed && <p className="rounded-lg bg-neutral-soft px-3 py-2 text-sm text-text-secondary">The pairing window is {ws === "scheduled" ? "not open yet" : "closed"}, so you can&apos;t form or join a group right now.</p>}

      <WaitlistCard />

      {invites.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold">Invitations</h2>
          <ul className="space-y-2">
            {invites.map((g) => {
              const leader = ix.studentById.get(g.leaderId)!;
              const accepted = g.members.filter((x) => x.state === "accepted").length;
              return (
                <li key={g.id}>
                  <Card className="overflow-hidden border-primary/25">
                    <div className="flex items-start gap-3 p-4">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><Mail className="size-5" aria-hidden /></span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{leader.name} invited you</p>
                        <p className="mt-0.5 text-sm text-text-secondary">{roomTypeLabel(g.type)} group · {accepted} of {g.type} joined</p>
                      </div>
                      <span className="shrink-0 text-right">
                        <span className="block text-sm font-semibold tabular">{ghs(state.settings.fees[g.type])}</span>
                        <span className="block text-xs text-text-secondary">per bed</span>
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 border-t border-border bg-background/50 p-3">
                      <Button variant="secondary" disabled={closed} onClick={() => run(actions.respondInvite(g.id, false))}>Decline</Button>
                      <Button disabled={closed} onClick={() => run(actions.respondInvite(g.id, true))}>Accept</Button>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold">Create a group</h2>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Room type">
          {([1, 2, 3, 4] as RoomType[]).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={type === t}
              disabled={closed}
              onClick={() => setType(t)}
              className={cx(
                "relative rounded-xl border bg-surface p-4 text-left transition-[border-color,box-shadow] disabled:opacity-60",
                type === t ? "border-primary shadow-[0_0_0_3px_rgb(23_77_58/0.12)]" : "border-border hover:border-border-strong",
              )}
            >
              <span className={cx("absolute right-3 top-3 grid size-5 place-items-center rounded-full border", type === t ? "border-primary bg-primary text-white" : "border-border-strong")} aria-hidden>
                {type === t && <Check className="size-3" strokeWidth={3} />}
              </span>
              <p className="font-semibold">{roomTypeLabel(t)}</p>
              <p className="text-xs text-text-secondary">{t === 1 ? "Just you" : `You + ${t - 1} roommate${t > 2 ? "s" : ""}`}</p>
              <p className="mt-3 text-sm font-semibold tabular">{ghs(state.settings.fees[t])}<span className="text-xs font-normal text-text-secondary"> / bed</span></p>
            </button>
          ))}
        </div>
        <Button size="lg" className="mt-3 w-full" disabled={!type || closed} onClick={() => type && run(actions.createGroup(type))}>
          {type ? `Create ${roomTypeLabel(type)} group` : "Choose a room type"}
        </Button>
      </section>

      <section>
        <h2 className="text-sm font-semibold">Join with a share code</h2>
        <p className="mb-2 mt-0.5 text-xs text-text-secondary">Ask your group leader for their code.</p>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (run(actions.joinByShareCode(code))) setCode("");
          }}
        >
          <Input aria-label="Share code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="6-letter code, e.g. K7Q2PM" maxLength={6} className="font-mono tracking-[0.2em] placeholder:font-sans placeholder:tracking-normal" disabled={closed} />
          <Button type="submit" variant="secondary" disabled={code.length < 6 || closed}>Join</Button>
        </form>
      </section>
    </div>
  );
}

function MyGroup() {
  const { group, me, ix, isLeader, full, actions, state, ws, now } = useMe();
  const run = useRun();
  const [inviteId, setInviteId] = useState("");
  const [copied, setCopied] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const g = group!;
  const accepted = g.members.filter((x) => x.state === "accepted");
  const invited = g.members.filter((x) => x.state === "invited");
  const open = g.type - g.members.length;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">My group</h1>
          <p className="mt-1 text-sm text-text-secondary">{g.code} · {roomTypeLabel(g.type)} · {ghs(state.settings.fees[g.type])} per bed</p>
        </div>
        {g.roomId && <Badge tone="info" icon={Check}>Room {g.roomId}</Badge>}
      </div>

      <section aria-labelledby="members">
        <Card className="overflow-hidden">
          <div className="border-b border-border p-4">
            <div className="mb-2.5 flex items-baseline justify-between">
              <h2 id="members" className="font-semibold">Members <span className="font-normal text-text-secondary">· {accepted.length} of {g.type}</span></h2>
              <p className={cx("text-xs", full ? "font-medium text-success" : "text-text-secondary")}>{full ? "Group is full" : `${g.type - accepted.length} place${g.type - accepted.length > 1 ? "s" : ""} to fill`}</p>
            </div>
            <div className="flex gap-1" aria-hidden>
              {Array.from({ length: g.type }, (_, i) => (
                <span key={i} className={cx("h-1.5 flex-1 rounded-full", i < accepted.length ? "bg-primary" : i < g.members.length ? "bg-primary/25" : "bg-grid")} />
              ))}
            </div>
          </div>
          <ul className="divide-y divide-border">
            {accepted.map((x) => {
              const s = ix.studentById.get(x.studentId)!;
              return (
                <li key={x.studentId} className="flex items-center gap-3 px-4 py-3">
                  <Avatar name={s.name} tone={s.id === me.id ? "solid" : "primary"} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 font-medium">
                      <span className="truncate">{s.name}</span>
                      {s.id === me.id && <span className="text-xs font-normal text-text-secondary">(you)</span>}
                      {g.leaderId === s.id && <Crown className="size-3.5 shrink-0 text-accent" aria-label="Group leader" />}
                    </span>
                    <span className="block text-xs text-text-secondary">{g.leaderId === s.id ? "Leader · " : ""}{s.id} · Level {s.level}</span>
                  </span>
                  {g.roomId && <StudentStatusBadge status={studentStatus(ix, s)} short />}
                </li>
              );
            })}
            {invited.map((x) => {
              const s = ix.studentById.get(x.studentId)!;
              return (
                <li key={x.studentId} className="flex items-center gap-3 px-4 py-3">
                  <Avatar name={s.name} tone="muted" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-text-secondary">{s.name}</span>
                    <span className="block text-xs text-text-muted">Waiting for reply</span>
                  </span>
                  {isLeader && (
                    <span className="flex shrink-0 items-center gap-1">
                      <Button size="sm" variant="secondary" onClick={() => actions.simulateAccept(s.id)} title="Demo only: pretend they accepted on their phone">Demo accept</Button>
                      <Button size="sm" variant="ghost" onClick={() => actions.cancelInvite(s.id)} aria-label={`Cancel invitation to ${s.name}`} title="Cancel invitation"><X className="size-4" aria-hidden /></Button>
                    </span>
                  )}
                </li>
              );
            })}
            {Array.from({ length: Math.max(0, open) }, (_, i) => (
              <li key={`open-${i}`} className="flex items-center gap-3 px-4 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-dashed border-border-strong text-text-muted" aria-hidden><Plus className="size-4" /></span>
                <span className="text-sm text-text-muted">Open place</span>
              </li>
            ))}
          </ul>
        </Card>
        <p className="mt-2 px-1 text-xs text-text-secondary">Invited students count only after they accept.</p>
      </section>

      {isLeader && open > 0 && !g.roomId && ws === "open" && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold">Invite roommates</h2>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (run(actions.inviteMember(inviteId))) setInviteId("");
            }}
          >
            <Input aria-label="Student ID to invite" value={inviteId} onChange={(e) => setInviteId(e.target.value)} inputMode="numeric" placeholder="Friend's student ID" maxLength={8} />
            <Button type="submit" icon={<UserPlus className="size-4" aria-hidden />} disabled={inviteId.length < 8}>Invite</Button>
          </form>
          <Card className="flex items-center justify-between gap-3 border-dashed bg-background/40 p-4">
            <div>
              <p className="text-xs text-text-secondary">Or share your group code</p>
              <p className="mt-0.5 font-mono text-2xl font-semibold tracking-[0.3em] text-primary">{g.shareCode}</p>
            </div>
            <Button
              variant="secondary"
              icon={copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              onClick={() => {
                navigator.clipboard?.writeText(g.shareCode).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? "Copied" : "Copy"}
            </Button>
          </Card>
        </section>
      )}

      {full && !g.roomId && (
        isLeader ? (
          <Link href="/student/rooms" className="block">
            <Button size="lg" className="w-full">{g.hold && g.hold.expiresAt > now ? "Continue: confirm your room" : "Choose a room"} <ArrowRight className="size-4" aria-hidden /></Button>
          </Link>
        ) : (
          <p className="rounded-lg bg-info-soft px-3 py-2 text-sm text-info">Your group is full. {ix.studentById.get(g.leaderId)?.name} will choose the room.</p>
        )
      )}

      {g.roomId && me && (
        <Link href="/student/pay" className="block">
          <Button size="lg" className="w-full">Go to payment <ArrowRight className="size-4" aria-hidden /></Button>
        </Link>
      )}

      <div className="flex justify-center pt-2">
        <Button variant="ghost" size="sm" className="text-text-secondary hover:bg-danger-soft hover:text-danger" icon={<LogOut className="size-4" aria-hidden />} onClick={() => setLeaving(true)}>Leave group</Button>
      </div>

      <Dialog
        open={leaving}
        onClose={() => setLeaving(false)}
        size="sm"
        title="Leave this group?"
        description={g.roomId ? "Your group has chosen a room. If you leave, your place in the room is released." : "You can create or join another group while the window is open."}
        footer={
          <>
            <Button variant="ghost" onClick={() => setLeaving(false)}>Stay</Button>
            <Button variant="danger" onClick={() => { run(actions.leaveGroup()); setLeaving(false); }}>Leave group</Button>
          </>
        }
      />
    </div>
  );
}

