"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ContactRound, Lock, Plus } from "lucide-react";
import { StatusBadge, VISITOR_STATUS } from "@/components/extras";
import { useMe } from "@/components/student/use-me";
import { useRun } from "@/components/ui/overlays";
import { Button, Card, Field, Input, cx } from "@/components/ui/primitives";
import { fmtDateTime, fromLocalInput, toLocalInput } from "@/lib/format";
import type { Visitor } from "@/lib/types";

const PURPOSES = ["Family visit", "Friend visit", "Study session", "Dropping off items"];

export default function VisitorsPage() {
  const { me, group, state, status } = useMe();
  const [adding, setAdding] = useState(false);
  const inHall = !!group?.roomId && (status === "secured" || status === "checked_in");
  const mine = state.visitors.filter((v) => v.hostId === me.id);
  const upcoming = mine.filter((v) => v.status === "expected" || v.status === "in").sort((a, b) => a.expectedAt - b.expectedAt);
  const past = mine.filter((v) => v.status === "out" || v.status === "cancelled").sort((a, b) => b.expectedAt - a.expectedAt);

  return (
    <div className="space-y-5">
      <Link href="/student/help" className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm text-text-secondary hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> Help
      </Link>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Visitors</h1>
          <p className="mt-0.5 text-sm text-text-secondary">Register visitors so the porters&apos; desk expects them.</p>
        </div>
        {inHall && !adding && <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setAdding(true)}>Register</Button>}
      </div>

      {!inHall ? (
        <Card className="px-6 py-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-neutral-soft text-text-secondary"><Lock className="size-6" aria-hidden /></span>
          <p className="mt-4 font-semibold">You can register visitors once you have a room</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-text-secondary">Secure your bed first. Visitors are recorded against your room.</p>
        </Card>
      ) : adding ? (
        <VisitorForm onDone={() => setAdding(false)} />
      ) : null}

      <section aria-labelledby="upcoming">
        <h2 id="upcoming" className="mb-2 text-sm font-semibold">Upcoming</h2>
        {upcoming.length === 0 ? (
          <Card className="px-5 py-6 text-center text-sm text-text-secondary">
            <ContactRound className="mx-auto mb-2 size-6 text-text-muted" aria-hidden />
            No visitors registered. When someone is coming, register them here and give them their pass code.
          </Card>
        ) : (
          <ul className="space-y-3">{upcoming.map((v) => <VisitorCard key={v.id} v={v} />)}</ul>
        )}
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past">
          <h2 id="past" className="mb-2 text-sm font-semibold">Past visits</h2>
          <Card className="divide-y divide-border">
            {past.slice(0, 10).map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{v.name}</span>
                  <span className="text-xs text-text-secondary">{v.purpose} · {fmtDateTime(v.inAt ?? v.expectedAt)}</span>
                </span>
                <StatusBadge meta={VISITOR_STATUS[v.status]} />
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
}

function VisitorCard({ v }: { v: Visitor }) {
  const { actions } = useMe();
  const run = useRun();
  return (
    <li>
      <Card className="overflow-hidden">
        <div className="flex items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="font-medium">{v.name}</p>
            <p className="text-xs text-text-secondary">{v.purpose} · {v.phone}</p>
            <p className="mt-2 text-sm">{v.status === "in" ? `Signed in ${fmtDateTime(v.inAt!)}` : `Expected ${fmtDateTime(v.expectedAt)}`}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-text-secondary">Pass code</p>
            <p className="text-xl font-semibold tracking-wide tabular">{v.code}</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border bg-background/50 px-4 py-2.5">
          <StatusBadge meta={VISITOR_STATUS[v.status]} />
          {v.status === "expected" && <Button size="sm" variant="ghost" onClick={() => run(actions.cancelVisitor(v.id))}>Cancel visit</Button>}
        </div>
      </Card>
    </li>
  );
}

function VisitorForm({ onDone }: { onDone: () => void }) {
  const { actions, now } = useMe();
  const run = useRun();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [purpose, setPurpose] = useState(PURPOSES[0]);
  const [when, setWhen] = useState(() => toLocalInput(Math.ceil((now + 3_600_000) / 1_800_000) * 1_800_000));

  return (
    <Card className="overflow-hidden">
      <div className="space-y-4 p-5">
        <Field label="Visitor's full name" hint="As on their ID. The porter checks it.">
          {(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />}
        </Field>
        <Field label="Their phone number">{(id) => <Input id={id} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0241234567" />}</Field>
        <Field label="When are they coming? (GMT)">{(id) => <Input id={id} type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />}</Field>
        <fieldset>
          <legend className="mb-2 text-xs font-medium">Purpose</legend>
          <div className="flex flex-wrap gap-2">
            {PURPOSES.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={purpose === p}
                onClick={() => setPurpose(p)}
                className={cx("rounded-full border px-3 py-1.5 text-sm transition-colors", purpose === p ? "border-primary bg-primary-soft font-medium text-primary" : "border-border hover:border-border-strong")}
              >
                {p}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="grid grid-cols-2 gap-2 border-t border-border bg-background/50 p-4">
        <Button variant="secondary" onClick={onDone}>Cancel</Button>
        <Button onClick={() => run(actions.registerVisitor({ name, phone, purpose, expectedAt: fromLocalInput(when) })) && onDone()}>Register visitor</Button>
      </div>
    </Card>
  );
}
