/**
 * Read models derived from hall state. Every screen uses these, so the
 * same status words appear on the dashboard, tables and student portal.
 */
import type {
  Group,
  MatchProfile,
  HallState,
  JobPriority,
  MaintenanceJob,
  NoticeAudience,
  Payment,
  Room,
  RoomStatus,
  Student,
  StudentStatus,
  SwapRequest,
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
  if (st.checkOut) return "checked_out";
  if (st.checkIn) return "checked_in";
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
    if (members.length > 0 && members.every((m) => ix.studentById.get(m.studentId)?.checkIn)) return "occupied";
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

/* ---------- Release 2: notices, maintenance, residents ---------- */

/** Students a notice reaches (VA-10). Hall-wide means every registered student. */
export function audienceStudentIds(s: Pick<HallState, "students" | "groups" | "rooms">, a: NoticeAudience): string[] {
  const roomed = (pred: (roomId: string) => boolean) =>
    s.groups.filter((g) => g.roomId && pred(g.roomId)).flatMap((g) => g.members.filter((m) => m.state === "accepted").map((m) => m.studentId));
  switch (a.kind) {
    case "hall":
      return s.students.filter((x) => x.registered).map((x) => x.id);
    case "block": {
      const ids = new Set(s.rooms.filter((r) => r.blockId === a.blockId).map((r) => r.id));
      return roomed((id) => ids.has(id));
    }
    case "room":
      return roomed((id) => id === a.roomId);
    case "group":
      return s.groups.find((g) => g.id === a.groupId)?.members.filter((m) => m.state === "accepted").map((m) => m.studentId) ?? [];
  }
}

/** Target time to fix, by priority (MT-02). */
export const TARGET_HOURS: Record<JobPriority, number> = { urgent: 4, high: 24, normal: 72, low: 168 };

export const isOpenJob = (j: MaintenanceJob) => j.status !== "fixed" && j.status !== "closed";

export function isOverdue(j: MaintenanceJob, now: number) {
  return isOpenJob(j) && now - j.createdAt > TARGET_HOURS[j.priority] * 3_600_000;
}

export const PRIORITY_RANK: Record<JobPriority, number> = { urgent: 0, high: 1, normal: 2, low: 3 };

/** Letter reference printed on the allocation letter and its QR code (VA-04). */
export const letterRef = (studentId: string, year: string) => `AL-${year.slice(2, 4)}${year.slice(7, 9)}-${studentId}`;

export function audienceLabel(s: Pick<HallState, "blocks" | "groups">, a: NoticeAudience) {
  switch (a.kind) {
    case "hall": return "Whole hall";
    case "block": return s.blocks.find((b) => b.id === a.blockId)?.name ?? a.blockId;
    case "room": return `Room ${a.roomId}`;
    case "group": return s.groups.find((g) => g.id === a.groupId)?.code ?? "Group";
  }
}

/**
 * This year's residents, built from live allocations: students with a
 * confirmed room who have paid (RH-01). Past years come from `state.residents`.
 */
export function currentResidents(s: HallState, ix: Indexes): import("./types").Residency[] {
  const out: import("./types").Residency[] = [];
  for (const st of s.students) {
    const g = ix.groupByStudent.get(st.id);
    if (!g?.roomId || !hasPaid(ix, st.id)) continue;
    const paid = (ix.paymentsByStudent.get(st.id) ?? []).filter((p) => p.status === "success");
    out.push({
      id: `cur-${st.id}`,
      academicYear: s.settings.academicYear,
      studentId: st.id,
      name: st.name,
      gender: st.gender,
      level: st.level,
      programme: st.programme,
      roomId: g.roomId,
      checkInAt: st.checkIn?.at,
      checkOutAt: st.checkOut?.at,
      amountPaid: paid.reduce((a, p) => a + p.amount, 0),
      receiptNo: paid[0]?.receiptNo,
      notes: [],
    });
  }
  return out;
}

/** Every stay a student has had in the hall, newest first (RH-03, RH-05). */
export function staysFor(s: HallState, ix: Indexes, studentId: string) {
  return [...currentResidents(s, ix).filter((r) => r.studentId === studentId), ...s.residents.filter((r) => r.studentId === studentId)].sort((a, b) =>
    b.academicYear.localeCompare(a.academicYear),
  );
}

/* ---------- Release 3 ---------- */

export const PROFILE_LABEL = {
  study: { morning: "Studies in the morning", evening: "Studies in the evening", night: "Studies late at night" },
  sleep: { early: "Sleeps early", late: "Sleeps late" },
  noise: { quiet: "Likes it quiet", some: "Some noise is fine", lively: "Likes a lively room" },
} as const;

/** How many of the three profile answers two students share (0 to 3). */
export function profileMatch(a?: MatchProfile, b?: MatchProfile) {
  if (!a || !b) return 0;
  return Number(a.study === b.study) + Number(a.sleep === b.sleep) + Number(a.noise === b.noise);
}

/** Beds still free in a room: open, not held, minus members already in it. */
export function freeBeds(ix: Indexes, room: Room) {
  if (room.manualStatus !== "open" || ix.holdByRoom.has(room.id)) return 0;
  const g = ix.groupByRoom.get(room.id);
  return room.type - (g ? g.members.length : 0);
}

export interface LeftoverPlan {
  placements: { entryId: string; studentId: string; roomId: string; joinsGroup: boolean; match: number }[];
  unplaced: { entryId: string; studentId: string; reason: string }[];
}

/**
 * Leftover allocation (VA-02, TR-09). First come, first served from the
 * waitlist. Each student gets the room type they ranked highest that still
 * has a bed for their gender. Part-filled rooms are filled before empty ones,
 * and students who asked for matching go with the closest profile.
 */
export function planLeftovers(s: HallState, ix: Indexes): LeftoverPlan {
  const free = new Map<string, number>();
  for (const room of s.rooms) {
    const n = freeBeds(ix, room);
    if (n > 0) free.set(room.id, n);
  }
  const placedIn = new Map<string, { profile?: MatchProfile }[]>();
  const plan: LeftoverPlan = { placements: [], unplaced: [] };
  const queue = s.waitlist.filter((e) => e.status === "waiting").sort((a, b) => a.joinedAt - b.joinedAt);
  for (const e of queue) {
    const st = ix.studentById.get(e.studentId);
    if (!st) continue;
    if (ix.groupByStudent.get(st.id)) {
      plan.unplaced.push({ entryId: e.id, studentId: st.id, reason: "Joined a group since signing up" });
      continue;
    }
    let best: { roomId: string; score: number; joins: boolean; match: number } | null = null;
    for (const [roomId, n] of free) {
      if (n <= 0) continue;
      const room = ix.roomById.get(roomId)!;
      const rank = e.roomTypes.indexOf(room.type);
      if (rank < 0 || (room.gender !== "mixed" && room.gender !== st.gender)) continue;
      const joins = !!ix.groupByRoom.get(roomId) || (placedIn.get(roomId)?.length ?? 0) > 0;
      const mates = placedIn.get(roomId) ?? [];
      const match = e.mode === "profile" ? mates.reduce((m, x) => Math.max(m, profileMatch(e.profile, x.profile)), 0) : 0;
      const score = -rank * 100 + (joins ? 20 : 0) + match * 5;
      if (!best || score > best.score || (score === best.score && roomId < best.roomId)) best = { roomId, score, joins, match };
    }
    if (!best) {
      plan.unplaced.push({ entryId: e.id, studentId: st.id, reason: `No free ${e.roomTypes.map((t) => `${t} in 1`).join(" or ")} bed for ${st.gender === "male" ? "men" : "women"}` });
      continue;
    }
    free.set(best.roomId, free.get(best.roomId)! - 1);
    placedIn.set(best.roomId, [...(placedIn.get(best.roomId) ?? []), { profile: e.mode === "profile" ? e.profile : undefined }]);
    plan.placements.push({ entryId: e.id, studentId: st.id, roomId: best.roomId, joinsGroup: best.joins, match: best.match });
  }
  return plan;
}

/** Rule checks shown to the officer before approving a swap (VA-03). */
export function swapChecks(s: HallState, ix: Indexes, sw: SwapRequest) {
  const a = ix.studentById.get(sw.fromId);
  const b = ix.studentById.get(sw.toId);
  const ga = ix.groupByStudent.get(sw.fromId);
  const gb = ix.groupByStudent.get(sw.toId);
  const ra = ga?.roomId ? ix.roomById.get(ga.roomId) : undefined;
  const rb = gb?.roomId ? ix.roomById.get(gb.roomId) : undefined;
  return [
    { label: "Both still in the rooms they asked to swap", ok: ra?.id === sw.fromRoomId && rb?.id === sw.toRoomId },
    { label: "Same gender", ok: !!a && !!b && a.gender === b.gender },
    { label: "Same room type, so the fee doesn't change", ok: !!ra && !!rb && ra.type === rb.type },
    { label: "Both have paid for their bed", ok: hasPaid(ix, sw.fromId) && hasPaid(ix, sw.toId) },
  ];
}

export const isOpenSwap = (sw: SwapRequest) => sw.status === "awaiting_student" || sw.status === "awaiting_approval";

/** Rule checks for a bed renewal (VA-13). */
export function renewalChecks(s: HallState, ix: Indexes, studentId: string) {
  const st = ix.studentById.get(studentId);
  const g = ix.groupByStudent.get(studentId);
  const notes = s.residents.filter((r) => r.studentId === studentId).flatMap((r) => r.notes);
  const lv = s.settings.renewal.levels;
  return [
    { label: lv.length ? `Level ${lv.join(", ")} can renew` : "Every level can renew", ok: !!st && (lv.length === 0 || lv.includes(st.level)) },
    { label: "Has a room this year", ok: !!g?.roomId },
    { label: "Paid for this year", ok: hasPaid(ix, studentId) },
    { label: "No damage or conduct notes", ok: notes.length === 0, detail: notes[0] },
  ];
}

export function renewalState(s: HallState, now: number): "scheduled" | "open" | "closed" {
  const r = s.settings.renewal;
  if (now < r.opensAt) return "scheduled";
  if (now > r.closesAt) return "closed";
  return "open";
}

export const typesLabel = (types: number[]) => types.map((t) => `${t} in 1`).join(", then ");
