"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Brush, CheckCircle2, Droplets, Hammer, Lock, Plus, Sofa, Wrench, Zap, type LucideIcon } from "lucide-react";
import { PhotoPicker } from "@/components/admin/condition";
import { CATEGORY_LABEL, JobStatusBadge } from "@/components/maintenance";
import { useMe } from "@/components/student/use-me";
import { useRun } from "@/components/ui/overlays";
import { Button, Card, Checkbox, Field, Input, Textarea, cx } from "@/components/ui/primitives";
import { fmtDateTime, timeAgo } from "@/lib/format";
import type { JobCategory, JobStatus, MaintenanceJob } from "@/lib/types";

const CATS: { value: JobCategory; icon: LucideIcon; hint: string }[] = [
  { value: "plumbing", icon: Droplets, hint: "Taps, toilets, leaks" },
  { value: "electrical", icon: Zap, hint: "Lights, sockets, fans" },
  { value: "carpentry", icon: Hammer, hint: "Doors, windows, locks" },
  { value: "furniture", icon: Sofa, hint: "Bed, desk, wardrobe" },
  { value: "cleaning", icon: Brush, hint: "Pests, mould, bins" },
];

const STEPS: { label: string; done: (s: JobStatus) => boolean }[] = [
  { label: "Reported", done: () => true },
  { label: "Assigned", done: (s) => s !== "open" },
  { label: "Being fixed", done: (s) => ["in_progress", "waiting_parts", "fixed", "closed"].includes(s) },
  { label: "Fixed", done: (s) => s === "fixed" || s === "closed" },
];

