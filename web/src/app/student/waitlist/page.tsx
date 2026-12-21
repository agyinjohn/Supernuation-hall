"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Check, ListOrdered, Shuffle, Sparkles } from "lucide-react";
import { useMe } from "@/components/student/use-me";
import { useRun } from "@/components/ui/overlays";
import { Button, Card, cx } from "@/components/ui/primitives";
import { PROFILE_LABEL, typesLabel } from "@/lib/derive";
import { fmtDateTime, ghs, roomTypeLabel } from "@/lib/format";
import type { MatchMode, MatchProfile, RoomType } from "@/lib/types";

export default function WaitlistPage() {
  const { me, group, state, actions } = useMe();
  const run = useRun();
  const entry = [...state.waitlist].reverse().find((e) => e.studentId === me.id && e.status !== "withdrawn");
  const waiting = state.waitlist.filter((e) => e.status === "waiting");
  const pos = entry?.status === "waiting" ? waiting.filter((e) => e.joinedAt <= entry.joinedAt).length : 0;

  return (
    <div className="space-y-5">
      <Link href="/student/group" className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm text-text-secondary hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> My group
      </Link>
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Waitlist</h1>
        <p className="mt-0.5 text-sm text-text-secondary">For students without a full group. Leftover beds are given out first come, first served when the pairing window closes.</p>
      </div>

      {entry?.status === "allocated" ? (
        <Card className="overflow-hidden">
          <div className="bg-primary px-5 py-5 text-white">
            <p className="text-sm text-white/75">We found you a bed</p>
            <p className="text-3xl font-semibold tracking-tight">Room {entry.roomId}</p>
          </div>
          <div className="space-y-3 p-5 text-sm">
            <p>Your bed is not secured until you pay. Pay before {fmtDateTime(state.settings.paymentDeadline)} GMT or it goes to the next student.</p>
            <Link href="/student/pay"><Button className="w-full">Pay for my bed</Button></Link>
          </div>
        </Card>
      ) : group ? (
        <Card className="px-5 py-6 text-center text-sm text-text-secondary">You&apos;re in a group, so you don&apos;t need the waitlist.</Card>
      ) : entry?.status === "waiting" ? (
        <Card className="overflow-hidden">
          <div className="flex items-center gap-4 p-5">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-warning-soft text-warning">
              <span className="text-xl font-semibold tabular">{pos}</span>
            </span>
            <div>
              <p className="font-semibold">You&apos;re number {pos} of {waiting.length}</p>
              <p className="text-sm text-text-secondary">Joined {fmtDateTime(entry.joinedAt)}</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-4 border-t border-border px-5 py-4 text-sm">
            <div><dt className="text-xs text-text-secondary">Room types</dt><dd className="font-medium">{typesLabel(entry.roomTypes)}</dd></div>
            <div>
              <dt className="text-xs text-text-secondary">Roommates</dt>
              <dd className="font-medium">{entry.mode === "random" || !entry.profile ? "Random" : "Matched to your answers"}</dd>
            </div>
            {entry.profile && entry.mode === "profile" && (
              <div className="col-span-2 text-xs text-text-secondary">{PROFILE_LABEL.study[entry.profile.study]} · {PROFILE_LABEL.sleep[entry.profile.sleep]} · {PROFILE_LABEL.noise[entry.profile.noise]}</div>
            )}
          </dl>
          <ol className="space-y-2 border-t border-border px-5 py-4 text-sm">
            {[
              `The pairing window closes on ${fmtDateTime(state.window.closesAt)} GMT.`,
              "We fill free beds from the waitlist in order, by room type and gender.",
              "You get an SMS with your room. Pay before the deadline to secure it.",
            ].map((t, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary-soft text-[11px] font-semibold text-primary">{i + 1}</span>
                <span>{t}</span>
              </li>
            ))}
          </ol>
          <div className="border-t border-border bg-background/50 p-4">
            <Button variant="secondary" className="w-full" onClick={() => run(actions.leaveWaitlist())}>Leave the waitlist</Button>
          </div>
        </Card>
      ) : (
        <JoinForm />
      )}
    </div>
  );
}

