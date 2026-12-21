/**
 * Demo data. Deterministic (seeded random), with times placed relative to
 * when the demo is first opened so the pairing window always looks live.
 * Replace with API calls once the backend is ready.
 */
import { ROLE_TEMPLATES } from "./roles";
import type {
  Block,
  Gender,
  Group,
  HallState,
  Level,
  Payment,
  PaymentChannel,
  Room,
  RoomType,
  Staff,
  Student,
  AuditEntry,
  CheckRecord,
  Condition,
  JobCategory,
  JobPriority,
  JobSource,
  JobStatus,
  MaintenanceJob,
  RecurringJob,
  Residency,
  Complaint,
  ComplaintCategory,
  MatchProfile,
  RenewalRequest,
  SwapRequest,
  Visitor,
  WaitlistEntry,
} from "./types";
import { INVENTORY } from "./inventory";
import { audienceStudentIds, buildIndexes, hasPaid } from "./derive";

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MALE = ["Kofi", "Kwame", "Kwabena", "Yaw", "Kojo", "Kwaku", "Kwesi", "Nana", "Emmanuel", "Daniel", "Samuel", "Isaac", "Michael", "Prince", "Richard", "Joseph", "Ebenezer", "Felix", "Bernard", "Godfred"];
const FEMALE = ["Ama", "Akua", "Abena", "Yaa", "Efua", "Adwoa", "Akosua", "Esi", "Afua", "Abigail", "Gifty", "Priscilla", "Mavis", "Linda", "Comfort", "Sandra", "Nana Ama", "Rita", "Grace", "Eunice"];
const SURNAMES = ["Mensah", "Owusu", "Boateng", "Asante", "Osei", "Agyeman", "Appiah", "Addo", "Ansah", "Amoah", "Darko", "Ofori", "Quaye", "Tetteh", "Nkrumah", "Badu", "Acheampong", "Frimpong", "Sarpong", "Danso", "Opoku", "Yeboah", "Kumi", "Antwi"];
const PROGRAMMES = ["BSc Computer Science", "BA Economics", "BSc Nursing", "LLB Law", "BSc Actuarial Science", "BA Political Science", "BSc Civil Engineering", "BSc Accounting", "BA English", "BSc Biochemistry"];

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const DEMO_STUDENTS = {
  newStudent: "10900001",
  inviteWaiting: "10900002",
  awaitingPayment: "10900003",
  secured: "10900004",
  unregistered: "10900005",
  checkedIn: "10900006",
  waitlisted: "10900007",
} as const;

