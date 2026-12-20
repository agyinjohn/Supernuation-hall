"use client";

import { useState } from "react";
import { CalendarClock, CalendarPlus, CircleStop, History } from "lucide-react";
import { Dialog, useRun } from "@/components/ui/overlays";
import { Button, Card, CardHeader, Checkbox, Field, Input, PageHeader, Select, Textarea, cx } from "@/components/ui/primitives";
import { isFull, windowState } from "@/lib/derive";
import { fmtDateTime, fromLocalInput, splitDuration, toLocalInput } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { Level } from "@/lib/types";

export default function WindowPage() {
  const { state, ix, now, staff, actions } = useStore();
  const run = useRun();
  const w = state.window;
  const ws = windowState(state, now);
  const canEdit = !!staff && can(staff.permissions, "window", "edit");

  const [opens, setOpens] = useState(toLocalInput(w.opensAt));
  const [closes, setCloses] = useState(toLocalInput(w.closesAt));
  const [levels, setLevels] = useState<Level[]>(w.levels);
  const [blocks, setBlocks] = useState<string[]>(w.blocks);
  const [dialog, setDialog] = useState<"none" | "extend" | "close">("none");

  const d = splitDuration((ws === "scheduled" ? w.opensAt : w.closesAt) - now);
  const banner = {
    open: { cls: "bg-success-soft text-success", title: "Pairing window is open", body: "Students can form groups and choose rooms." },
    scheduled: { cls: "bg-info-soft text-info", title: "Pairing window is scheduled", body: "Students see a countdown until it opens." },
    closed: { cls: "bg-neutral-soft text-neutral", title: "Pairing window is closed", body: "Students can no longer form groups or choose rooms. Payments continue until the deadline." },
  }[ws];

  const heldRooms = state.groups.filter((g) => g.hold && g.hold.expiresAt > now).length;
  const ungrouped = state.students.filter((s) => s.registered && s.eligible && !ix.groupByStudent.has(s.id)).length;
  const openError = fromLocalInput(closes) <= fromLocalInput(opens) ? "Closing time must be after opening time." : null;

  return (
    <>
      <PageHeader title="Pairing window" description="Control when students can form groups and choose rooms (RA-05, RA-06)." />

      <div className={cx("mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl px-5 py-4", banner.cls)}>
        <div className="flex items-center gap-3">
          <CalendarClock className="size-6" aria-hidden />
          <div>
            <p className="font-semibold">{banner.title}{w.extended && ws === "open" ? " (extended)" : ""}</p>
            <p className="text-sm opacity-90">{banner.body}</p>
          </div>
        </div>
        {ws !== "closed" && (
          <div className="flex gap-2 tabular" aria-label={`${ws === "open" ? "Closes" : "Opens"} in ${d.days} days ${d.hours} hours ${d.minutes} minutes`}>
            {[["Days", d.days], ["Hours", d.hours], ["Minutes", d.minutes], ["Seconds", d.seconds]].map(([k, v]) => (
              <div key={k} className="w-16 rounded-lg bg-surface py-2 text-center text-text">
                <p className="text-xl font-semibold">{String(v).padStart(2, "0")}</p>
                <p className="text-[10px] text-text-secondary">{k}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader title="Window settings" description="Times are Ghana time (GMT)." />
          <form
            className="grid gap-4 p-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(actions.saveWindow({ opensAt: fromLocalInput(opens), closesAt: fromLocalInput(closes), levels, blocks }));
            }}
          >
            <Field label="Opens">{(id) => <Input id={id} type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)} disabled={!canEdit} />}</Field>
            <Field label="Closes" error={openError}>{(id) => <Input id={id} type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)} disabled={!canEdit} />}</Field>
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-xs font-medium">Levels allowed</legend>
              <div className="flex flex-wrap gap-4">
                <Checkbox label="All levels" checked={levels.length === 0} onChange={() => setLevels([])} disabled={!canEdit} />
                {([100, 200, 300, 400] as Level[]).map((l) => (
                  <Checkbox key={l} label={`Level ${l}`} checked={levels.includes(l)} onChange={(v) => setLevels(v ? [...levels, l] : levels.filter((x) => x !== l))} disabled={!canEdit} />
                ))}
              </div>
              <p className="mt-1.5 text-xs text-text-secondary">For example, open for continuing students before freshers.</p>
            </fieldset>
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-xs font-medium">Blocks open</legend>
              <div className="flex flex-wrap gap-4">
                <Checkbox label="All blocks" checked={blocks.length === 0} onChange={() => setBlocks([])} disabled={!canEdit} />
                {state.blocks.map((b) => (
                  <Checkbox key={b.id} label={b.name} checked={blocks.includes(b.id)} onChange={(v) => setBlocks(v ? [...blocks, b.id] : blocks.filter((x) => x !== b.id))} disabled={!canEdit} />
                ))}
              </div>
            </fieldset>
            {canEdit && (
              <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-4 sm:col-span-2">
                <div className="flex gap-2">
                  <Button variant="secondary" icon={<CalendarPlus className="size-4" aria-hidden />} onClick={() => setDialog("extend")}>Extend window</Button>
                  {ws !== "closed" && <Button variant="danger" icon={<CircleStop className="size-4" aria-hidden />} onClick={() => setDialog("close")}>Close now</Button>}
                </div>
                <Button type="submit" disabled={!!openError}>Save settings</Button>
              </div>
            )}
          </form>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader title="Progress" />
            <dl className="grid grid-cols-2 gap-3 p-5">
              {[
                ["Groups formed", state.groups.length],
                ["Full groups", state.groups.filter(isFull).length],
                ["Students without a group", ungrouped],
                ["Rooms on hold now", heldRooms],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-background p-3">
                  <dt className="text-xs text-text-secondary">{k}</dt>
                  <dd className="text-xl font-semibold tabular">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card>
            <CardHeader title="Change history" description="Every change is logged with who made it." />
            <ol className="space-y-3 p-5">
              {w.history.map((h, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <History className="mt-0.5 size-4 shrink-0 text-text-muted" aria-hidden />
                  <div>
                    <p>{h.detail}</p>
                    <p className="text-xs text-text-secondary">{h.actor} · {fmtDateTime(h.at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      <ExtendDialog open={dialog === "extend"} onClose={() => setDialog("none")} />
      <CloseDialog open={dialog === "close"} onClose={() => setDialog("none")} groupsWithoutRoom={state.groups.filter((g) => !g.roomId).length} holds={heldRooms} />
    </>
  );
}

function ExtendDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, now, actions } = useStore();
  const run = useRun();
  const [hours, setHours] = useState(24);
  const [reason, setReason] = useState("");
  const newClose = Math.max(state.window.closesAt, now) + hours * 3_600_000;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Extend the pairing window"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={() => run(actions.extendWindow(hours, reason)) && (setReason(""), onClose())}>Extend</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Extend by">
          {(id) => (
            <Select id={id} value={hours} onChange={(e) => setHours(+e.target.value)}>
              {[6, 12, 24, 48, 72].map((h) => <option key={h} value={h}>{h} hours</option>)}
            </Select>
          )}
        </Field>
        <p className="text-sm text-text-secondary">New closing time: <span className="font-medium text-text">{fmtDateTime(newClose)} GMT</span></p>
        <Field label="Reason" hint="Saved to the audit log.">{(id) => <Textarea id={id} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Network outage on campus" />}</Field>
      </div>
    </Dialog>
  );
}

function CloseDialog({ open, onClose, groupsWithoutRoom, holds }: { open: boolean; onClose: () => void; groupsWithoutRoom: number; holds: number }) {
  const { actions } = useStore();
  const run = useRun();
  const [reason, setReason] = useState("");
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Close the pairing window now?"
      description="This takes effect immediately for every student."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Keep it open</Button>
          <Button variant="danger" onClick={() => run(actions.closeWindow(reason)) && (setReason(""), onClose())}>Close window</Button>
        </>
      }
    >
      <ul className="mb-4 list-disc space-y-1 pl-5 text-sm text-text-secondary">
        <li>{groupsWithoutRoom} groups have not chosen a room and won&apos;t be able to.</li>
        <li>{holds} rooms on hold will be released.</li>
        <li>Groups with a confirmed room can still pay until the deadline.</li>
      </ul>
      <Field label="Reason" hint="Required. Saved to the audit log.">{(id) => <Textarea id={id} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
    </Dialog>
  );
}