const QUESTIONS: { key: keyof MatchProfile; label: string }[] = [
  { key: "study", label: "When do you usually study?" },
  { key: "sleep", label: "When do you go to sleep?" },
  { key: "noise", label: "How much noise is fine in your room?" },
];

function JoinForm() {
  const { state, actions } = useMe();
  const run = useRun();
  const [types, setTypes] = useState<RoomType[]>([]);
  const [mode, setMode] = useState<MatchMode>("profile");
  const [profile, setProfile] = useState<Partial<MatchProfile>>({});
  const complete = !!profile.study && !!profile.sleep && !!profile.noise;
  const toggle = (t: RoomType) => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t]);

  return (
    <Card className="overflow-hidden">
      <div className="space-y-6 p-5">
        <fieldset>
          <legend className="text-sm font-semibold">Which room types will you take?</legend>
          <p className="mb-2 mt-0.5 text-xs text-text-secondary">Tap in order of preference. The more you choose, the sooner you&apos;ll get a bed.</p>
          <div className="grid grid-cols-2 gap-2">
            {([1, 2, 3, 4] as RoomType[]).map((t) => {
              const rank = types.indexOf(t);
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={rank >= 0}
                  onClick={() => toggle(t)}
                  className={cx("relative rounded-xl border p-3.5 text-left transition-[border-color,box-shadow]", rank >= 0 ? "border-primary shadow-[0_0_0_3px_rgb(23_77_58/0.12)]" : "border-border hover:border-border-strong")}
                >
                  <span className={cx("absolute right-3 top-3 grid size-5 place-items-center rounded-full text-[11px] font-semibold", rank >= 0 ? "bg-primary text-white" : "border border-border-strong")} aria-hidden>
                    {rank >= 0 ? rank + 1 : ""}
                  </span>
                  <span className="block font-semibold">{roomTypeLabel(t)}</span>
                  <span className="text-sm tabular">{ghs(state.settings.fees[t])}<span className="text-xs text-text-secondary"> / bed</span></span>
                  {rank >= 0 && <span className="sr-only">choice {rank + 1}</span>}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Who should you share with?</legend>
          <div className="grid grid-cols-2 gap-2">
            {([
              ["profile", Sparkles, "Match me", "Three quick questions"],
              ["random", Shuffle, "Anyone", "Random roommates"],
            ] as const).map(([v, Icon, title, hint]) => (
              <button
                key={v}
                type="button"
                aria-pressed={mode === v}
                onClick={() => setMode(v)}
                className={cx("flex items-start gap-2.5 rounded-xl border p-3 text-left transition-[border-color,box-shadow]", mode === v ? "border-primary shadow-[0_0_0_3px_rgb(23_77_58/0.12)]" : "border-border hover:border-border-strong")}
              >
                <span className={cx("grid size-8 shrink-0 place-items-center rounded-lg", mode === v ? "bg-primary text-white" : "bg-background text-text-secondary")}><Icon className="size-4" aria-hidden /></span>
                <span>
                  <span className="block text-sm font-medium">{title}</span>
                  <span className="block text-[11px] text-text-secondary">{hint}</span>
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        {mode === "profile" &&
          QUESTIONS.map((q) => (
            <fieldset key={q.key}>
              <legend className="mb-2 text-sm font-medium">{q.label}</legend>
              <div className="flex flex-wrap gap-2">
                {Object.entries(PROFILE_LABEL[q.key]).map(([value, label]) => {
                  const on = profile[q.key] === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setProfile({ ...profile, [q.key]: value })}
                      className={cx("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors", on ? "border-primary bg-primary-soft font-medium text-primary" : "border-border hover:border-border-strong")}
                    >
                      {on && <Check className="size-3.5" aria-hidden />}
                      {label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
      </div>
      <div className="border-t border-border bg-background/50 p-4">
        <Button
          className="w-full"
          icon={<ListOrdered className="size-4" aria-hidden />}
          disabled={!types.length || (mode === "profile" && !complete)}
          onClick={() => run(actions.joinWaitlist({ roomTypes: types, mode, profile: complete ? (profile as MatchProfile) : undefined }))}
        >
          Join the waitlist
        </Button>
      </div>
    </Card>
  );
}
