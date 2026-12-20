/**
 * Domain types for the Superannuation Hall UI.
 * These mirror what the Spring Boot API is expected to return, so the mock
 * store in `store.tsx` can be swapped for real API calls later.
 */

export type RoomType = 1 | 2 | 3 | 4;
export type Gender = "male" | "female";
export type GenderRule = Gender | "mixed";

/** Status a staff member sets on a room by hand. */
export type RoomManualStatus = "open" | "reserved" | "maintenance";

/**
 * Status shown everywhere (room map, tables, student room list).
 * Derived from the manual status, holds, groups and payments.
 */
export type RoomStatus =
  | "available"
  | "held"
  | "awaiting_payment"
  | "secured"
  | "occupied"
  | "reserved"
  | "maintenance";

export type StudentStatus =
  | "unregistered"
  | "registered"
  | "grouped"
  | "awaiting_payment"
  | "payment_processing"
  | "secured"
  | "checked_in"
  | "checked_out";

export type Level = 100 | 200 | 300 | 400;

export interface Block {
  id: string;
  code: string;
  name: string;
  floors: number;
  gender: GenderRule;
}

export interface Room {
  id: string;
  blockId: string;
  floor: number;
  number: string;
  type: RoomType;
  gender: GenderRule;
  manualStatus: RoomManualStatus;
  /** Why a room is reserved or under maintenance. */
  statusNote?: string;
}

export interface Student {
  id: string; // student ID, e.g. 10912345
  name: string;
  phone: string;
  email: string;
  gender: Gender;
  level: Level;
  programme: string;
  eligible: boolean;
  registered: boolean;
  checkedInAt?: number;
}

export type MemberState = "accepted" | "invited";

export interface GroupMember {
  studentId: string;
  state: MemberState;
  joinedAt: number;
}

export interface Group {
  id: string;
  code: string; // GRP-001
  shareCode: string; // 6 chars
  type: RoomType;
  leaderId: string;
  members: GroupMember[];
  /** Temporary hold while the leader confirms (RA-10). */
  hold?: { roomId: string; expiresAt: number };
  /** Room confirmed by the leader; beds are not secured until paid. */
  roomId?: string;
  confirmedAt?: number;
  createdAt: number;
}

export type PaymentChannel = "momo" | "card" | "bank" | "manual";
export type PaymentStatus =
  | "success"
  | "pending"
  | "failed"
  | "reversed"
  | "refunded";

export interface Payment {
  id: string;
  reference: string;
  receiptNo?: string;
  studentId: string;
  amount: number;
  channel: PaymentChannel;
  status: PaymentStatus;
  createdAt: number;
  recordedBy?: string;
  note?: string;
}

export type WindowEventType = "created" | "opened" | "extended" | "closed" | "edited";

export interface WindowEvent {
  at: number;
  actor: string;
  type: WindowEventType;
  detail: string;
}

export interface PairingWindow {
  opensAt: number;
  closesAt: number;
  /** Empty array means everyone. */
  levels: Level[];
  blocks: string[];
  closedEarly: boolean;
  extended: boolean;
  history: WindowEvent[];
}

export type StaffRole =
  | "hall_master"
  | "hall_officer"
  | "finance_officer"
  | "porter"
  | "executive"
  | "maintenance_supervisor"
  | "technician";

export type Module =
  | "dashboard"
  | "blocks"
  | "rooms"
  | "students"
  | "groups"
  | "window"
  | "allocations"
  | "payments"
  | "fees"
  | "staff"
  | "audit";

export type Action = "view" | "create" | "edit" | "approve" | "export" | "override";

export type PermissionSet = Partial<Record<Module, Action[]>>;

export interface Staff {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  /** Empty means all blocks. */
  blocks: string[];
  active: boolean;
  lastActiveAt: number;
  permissions: PermissionSet;
}

export interface AuditEntry {
  id: string;
  at: number;
  actor: string;
  role: StaffRole | "system" | "student";
  action: string;
  target: string;
  reason?: string;
}

export interface Settings {
  /** Fee per bed, by room type (open question: per bed or per room). */
  fees: Record<RoomType, number>;
  holdMinutes: number;
  paymentDeadline: number;
  academicYear: string;
  eligibilityListActive: boolean;
}

export interface Notice {
  id: string;
  at: number;
  title: string;
  body: string;
}

export interface HallState {
  blocks: Block[];
  rooms: Room[];
  students: Student[];
  groups: Group[];
  payments: Payment[];
  window: PairingWindow;
  staff: Staff[];
  audit: AuditEntry[];
  settings: Settings;
  notices: Notice[];
  /** Student ID signed in to the student portal (demo). */
  studentSession?: string;
  /** Staff ID signed in to the admin portal (demo). */
  staffSession?: string;
  seededAt: number;
}
