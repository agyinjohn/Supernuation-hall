"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Copy, Crown, Hourglass, Mail, UserPlus, X } from "lucide-react";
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

function NoGroup() {
  const { state, ix, invites, actions, ws } = useMe();
  const run = useRun();
  const [type, setType] = useState<RoomType | null>(null);
  const [code, setCode] = useState("");
  const closed = ws !== "open";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Form your room group</h1>
        <p className="mt-1 text-sm text-text-secondary">Your group size must match the room type. Everyone in a group must be the same gender and on the eligible list.</p>
      </div>
      {closed && <p className="rounded-lg bg-neutral-soft px-3 py-2 text-sm text-text-secondary">The pairing window is {ws === "scheduled" ? "not open yet" : "closed"}, so you can&apos;t form or join a group right now.</p>}

      {invites.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold">Invitations</h2>
          <ul className="space-y-2">
            {invites.map((g) => {
              const leader = ix.studentById.get(g.leaderId)!;
              const accepted = g.members.filter((x) => x.state === "accepted").length;
              return (
                <li key={g.id}>
                  <Card className="p-4">
                    <div className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary"><Mail className="size-5" aria-hidden /></span>
                      <div className="flex-1">
                        <p className="font-medium">{leader.name} invited you</p>
                        <p className="text-sm text-text-secondary">{roomTypeLabel(g.type)} group · {accepted} of {g.type} members · {ghs(state.settings.fees[g.type])} per bed</p>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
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
                "rounded-xl border bg-surface p-4 text-left transition-colors disabled:opacity-60",
                type === t ? "border-primary ring-2 ring-primary/20" : "border-border hover:border-border-strong",
              )}
            >
              <p className="font-semibold">{roomTypeLabel(t)}</p>
              <p className="text-xs text-text-secondary">{t === 1 ? "Just you" : `You + ${t - 1} roommate${t > 2 ? "s" : ""}`}</p>
              <p className="mt-2 text-sm font-medium tabular">{ghs(state.settings.fees[t])}<span className="text-xs font-normal text-text-secondary"> / bed</span></p>
            </button>
          ))}
        </div>
        <Button size="lg" className="mt-3 w-full" disabled={!type || closed} onClick={() => type && run(actions.createGroup(type))}>
          {type ? `Create ${roomTypeLabel(type)} group` : "Choose a room type"}
        </Button>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Join with a share code</h2>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (run(actions.joinByShareCode(code))) setCode("");
          }}
        >
          <Input aria-label="Share code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. K7Q2PM" maxLength={6} className="font-mono uppercase tracking-widest" disabled={closed} />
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
          <h1 className="text-xl font-semibold">My group</h1>
          <p className="mt-1 text-sm text-text-secondary">{g.code} · {roomTypeLabel(g.type)} · {ghs(state.settings.fees[g.type])} per bed</p>
        </div>
        {g.roomId && <Badge tone="info" icon={Check}>Room {g.roomId}</Badge>}
      </div>

      <Card className="p-4">
        <div className="mb-2 flex items-baseline justify-between">
          <p className="font-medium">{accepted.length} of {g.type} members</p>
          <p className="text-xs text-text-secondary">{full ? "Group is full" : `${g.type - accepted.length} place${g.type - accepted.length > 1 ? "s" : ""} left`}</p>
        </div>
        <div className="flex gap-1" aria-hidden>
          {Array.from({ length: g.type }, (_, i) => (
            <span key={i} className={cx("h-2 flex-1 rounded-full", i < accepted.length ? "bg-primary" : i < g.members.length ? "bg-warning/60" : "bg-border")} />
          ))}
        </div>
      </Card>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Members</h2>
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {accepted.map((x) => {
            const s = ix.studentById.get(x.studentId)!;
            return (
              <li key={x.studentId} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 font-medium">
                    {s.name}{s.id === me.id && <span className="text-xs font-normal text-text-secondary">(you)</span>}
                    {g.leaderId === s.id && <Crown className="size-3.5 text-accent" aria-label="Group leader" />}
                  </span>
                  <span className="text-xs text-text-secondary">{s.id} · Level {s.level}</span>
                </span>
                {g.roomId && <StudentStatusBadge status={studentStatus(ix, s)} short />}
              </li>
            );
          })}
          {invited.map((x) => {
            const s = ix.studentById.get(x.studentId)!;
            return (
              <li key={x.studentId} className="flex items-center justify-between gap-2 px-4 py-3">
                <span className="min-w-0">
                  <span className="block font-medium text-text-secondary">{s.name}</span>
                  <Badge tone="muted" icon={Hourglass}>Invitation pending</Badge>
                </span>
                {isLeader && (
                  <span className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" onClick={() => actions.simulateAccept(s.id)} title="Demo only: pretend they accepted on their phone">Demo: accept</Button>
                    <Button size="sm" variant="ghost" onClick={() => actions.cancelInvite(s.id)} aria-label={`Cancel invitation to ${s.name}`}><X className="size-4" /></Button>
                  </span>
                )}
              </li>
            );
          })}
          {Array.from({ length: Math.max(0, open) }, (_, i) => (
            <li key={`open-${i}`} className="px-4 py-3 text-sm text-text-muted">Open place</li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-text-secondary">Invited students count only after they accept.</p>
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
          <Card className="flex items-center justify-between gap-3 p-4">
            <div>
              <p className="text-xs text-text-secondary">Or share this code</p>
              <p className="font-mono text-xl font-semibold tracking-[0.25em]">{g.shareCode}</p>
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

      <div className="border-t border-border pt-4">
        <Button variant="ghost" className="w-full text-danger hover:bg-danger-soft hover:text-danger" onClick={() => setLeaving(true)}>Leave group</Button>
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

