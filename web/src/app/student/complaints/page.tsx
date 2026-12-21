"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ChevronDown, EyeOff, MessageSquareWarning, Plus, Send } from "lucide-react";
import { COMPLAINT_CATEGORY, COMPLAINT_PLACES, COMPLAINT_STATUS, StatusBadge } from "@/components/extras";
import { useMe } from "@/components/student/use-me";
import { useRun } from "@/components/ui/overlays";
import { Button, Card, Checkbox, Field, Input, Textarea, cx } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/status";
import { fmtDateTime, timeAgo } from "@/lib/format";
import type { Complaint, ComplaintCategory } from "@/lib/types";

export default function ComplaintsPage() {
  const { me, state } = useMe();
  const [writing, setWriting] = useState(false);
  const mine = state.complaints.filter((c) => c.studentId === me.id).sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div className="space-y-5">
      <Link href="/student/help" className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm text-text-secondary hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> Help
      </Link>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Complaints</h1>
          <p className="mt-0.5 text-sm text-text-secondary">Tell hall management about a problem. You can stay anonymous.</p>
        </div>
        {!writing && <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setWriting(true)}>New</Button>}
      </div>

      {writing && <ComplaintForm onDone={() => setWriting(false)} />}

      <section aria-labelledby="mine">
        <h2 id="mine" className="mb-2 text-sm font-semibold">Your complaints</h2>
        {mine.length === 0 ? (
          <Card className="px-5 py-6 text-center text-sm text-text-secondary">
            <MessageSquareWarning className="mx-auto mb-2 size-6 text-text-muted" aria-hidden />
            Nothing sent yet. For broken things in your room, use Repairs instead.
          </Card>
        ) : (
          <ul className="space-y-3">{mine.map((c, i) => <ComplaintCard key={c.id} c={c} defaultOpen={i === 0} />)}</ul>
        )}
      </section>
    </div>
  );
}

function ComplaintCard({ c, defaultOpen }: { c: Complaint; defaultOpen: boolean }) {
  const { actions, now } = useMe();
  const run = useRun();
  const [open, setOpen] = useState(defaultOpen);
  const [reply, setReply] = useState("");
  const last = c.messages[c.messages.length - 1];

  return (
    <li>
      <Card className="overflow-hidden">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-start justify-between gap-3 p-4 text-left">
          <span className="min-w-0">
            <span className="block font-medium">{c.subject}</span>
            <span className="mt-0.5 block text-xs text-text-secondary">{c.code} · {COMPLAINT_CATEGORY[c.category].label}{c.location ? ` · ${c.location}` : ""} · updated {timeAgo(c.updatedAt, now)}</span>
            <span className="mt-2 flex flex-wrap gap-1.5">
              <StatusBadge meta={COMPLAINT_STATUS[c.status]} />
              {c.anonymous && <Badge tone="neutral" icon={EyeOff}>Anonymous</Badge>}
              {last.from === "staff" && c.status !== "resolved" && <Badge tone="info">New reply</Badge>}
            </span>
          </span>
          <ChevronDown className={cx("mt-1 size-5 shrink-0 text-text-muted transition-transform", open && "rotate-180")} aria-hidden />
        </button>
        {open && (
          <div className="border-t border-border bg-background/40 p-4">
            <ol className="space-y-3">
              {c.messages.map((m, i) => (
                <li key={i} className={cx("max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm", m.from === "student" ? "ml-auto bg-primary-soft" : "bg-surface ring-1 ring-border")}>
                  <p className="whitespace-pre-line">{m.text}</p>
                  <p className="mt-1 text-[11px] text-text-secondary">{m.from === "student" ? "You" : `${m.author ?? "Hall office"}`} · {fmtDateTime(m.at)}</p>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex items-end gap-2">
              <Textarea aria-label="Reply" rows={2} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={c.status === "resolved" ? "Still a problem? Reply to reopen it." : "Add more details or reply"} />
              <Button aria-label="Send reply" icon={<Send className="size-4" aria-hidden />} onClick={() => run(actions.studentReplyComplaint(c.id, reply)) && setReply("")} />
            </div>
          </div>
        )}
      </Card>
    </li>
  );
}

function ComplaintForm({ onDone }: { onDone: () => void }) {
  const { actions } = useMe();
  const run = useRun();
  const [category, setCategory] = useState<ComplaintCategory | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [place, setPlace] = useState<string | null>(null);
  const [placeDetail, setPlaceDetail] = useState("");
  const location = [place, placeDetail.trim()].filter(Boolean).join(" · ");

  return (
    <Card className="overflow-hidden">
      <div className="space-y-5 p-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">What is it about?</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(Object.keys(COMPLAINT_CATEGORY) as ComplaintCategory[]).map((k) => {
              const on = category === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCategory(k)}
                  className={cx("rounded-xl border p-3 text-left transition-[border-color,box-shadow]", on ? "border-primary shadow-[0_0_0_3px_rgb(23_77_58/0.12)]" : "border-border hover:border-border-strong")}
                >
                  <span className="block text-sm font-medium">{COMPLAINT_CATEGORY[k].label}</span>
                  <span className="block text-[11px] leading-tight text-text-secondary">{COMPLAINT_CATEGORY[k].hint}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
        <Field label="Subject">{(id) => <Input id={id} value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={80} placeholder="e.g. Loud music after midnight" />}</Field>
        <fieldset>
          <legend className="text-sm font-medium">Where did it happen? <span className="font-normal text-text-secondary">Optional</span></legend>
          <p className="mb-2 mt-0.5 text-xs text-text-secondary">
            {anonymous ? "Staff see this. To stay hard to identify, describe the place without your room number." : "Helps staff find the problem quickly."}
          </p>
          <div className="flex flex-wrap gap-2">
            {COMPLAINT_PLACES.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={place === p}
                onClick={() => setPlace(place === p ? null : p)}
                className={cx("rounded-full border px-3 py-1.5 text-sm transition-colors", place === p ? "border-primary bg-primary-soft font-medium text-primary" : "border-border hover:border-border-strong")}
              >
                {p}
              </button>
            ))}
          </div>
          <Input aria-label="More about where" className="mt-2" value={placeDetail} onChange={(e) => setPlaceDetail(e.target.value)} maxLength={80} placeholder="Floor, block or landmark, e.g. second floor by the stairs" />
        </fieldset>
        <Field label="What happened?" hint="When, and how often. Don't include other students' names unless you need to.">
          {(id) => <Textarea id={id} rows={4} value={body} onChange={(e) => setBody(e.target.value)} />}
        </Field>
        <div className="rounded-xl border border-border p-3.5">
          <Checkbox label="Send anonymously" checked={anonymous} onChange={setAnonymous} />
          <p className="mt-1.5 pl-6 text-xs text-text-secondary">
            {anonymous ? "Hall staff won't see your name, student ID or block. You can still read and answer replies here." : "Staff will see your name, so they can follow up with you directly."}
          </p>
        </div>
        <p className="text-xs text-text-secondary">If you or someone else is in danger, go to the porters&apos; lodge now.</p>
      </div>
      <div className="grid grid-cols-2 gap-2 border-t border-border bg-background/50 p-4">
        <Button variant="secondary" onClick={onDone}>Cancel</Button>
        <Button disabled={!category} onClick={() => category && run(actions.submitComplaint({ category, subject, body, anonymous, location })) && onDone()}>Send</Button>
      </div>
    </Card>
  );
}