export function createSeed(now: number): HallState {
  const r = rng(19122026);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];

  const blocks: Block[] = [
    { id: "A", code: "A", name: "Block A", floors: 3, gender: "male" },
    { id: "B", code: "B", name: "Block B", floors: 3, gender: "male" },
    { id: "C", code: "C", name: "Block C", floors: 3, gender: "female" },
    { id: "D", code: "D", name: "Block D", floors: 3, gender: "female" },
  ];

  const typeCycle: RoomType[] = [4, 4, 2, 4, 3, 2, 4, 1, 2, 4];
  const rooms: Room[] = [];
  for (const b of blocks) {
    for (let f = 1; f <= b.floors; f++) {
      for (let i = 1; i <= 10; i++) {
        const number = `${b.code}${f}${String(i).padStart(2, "0")}`;
        rooms.push({
          id: number,
          blockId: b.id,
          floor: f,
          number,
          type: typeCycle[(i - 1 + f) % typeCycle.length],
          gender: b.gender,
          manualStatus: "open",
        });
      }
    }
  }
  // Special cases (RA-03, RA-04).
  const setStatus = (id: string, s: Room["manualStatus"], note: string) => {
    const room = rooms.find((x) => x.id === id);
    if (room) Object.assign(room, { manualStatus: s, statusNote: note });
  };
  setStatus("A101", "reserved", "Hall executives");
  setStatus("C101", "reserved", "Students with disabilities (ground floor)");
  setStatus("B105", "reserved", "Sports team");
  setStatus("B203", "maintenance", "Leaking pipe in bathroom");
  setStatus("D307", "maintenance", "Electrical fault, sockets not working");

  // Students
  const students: Student[] = [];
  let seq = 8;
  const makeStudent = (gender: Gender, overrides: Partial<Student> = {}): Student => {
    const first = gender === "male" ? pick(MALE) : pick(FEMALE);
    const last = pick(SURNAMES);
    const id = overrides.id ?? `1090${String(seq++).padStart(4, "0")}`;
    const s: Student = {
      id,
      name: `${first} ${last}`,
      phone: `024${String(Math.floor(r() * 10_000_000)).padStart(7, "0")}`,
      email: `${first.toLowerCase().replace(/\s/g, "")}.${last.toLowerCase()}@st.ug.edu.gh`,
      gender,
      level: pick([100, 200, 200, 300, 300, 400] as Level[]),
      programme: pick(PROGRAMMES),
      eligible: true,
      registered: r() > 0.08,
      ...overrides,
    };
    students.push(s);
    return s;
  };

  // Named demo accounts first.
  makeStudent("male", { id: DEMO_STUDENTS.newStudent, name: "Kofi Mensah", phone: "0244000001", email: "kofi.mensah@st.ug.edu.gh", level: 200, programme: "BSc Computer Science", registered: true });
  makeStudent("male", { id: DEMO_STUDENTS.inviteWaiting, name: "Yaw Boateng", phone: "0244000002", email: "yaw.boateng@st.ug.edu.gh", level: 300, registered: true });
  makeStudent("female", { id: DEMO_STUDENTS.awaitingPayment, name: "Ama Owusu", phone: "0244000003", email: "ama.owusu@st.ug.edu.gh", level: 200, registered: true });
  makeStudent("female", { id: DEMO_STUDENTS.secured, name: "Abena Asante", phone: "0244000004", email: "abena.asante@st.ug.edu.gh", level: 400, registered: true });
  makeStudent("male", { id: DEMO_STUDENTS.unregistered, name: "Kwame Osei", phone: "0244000005", email: "kwame.osei@st.ug.edu.gh", level: 100, registered: false });
  makeStudent("female", { id: DEMO_STUDENTS.checkedIn, name: "Efua Nkrumah", phone: "0244000006", email: "efua.nkrumah@st.ug.edu.gh", level: 300, programme: "BSc Nursing", registered: true });
  makeStudent("male", { id: DEMO_STUDENTS.waitlisted, name: "Nana Yeboah", phone: "0244000007", email: "nana.yeboah@st.ug.edu.gh", level: 100, programme: "BA Economics", registered: true });
  for (let i = 0; i < 175; i++) makeStudent("male");
  for (let i = 0; i < 175; i++) makeStudent("female");
  // A few students not on the eligibility list.
  students.slice(-6).forEach((s) => (s.eligible = false));

  const settings: HallState["settings"] = {
    fees: { 1: 1200, 2: 900, 3: 700, 4: 500 },
    holdMinutes: 10,
    paymentDeadline: now + 6 * DAY,
    academicYear: "2026/2027",
    eligibilityListActive: true,
    renewal: { nextYear: "2027/2028", opensAt: now - 2 * DAY, closesAt: now + 12 * DAY, levels: [100, 200, 300] },
  };

  const groups: Group[] = [];
  const payments: Payment[] = [];
  let gseq = 1;
  let pseq = 1;
  const used = new Set<string>(Object.values(DEMO_STUDENTS));

  const shareCode = () =>
    Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(r() * 32)]).join("");

  const channels: PaymentChannel[] = ["momo", "momo", "momo", "momo", "card", "card", "bank"];
  const pay = (studentId: string, amount: number, at: number, status: Payment["status"] = "success", channel?: PaymentChannel) => {
    const n = pseq++;
    payments.push({
      id: `pay-${n}`,
      reference: `PSK-${(7_300_000 + n * 37).toString(36).toUpperCase()}`,
      receiptNo: status === "success" ? `SH-2627-${String(n).padStart(5, "0")}` : undefined,
      studentId,
      amount,
      channel: channel ?? pick(channels),
      status,
      createdAt: at,
    });
  };

  const freeStudents = (gender: Gender) =>
    students.filter((s) => s.gender === gender && s.registered && s.eligible && !used.has(s.id));

  const makeGroup = (type: RoomType, memberIds: string[], opts: Partial<Group> = {}): Group => {
    const created = opts.createdAt ?? now - (1 + r() * 20) * HOUR;
    const g: Group = {
      id: `g${gseq}`,
      code: `GRP-${String(gseq++).padStart(3, "0")}`,
      shareCode: shareCode(),
      type,
      leaderId: memberIds[0],
      members: memberIds.map((id, i) => ({ studentId: id, state: "accepted", joinedAt: created + i * 7 * MIN })),
      createdAt: created,
      ...opts,
    };
    memberIds.forEach((id) => used.add(id));
    groups.push(g);
    return g;
  };

  // Fill about 62% of open rooms with confirmed groups.
  const openRooms = rooms.filter((x) => x.manualStatus === "open" && !["C205", "C206"].includes(x.id));
  for (const room of openRooms) {
    if (r() > 0.62) continue;
    const gender = room.gender as Gender;
    const pool = freeStudents(gender);
    if (pool.length < room.type) continue;
    const ids = pool.slice(0, room.type).map((s) => s.id);
    const confirmedAt = now - (2 * HOUR + r() * 11 * DAY);
    const g = makeGroup(room.type, ids, { roomId: room.id, confirmedAt, createdAt: confirmedAt - 3 * HOUR });
    const span = now - confirmedAt - 5 * MIN;
    for (const id of g.members.map((m) => m.studentId)) {
      const x = r();
      if (x < 0.8) pay(id, settings.fees[room.type], confirmedAt + r() * span);
      else if (x < 0.83) pay(id, settings.fees[room.type], confirmedAt + r() * span, "failed");
    }
  }

  // A few groups currently holding a room (10-minute hold).
  for (const [roomId, minsLeft] of [["C205", 7], ["C206", 3]] as const) {
    const room = rooms.find((x) => x.id === roomId)!;
    const ids = freeStudents("female").slice(0, room.type).map((s) => s.id);
    makeGroup(room.type, ids, { hold: { roomId, expiresAt: now + minsLeft * MIN } });
  }

  // Incomplete groups (Phase 1, still forming).
  for (let i = 0; i < 7; i++) {
    const gender: Gender = i % 2 ? "female" : "male";
    const type: RoomType = i % 3 === 0 ? 3 : 4;
    const pool = freeStudents(gender);
    const accepted = pool.slice(0, type - 1 - (i % 2)).map((s) => s.id);
    const g = makeGroup(type, accepted);
    const invitee = freeStudents(gender)[0];
    if (invitee && i % 2 === 0) {
      g.members.push({ studentId: invitee.id, state: "invited", joinedAt: now - 30 * MIN });
      used.add(invitee.id);
    }
  }

  // Demo accounts.
  // Yaw: leader of an incomplete 2-in-1 with Kofi invited.
  const yaw = makeGroup(2, [DEMO_STUDENTS.inviteWaiting], { createdAt: now - 3 * HOUR });
  yaw.members.push({ studentId: DEMO_STUDENTS.newStudent, state: "invited", joinedAt: now - 2 * HOUR });
  // Ama: in a full 3-in-1 with a confirmed room, nobody paid yet except one friend.
  const amaRoom = rooms.find((x) => x.gender === "female" && x.type === 3 && x.manualStatus === "open" && !groups.some((g) => g.roomId === x.id || g.hold?.roomId === x.id))!;
  const amaFriends = freeStudents("female").slice(0, 2).map((s) => s.id);
  const amaGroup = makeGroup(3, [DEMO_STUDENTS.awaitingPayment, ...amaFriends], { roomId: amaRoom.id, confirmedAt: now - 5 * HOUR });
  pay(amaGroup.members[1].studentId, settings.fees[3], now - 2 * HOUR, "success", "momo");
  // Abena: secured in a 2-in-1.
  const abenaRoom = rooms.find((x) => x.gender === "female" && x.type === 2 && x.manualStatus === "open" && !groups.some((g) => g.roomId === x.id || g.hold?.roomId === x.id))!;
  const abenaFriend = freeStudents("female")[0].id;
  makeGroup(2, [DEMO_STUDENTS.secured, abenaFriend], { roomId: abenaRoom.id, confirmedAt: now - 20 * HOUR });
  pay(DEMO_STUDENTS.secured, settings.fees[2], now - 18 * HOUR, "success", "momo");
  pay(abenaFriend, settings.fees[2], now - 16 * HOUR, "success", "card");

  // Efua: checked in to a 4-in-1 with her roommates (Release 2 demo).
  const efuaRoom = rooms.find((x) => x.gender === "female" && x.type === 4 && x.manualStatus === "open" && !groups.some((g) => g.roomId === x.id || g.hold?.roomId === x.id))!;
  const efuaFriends = freeStudents("female").slice(0, 3).map((s) => s.id);
  const efuaGroup = makeGroup(4, [DEMO_STUDENTS.checkedIn, ...efuaFriends], { roomId: efuaRoom.id, confirmedAt: now - 9 * DAY });
  efuaGroup.members.forEach((m, i) => pay(m.studentId, settings.fees[4], now - 8 * DAY + i * HOUR, "success", i % 2 ? "card" : "momo"));

  const porters = ["Mr. Joseph Addo", "Mrs. Efua Danquah"];
  const checkRecord = (at: number, roomType: number): CheckRecord => {
    const condition: Record<string, Condition> = {};
    for (const item of INVENTORY) condition[item] = r() < 0.12 ? "fair" : "good";
    return { at, by: pick(porters), keys: 1, keyTag: `K-${String(Math.floor(r() * 900) + 100)}`, condition, photos: r() < 0.6 ? Math.ceil(r() * 3) : 0, notes: roomType > 3 && r() < 0.2 ? "Window latch stiff, works." : undefined };
  };
  // Early arrivals: some fully paid rooms are already checked in.
  const paidIds = new Set(payments.filter((p) => p.status === "success").map((p) => p.studentId));
  for (const g of groups) {
    if (!g.roomId) continue;
    const all = g.members.every((m) => paidIds.has(m.studentId));
    const isEfua = g.id === efuaGroup.id;
    if (!isEfua && (!all || r() > 0.2 || g.members.some((m) => Object.values(DEMO_STUDENTS).includes(m.studentId as never)))) continue;
    const base = isEfua ? now - 6 * DAY : now - (1 + r() * 5) * DAY;
    g.members.forEach((m, i) => {
      const st = students.find((x) => x.id === m.studentId)!;
      st.checkIn = checkRecord(base + i * 25 * MIN, g.type);
      st.rulesAcceptedAt = base - 2 * HOUR;
    });
  }
  students.find((x) => x.id === DEMO_STUDENTS.secured)!.rulesAcceptedAt = undefined;

  payments.sort((a, b) => b.createdAt - a.createdAt);

  const staff: Staff[] = [
    { id: "st1", name: "Dr. Kwesi Ampofo", email: "hallmaster@superannuation.ug.edu.gh", role: "hall_master", blocks: [], active: true, lastActiveAt: now - 5 * MIN, permissions: ROLE_TEMPLATES.hall_master },
    { id: "st2", name: "Mrs. Efua Danquah", email: "e.danquah@superannuation.ug.edu.gh", role: "hall_officer", blocks: ["A", "B"], active: true, lastActiveAt: now - 2 * HOUR, permissions: ROLE_TEMPLATES.hall_officer },
    { id: "st3", name: "Mr. Samuel Tetteh", email: "bursar@superannuation.ug.edu.gh", role: "finance_officer", blocks: [], active: true, lastActiveAt: now - 40 * MIN, permissions: ROLE_TEMPLATES.finance_officer },
    { id: "st4", name: "Mr. Joseph Addo", email: "porter.a@superannuation.ug.edu.gh", role: "porter", blocks: ["A"], active: true, lastActiveAt: now - DAY, permissions: ROLE_TEMPLATES.porter },
    { id: "st5", name: "Prof. Grace Ofori", email: "dean.students@ug.edu.gh", role: "executive", blocks: [], active: true, lastActiveAt: now - 3 * DAY, permissions: ROLE_TEMPLATES.executive },
    { id: "st6", name: "Mr. Bernard Kumi", email: "works@superannuation.ug.edu.gh", role: "maintenance_supervisor", blocks: [], active: true, lastActiveAt: now - 3 * HOUR, permissions: ROLE_TEMPLATES.maintenance_supervisor },
    { id: "st7", name: "Mr. Kojo Asare", email: "k.asare@superannuation.ug.edu.gh", role: "technician", blocks: [], active: true, lastActiveAt: now - 50 * MIN, permissions: ROLE_TEMPLATES.technician },
    { id: "st8", name: "Mr. Isaac Larbi", email: "i.larbi@superannuation.ug.edu.gh", role: "technician", blocks: [], active: true, lastActiveAt: now - 4 * HOUR, permissions: ROLE_TEMPLATES.technician },
    { id: "st9", name: "Ms. Rita Annan", email: "r.annan@superannuation.ug.edu.gh", role: "technician", blocks: ["C", "D"], active: true, lastActiveAt: now - 26 * HOUR, permissions: ROLE_TEMPLATES.technician },
    { id: "st10", name: "Mr. Paul Mensah", email: "p.mensah@superannuation.ug.edu.gh", role: "porter", blocks: ["C", "D"], active: false, lastActiveAt: now - 40 * DAY, permissions: ROLE_TEMPLATES.porter },
  ];

  /* ---------- Maintenance (MT-01 to MT-09) ---------- */
  const tech: Record<JobCategory, string> = { plumbing: "st7", electrical: "st8", carpentry: "st9", furniture: "st9", cleaning: "st7" };
  const staffName = (id?: string) => staff.find((x) => x.id === id)?.name ?? "";
  const jobs: MaintenanceJob[] = [];
  let jseq = 1;
  const addJob = (j: {
    roomId: string; category: JobCategory; priority: JobPriority; status: JobStatus; title: string; description: string;
    source: JobSource; ageHours: number; reporter?: string; unusable?: boolean; parts?: { item: string; cost: number }[]; photos?: number;
  }) => {
    const createdAt = now - j.ageHours * HOUR;
    const reporterStudent = j.source === "student" ? (j.reporter ?? groups.find((g) => g.roomId === j.roomId)?.members[0]?.studentId) : undefined;
    const reporterName = reporterStudent ? students.find((x) => x.id === reporterStudent)?.name ?? "Student" : j.source === "recurring" ? "Recurring schedule" : j.source === "checkout" ? "Mr. Joseph Addo" : "Mr. Bernard Kumi";
    const assigneeId = j.status === "open" ? undefined : tech[j.category];
    const events: MaintenanceJob["events"] = [{ at: createdAt, actor: reporterName, text: j.source === "student" ? "Reported by student" : j.source === "inspection" ? "Logged during inspection" : j.source === "checkout" ? "Logged at check-out" : "Created from recurring schedule", status: "open" }];
    const flow: JobStatus[] = ["assigned", "in_progress", "waiting_parts", "fixed", "closed"];
    const stop = flow.indexOf(j.status);
    const steps = j.status === "fixed" || j.status === "closed" ? flow.filter((x) => x !== "waiting_parts").slice(0, flow.filter((x) => x !== "waiting_parts").indexOf(j.status) + 1) : flow.slice(0, stop + 1);
    const span = j.ageHours * HOUR * 0.85;
    steps.forEach((st, i) => {
      const at = createdAt + (span * (i + 1)) / (steps.length + 0.5);
      const text = st === "assigned" ? `Assigned to ${staffName(assigneeId)}` : st === "in_progress" ? "Work started" : st === "waiting_parts" ? "Waiting for parts" : st === "fixed" ? "Marked fixed" : "Closed";
      events.push({ at, actor: st === "assigned" ? "Mr. Bernard Kumi" : st === "closed" && reporterStudent ? reporterName : staffName(assigneeId), text, status: st });
    });
    const last = events[events.length - 1].at;
    jobs.push({
      id: `job${jseq}`, code: `MT-${String(jseq++).padStart(4, "0")}`, roomId: j.roomId, category: j.category, priority: j.priority, status: j.status,
      title: j.title, description: j.description, source: j.source, reporterName, reporterStudentId: reporterStudent, assigneeId,
      createdAt, updatedAt: last, fixedAt: steps.includes("fixed") ? events.find((e) => e.status === "fixed")!.at : undefined,
      closedAt: j.status === "closed" ? last : undefined, roomUnusable: !!j.unusable, parts: j.parts ?? [], photos: j.photos ?? (j.source === "student" ? 1 : 0), events,
    });
    return jobs[jobs.length - 1];
  };
  const b203 = addJob({ roomId: "B203", category: "plumbing", priority: "urgent", status: "in_progress", title: "Leaking pipe in bathroom", description: "Water leaking from the pipe under the sink and spreading to the floor.", source: "inspection", ageHours: 6.2, unusable: true, photos: 2 });
  const d307 = addJob({ roomId: "D307", category: "electrical", priority: "high", status: "waiting_parts", title: "Sockets not working", description: "No power at any socket. Breaker trips when reset.", source: "inspection", ageHours: 74, unusable: true, parts: [{ item: "Breaker (32A)", cost: 180 }] });
  rooms.find((x) => x.id === "B203")!.statusJobId = b203.id;
  rooms.find((x) => x.id === "D307")!.statusJobId = d307.id;
  addJob({ roomId: efuaRoom.id, category: "furniture", priority: "normal", status: "fixed", title: "Wardrobe door off its hinge", description: "The left wardrobe door has come off its top hinge and won't close.", source: "student", reporter: DEMO_STUDENTS.checkedIn, ageHours: 52, parts: [{ item: "Hinge set", cost: 35 }], photos: 1 });
  addJob({ roomId: efuaRoom.id, category: "electrical", priority: "low", status: "closed", title: "Bulb out over study desk", description: "Desk light bulb blown.", source: "student", reporter: DEMO_STUDENTS.checkedIn, ageHours: 130, parts: [{ item: "LED bulb", cost: 25 }] });

  const templates: [JobCategory, string, string][] = [
    ["plumbing", "Shower not draining", "Water stays in the shower tray for a long time."],
    ["plumbing", "Toilet cistern keeps running", "Cistern refills constantly."],
    ["electrical", "Ceiling fan not working", "Fan doesn't turn on at any speed."],
    ["electrical", "Flickering light", "Room light flickers on and off."],
    ["carpentry", "Door lock stiff", "Key turns with difficulty; worried it will jam."],
    ["carpentry", "Window won't close", "Window frame is warped and doesn't shut fully."],
    ["furniture", "Broken chair", "Back of the study chair has come loose."],
    ["furniture", "Bed slat broken", "One slat under the mattress has cracked."],
    ["cleaning", "Corridor bin overflowing", "Bin outside the room has not been emptied."],
    ["cleaning", "Mould on bathroom ceiling", "Black mould patch above the shower."],
  ];
  const statuses: JobStatus[] = ["open", "open", "assigned", "in_progress", "waiting_parts", "fixed", "closed", "closed", "closed", "assigned", "open", "in_progress", "closed", "closed", "fixed", "closed", "open", "closed"];
  const prios: JobPriority[] = ["normal", "high", "normal", "low", "urgent", "normal", "high", "low"];
  const taken = groups.filter((g) => g.roomId).map((g) => g.roomId!);
  statuses.forEach((st, i) => {
    const [category, title, description] = templates[i % templates.length];
    const roomId = taken[(i * 7 + 3) % taken.length];
    const old = st === "closed" ? 60 + r() * 400 : st === "open" && i % 3 === 0 ? 24 * 9 + r() * 48 : 4 + r() * 120;
    addJob({
      roomId, category, priority: prios[i % prios.length], status: st, title, description,
      source: i % 5 === 0 ? "inspection" : i % 7 === 0 ? "checkout" : "student", ageHours: old,
      parts: st === "closed" || st === "fixed" ? [{ item: category === "plumbing" ? "Washer and fittings" : category === "electrical" ? "Switch / bulb" : category === "cleaning" ? "Cleaning supplies" : "Hardware", cost: Math.round(20 + r() * 160) }] : [],
    });
  });
  jobs.sort((a, b) => b.createdAt - a.createdAt);

  const recurring: RecurringJob[] = [
    { id: "rc1", title: "Fumigation", category: "cleaning", scope: "All blocks", every: "termly", nextDue: now + 18 * DAY, lastDone: now - 102 * DAY, assigneeId: "st7" },
    { id: "rc2", title: "Water tank cleaning", category: "plumbing", scope: "All blocks", every: "quarterly", nextDue: now + 4 * DAY, lastDone: now - 86 * DAY, assigneeId: "st7" },
    { id: "rc3", title: "Fire extinguisher check", category: "electrical", scope: "All blocks", every: "monthly", nextDue: now - 2 * DAY, lastDone: now - 32 * DAY, assigneeId: "st8" },
    { id: "rc4", title: "Door and window inspection", category: "carpentry", scope: "Blocks C and D", every: "termly", nextDue: now + 35 * DAY, lastDone: now - 85 * DAY, assigneeId: "st9" },
  ];

  /* ---------- Resident history (RH-01 to RH-05) ---------- */
  const residents: Residency[] = [];
  const pastYears = [
    { year: "2024/2025", start: Date.UTC(2024, 7, 12, 9), end: Date.UTC(2025, 4, 24, 12), fees: { 1: 950, 2: 700, 3: 550, 4: 400 } as Record<RoomType, number>, back: 2 },
    { year: "2025/2026", start: Date.UTC(2025, 7, 11, 9), end: Date.UTC(2026, 4, 23, 12), fees: { 1: 1100, 2: 820, 3: 640, 4: 460 } as Record<RoomType, number>, back: 1 },
  ];
  const NOTES = ["Broken chair at check-out. Charged GHS 150.", "Written warning: noise after quiet hours.", "Lost room key. Replacement charged GHS 50.", "Wall marks at check-out. Charged GHS 80."];
  let alum = 1;
  for (const py of pastYears) {
    // Current students who were here that year (at a lower level).
    const returning = students.filter((st) => st.level - py.back * 100 >= 100 && (Object.values(DEMO_STUDENTS).includes(st.id as never) ? st.id === DEMO_STUDENTS.secured || (st.id === DEMO_STUDENTS.checkedIn && py.back === 1) : r() < 0.4));
    const pool: Record<"male" | "female", Student[]> = { male: returning.filter((x) => x.gender === "male"), female: returning.filter((x) => x.gender === "female") };
    let rseq = 1;
    for (const room of rooms) {
      if (room.id === "A101" || room.id === "B105") continue;
      for (let bed = 0; bed < room.type; bed++) {
        if (r() < 0.07) continue;
        const gender = room.gender as Gender;
        const st = pool[gender].shift();
        const first = gender === "male" ? pick(MALE) : pick(FEMALE);
        const last = pick(SURNAMES);
        const checkInAt = py.start + Math.floor(r() * 9) * DAY + Math.floor(r() * 8) * HOUR;
        const leftEarly = r() < 0.04;
        residents.push({
          id: `rs-${py.year.slice(2, 4)}-${rseq}`,
          academicYear: py.year,
          studentId: st?.id ?? `1080${String(alum++).padStart(4, "0")}`,
          name: st?.name ?? `${first} ${last}`,
          gender,
          level: (st ? st.level - py.back * 100 : pick([100, 200, 300, 400] as Level[])) as Level,
          programme: st?.programme ?? pick(PROGRAMMES),
          roomId: room.id,
          checkInAt,
          checkOutAt: leftEarly ? checkInAt + (60 + Math.floor(r() * 90)) * DAY : py.end + Math.floor(r() * 5) * DAY,
          amountPaid: py.fees[room.type],
          receiptNo: `SH-${py.year.slice(2, 4)}${py.year.slice(7, 9)}-${String(rseq++).padStart(5, "0")}`,
          notes: r() < 0.05 ? [pick(NOTES)] : [],
        });
      }
    }
  }

  const opensAt = now - 12 * DAY;
  const closesAt = now + 2 * DAY + 14 * HOUR + 32 * MIN;

  const audit: AuditEntry[] = [
    { id: "au1", at: opensAt - 2 * DAY, actor: "Dr. Kwesi Ampofo", role: "hall_master", action: "Set fees", target: "1 in 1 GHS 1,200 · 2 in 1 GHS 900 · 3 in 1 GHS 700 · 4 in 1 GHS 500" },
    { id: "au2", at: opensAt - 2 * DAY + HOUR, actor: "Dr. Kwesi Ampofo", role: "hall_master", action: "Reserved room", target: "A101", reason: "Hall executives" },
    { id: "au3", at: opensAt - 2 * DAY + 2 * HOUR, actor: "Dr. Kwesi Ampofo", role: "hall_master", action: "Reserved room", target: "C101", reason: "Students with disabilities (ground floor)" },
    { id: "au4", at: opensAt - DAY, actor: "Dr. Kwesi Ampofo", role: "hall_master", action: "Scheduled pairing window", target: "All levels, all blocks" },
    { id: "au5", at: opensAt, actor: "System", role: "system", action: "Opened pairing window", target: "All levels, all blocks" },
    { id: "au6", at: now - 6 * HOUR, actor: "Mrs. Efua Danquah", role: "hall_officer", action: "Marked room under maintenance", target: "B203", reason: "Leaking pipe in bathroom" },
    { id: "au7", at: now - 4 * HOUR, actor: "Mr. Samuel Tetteh", role: "finance_officer", action: "Recorded bank payment", target: "Student 10900121", reason: "Bank deposit slip GCB-88812" },
  ].sort((a, b) => b.at - a.at) as AuditEntry[];

  const state: HallState = {
    blocks,
    rooms,
    students,
    groups,
    payments,
    window: {
      opensAt,
      closesAt,
      levels: [],
      blocks: [],
      closedEarly: false,
      extended: false,
      history: [
        { at: opensAt - DAY, actor: "Dr. Kwesi Ampofo", type: "created", detail: "Window scheduled for all levels and blocks" },
        { at: opensAt, actor: "System", type: "opened", detail: "Window opened on schedule" },
      ],
    },
    staff,
    audit,
    settings,
    notices: [
      { id: "n4", at: now - 50 * MIN, title: "Water off in Block C tomorrow", body: "Water will be off in Block C from 9 am to 1 pm on Tuesday while the tank is cleaned. Please store water tonight.", audience: { kind: "block", blockId: "C" }, channels: ["app", "sms"], recipients: 0, delivered: 0, failed: 0, sentBy: "Mr. Bernard Kumi" },
      { id: "n1", at: now - 3 * HOUR, title: "Pairing window is open", body: "Form your group and choose a room before the window closes. Your bed is only secured once you pay.", audience: { kind: "hall" }, channels: ["app", "sms", "email"], recipients: 0, delivered: 0, failed: 0, sentBy: "Dr. Kwesi Ampofo" },
      { id: "n2", at: now - 26 * HOUR, title: "Room fees for 2026/2027", body: "Fees are per bed: 1 in 1 GHS 1,200, 2 in 1 GHS 900, 3 in 1 GHS 700, 4 in 1 GHS 500.", audience: { kind: "hall" }, channels: ["app", "email"], recipients: 0, delivered: 0, failed: 0, sentBy: "Dr. Kwesi Ampofo" },
      { id: "n3", at: now - 4 * DAY, title: "Check-in desk hours", body: "Early arrivals can check in at the porters' lodge from 8 am to 6 pm. Bring your allocation letter or student ID.", audience: { kind: "hall" }, channels: ["app"], recipients: 0, delivered: 0, failed: 0, sentBy: "Mrs. Efua Danquah" },
    ],
    jobs,
    recurring,
    residents,
    waitlist: [],
    swaps: [],
    renewals: [],
    visitors: [],
    complaints: [],
    seededAt: now,
  };
  for (const n of state.notices) {
    n.recipients = audienceStudentIds(state, n.audience).length;
    n.failed = n.channels.includes("sms") ? Math.round(n.recipients * 0.02) : 0;
    n.delivered = n.recipients - n.failed;
  }
  seedRelease3(state, now, r);
  return state;
}

