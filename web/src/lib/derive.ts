/**
 * Read models derived from hall state. Every screen uses these, so the
 * same status words appear on the dashboard, tables and student portal.
 */
import type {
  Group,
  HallState,
  Payment,
  Room,
  RoomStatus,
  Student,
  StudentStatus,
} from "./types";

export interface Indexes {
  studentById: Map<string, Student>;
  roomById: Map<string, Room>;
  /** accepted membership only */
  groupByStudent: Map<string, Group>;
  invitesByStudent: Map<string, Group[]>;
  groupByRoom: Map<string, Group>;
  holdByRoom: Map<string, Group>;
  paymentsByStudent: Map<string, Payment[]>;
}

export function buildIndexes(s: HallState, now: number): Indexes {
  const studentById = new Map(s.students.map((x) => [x.id, x]));
  const roomById = new Map(s.rooms.map((x) => [x.id, x]));
  const groupByStudent = new Map<string, Group>();
  const invitesByStudent = new Map<string, Group[]>();
  const groupByRoom = new Map<string, Group>();
  const holdByRoom = new Map<string, Group>();
  for (const g of s.groups) {
    for (const m of g.members) {
      if (m.state === "accepted") groupByStudent.set(m.studentId, g);
      else invitesByStudent.set(m.studentId, [...(invitesByStudent.get(m.studentId) ?? []), g]);
    }
    if (g.roomId) groupByRoom.set(g.roomId, g);
    if (g.hold && g.hold.expiresAt > now) holdByRoom.set(g.hold.roomId, g);
  }
  const paymentsByStudent = new Map<string, Payment[]>();
  for (const p of s.payments) {
    paymentsByStudent.set(p.studentId, [...(paymentsByStudent.get(p.studentId) ?? []), p]);
  }
  return { studentById, roomById, groupByStudent, invitesByStudent, groupByRoom, holdByRoom, paymentsByStudent };
}

export function hasPaid(ix: Indexes, studentId: string) {
  return (ix.paymentsByStudent.get(studentId) ?? []).some((p) => p.status === "success");
}

export function hasPendingPayment(ix: Indexes, studentId: string) {
  return (ix.paymentsByStudent.get(studentId) ?? []).some((p) => p.status === "pending");
}

export const acceptedMembers = (g: Group) => g.members.filter((m) => m.state === "accepted");
export const isFull = (g: Group) => acceptedMembers(g).length === g.type;

export function paidCount(ix: Indexes, g: Group) {
  return acceptedMembers(g).filter((m) => hasPaid(ix, m.studentId)).length;
}

export function studentStatus(ix: Indexes, st: Student): StudentStatus {
  if (!st.registered) return "unregistered";
  if (st.checkedInAt) return "checked_in";
  const g = ix.groupByStudent.get(st.id);
  if (g?.roomId && hasPaid(ix, st.id)) return "secured";
  if (g?.roomId && hasPendingPayment(ix, st.id)) return "payment_processing";
  if (g?.roomId) return "awaiting_payment";
  if (g) return "grouped";
  return "registered";
}

export function roomStatus(ix: Indexes, room: Room): RoomStatus {
  if (room.manualStatus === "maintenance") return "maintenance";
  if (room.manualStatus === "reserved") return "reserved";
  const g = ix.groupByRoom.get(room.id);
  if (g) {
    const members = acceptedMembers(g);
    if (members.length > 0 && members.every((m) => ix.studentById.get(m.studentId)?.checkedInAt)) return "occupied";
    if (paidCount(ix, g) === room.type) return "secured";
    return "awaiting_payment";
  }
  if (ix.holdByRoom.has(room.id)) return "held";
  return "available";
}

export interface Totals {
  beds: number;
  secured: number;
  awaitingPayment: number;
  held: number;
  free: number;
  reserved: number;
  maintenance: number;
  expected: number;
  collected: number;
  outstanding: number;
}

/**
 * Bed-level totals. A bed is "secured" when its student has paid, even if
 * room-mates have not (paid members keep their beds; RA-16).
 */
export function totals(s: HallState, ix: Indexes): Totals {
  const t: Totals = { beds: 0, secured: 0, awaitingPayment: 0, held: 0, free: 0, reserved: 0, maintenance: 0, expected: 0, collected: 0, outstanding: 0 };
  for (const room of s.rooms) {
    t.beds += room.type;
    const status = roomStatus(ix, room);
    if (status === "reserved") { t.reserved += room.type; continue; }
    if (status === "maintenance") { t.maintenance += room.type; continue; }
    const g = ix.groupByRoom.get(room.id);
    if (g) {
      const paid = paidCount(ix, g);
      t.secured += paid;
      t.awaitingPayment += room.type - paid;
      t.expected += room.type * s.settings.fees[room.type];
      continue;
    }
    if (status === "held") { t.held += room.type; continue; }
    t.free += room.type;
  }
  t.collected = s.payments.filter((p) => p.status === "success").reduce((a, p) => a + p.amount, 0);
  t.outstanding = Math.max(0, t.expected - t.collected);
  return t;
}

/** Can this student's group select this room? Returns a reason when not. */
export function roomBlockReason(ix: Indexes, s: HallState, room: Room, g: Group | undefined, now: number): string | null {
  const status = roomStatus(ix, room);
  if (status === "maintenance") return "Under maintenance";
  if (status === "reserved") return `Reserved${room.statusNote ? `: ${room.statusNote}` : ""}`;
  if (status === "held" && ix.holdByRoom.get(room.id)?.id !== g?.id) return "Held by another group";
  if (status !== "available" && status !== "held") return "Already taken";
  if (!g) return "Join or create a group first";
  if (room.type !== g.type) return `Your group is for ${g.type} in 1 rooms`;
  if (!isFull(g)) return "Your group must be full first";
  const leader = ix.studentById.get(g.leaderId);
  if (leader && room.gender !== "mixed" && room.gender !== leader.gender) return "Different gender block";
  if (s.window.blocks.length && !s.window.blocks.includes(room.blockId)) return "Block not open in this window";
  if (windowState(s, now) !== "open") return "Pairing window is not open";
  return null;
}

export type WindowState = "scheduled" | "open" | "closed";

export function windowState(s: HallState, now: number): WindowState {
  if (s.window.closedEarly || now >= s.window.closesAt) return "closed";
  if (now < s.window.opensAt) return "scheduled";
  return "open";
}

export function feeFor(s: HallState, ix: Indexes, studentId: string) {
  const g = ix.groupByStudent.get(studentId);
  return g ? s.settings.fees[g.type] : 0;
}
