"use client";

import Link from "next/link";
import { useState } from "react";
import { Crown, Hourglass } from "lucide-react";
import { Drawer, useRun } from "@/components/ui/overlays";
import { Button, Field, Select, Textarea } from "@/components/ui/primitives";
import { PaymentStatusBadge, ROOM_STATUS, RoomStatusBadge, StudentStatusBadge } from "@/components/ui/status";
import { acceptedMembers, roomStatus, studentStatus } from "@/lib/derive";
import { fmtDateTime, fmtDuration, ghs, roomTypeLabel } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { RoomManualStatus } from "@/lib/types";
import { INVENTORY } from "@/lib/inventory";
import { JobStatusBadge } from "@/components/maintenance";


export function RoomDrawer({ roomId, onClose }: { roomId: string | null; onClose: () => void }) {
  const { state, ix, now, staff, actions } = useStore();
  const run = useRun();
  const room = roomId ? ix.roomById.get(roomId) : undefined;
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<RoomManualStatus>("open");
  const [note, setNote] = useState("");

  const jobs = room ? state.jobs.filter((j) => j.roomId === room.id).sort((a, b) => b.createdAt - a.createdAt) : [];
  const past = room ? state.residents.filter((r) => r.roomId === room.id).sort((a, b) => b.academicYear.localeCompare(a.academicYear)) : [];
  if (!room) return <Drawer open={false} onClose={onClose} title="" />;
  const st = roomStatus(ix, room);
  const group = ix.groupByRoom.get(room.id) ?? ix.holdByRoom.get(room.id);
  const block = state.blocks.find((b) => b.id === room.blockId);
  const canEdit = staff && can(staff.permissions, "rooms", "edit");

  const close = () => {
    setEditing(false);
    onClose();
  };

  return (
    <Drawer
      open={!!roomId}
      onClose={close}
      title={<span className="flex items-center gap-2">Room {room.number} <RoomStatusBadge status={st} /></span>}
      subtitle={`${block?.name} · Floor ${room.floor} · ${roomTypeLabel(room.type)} · ${room.gender === "mixed" ? "Mixed" : room.gender === "male" ? "Male" : "Female"}`}
      footer={
        canEdit && !editing ? (
          <Button variant="secondary" onClick={() => { setStatus(room.manualStatus); setNote(room.statusNote ?? ""); setEditing(true); }}>
            Change room status
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-6">
        <p className="text-sm text-text-secondary">{ROOM_STATUS[st].description}{room.statusNote ? `: ${room.statusNote}` : ""}.</p>

        {editing && (
          <form
            className="space-y-3 rounded-xl border border-border bg-background p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (run(actions.setRoomStatus(room.id, status, note))) setEditing(false);
            }}
          >
            <Field label="Room status">
              {(id) => (
                <Select id={id} value={status} onChange={(e) => setStatus(e.target.value as RoomManualStatus)}>
                  <option value="open">Open for pairing</option>
                  <option value="reserved">Reserved (special case)</option>
                  <option value="maintenance">Under maintenance</option>
                </Select>
              )}
            </Field>
            {status !== "open" && (
              <Field label="Reason" hint="Saved to the audit log and shown to staff.">
                {(id) => <Textarea id={id} value={note} onChange={(e) => setNote(e.target.value)} placeholder={status === "reserved" ? "e.g. Hall executives" : "e.g. Broken window"} />}
              </Field>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        )}

        {ix.holdByRoom.get(room.id) && (
          <div className="flex items-center gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
            <Hourglass className="size-4" aria-hidden />
            Held by {ix.holdByRoom.get(room.id)!.code}, releases in {fmtDuration(ix.holdByRoom.get(room.id)!.hold!.expiresAt - now)}
          </div>
        )}

        <section>
          <h3 className="mb-2 text-sm font-semibold">Occupants ({group ? acceptedMembers(group).length : 0} of {room.type} beds)</h3>
          {!group ? (
            <p className="rounded-lg bg-background px-3 py-4 text-sm text-text-secondary">No group has this room.</p>
          ) : (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {acceptedMembers(group).map((m) => {
                const s = ix.studentById.get(m.studentId)!;
                const latest = ix.paymentsByStudent.get(s.id)?.[0];
                return (
                  <li key={m.studentId} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 truncate font-medium">
                        {s.name}
                        {group.leaderId === s.id && <Crown className="size-3.5 text-accent" aria-label="Group leader" />}
                      </p>
                      <p className="text-xs text-text-secondary">{s.id} · Level {s.level}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StudentStatusBadge status={studentStatus(ix, s)} short />
                      {latest && <span className="text-[11px] text-text-muted">{ghs(latest.amount)} · {fmtDateTime(latest.createdAt)}</span>}
                    </div>
                  </li>
                );
              })}
              {Array.from({ length: room.type - acceptedMembers(group).length }).map((_, i) => (
                <li key={`empty-${i}`} className="px-3 py-2.5 text-sm text-text-muted">Empty bed</li>
              ))}
            </ul>
          )}
          {group && (
            <Link href={`/admin/groups?q=${group.code}`} className="mt-2 inline-block text-xs font-medium text-primary hover:underline">
              Open group {group.code}
            </Link>
          )}
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Inventory checklist</h3>
          <p className="mb-2 text-xs text-text-secondary">Condition and photos are recorded at check-in and check-out.</p>
          <div className="flex flex-wrap gap-1.5">
            {INVENTORY.map((i) => (
              <span key={i} className="rounded-md bg-neutral-soft px-2 py-1 text-xs text-text-secondary">{i}</span>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Maintenance</h3>
            <Link href={`/admin/maintenance?q=${room.id}&status=all`} className="text-xs font-medium text-primary hover:underline">All jobs</Link>
          </div>
          {jobs.length ? (
            <ul className="space-y-1.5">
              {jobs.slice(0, 4).map((j) => (
                <li key={j.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate"><span className="text-text-secondary tabular">{j.code}</span> · {j.title}</span>
                  <JobStatusBadge status={j.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text-secondary">No maintenance jobs logged for this room.</p>
          )}
        </section>

        {past.length > 0 && (
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Past occupants</h3>
              <Link href={`/admin/history?room=${room.id}`} className="text-xs font-medium text-primary hover:underline">Room history</Link>
            </div>
            <ul className="space-y-1.5">
              {past.slice(0, 6).map((r) => (
                <li key={r.academicYear + r.studentId} className="flex justify-between text-sm">
                  <span>{r.name}</span>
                  <span className="text-text-secondary tabular">{r.academicYear}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h3 className="mb-2 text-sm font-semibold">Fee</h3>
          <p className="text-sm">{ghs(state.settings.fees[room.type])} per bed · {ghs(state.settings.fees[room.type] * room.type)} for the room</p>
        </section>

        {group && (
          <section>
            <h3 className="mb-2 text-sm font-semibold">Payments</h3>
            <ul className="space-y-1.5">
              {acceptedMembers(group).flatMap((m) => ix.paymentsByStudent.get(m.studentId) ?? []).map((p) => (
                <li key={p.id} className="flex items-center justify-between text-sm">
                  <span>{ix.studentById.get(p.studentId)?.name} · <span className="tabular">{ghs(p.amount)}</span></span>
                  <PaymentStatusBadge status={p.status} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Drawer>
  );
}