/* ---------- Release 3: waitlist, swaps, renewals, visitors, complaints ---------- */

function seedRelease3(state: HallState, now: number, r: () => number) {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  const ix = buildIndexes(state, now);
  const demo = new Set<string>(Object.values(DEMO_STUDENTS));
  const roomOf = (id: string) => ix.groupByStudent.get(id)?.roomId;
  const inAnyGroup = new Set(state.groups.flatMap((g) => g.members.map((m) => m.studentId)));
  // Efua's record stays clean so the renewal demo passes its checks.
  state.residents.filter((x) => x.studentId === DEMO_STUDENTS.checkedIn).forEach((x) => (x.notes = []));

  /* Waitlist (VA-01). */
  const profile = (): MatchProfile => ({ study: pick(["morning", "evening", "night"] as const), sleep: pick(["early", "late"] as const), noise: pick(["quiet", "some", "lively"] as const) });
  const waitlist: WaitlistEntry[] = [
    { id: "wl0", studentId: DEMO_STUDENTS.waitlisted, roomTypes: [4, 3], mode: "profile", profile: { study: "evening", sleep: "early", noise: "quiet" }, joinedAt: now - 2 * DAY, status: "waiting" },
  ];
  const loose = state.students.filter((x) => x.registered && x.eligible && !inAnyGroup.has(x.id) && !demo.has(x.id));
  const typeSets: RoomType[][] = [[4, 3], [4], [3, 4], [2, 3, 4], [4, 3, 2], [1, 2]];
  for (const [i, st] of [...loose.filter((x) => x.gender === "male").slice(0, 13), ...loose.filter((x) => x.gender === "female").slice(0, 12)].entries()) {
    const mode = r() < 0.6 ? "profile" : "random";
    waitlist.push({
      id: `wl${i + 1}`,
      studentId: st.id,
      roomTypes: pick(typeSets),
      mode,
      profile: mode === "profile" ? profile() : undefined,
      joinedAt: now - (4 * HOUR + r() * 9 * DAY),
      status: i % 11 === 5 ? "withdrawn" : "waiting",
    });
  }
  state.waitlist = waitlist.sort((a, b) => a.joinedAt - b.joinedAt);

  /* Swaps (VA-03). Same gender and room type; both paid. */
  const paidInRooms = state.groups.filter((g) => g.roomId).flatMap((g) => g.members.map((m) => m.studentId)).filter((id) => hasPaid(ix, id) && !demo.has(id));
  const usedSwap = new Set<string>();
  const usedRooms = new Set<string>();
  const partner = (id: string) => {
    const me = ix.studentById.get(id)!;
    const room = ix.roomById.get(roomOf(id)!)!;
    if (usedRooms.has(room.id)) return undefined;
    return paidInRooms.find((o) => !usedSwap.has(o) && o !== id && !usedRooms.has(roomOf(o)!) && ix.studentById.get(o)!.gender === me.gender && roomOf(o) !== room.id && ix.roomById.get(roomOf(o)!)!.type === room.type);
  };
  const swaps: SwapRequest[] = [];
  let sseq = 1;
  const addSwap = (fromId: string, toId: string, status: SwapRequest["status"], ageH: number, reason: string, extra: Partial<SwapRequest> = {}) => {
    usedSwap.add(fromId);
    usedSwap.add(toId);
    usedRooms.add(roomOf(fromId)!);
    usedRooms.add(roomOf(toId)!);
    const createdAt = now - ageH * HOUR;
    swaps.push({
      id: `sw${sseq}`, code: `SW-${String(sseq++).padStart(3, "0")}`, fromId, toId, fromRoomId: roomOf(fromId)!, toRoomId: roomOf(toId)!, reason, status, createdAt,
      respondedAt: status === "awaiting_student" ? undefined : createdAt + 3 * HOUR,
      ...extra,
    });
  };
  const REASONS = [
    "My roommate and I keep very different hours. We have both agreed to this swap.",
    "I want to share with my course mate, who is in that room.",
    "I'd like a lower floor because of a knee injury.",
    "We are friends and want to swap so each of us is with our own study group.",
    "The other room is closer to my sister's room.",
  ];
  // Someone asks Abena to swap (she can accept or decline in the demo).
  const abena = DEMO_STUDENTS.secured;
  const toAbena = paidInRooms.find((o) => ix.studentById.get(o)!.gender === "female" && roomOf(o) !== roomOf(abena) && ix.roomById.get(roomOf(o)!)!.type === ix.roomById.get(roomOf(abena)!)!.type);
  if (toAbena) addSwap(toAbena, abena, "awaiting_student", 3, "I'd like to share with my course mate, who is in your room. Would you swap with me?");
  for (const [i, status] of (["awaiting_approval", "awaiting_approval", "awaiting_approval", "approved", "approved", "declined", "cancelled"] as const).entries()) {
    const a = paidInRooms.find((x) => !usedSwap.has(x) && partner(x));
    if (!a) break;
    const b = partner(a)!;
    const age = status === "awaiting_approval" ? 5 + i * 9 : 40 + i * 20;
    if (status === "approved") {
      // Already swapped: the record keeps the rooms they started in.
      addSwap(a, b, status, age, REASONS[i % REASONS.length], { fromRoomId: roomOf(b)!, toRoomId: roomOf(a)!, decidedAt: now - (age - 6) * HOUR, decidedBy: "Dr. Kwesi Ampofo", decisionNote: "Both students confirmed in person." });
    } else {
      addSwap(a, b, status, age, REASONS[i % REASONS.length], status === "cancelled" ? { respondedAt: undefined } : {});
    }
  }
  state.swaps = swaps.sort((a, b) => b.createdAt - a.createdAt);

  /* Renewal requests (VA-13). */
  const renewals: RenewalRequest[] = [];
  const eligible = paidInRooms.filter((id) => state.settings.renewal.levels.includes(ix.studentById.get(id)!.level));
  for (const [i, id] of eligible.filter((_, k) => k % 3 === 0).slice(0, 34).entries()) {
    const x = r();
    const status: RenewalRequest["status"] = x < 0.6 ? "pending" : x < 0.9 ? "approved" : "declined";
    const createdAt = now - (2 * HOUR + r() * 44 * HOUR);
    renewals.push({
      id: `rn${i + 1}`, studentId: id, roomId: roomOf(id)!, createdAt, status,
      decidedAt: status === "pending" ? undefined : createdAt + 4 * HOUR,
      decidedBy: status === "pending" ? undefined : "Mrs. Efua Danquah",
      note: status === "declined" ? "The room is set aside for first-year students next year. You can take part in the normal pairing window." : undefined,
    });
  }
  // One request that fails a check, so the officer sees why some can't be approved.
  const flagged = state.residents.find((x) => x.notes.length && paidInRooms.includes(x.studentId) && !renewals.some((y) => y.studentId === x.studentId) && state.settings.renewal.levels.includes(ix.studentById.get(x.studentId)!.level));
  if (flagged) renewals.push({ id: "rn-flag", studentId: flagged.studentId, roomId: roomOf(flagged.studentId)!, createdAt: now - 7 * HOUR, status: "pending" });
  state.renewals = renewals.sort((a, b) => b.createdAt - a.createdAt);

  /* Visitors (VA-11). Hosts are students who have checked in. */
  const hosts = state.students.filter((x) => x.checkIn && x.id !== DEMO_STUDENTS.checkedIn);
  const FIRST = ["Kofi", "Ama", "Yaw", "Akua", "Kwame", "Esi", "Kojo", "Adwoa", "Mensah", "Afua", "Daniel", "Grace"];
  const LAST = ["Boateng", "Owusu", "Asare", "Tetteh", "Quaye", "Appiah", "Darko", "Ofori", "Antwi", "Opoku"];
  const PURPOSE = ["Family visit", "Study session", "Dropping off items", "Friend visit", "Group project meeting"];
  const visitors: Visitor[] = [];
  let vseq = 1;
  const addVisitor = (hostId: string, expectedAt: number, status: Visitor["status"], v: Partial<Visitor> = {}) => {
    const n = vseq++;
    visitors.push({
      id: `v${n}`, code: `V-${String(4100 + n * 17).slice(-4)}`, hostId, name: `${pick(FIRST)} ${pick(LAST)}`, phone: `020${String(Math.floor(r() * 10_000_000)).padStart(7, "0")}`,
      purpose: pick(PURPOSE), expectedAt, registeredAt: expectedAt - (2 + r() * 20) * HOUR, registeredBy: "student", status,
      inAt: status === "in" || status === "out" ? expectedAt + r() * 40 * MIN : undefined,
      outAt: status === "out" ? expectedAt + (1 + r() * 3) * HOUR : undefined,
      idChecked: status === "in" || status === "out" ? true : undefined,
      ...v,
    });
  };
  for (let d = 5; d >= 1; d--) for (let k = 0; k < 5; k++) addVisitor(pick(hosts).id, now - d * DAY + (k - 2) * 2 * HOUR, k === 4 && d === 3 ? "cancelled" : "out");
  for (let k = 0; k < 4; k++) addVisitor(pick(hosts).id, now - (1 + k) * HOUR, "in", k === 3 ? { registeredBy: "Mr. Joseph Addo", registeredAt: now - 4 * HOUR } : {});
  for (let k = 0; k < 5; k++) addVisitor(pick(hosts).id, now + (1 + k * 1.5) * HOUR, "expected");
  addVisitor(DEMO_STUDENTS.checkedIn, now + 3 * HOUR, "expected", { name: "Esi Nkrumah", purpose: "Family visit", registeredAt: now - 5 * HOUR });
  addVisitor(DEMO_STUDENTS.checkedIn, now - 3 * DAY, "out", { name: "Adwoa Mensah", purpose: "Study session" });
  state.visitors = visitors.sort((a, b) => b.expectedAt - a.expectedAt);

  /* Complaints (VA-12). */
  const residents = state.students.filter((x) => x.checkIn || hasPaid(ix, x.id));
  const blockOf = (id: string) => roomOf(id)?.[0];
  const complaints: Complaint[] = [];
  let cseq = 1;
  const addComplaint = (c: { studentId?: string; anonymous: boolean; category: ComplaintCategory; subject: string; body: string; status: Complaint["status"]; ageH: number; where?: string; reply?: string; resolution?: string; assigneeId?: string }) => {
    const studentId = c.studentId ?? pick(residents).id;
    const createdAt = now - c.ageH * HOUR;
    const messages: Complaint["messages"] = [{ at: createdAt, from: "student", text: c.body }];
    if (c.reply) messages.push({ at: createdAt + 5 * HOUR, from: "staff", author: "Mrs. Efua Danquah", text: c.reply });
    if (c.resolution) messages.push({ at: createdAt + 30 * HOUR, from: "staff", author: "Dr. Kwesi Ampofo", text: c.resolution });
    complaints.push({
      id: `cp${cseq}`, code: `CP-${String(cseq++).padStart(4, "0")}`, studentId, anonymous: c.anonymous, category: c.category, subject: c.subject, blockId: c.anonymous ? undefined : blockOf(studentId), location: c.where,
      status: c.status, assigneeId: c.status === "received" ? undefined : c.assigneeId ?? "st2", createdAt, updatedAt: messages[messages.length - 1].at,
      resolvedAt: c.status === "resolved" ? createdAt + 30 * HOUR : undefined, messages,
    });
  };
  addComplaint({ studentId: DEMO_STUDENTS.checkedIn, anonymous: true, category: "noise", subject: "Loud music next door after midnight", body: "The room next to ours plays loud music most nights until about 2 am. We have asked them to stop but it keeps happening.", status: "reviewing", ageH: 30, where: "Corridor · first floor", reply: "Thank you for telling us. The block representative will speak to the rooms on your corridor this week. Let us know here if it continues." });
  addComplaint({ anonymous: false, category: "facilities", subject: "Very low water pressure in the mornings", body: "Between 6 and 8 am the showers on our floor barely run.", status: "received", ageH: 5, where: "Bathrooms · second floor" });
  addComplaint({ anonymous: true, category: "security", subject: "Back gate left open at night", body: "The back gate has been open after midnight three times this week. Anyone can walk in.", status: "received", ageH: 9, where: "Gate or entrance · back gate" });
  addComplaint({ anonymous: true, category: "staff", subject: "Rude treatment at the porters' desk", body: "I was shouted at when I asked for my key on Sunday evening.", status: "reviewing", ageH: 52, where: "Gate or entrance · porters' lodge", reply: "We are sorry this happened. We are looking into it with the porters on duty that evening." });
  addComplaint({ anonymous: false, category: "facilities", subject: "Bins on the ground floor not emptied", body: "The bins have been full for three days and it smells.", status: "resolved", ageH: 96, reply: "We have reported this to the cleaning team.", resolution: "Bins were emptied on Thursday and collection is back to daily." });
  addComplaint({ anonymous: false, category: "other", subject: "More study space during exams", body: "The common room fills up quickly. Could another room be opened for studying in the evenings?", status: "reviewing", ageH: 70, reply: "Good suggestion. We are checking which room can be opened after 6 pm.", assigneeId: "st1" });
  addComplaint({ anonymous: true, category: "roommate", subject: "Roommate's guests stay overnight", body: "My roommate's friends sleep in our room several nights a week without asking.", status: "received", ageH: 14 });
  addComplaint({ anonymous: false, category: "noise", subject: "Football in the corridor", body: "People play football in the corridor late in the evening.", status: "resolved", ageH: 160, reply: "Thanks, we will put up a notice.", resolution: "Notice sent to the block and the porters will check the corridor in the evenings." });
  addComplaint({ anonymous: false, category: "security", subject: "Broken light by the stairs", body: "The light by the second-floor stairs has been off for a week and it is very dark at night.", status: "resolved", ageH: 120, where: "Stairs · second floor", reply: "Passed to maintenance.", resolution: "The light was replaced on Monday." });
  addComplaint({ anonymous: true, category: "facilities", subject: "Wi-Fi drops every evening", body: "From about 8 pm the Wi-Fi disconnects every few minutes.", status: "received", ageH: 2 });
  state.complaints = complaints.sort((a, b) => b.updatedAt - a.updatedAt);
}
