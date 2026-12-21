"use client";

import { useMemo, useState } from "react";
import { Bell, CalendarClock, Mail, Megaphone, MessageSquare, Send, Smartphone, Users } from "lucide-react";
import { Dialog, useRun } from "@/components/ui/overlays";
import { Button, Card, CardHeader, Field, Input, PageHeader, Segmented, Select, Textarea, cx } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/status";
import { DataTable, ExportButton, type Column } from "@/components/ui/table";
import { audienceLabel, audienceStudentIds } from "@/lib/derive";
import { fmtDateTime, fmtNum, fromLocalInput, timeAgo, toLocalInput } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { Notice, NoticeAudience, NoticeChannel } from "@/lib/types";

const CHANNELS: { value: NoticeChannel; label: string; icon: typeof Bell; hint: string }[] = [
  { value: "app", label: "In-app", icon: Bell, hint: "Shows on the student's home screen" },
  { value: "sms", label: "SMS", icon: MessageSquare, hint: "Best for urgent news" },
  { value: "email", label: "Email", icon: Mail, hint: "For longer messages" },
];

export default function NoticesPage() {
  const { state, staff, now, actions } = useStore();
  const run = useRun();
  const canSend = !!staff && can(staff.permissions, "notices", "create");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<NoticeAudience["kind"]>("hall");
  const [blockId, setBlockId] = useState(state.blocks[0]?.id ?? "");
  const [roomId, setRoomId] = useState("");
  const [groupCode, setGroupCode] = useState("");
  const [channels, setChannels] = useState<NoticeChannel[]>(["app", "sms"]);
  const [when, setWhen] = useState<"now" | "later">("now");
  const [at, setAt] = useState(() => toLocalInput(now + 86_400_000));
  const [confirming, setConfirming] = useState(false);

  const audience: NoticeAudience | null = useMemo(() => {
    if (kind === "hall") return { kind };
    if (kind === "block") return blockId ? { kind, blockId } : null;
    if (kind === "room") return state.rooms.some((r) => r.id === roomId.trim().toUpperCase()) ? { kind, roomId: roomId.trim().toUpperCase() } : null;
    const g = state.groups.find((x) => x.code === groupCode.trim().toUpperCase());
    return g ? { kind, groupId: g.id } : null;
  }, [kind, blockId, roomId, groupCode, state.rooms, state.groups]);
  const recipients = audience ? audienceStudentIds(state, audience).length : 0;
  const smsParts = Math.max(1, Math.ceil((title.length + body.length + 2) / 160));
  const scheduledFor = when === "later" ? fromLocalInput(at) : undefined;
  const ready = title.trim() && body.trim().length >= 5 && channels.length > 0 && recipients > 0 && (!scheduledFor || scheduledFor > now);

  const send = () => {
    if (!audience) return;
    if (run(actions.sendNotice({ title, body, audience, channels, scheduledFor }))) {
      setTitle("");
      setBody("");
      setConfirming(false);
    }
  };

  const columns: Column<Notice>[] = [
    { key: "at", header: "Sent", cell: (n) => <span className="whitespace-nowrap">{n.scheduledFor ? <>Scheduled<span className="block text-xs text-text-secondary">{fmtDateTime(n.scheduledFor)}</span></> : <>{fmtDateTime(n.at)}<span className="block text-xs text-text-secondary">{timeAgo(n.at, now)}</span></>}</span>, csv: (n) => fmtDateTime(n.scheduledFor ?? n.at) },
    { key: "title", header: "Notice", cell: (n) => <span className="block max-w-[340px]"><span className="block truncate font-medium">{n.title}</span><span className="block truncate text-xs text-text-secondary">{n.body}</span></span>, csv: (n) => `${n.title}: ${n.body}` },
    { key: "audience", header: "Audience", cell: (n) => audienceLabel(state, n.audience), csv: (n) => audienceLabel(state, n.audience) },
    {
      key: "channels",
      header: "Channels",
      cell: (n) => (
        <span className="flex gap-1">
          {CHANNELS.filter((c) => n.channels.includes(c.value)).map((c) => (
            <span key={c.value} title={c.label} className="grid size-6 place-items-center rounded-md bg-background text-text-secondary"><c.icon className="size-3.5" aria-label={c.label} /></span>
          ))}
        </span>
      ),
      csv: (n) => n.channels.join(" "),
    },
    {
      key: "delivery",
      header: "Delivery",
      cell: (n) =>
        n.scheduledFor ? (
          <Badge tone="info" icon={CalendarClock}>Scheduled · {fmtNum(n.recipients)}</Badge>
        ) : (
          <span className="text-sm">
            <span className="font-medium tabular">{fmtNum(n.delivered)}</span>
            <span className="text-text-secondary"> of {fmtNum(n.recipients)}</span>
            {n.failed > 0 && <span className="block text-xs text-danger">{n.failed} SMS failed</span>}
          </span>
        ),
      csv: (n) => `${n.delivered}/${n.recipients}`,
    },
    { key: "by", header: "Sent by", cell: (n) => n.sentBy, csv: (n) => n.sentBy },
  ];

  return (
    <>
      <PageHeader title="Notices" description="Send news to the whole hall, a block, a room or one group by app, SMS and email." />

      {canSend && (
        <div className="mb-6 grid items-start gap-4 lg:grid-cols-[1fr_360px]">
          <Card>
            <CardHeader title="New notice" description="Keep it short. SMS messages over 160 characters are sent in parts." />
            <div className="space-y-5 p-5">
              <Field label="Title">
                {(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="e.g. Water off in Block C tomorrow" />}
              </Field>
              <Field label="Message" hint={<span className="flex justify-between"><span>{body.length} characters</span>{channels.includes("sms") && <span>{smsParts} SMS part{smsParts > 1 ? "s" : ""} per student</span>}</span>}>
                {(id) => <Textarea id={id} rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What's happening, when, and what students should do." />}
              </Field>

              <fieldset>
                <legend className="mb-2 text-xs font-medium">Who should get it</legend>
                <div className="flex flex-wrap items-center gap-3">
                  <Segmented
                    label="Audience"
                    value={kind}
                    onChange={setKind}
                    options={[
                      { value: "hall", label: "Whole hall" },
                      { value: "block", label: "A block" },
                      { value: "room", label: "A room" },
                      { value: "group", label: "A group" },
                    ]}
                  />
                  {kind === "block" && (
                    <Select aria-label="Block" className="w-auto" value={blockId} onChange={(e) => setBlockId(e.target.value)}>
                      {state.blocks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </Select>
                  )}
                  {kind === "room" && (
                    <>
                      <Input aria-label="Room number" list="notice-rooms" value={roomId} onChange={(e) => setRoomId(e.target.value)} placeholder="Room, e.g. C203" className="w-40" />
                      <datalist id="notice-rooms">{state.rooms.map((r) => <option key={r.id} value={r.id} />)}</datalist>
                    </>
                  )}
                  {kind === "group" && (
                    <>
                      <Input aria-label="Group code" list="notice-groups" value={groupCode} onChange={(e) => setGroupCode(e.target.value)} placeholder="Group, e.g. GRP-012" className="w-40" />
                      <datalist id="notice-groups">{state.groups.map((g) => <option key={g.id} value={g.code} />)}</datalist>
                    </>
                  )}
                </div>
                <p className={cx("mt-2 flex items-center gap-1.5 text-sm", recipients ? "text-text" : "text-text-secondary")}>
                  <Users className="size-4 text-text-secondary" aria-hidden />
                  {audience ? <><span className="font-semibold tabular">{fmtNum(recipients)}</span> student{recipients === 1 ? "" : "s"} will get this</> : "Choose who should get it"}
                </p>
              </fieldset>

              <fieldset>
                <legend className="mb-2 text-xs font-medium">Send by</legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {CHANNELS.map((c) => {
                    const on = channels.includes(c.value);
                    return (
                      <label key={c.value} className={cx("flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors", on ? "border-primary bg-primary-soft/40" : "border-border hover:border-border-strong")}>
                        <input type="checkbox" className="mt-0.5 size-4 accent-[var(--primary)]" checked={on} onChange={(e) => setChannels(e.target.checked ? [...channels, c.value] : channels.filter((x) => x !== c.value))} />
                        <span>
                          <span className="flex items-center gap-1.5 text-sm font-medium"><c.icon className="size-3.5" aria-hidden />{c.label}</span>
                          <span className="block text-xs text-text-secondary">{c.hint}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="flex flex-wrap items-end gap-3">
                <Segmented label="When" value={when} onChange={setWhen} options={[{ value: "now", label: "Send now" }, { value: "later", label: "Schedule" }]} />
                {when === "later" && <Input type="datetime-local" aria-label="Send at (GMT)" value={at} onChange={(e) => setAt(e.target.value)} className="w-56" />}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-border bg-background/50 px-5 py-4">
              <p className="text-xs text-text-secondary">You&apos;ll confirm the recipient count before anything is sent.</p>
              <Button icon={<Send className="size-4" aria-hidden />} disabled={!ready} onClick={() => setConfirming(true)}>Review and send</Button>
            </div>
          </Card>

          <Preview title={title} body={body} channels={channels} />
        </div>
      )}

      <Card>
        <CardHeader title="Notice history" description={`${state.notices.length} notices this academic year`} actions={<ExportButton rows={state.notices} columns={columns} filename="notices" />} />
        <div className="mt-3">
          <DataTable rows={state.notices} columns={columns} rowKey={(n) => n.id} label="Notice history" pageSize={10} empty="No notices sent yet." />
        </div>
      </Card>

      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        size="sm"
        title={scheduledFor ? "Schedule this notice?" : "Send this notice?"}
        description={audience ? `${fmtNum(recipients)} student${recipients === 1 ? "" : "s"} (${audienceLabel(state, audience)}) will get it by ${channels.map((c) => CHANNELS.find((x) => x.value === c)!.label).join(", ")}${scheduledFor ? ` on ${fmtDateTime(scheduledFor)}` : " right away"}.` : ""}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
            <Button icon={<Send className="size-4" aria-hidden />} onClick={send}>{scheduledFor ? "Schedule" : `Send to ${fmtNum(recipients)}`}</Button>
          </>
        }
      >
        <div className="rounded-lg border border-border bg-background p-3">
          <p className="font-medium">{title}</p>
          <p className="mt-1 whitespace-pre-line text-sm text-text-secondary">{body}</p>
        </div>
        {channels.includes("sms") && <p className="mt-3 text-xs text-text-secondary">About {fmtNum(recipients * smsParts)} SMS will be sent.</p>}
      </Dialog>
    </>
  );
}

function Preview({ title, body, channels }: { title: string; body: string; channels: NoticeChannel[] }) {
  const t = title.trim() || "Your title";
  const b = body.trim() || "Your message appears here.";
  return (
    <Card className="p-5 lg:sticky lg:top-24">
      <h2 className="flex items-center gap-2 text-[15px] font-semibold"><Smartphone className="size-4 text-text-secondary" aria-hidden /> Preview</h2>
      <div className="mt-4 rounded-[28px] border-[6px] border-text/85 bg-background p-3">
        <div className="space-y-3">
          {channels.includes("sms") && (
            <div>
              <p className="mb-1 text-center text-[10px] text-text-muted">SMS · SUPERANN</p>
              <p className="max-w-[90%] rounded-2xl rounded-bl-sm bg-surface px-3 py-2 text-xs shadow-sm">{t}: {b}</p>
            </div>
          )}
          {channels.includes("app") && (
            <div className="rounded-xl border border-border bg-surface p-3 shadow-sm">
              <p className="flex items-center gap-1.5 text-[10px] font-medium text-primary"><Megaphone className="size-3" aria-hidden /> Notice · now</p>
              <p className="mt-1 text-sm font-medium">{t}</p>
              <p className="mt-0.5 text-xs text-text-secondary">{b}</p>
            </div>
          )}
          {channels.includes("email") && (
            <div className="rounded-xl border border-border bg-surface p-3 text-xs shadow-sm">
              <p className="text-[10px] text-text-muted">Email from Superannuation Hall</p>
              <p className="mt-1 font-medium">{t}</p>
            </div>
          )}
          {!channels.length && <p className="py-8 text-center text-xs text-text-muted">Choose a channel to preview it.</p>}
        </div>
      </div>
      <p className="mt-3 text-xs text-text-secondary">Students&apos; phone numbers and emails are never shown here.</p>
    </Card>
  );
}
