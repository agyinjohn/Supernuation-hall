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
} from "./types";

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
  let seq = 6;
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

  payments.sort((a, b) => b.createdAt - a.createdAt);

  const staff: Staff[] = [
    { id: "st1", name: "Dr. Kwesi Ampofo", email: "hallmaster@superannuation.ug.edu.gh", role: "hall_master", blocks: [], active: true, lastActiveAt: now - 5 * MIN, permissions: ROLE_TEMPLATES.hall_master },
    { id: "st2", name: "Mrs. Efua Danquah", email: "e.danquah@superannuation.ug.edu.gh", role: "hall_officer", blocks: ["A", "B"], active: true, lastActiveAt: now - 2 * HOUR, permissions: ROLE_TEMPLATES.hall_officer },
    { id: "st3", name: "Mr. Samuel Tetteh", email: "bursar@superannuation.ug.edu.gh", role: "finance_officer", blocks: [], active: true, lastActiveAt: now - 40 * MIN, permissions: ROLE_TEMPLATES.finance_officer },
    { id: "st4", name: "Mr. Joseph Addo", email: "porter.a@superannuation.ug.edu.gh", role: "porter", blocks: ["A"], active: true, lastActiveAt: now - DAY, permissions: ROLE_TEMPLATES.porter },
    { id: "st5", name: "Prof. Grace Ofori", email: "dean.students@ug.edu.gh", role: "executive", blocks: [], active: true, lastActiveAt: now - 3 * DAY, permissions: ROLE_TEMPLATES.executive },
    { id: "st6", name: "Mr. Bernard Kumi", email: "works@superannuation.ug.edu.gh", role: "maintenance_supervisor", blocks: [], active: false, lastActiveAt: now - 9 * DAY, permissions: ROLE_TEMPLATES.maintenance_supervisor },
  ];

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

  return {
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
      { id: "n1", at: now - 3 * HOUR, title: "Pairing window is open", body: "Form your group and choose a room before the window closes. Your bed is only secured once you pay." },
      { id: "n2", at: now - 26 * HOUR, title: "Room fees for 2026/2027", body: "1 in 1: GHS 1,200 · 2 in 1: GHS 900 · 3 in 1: GHS 700 · 4 in 1: GHS 500, per bed." },
    ],
    seededAt: now,
  };
}
