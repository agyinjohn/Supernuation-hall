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
  /** Maintenance job that put the room out of use (MT-09). */
  statusJobId?: string;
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
  /** Arrival record for the current year (VA-07). */
  checkIn?: CheckRecord;
  /** Departure record for the current year (VA-08). */
  checkOut?: CheckRecord;
  /** When the student accepted the hall rules and roommate agreement (VA-06). */
  rulesAcceptedAt?: number;
}

/* ---------- Check-in and check-out (VA-07, VA-08) ---------- */

export type Condition = "good" | "fair" | "damaged" | "missing";

export interface CheckRecord {
  at: number;
  /** Staff name. */
  by: string;
  keys: number;
  keyTag: string;
  condition: Record<string, Condition>;
  photos: number;
  notes?: string;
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
  | "checkin"
  | "maintenance"
  | "notices"
  | "history"
  | "waitlist"
  | "swaps"
  | "renewals"
  | "visitors"
  | "complaints"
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
  /** Bed renewal for the next academic year (VA-13). */
  renewal: RenewalSettings;
}

export interface RenewalSettings {
  nextYear: string;
  opensAt: number;
  closesAt: number;
  /** Levels that may renew. Final-year students usually can't. */
  levels: Level[];
}

export type NoticeChannel = "app" | "sms" | "email";
export type NoticeAudience =
  | { kind: "hall" }
  | { kind: "block"; blockId: string }
  | { kind: "room"; roomId: string }
  | { kind: "group"; groupId: string };

export interface Notice {
  id: string;
  at: number;
  title: string;
  body: string;
  audience: NoticeAudience;
  channels: NoticeChannel[];
  recipients: number;
  delivered: number;
  failed: number;
  sentBy: string;
  /** Set when the notice is scheduled for later. */
  scheduledFor?: number;
}

/* ---------- Maintenance (VA-09, MT-01 to MT-09) ---------- */

export type JobStatus = "open" | "assigned" | "in_progress" | "waiting_parts" | "fixed" | "closed";
export type JobPriority = "urgent" | "high" | "normal" | "low";
export type JobCategory = "plumbing" | "electrical" | "carpentry" | "furniture" | "cleaning";
export type JobSource = "student" | "inspection" | "checkout" | "recurring";

export interface JobEvent {
  at: number;
  actor: string;
  text: string;
  status?: JobStatus;
}

export interface MaintenanceJob {
  id: string;
  code: string; // MT-0001
  roomId: string;
  category: JobCategory;
  priority: JobPriority;
  status: JobStatus;
  title: string;
  description: string;
  source: JobSource;
  reporterName: string;
  /** Student who reported it, if any; they confirm the fix (MT-05). */
  reporterStudentId?: string;
  assigneeId?: string;
  createdAt: number;
  updatedAt: number;
  fixedAt?: number;
  closedAt?: number;
  /** The room can't be used until this is fixed (MT-09). */
  roomUnusable: boolean;
  parts: { item: string; cost: number }[];
  photos: number;
  events: JobEvent[];
}

export interface RecurringJob {
  id: string;
  title: string;
  category: JobCategory;
  scope: string;
  every: "monthly" | "quarterly" | "termly" | "yearly";
  nextDue: number;
  lastDone?: number;
  assigneeId?: string;
}

/* ---------- Resident history (RH-01 to RH-05) ---------- */

export interface Residency {
  id: string;
  academicYear: string;
  studentId: string;
  name: string;
  gender: Gender;
  level: Level;
  programme: string;
  roomId: string;
  checkInAt?: number;
  checkOutAt?: number;
  amountPaid: number;
  receiptNo?: string;
  /** Damage or disciplinary notes (RH-03). */
  notes: string[];
}

/* ---------- Waitlist and leftover beds (VA-01, VA-02, TR-09) ---------- */

export type MatchMode = "random" | "profile";

/** Short preference profile used to match strangers (VA-01). */
export interface MatchProfile {
  study: "morning" | "evening" | "night";
  sleep: "early" | "late";
  noise: "quiet" | "some" | "lively";
}

export interface WaitlistEntry {
  id: string;
  studentId: string;
  /** Room types the student will accept, most wanted first. */
  roomTypes: RoomType[];
  mode: MatchMode;
  profile?: MatchProfile;
  joinedAt: number;
  status: "waiting" | "allocated" | "withdrawn";
  roomId?: string;
  allocatedAt?: number;
}

/* ---------- Swaps (VA-03) ---------- */

export type SwapStatus = "awaiting_student" | "awaiting_approval" | "approved" | "declined" | "rejected" | "cancelled";

export interface SwapRequest {
  id: string;
  code: string; // SW-001
  fromId: string;
  toId: string;
  /** Rooms at the time of the request. */
  fromRoomId: string;
  toRoomId: string;
  reason: string;
  status: SwapStatus;
  createdAt: number;
  respondedAt?: number;
  decidedAt?: number;
  decidedBy?: string;
  decisionNote?: string;
}

/* ---------- Renewal (VA-13) ---------- */

export interface RenewalRequest {
  id: string;
  studentId: string;
  roomId: string;
  createdAt: number;
  status: "pending" | "approved" | "declined" | "withdrawn";
  decidedAt?: number;
  decidedBy?: string;
  note?: string;
}

/* ---------- Visitors (VA-11) ---------- */

export interface Visitor {
  id: string;
  /** Pass code the visitor shows at the desk. */
  code: string;
  hostId: string;
  name: string;
  phone: string;
  purpose: string;
  expectedAt: number;
  registeredAt: number;
  /** "student", or the staff name for walk-ins. */
  registeredBy: string;
  status: "expected" | "in" | "out" | "cancelled";
  inAt?: number;
  outAt?: number;
  idChecked?: boolean;
}

/* ---------- Complaints (VA-12) ---------- */

export type ComplaintCategory = "noise" | "roommate" | "facilities" | "security" | "staff" | "other";
export type ComplaintStatus = "received" | "reviewing" | "resolved";

export interface ComplaintMessage {
  at: number;
  from: "student" | "staff";
  /** Staff name. Empty for the student, so anonymous reports stay anonymous. */
  author?: string;
  text: string;
}

export interface Complaint {
  id: string;
  code: string; // CP-0001
  /**
   * Kept so the student can follow their own report. For anonymous reports
   * the API must never return this to staff.
   */
  studentId: string;
  anonymous: boolean;
  category: ComplaintCategory;
  subject: string;
  /** Left empty on anonymous reports, so the location can't identify the student. */
  blockId?: string;
  /** Where it happened, in the student's own words, e.g. "Corridor · second floor". Optional. */
  location?: string;
  status: ComplaintStatus;
  assigneeId?: string;
  createdAt: number;
  updatedAt: number;
  resolvedAt?: number;
  messages: ComplaintMessage[];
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
  jobs: MaintenanceJob[];
  recurring: RecurringJob[];
  /** Past academic years. The current year is derived from live data. */
  residents: Residency[];
  waitlist: WaitlistEntry[];
  swaps: SwapRequest[];
  renewals: RenewalRequest[];
  visitors: Visitor[];
  complaints: Complaint[];
  /** Student ID signed in to the student portal (demo). */
  studentSession?: string;
  /** Staff ID signed in to the admin portal (demo). */
  staffSession?: string;
  seededAt: number;
}