export default function RequestsPage() {
  const { me, group, state, status, now } = useMe();
  const [reporting, setReporting] = useState(false);
  const mine = state.jobs.filter((j) => j.reporterStudentId === me.id);
  const roomJobs = group?.roomId ? state.jobs.filter((j) => j.roomId === group.roomId && j.reporterStudentId !== me.id && j.status !== "closed") : [];
  const canReport = !!group?.roomId && (status === "secured" || status === "checked_in");

  return (
    <div className="space-y-5">
      <Link href="/student/room" className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm text-text-secondary hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> My room
      </Link>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Repairs</h1>
          <p className="mt-0.5 text-sm text-text-secondary">{group?.roomId ? `Room ${group.roomId}` : "Report problems in your room"}</p>
        </div>
        {canReport && !reporting && <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setReporting(true)}>Report a problem</Button>}
      </div>

      {!canReport ? (
        <Card className="px-6 py-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-neutral-soft text-text-secondary"><Lock className="size-6" aria-hidden /></span>
          <p className="mt-4 font-semibold">You can report problems once your bed is secured</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-text-secondary">Pay for your bed and the repairs desk opens for your room.</p>
        </Card>
      ) : reporting ? (
        <ReportForm onDone={() => setReporting(false)} />
      ) : null}

      <section aria-labelledby="mine">
        <h2 id="mine" className="mb-2 text-sm font-semibold">Your reports</h2>
        {mine.length === 0 ? (
          <Card className="px-5 py-6 text-center text-sm text-text-secondary">
            <Wrench className="mx-auto mb-2 size-6 text-text-muted" aria-hidden />
            Nothing reported yet. If something in your room breaks, report it here with a photo.
          </Card>
        ) : (
          <ul className="space-y-3">{mine.map((j) => <JobCard key={j.id} job={j} />)}</ul>
        )}
      </section>

      {roomJobs.length > 0 && (
        <section aria-labelledby="room-jobs">
          <h2 id="room-jobs" className="mb-2 text-sm font-semibold">Also open in your room</h2>
          <Card className="divide-y divide-border">
            {roomJobs.map((j) => (
              <div key={j.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{j.title}</span>
                  <span className="text-xs text-text-secondary">{j.code} · reported {timeAgo(j.createdAt, now)}</span>
                </span>
                <JobStatusBadge status={j.status} />
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
}

function ReportForm({ onDone }: { onDone: () => void }) {
  const { actions } = useMe();
  const run = useRun();
  const [category, setCategory] = useState<JobCategory | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState(0);
  const [unusable, setUnusable] = useState(false);

  return (
    <Card className="overflow-hidden">
      <div className="space-y-5 p-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">What kind of problem?</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {CATS.map((c) => {
              const on = category === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCategory(c.value)}
                  className={cx("flex items-start gap-2.5 rounded-xl border p-3 text-left transition-[border-color,box-shadow]", on ? "border-primary shadow-[0_0_0_3px_rgb(23_77_58/0.12)]" : "border-border hover:border-border-strong")}
                >
                  <span className={cx("grid size-8 shrink-0 place-items-center rounded-lg", on ? "bg-primary text-white" : "bg-background text-text-secondary")}><c.icon className="size-4" aria-hidden /></span>
                  <span>
                    <span className="block text-sm font-medium">{CATEGORY_LABEL[c.value]}</span>
                    <span className="block text-[11px] leading-tight text-text-secondary">{c.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
        <Field label="What's wrong">
          {(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Shower is not draining" maxLength={80} />}
        </Field>
        <Field label="Details" hint="Where exactly, since when, and anything you've tried.">
          {(id) => <Textarea id={id} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />}
        </Field>
        <div>
          <p className="mb-2 text-xs font-medium">Photos</p>
          <PhotoPicker onCount={setPhotos} label="Add a photo" />
        </div>
        <Checkbox label="It's unsafe, or I can't use the room" checked={unusable} onChange={setUnusable} />
      </div>
      <div className="grid grid-cols-2 gap-2 border-t border-border bg-background/50 p-4">
        <Button variant="secondary" onClick={onDone}>Cancel</Button>
        <Button
          disabled={!category}
          onClick={() => category && run(actions.reportProblem({ category, title, description, photos, unusable })) && onDone()}
        >
          Send report
        </Button>
      </div>
    </Card>
  );
}

function JobCard({ job: j }: { job: MaintenanceJob }) {
  const { actions, state, now } = useMe();
  const run = useRun();
  const [notFixed, setNotFixed] = useState(false);
  const [note, setNote] = useState("");
  const latest = j.events[j.events.length - 1];
  const tech = state.staff.find((s) => s.id === j.assigneeId)?.name;

  return (
    <li>
      <Card className="overflow-hidden">
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">{j.title}</p>
              <p className="text-xs text-text-secondary">{j.code} · {CATEGORY_LABEL[j.category]} · reported {fmtDateTime(j.createdAt)}</p>
            </div>
            <JobStatusBadge status={j.status} />
          </div>

          <ol className="mt-4 grid grid-cols-4 gap-1" aria-label="Progress">
            {STEPS.map((s) => {
              const done = s.done(j.status);
              return (
                <li key={s.label} className="min-w-0">
                  <span className={cx("block h-1.5 rounded-full", done ? "bg-primary" : "bg-grid")} aria-hidden />
                  <span className={cx("mt-1.5 block truncate text-[11px]", done ? "font-medium text-text" : "text-text-muted")}>{s.label}</span>
                </li>
              );
            })}
          </ol>

          <p className="mt-3 text-sm text-text-secondary">
            <span className="text-text">{latest.text}</span> · {timeAgo(latest.at, now)}
            {tech && j.status !== "closed" && <span className="block text-xs">Technician: {tech}</span>}
          </p>
        </div>

        {j.status === "fixed" && (
          <div className="border-t border-success/25 bg-success-soft p-4">
            {!notFixed ? (
              <>
                <p className="text-sm font-medium">Is it fixed?</p>
                <p className="mt-0.5 text-xs text-text-secondary">The job closes when you confirm, or by itself after 3 days.</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button variant="secondary" onClick={() => setNotFixed(true)}>Still a problem</Button>
                  <Button icon={<CheckCircle2 className="size-4" aria-hidden />} onClick={() => run(actions.confirmFix(j.id, true, ""))}>Yes, it&apos;s fixed</Button>
                </div>
              </>
            ) : (
              <>
                <Field label="What's still wrong?">
                  {(id) => <Textarea id={id} rows={2} value={note} onChange={(e) => setNote(e.target.value)} autoFocus />}
                </Field>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button variant="ghost" onClick={() => setNotFixed(false)}>Back</Button>
                  <Button onClick={() => run(actions.confirmFix(j.id, false, note)) && setNotFixed(false)}>Reopen job</Button>
                </div>
              </>
            )}
          </div>
        )}
      </Card>
    </li>
  );
}
