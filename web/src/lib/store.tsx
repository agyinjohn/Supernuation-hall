"use client";

/**
 * Demo store. Holds hall state in the browser (localStorage) and exposes the
 * actions the screens need. Each action maps to one future API call; swap the
 * bodies for fetches to the Spring Boot backend when it is ready.
 */
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { audienceStudentIds, buildIndexes, hasPaid, isFull, isOpenSwap, planLeftovers, renewalChecks, renewalState, swapChecks, type Indexes } from "./derive";
import { ROLE_TEMPLATES, ROLE_LABEL } from "./roles";
import { createSeed } from "./seed";
import type {
  AuditEntry,
  Block,
  GenderRule,
  Group,
  HallState,
  Level,
  PaymentChannel,
  Room,
  RoomManualStatus,
  RoomType,
  Staff,
  StaffRole,
  CheckRecord,
  JobCategory,
  JobPriority,
  JobStatus,
  MaintenanceJob,
  NoticeAudience,
  NoticeChannel,
  ComplaintCategory,
  ComplaintStatus,
  MatchMode,
  MatchProfile,
  RenewalSettings,
} from "./types";
import { ghs } from "./format";

const STORAGE_KEY = "superannuation-hall-demo-v3";

type Result = { ok: true; message?: string } | { ok: false; error: string };
const ok = (message?: string): Result => ({ ok: true, message });
const fail = (error: string): Result => ({ ok: false, error });

function load(): HallState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as HallState;
  } catch {
    /* fall through to a fresh seed */
  }
  return createSeed(Date.now());
}

/** A mutable cell outside React state, for actions to read the latest state. */
function box<T>(initial: T) {
  let value = initial;
  return { get: () => value, set: (v: T) => void (value = v) };
}

function randomCode(len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

interface Store {
  state: HallState;
  ix: Indexes;
  now: number;
  staff?: Staff;
  actions: ReturnType<typeof makeActions>;
}

const StoreContext = createContext<Store | null>(null);

export function useStore() {
  const s = use(StoreContext);
  if (!s) throw new Error("useStore must be used inside <StoreProvider>");
  return s;
}

/** Ticks every second; drives countdowns and hold expiry. Browser only. */
function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

/** Must render in the browser only (see ClientOnly). */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<HallState>(load);
  const now = useNow();
  // Latest committed state, read by actions to validate before updating.
  const [latest] = useState(() => box(state));

  useEffect(() => {
    latest.set(state);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, latest]);

  // Keep tabs in sync (student portal in one tab, admin in another).
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) setState(JSON.parse(e.newValue));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = useCallback((fn: (draft: HallState) => void) => {
    setState((prev) => {
      const next = structuredClone(prev);
      fn(next);
      latest.set(next);
      return next;
    });
  }, [latest]);

  const ix = useMemo(() => buildIndexes(state, now), [state, now]);
  const staff = state.staff.find((x) => x.id === state.staffSession);
  const actions = useMemo(() => makeActions(update, latest.get), [update, latest]);

  const value = useMemo(() => ({ state, ix, now, staff, actions }), [state, ix, now, staff, actions]);
  return <StoreContext value={value}>{children}</StoreContext>;
}

function makeActions(update: (fn: (d: HallState) => void) => void, get: () => HallState) {
  const actorOf = (d: HallState) => d.staff.find((x) => x.id === d.staffSession);

  const log = (d: HallState, action: string, target: string, reason?: string) => {
    const actor = actorOf(d);
    const entry: AuditEntry = {
      id: `au-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      at: Date.now(),
      actor: actor?.name ?? "System",
      role: actor?.role ?? "system",
      action,
      target,
      reason,
    };
    d.audit.unshift(entry);
  };

  const newJob = (
    d: HallState,
    j: { roomId: string; category: JobCategory; priority: JobPriority; source: MaintenanceJob["source"]; title: string; description: string; reporterName: string; reporterStudentId?: string; unusable: boolean; photos: number },
  ) => {
    const now = Date.now();
    const n = d.jobs.reduce((m, x) => Math.max(m, Number(x.code.slice(3))), 0) + 1;
    const job: MaintenanceJob = {
      id: `job-${now}`, code: `MT-${String(n).padStart(4, "0")}`, roomId: j.roomId, category: j.category, priority: j.priority, status: "open",
      title: j.title, description: j.description, source: j.source, reporterName: j.reporterName, reporterStudentId: j.reporterStudentId,
      createdAt: now, updatedAt: now, roomUnusable: j.unusable, parts: [], photos: j.photos,
      events: [{ at: now, actor: j.reporterName, text: { student: "Reported by student", inspection: "Logged by staff", checkout: "Logged at check-out", recurring: "Created from recurring schedule" }[j.source], status: "open" }],
    };
    d.jobs.unshift(job);
    // MT-09: an unusable room can't be allocated until fixed. Only empty rooms are taken out of the pool.
    const room = d.rooms.find((r) => r.id === j.roomId);
    if (j.unusable && room && room.manualStatus === "open" && !d.groups.some((g) => g.roomId === room.id)) {
      room.manualStatus = "maintenance";
      room.statusNote = j.title;
      room.statusJobId = job.id;
    }
    return job;
  };

  const assign = (d: HallState, j: MaintenanceJob, assigneeId: string) => {
    const name = d.staff.find((x) => x.id === assigneeId)?.name ?? "technician";
    const re = !!j.assigneeId && j.assigneeId !== assigneeId;
    j.assigneeId = assigneeId;
    if (j.status === "open") j.status = "assigned";
    j.updatedAt = Date.now();
    j.events.push({ at: Date.now(), actor: actorOf(d)?.name ?? "Staff", text: `${re ? "Reassigned" : "Assigned"} to ${name}`, status: j.status });
    log(d, re ? "Reassigned maintenance job" : "Assigned maintenance job", `${j.code} · ${name}`);
  };

  const releaseRoom = (d: HallState, j: MaintenanceJob) => {
    const room = d.rooms.find((r) => r.id === j.roomId);
    if (room && room.statusJobId === j.id) {
      room.manualStatus = "open";
      room.statusNote = undefined;
      room.statusJobId = undefined;
    }
  };

  /** A student who joins a group no longer needs a leftover bed. */
  const dropFromWaitlist = (d: HallState, studentId: string) => {
    for (const e of d.waitlist) if (e.studentId === studentId && e.status === "waiting") e.status = "withdrawn";
  };

  const myGroup = (d: HallState) =>
    d.groups.find((g) => g.members.some((m) => m.studentId === d.studentSession && m.state === "accepted"));

  return {
    resetDemo() {
      localStorage.removeItem(STORAGE_KEY);
      update((d) => Object.assign(d, createSeed(Date.now())));
    },

    /* ---------- Staff session ---------- */
    staffSignIn(staffId: string) {
      update((d) => {
        d.staffSession = staffId;
        const s = d.staff.find((x) => x.id === staffId);
        if (s) s.lastActiveAt = Date.now();
      });
    },
    staffSignOut() {
      update((d) => void (d.staffSession = undefined));
    },

    /* ---------- Accommodation ---------- */
    addBlock(input: { code: string; name: string; floors: number; gender: GenderRule }): Result {
      const s = get();
      const code = input.code.trim().toUpperCase();
      if (!code) return fail("Enter a block code.");
      if (s.blocks.some((b) => b.code === code)) return fail(`Block ${code} already exists.`);
      if (input.floors < 1 || input.floors > 20) return fail("Floors must be between 1 and 20.");
      update((d) => {
        d.blocks.push({ id: code, code, name: input.name.trim() || `Block ${code}`, floors: input.floors, gender: input.gender } satisfies Block);
        log(d, "Added block", `${code} (${input.floors} floors)`);
      });
      return ok(`Block ${code} added.`);
    },

    addRooms(rows: Omit<Room, "id" | "manualStatus">[]): Result {
      const s = get();
      const existing = new Set(s.rooms.map((r) => r.number));
      for (const row of rows) {
        if (existing.has(row.number)) return fail(`Room ${row.number} already exists.`);
        existing.add(row.number);
      }
      update((d) => {
        for (const row of rows) d.rooms.push({ ...row, id: row.number, manualStatus: "open" });
        log(d, rows.length === 1 ? "Added room" : "Imported rooms", rows.length === 1 ? rows[0].number : `${rows.length} rooms`);
      });
      return ok(rows.length === 1 ? `Room ${rows[0].number} added.` : `${rows.length} rooms imported.`);
    },

    setRoomStatus(roomId: string, status: RoomManualStatus, note: string): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      if (status !== "open" && ix.groupByRoom.has(roomId)) {
        return fail("A group already has this room. Move the group first.");
      }
      if (status !== "open" && !note.trim()) return fail("Give a reason.");
      update((d) => {
        const room = d.rooms.find((r) => r.id === roomId)!;
        room.manualStatus = status;
        room.statusNote = status === "open" ? undefined : note.trim();
        // A reserved or maintenance room loses any hold on it.
        if (status !== "open") d.groups.forEach((g) => g.hold?.roomId === roomId && delete g.hold);
        const label = status === "open" ? "Made room available" : status === "reserved" ? "Reserved room" : "Marked room under maintenance";
        log(d, label, roomId, note.trim() || undefined);
      });
      return ok();
    },

    /** Marks listed IDs eligible. Unknown IDs are reported back, not created. */
    importEligible(ids: string[]): Result {
      const s = get();
      const known = new Set(s.students.map((x) => x.id));
      const found = ids.filter((id) => known.has(id));
      if (!found.length) return fail("None of these student IDs are in the student records.");
      update((d) => {
        const set = new Set(found);
        d.students.forEach((x) => set.has(x.id) && (x.eligible = true));
        log(d, "Imported eligible-student list", `${found.length} students`);
      });
      return ok(`${found.length} students marked eligible.`);
    },

    /* ---------- Fees & deadline ---------- */
    setFees(fees: Record<RoomType, number>, paymentDeadline: number): Result {
      if (Object.values(fees).some((f) => !(f > 0))) return fail("Every fee must be more than zero.");
      if (paymentDeadline <= get().window.closesAt) return fail("The payment deadline must be after the pairing window closes.");
      update((d) => {
        d.settings.fees = fees;
        d.settings.paymentDeadline = paymentDeadline;
        log(d, "Updated fees and deadline", ([1, 2, 3, 4] as RoomType[]).map((t) => `${t} in 1 ${ghs(fees[t])}`).join(" · "));
      });
      return ok("Fees and deadline saved.");
    },

    /* ---------- Pairing window ---------- */
    saveWindow(input: { opensAt: number; closesAt: number; levels: Level[]; blocks: string[] }): Result {
      if (!(input.closesAt > input.opensAt)) return fail("Closing time must be after opening time.");
      update((d) => {
        const actor = actorOf(d)?.name ?? "System";
        Object.assign(d.window, input, { closedEarly: false });
        const scope = `${input.levels.length ? input.levels.map((l) => `Level ${l}`).join(", ") : "All levels"}; ${input.blocks.length ? input.blocks.map((b) => `Block ${b}`).join(", ") : "all blocks"}`;
        d.window.history.unshift({ at: Date.now(), actor, type: "edited", detail: `Window updated (${scope})` });
        log(d, "Updated pairing window", scope);
      });
      return ok("Window saved.");
    },
    extendWindow(hours: number, reason: string): Result {
      if (!reason.trim()) return fail("Give a reason for the extension.");
      update((d) => {
        const actor = actorOf(d)?.name ?? "System";
        const base = d.window.closedEarly ? Date.now() : Math.max(d.window.closesAt, Date.now());
        d.window.closesAt = base + hours * 3_600_000;
        d.window.closedEarly = false;
        d.window.extended = true;
        d.window.history.unshift({ at: Date.now(), actor, type: "extended", detail: `Extended by ${hours}h: ${reason.trim()}` });
        log(d, "Extended pairing window", `+${hours} hours`, reason.trim());
      });
      return ok(`Window extended by ${hours} hours.`);
    },
    closeWindow(reason: string): Result {
      if (!reason.trim()) return fail("Give a reason for closing early.");
      update((d) => {
        const actor = actorOf(d)?.name ?? "System";
        d.window.closedEarly = true;
        d.window.closesAt = Date.now();
        d.groups.forEach((g) => delete g.hold);
        d.window.history.unshift({ at: Date.now(), actor, type: "closed", detail: `Closed early: ${reason.trim()}` });
        log(d, "Closed pairing window early", "Pairing window", reason.trim());
      });
      return ok("Pairing window closed.");
    },

    /* ---------- Payments ---------- */
    recordManualPayment(input: { studentId: string; amount: number; channel: Extract<PaymentChannel, "bank" | "manual">; reference: string; note: string }): Result {
      const s = get();
      if (!s.students.some((x) => x.id === input.studentId)) return fail("No student with that ID.");
      if (!(input.amount > 0)) return fail("Enter an amount.");
      if (!input.reference.trim()) return fail("Enter the bank or slip reference.");
      if (s.payments.some((p) => p.reference.toLowerCase() === input.reference.trim().toLowerCase())) {
        return fail("This reference has already been recorded.");
      }
      update((d) => {
        const n = d.payments.length + 1;
        d.payments.unshift({
          id: `pay-m${Date.now()}`,
          reference: input.reference.trim(),
          receiptNo: `SH-2627-M${String(n).padStart(5, "0")}`,
          studentId: input.studentId,
          amount: input.amount,
          channel: input.channel,
          status: "success",
          createdAt: Date.now(),
          recordedBy: actorOf(d)?.name,
          note: input.note.trim() || undefined,
        });
        log(d, `Recorded ${input.channel} payment`, `Student ${input.studentId} · ${ghs(input.amount)}`, input.note.trim() || input.reference.trim());
      });
      return ok("Payment recorded. The student's bed is now secured.");
    },

    /* ---------- Overrides (RA-19) ---------- */
    moveStudent(studentId: string, targetRoomId: string, reason: string): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      if (!reason.trim()) return fail("A reason is required for every override.");
      const st = ix.studentById.get(studentId);
      const room = ix.roomById.get(targetRoomId);
      if (!st || !room) return fail("Student or room not found.");
      if (room.manualStatus !== "open") return fail("That room is reserved or under maintenance.");
      if (room.gender !== "mixed" && room.gender !== st.gender) return fail("That room is for a different gender.");
      const target = ix.groupByRoom.get(targetRoomId);
      if (target && target.members.filter((m) => m.state === "accepted").length >= room.type) return fail("That room is full.");
      if (ix.holdByRoom.has(targetRoomId)) return fail("Another group is holding that room right now.");
      const from = ix.groupByStudent.get(studentId)?.roomId ?? "no room";
      update((d) => {
        d.groups.forEach((g) => (g.members = g.members.filter((m) => m.studentId !== studentId)));
        const tg = d.groups.find((g) => g.roomId === targetRoomId);
        if (tg) tg.members.push({ studentId, state: "accepted", joinedAt: Date.now() });
        else
          d.groups.push({
            id: `g${Date.now()}`,
            code: `GRP-${String(d.groups.length + 1).padStart(3, "0")}`,
            shareCode: randomCode(),
            type: room.type,
            leaderId: studentId,
            members: [{ studentId, state: "accepted", joinedAt: Date.now() }],
            roomId: targetRoomId,
            confirmedAt: Date.now(),
            createdAt: Date.now(),
          });
        d.groups = d.groups.filter((g) => g.members.length > 0);
        d.groups.forEach((g) => {
          if (!g.members.some((m) => m.studentId === g.leaderId)) g.leaderId = g.members[0].studentId;
        });
        log(d, "Moved student", `${st.name} (${studentId}): ${from} → ${targetRoomId}`, reason.trim());
      });
      return ok(`${st.name} moved to ${targetRoomId}.`);
    },
    removeFromAllocation(studentId: string, reason: string): Result {
      if (!reason.trim()) return fail("A reason is required for every override.");
      const st = get().students.find((x) => x.id === studentId);
      update((d) => {
        d.groups.forEach((g) => (g.members = g.members.filter((m) => m.studentId !== studentId)));
        d.groups = d.groups.filter((g) => g.members.length > 0);
        d.groups.forEach((g) => {
          if (!g.members.some((m) => m.studentId === g.leaderId)) g.leaderId = g.members[0].studentId;
        });
        log(d, "Removed student from allocation", `${st?.name} (${studentId})`, reason.trim());
      });
      return ok("Student removed. Their bed is back in the pool.");
    },

    /* ---------- Staff ---------- */
    saveStaff(input: Omit<Staff, "lastActiveAt" | "id"> & { id?: string }): Result {
      const s = get();
      if (!input.name.trim() || !input.email.includes("@")) return fail("Enter a name and a valid email.");
      if (s.staff.some((x) => x.email === input.email && x.id !== input.id)) return fail("That email is already in use.");
      update((d) => {
        if (input.id) {
          const x = d.staff.find((y) => y.id === input.id)!;
          Object.assign(x, input);
          log(d, "Updated staff permissions", `${x.name} · ${ROLE_LABEL[x.role]}`);
        } else {
          d.staff.push({ ...input, id: `st${Date.now()}`, lastActiveAt: 0 });
          log(d, "Created staff account", `${input.name} · ${ROLE_LABEL[input.role]}`);
        }
      });
      return ok(input.id ? "Staff account updated." : "Staff account created. A sign-in link has been sent.");
    },
    roleTemplate(role: StaffRole) {
      return structuredClone(ROLE_TEMPLATES[role]);
    },

    /* ---------- Student portal ---------- */
    studentSignIn(studentId: string) {
      update((d) => void (d.studentSession = studentId));
    },
    studentSignOut() {
      update((d) => void (d.studentSession = undefined));
    },
    registerStudent(studentId: string, phone: string): Result {
      const s = get();
      const st = s.students.find((x) => x.id === studentId.trim());
      if (!st) return fail("We can't find that student ID on the hall's eligible list. Contact the hall office if you think this is wrong.");
      if (s.settings.eligibilityListActive && !st.eligible) return fail("Your student ID is not on this year's eligible list. Contact the hall office.");
      if (st.phone.replace(/\D/g, "").slice(-9) !== phone.replace(/\D/g, "").slice(-9)) return fail("That phone number doesn't match our records for this student ID.");
      return ok();
    },
    completeRegistration(studentId: string) {
      update((d) => {
        const st = d.students.find((x) => x.id === studentId)!;
        st.registered = true;
        d.studentSession = studentId;
      });
    },

    createGroup(type: RoomType): Result {
      const s = get();
      if (myGroup(s)) return fail("You are already in a group.");
      update((d) => {
        const id = d.studentSession!;
        dropFromWaitlist(d, id);
        d.groups.forEach((g) => (g.members = g.members.filter((m) => !(m.studentId === id && m.state === "invited"))));
        d.groups.push({
          id: `g${Date.now()}`,
          code: `GRP-${String(d.groups.length + 1).padStart(3, "0")}`,
          shareCode: randomCode(),
          type,
          leaderId: id,
          members: [{ studentId: id, state: "accepted", joinedAt: Date.now() }],
          createdAt: Date.now(),
        });
      });
      return ok(type === 1 ? "Your 1 in 1 group is ready. Choose a room." : "Group created. Invite your roommates.");
    },
    inviteMember(studentId: string): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const g = myGroup(s);
      if (!g) return fail("Create a group first.");
      if (g.leaderId !== s.studentSession) return fail("Only the group leader can invite.");
      if (g.members.length >= g.type) return fail("Your group has no places left.");
      const target = ix.studentById.get(studentId.trim());
      const me = ix.studentById.get(s.studentSession!)!;
      if (!target) return fail("No student with that ID.");
      if (target.id === me.id) return fail("That's you.");
      if (!target.registered) return fail("This student hasn't registered yet. Ask them to register first.");
      if (target.gender !== me.gender) return fail("Room groups must be the same gender.");
      if (!target.eligible) return fail("This student is not on the eligible list.");
      if (ix.groupByStudent.has(target.id)) return fail("This student is already in another group.");
      if (g.members.some((m) => m.studentId === target.id)) return fail("Already invited.");
      update((d) => {
        const dg = d.groups.find((x) => x.id === g.id)!;
        dg.members.push({ studentId: target.id, state: "invited", joinedAt: Date.now() });
      });
      return ok(`Invitation sent to ${target.name}.`);
    },
    cancelInvite(studentId: string) {
      update((d) => {
        const g = myGroup(d);
        if (g) g.members = g.members.filter((m) => !(m.studentId === studentId && m.state === "invited"));
      });
    },
    /** Demo helper: pretend an invited friend accepted on their own phone. */
    simulateAccept(studentId: string) {
      update((d) => {
        const g = myGroup(d);
        const m = g?.members.find((x) => x.studentId === studentId);
        if (m) m.state = "accepted";
        if (g) d.groups.forEach((o) => o.id !== g.id && (o.members = o.members.filter((x) => !(x.studentId === studentId && x.state === "invited"))));
      });
    },
    respondInvite(groupId: string, accept: boolean): Result {
      const s = get();
      const g = s.groups.find((x) => x.id === groupId);
      if (!g) return fail("This invitation is no longer valid.");
      if (accept && myGroup(s)) return fail("Leave your current group before joining another.");
      if (accept && g.members.filter((m) => m.state === "accepted").length >= g.type) return fail("That group is already full.");
      update((d) => {
        const id = d.studentSession!;
        const dg = d.groups.find((x) => x.id === groupId)!;
        if (accept) {
          dg.members.find((m) => m.studentId === id)!.state = "accepted";
          dropFromWaitlist(d, id);
          d.groups.forEach((o) => o.id !== groupId && (o.members = o.members.filter((x) => !(x.studentId === id && x.state === "invited"))));
        } else dg.members = dg.members.filter((m) => m.studentId !== id);
      });
      return ok(accept ? "You joined the group." : "Invitation declined.");
    },
    joinByShareCode(code: string): Result {
      const s = get();
      const g = s.groups.find((x) => x.shareCode === code.trim().toUpperCase());
      if (!g) return fail("No group with that share code.");
      const ix = buildIndexes(s, Date.now());
      const me = ix.studentById.get(s.studentSession!)!;
      const leader = ix.studentById.get(g.leaderId)!;
      if (myGroup(s)) return fail("Leave your current group before joining another.");
      if (leader.gender !== me.gender) return fail("Room groups must be the same gender.");
      if (g.members.filter((m) => m.state === "accepted").length >= g.type) return fail("That group is already full.");
      if (g.roomId) return fail("That group has already confirmed a room.");
      update((d) => {
        const dg = d.groups.find((x) => x.id === g.id)!;
        dg.members = dg.members.filter((m) => m.studentId !== me.id);
        dg.members.push({ studentId: me.id, state: "accepted", joinedAt: Date.now() });
        dropFromWaitlist(d, me.id);
        d.groups.forEach((o) => o.id !== g.id && (o.members = o.members.filter((x) => !(x.studentId === me.id && x.state === "invited"))));
      });
      return ok(`You joined ${leader.name}'s group.`);
    },
    leaveGroup(): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const g = myGroup(s);
      if (!g) return fail("You are not in a group.");
      if (g.members.some((m) => m.state === "accepted" && (ix.paymentsByStudent.get(m.studentId) ?? []).some((p) => p.status === "success"))) {
        return fail("Someone in your group has paid, so you can't leave in the app. Contact the hall office.");
      }
      update((d) => {
        const id = d.studentSession!;
        const dg = d.groups.find((x) => x.id === g.id)!;
        dg.members = dg.members.filter((m) => m.studentId !== id);
        if (!dg.members.some((m) => m.state === "accepted")) d.groups = d.groups.filter((x) => x.id !== g.id);
        else if (dg.leaderId === id) dg.leaderId = dg.members.find((m) => m.state === "accepted")!.studentId;
      });
      return ok("You left the group.");
    },

    holdRoom(roomId: string): Result {
      const s = get();
      const now = Date.now();
      const ix = buildIndexes(s, now);
      const g = myGroup(s);
      if (!g) return fail("Create or join a group first.");
      if (g.leaderId !== s.studentSession) return fail("Only the group leader can choose a room.");
      if (!isFull(g)) return fail("Your group must be full before choosing a room.");
      const holder = ix.holdByRoom.get(roomId);
      if ((holder && holder.id !== g.id) || ix.groupByRoom.has(roomId)) return fail("Sorry, another group just took this room. Pick another one.");
      update((d) => {
        const dg = d.groups.find((x) => x.id === g.id)!;
        dg.hold = { roomId, expiresAt: now + d.settings.holdMinutes * 60_000 };
      });
      return ok();
    },
    releaseHold() {
      update((d) => {
        const g = myGroup(d);
        if (g) delete g.hold;
      });
    },
    confirmRoom(): Result {
      const s = get();
      const g = myGroup(s);
      if (!g?.hold) return fail("No room is being held.");
      if (g.hold.expiresAt < Date.now()) return fail("Your hold expired and the room was released. Choose again.");
      update((d) => {
        const dg = d.groups.find((x) => x.id === g.id)!;
        dg.roomId = dg.hold!.roomId;
        dg.confirmedAt = Date.now();
        delete dg.hold;
      });
      return ok("Room confirmed. Each member must now pay to secure their bed.");
    },

    /**
     * Starts a gateway payment. In production the bed is secured only when the
     * gateway's webhook is verified by the server (TR-11); here we simulate it.
     */
    startPayment(channel: Extract<PaymentChannel, "momo" | "card">, simulateFailure: boolean): string {
      const id = `pay-${Date.now()}`;
      update((d) => {
        const sid = d.studentSession!;
        const g = myGroup(d)!;
        d.payments.unshift({
          id,
          reference: `PSK-${randomCode(8)}`,
          studentId: sid,
          amount: d.settings.fees[g.type],
          channel,
          status: "pending",
          createdAt: Date.now(),
        });
      });
      setTimeout(() => {
        update((d) => {
          const p = d.payments.find((x) => x.id === id);
          if (!p || p.status !== "pending") return;
          p.status = simulateFailure ? "failed" : "success";
          if (!simulateFailure) p.receiptNo = `SH-2627-${String(d.payments.length).padStart(5, "0")}`;
        });
      }, 3500);
      return id;
    },
    cancelPayment(paymentId: string) {
      update((d) => {
        const p = d.payments.find((x) => x.id === paymentId);
        if (p && p.status === "pending") p.status = "failed";
      });
    },

    /* ---------- Check-in and check-out (VA-07, VA-08) ---------- */
    checkIn(studentId: string, rec: Omit<CheckRecord, "at" | "by">): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const st = ix.studentById.get(studentId);
      if (!st) return fail("Student not found.");
      const g = ix.groupByStudent.get(studentId);
      if (!g?.roomId) return fail("This student has no confirmed room.");
      if (!hasPaid(ix, studentId)) return fail("This student has not paid. Only secured students can check in.");
      if (st.checkIn) return fail(`${st.name} is already checked in.`);
      if (!rec.keyTag.trim()) return fail("Enter the key tag number.");
      update((d) => {
        const x = d.students.find((y) => y.id === studentId)!;
        x.checkIn = { ...rec, keyTag: rec.keyTag.trim().toUpperCase(), at: Date.now(), by: actorOf(d)?.name ?? "Porter" };
        log(d, "Checked in student", `${x.name} · ${g.roomId}`, `Key ${x.checkIn.keyTag}`);
      });
      return ok(`${st.name} is checked in to room ${g.roomId}.`);
    },

    checkOut(studentId: string, rec: Omit<CheckRecord, "at" | "by">, logDamage: boolean): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const st = ix.studentById.get(studentId);
      if (!st?.checkIn) return fail("This student is not checked in.");
      if (st.checkOut) return fail(`${st.name} has already checked out.`);
      const roomId = ix.groupByStudent.get(studentId)?.roomId ?? "";
      const flagged = Object.entries(rec.condition).filter(([item, c]) => (c === "damaged" || c === "missing") && st.checkIn!.condition[item] !== c);
      update((d) => {
        const x = d.students.find((y) => y.id === studentId)!;
        const by = actorOf(d)?.name ?? "Porter";
        x.checkOut = { ...rec, at: Date.now(), by };
        log(d, "Checked out student", `${x.name} · ${roomId}`, rec.keys < x.checkIn!.keys ? "Key not returned" : undefined);
        if (logDamage && flagged.length) {
          newJob(d, {
            roomId, category: "furniture", priority: "normal", source: "checkout",
            title: `Check-out damage: ${flagged.map(([i]) => i.toLowerCase()).join(", ")}`,
            description: `Found at check-out of ${x.name}. ${flagged.map(([i, c]) => `${i}: ${c}`).join("; ")}.${rec.notes ? ` ${rec.notes}` : ""}`,
            reporterName: by, unusable: false, photos: rec.photos,
          });
        }
      });
      return ok(`${st.name} is checked out.${logDamage && flagged.length ? " A maintenance job was logged for the damage." : ""}`);
    },

    /* ---------- Student: rules, problems (VA-06, VA-09, MT-05) ---------- */
    acceptRules() {
      update((d) => {
        const x = d.students.find((y) => y.id === d.studentSession);
        if (x) x.rulesAcceptedAt = Date.now();
      });
    },

    reportProblem(input: { category: JobCategory; title: string; description: string; photos: number; unusable: boolean }): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const st = ix.studentById.get(s.studentSession ?? "");
      const roomId = st && ix.groupByStudent.get(st.id)?.roomId;
      if (!st || !roomId) return fail("You need a room before you can report a problem.");
      if (!input.title.trim()) return fail("Say briefly what the problem is.");
      if (input.description.trim().length < 10) return fail("Add a few more details so the technician knows what to bring.");
      let code = "";
      update((d) => {
        code = newJob(d, {
          roomId, category: input.category, priority: input.unusable ? "urgent" : "normal", source: "student",
          title: input.title.trim(), description: input.description.trim(), reporterName: st.name, reporterStudentId: st.id,
          unusable: input.unusable, photos: input.photos,
        }).code;
      });
      return ok(`Reported. Your reference is ${code}.`);
    },

    confirmFix(jobId: string, fixed: boolean, note: string): Result {
      if (!fixed && !note.trim()) return fail("Tell the technician what is still wrong.");
      update((d) => {
        const j = d.jobs.find((x) => x.id === jobId);
        const st = d.students.find((y) => y.id === d.studentSession);
        if (!j || !st) return;
        const now = Date.now();
        if (fixed) {
          j.status = "closed";
          j.closedAt = now;
          j.events.push({ at: now, actor: st.name, text: "Student confirmed the fix", status: "closed" });
        } else {
          j.status = j.assigneeId ? "assigned" : "open";
          j.fixedAt = undefined;
          j.events.push({ at: now, actor: st.name, text: `Student says it is not fixed: ${note.trim()}`, status: j.status });
        }
        j.updatedAt = now;
      });
      return ok(fixed ? "Thanks. The job is closed." : "The job is reopened and sent back to the technician.");
    },

    /* ---------- Maintenance management (MT-01 to MT-09) ---------- */
    logJob(input: { roomId: string; category: JobCategory; priority: JobPriority; title: string; description: string; unusable: boolean; assigneeId?: string }): Result {
      const s = get();
      if (!s.rooms.some((r) => r.id === input.roomId)) return fail("Choose a room.");
      if (!input.title.trim()) return fail("Give the job a short title.");
      let code = "";
      update((d) => {
        const j = newJob(d, { ...input, source: "inspection", reporterName: actorOf(d)?.name ?? "Staff", photos: 0 });
        if (input.assigneeId) assign(d, j, input.assigneeId);
        code = j.code;
      });
      return ok(`Job ${code} logged.`);
    },

    assignJob(jobId: string, assigneeId: string): Result {
      update((d) => {
        const j = d.jobs.find((x) => x.id === jobId);
        if (j) assign(d, j, assigneeId);
      });
      const name = get().staff.find((x) => x.id === assigneeId)?.name;
      return ok(`Assigned to ${name}. They get an SMS and an in-app notice.`);
    },

    setJobPriority(jobId: string, priority: JobPriority) {
      update((d) => {
        const j = d.jobs.find((x) => x.id === jobId);
        if (!j || j.priority === priority) return;
        j.priority = priority;
        j.updatedAt = Date.now();
        j.events.push({ at: Date.now(), actor: actorOf(d)?.name ?? "Staff", text: `Priority set to ${priority}` });
      });
    },

    setJobStatus(jobId: string, status: JobStatus, note: string): Result {
      const j0 = get().jobs.find((x) => x.id === jobId);
      if (!j0) return fail("Job not found.");
      if (status !== "open" && status !== "closed" && !j0.assigneeId) return fail("Assign a technician first.");
      update((d) => {
        const j = d.jobs.find((x) => x.id === jobId)!;
        const now = Date.now();
        const actor = actorOf(d)?.name ?? "Staff";
        j.status = status;
        j.updatedAt = now;
        if (status === "fixed") j.fixedAt = now;
        if (status === "closed") j.closedAt = now;
        const label = { open: "Reopened", assigned: "Assigned", in_progress: "Work started", waiting_parts: "Waiting for parts", fixed: "Marked fixed", closed: "Closed" }[status];
        j.events.push({ at: now, actor, text: note.trim() ? `${label}: ${note.trim()}` : label, status });
        if ((status === "fixed" || status === "closed") && j.roomUnusable) releaseRoom(d, j);
        if (status === "fixed" && j.reporterStudentId) j.events.push({ at: now, actor: "System", text: "Student asked to confirm the fix (closes automatically after 3 days)" });
        log(d, `Maintenance ${label.toLowerCase()}`, `${j.code} · ${j.roomId}`);
      });
      return ok(`${j0.code} updated.`);
    },

    addJobPart(jobId: string, item: string, cost: number): Result {
      if (!item.trim()) return fail("Name the part.");
      if (!(cost >= 0)) return fail("Enter the cost in GHS.");
      update((d) => {
        const j = d.jobs.find((x) => x.id === jobId);
        if (!j) return;
        j.parts.push({ item: item.trim(), cost });
        j.updatedAt = Date.now();
        j.events.push({ at: Date.now(), actor: actorOf(d)?.name ?? "Staff", text: `Part recorded: ${item.trim()} (${ghs(cost)})` });
      });
      return ok("Part recorded.");
    },

    runRecurring(id: string): Result {
      const r0 = get().recurring.find((x) => x.id === id);
      if (!r0) return fail("Schedule not found.");
      let code = "";
      update((d) => {
        const r = d.recurring.find((x) => x.id === id)!;
        const room = d.rooms.find((x) => x.blockId === (r.scope.match(/Block ([A-Z])/)?.[1] ?? "A")) ?? d.rooms[0];
        const j = newJob(d, { roomId: room.id, category: r.category, priority: "normal", source: "recurring", title: r.title, description: `${r.title} for ${r.scope.toLowerCase()} (${r.every}).`, reporterName: "Recurring schedule", unusable: false, photos: 0 });
        if (r.assigneeId) assign(d, j, r.assigneeId);
        const step = { monthly: 30, quarterly: 91, termly: 120, yearly: 365 }[r.every] * 86_400_000;
        r.lastDone = Date.now();
        r.nextDue = Math.max(r.nextDue, Date.now()) + step;
        code = j.code;
      });
      return ok(`Job ${code} created. Next one is scheduled.`);
    },

    /* ---------- Notices (VA-10) ---------- */
    sendNotice(input: { title: string; body: string; audience: NoticeAudience; channels: NoticeChannel[]; scheduledFor?: number }): Result {
      if (!input.title.trim()) return fail("Add a title.");
      if (input.body.trim().length < 5) return fail("Write the message.");
      if (!input.channels.length) return fail("Choose at least one channel.");
      const recipients = audienceStudentIds(get(), input.audience).length;
      if (!recipients) return fail("Nobody is in that audience yet.");
      update((d) => {
        const failed = input.channels.includes("sms") && !input.scheduledFor ? Math.round(recipients * 0.015) : 0;
        d.notices.unshift({
          id: `n-${Date.now()}`, at: Date.now(), title: input.title.trim(), body: input.body.trim(), audience: input.audience, channels: input.channels,
          recipients, delivered: input.scheduledFor ? 0 : recipients - failed, failed, sentBy: actorOf(d)?.name ?? "Staff", scheduledFor: input.scheduledFor,
        });
        log(d, input.scheduledFor ? "Scheduled notice" : "Sent notice", input.title.trim(), `${recipients} recipients`);
      });
      return ok(input.scheduledFor ? `Scheduled for ${recipients} students.` : `Sent to ${recipients} students.`);
    },

    /* ---------- Waitlist and leftover beds (VA-01, VA-02, TR-09) ---------- */
    joinWaitlist(input: { roomTypes: RoomType[]; mode: MatchMode; profile?: MatchProfile }): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const me = ix.studentById.get(s.studentSession ?? "");
      if (!me) return fail("Sign in first.");
      if (ix.groupByStudent.get(me.id)) return fail("Leave your group first. The waitlist is for students without a group.");
      if (!input.roomTypes.length) return fail("Choose at least one room type.");
      if (input.mode === "profile" && !input.profile) return fail("Answer the three matching questions.");
      if (s.waitlist.some((e) => e.studentId === me.id && e.status === "waiting")) return fail("You are already on the waitlist.");
      update((d) => {
        d.waitlist.push({ id: `wl-${Date.now()}`, studentId: me.id, roomTypes: input.roomTypes, mode: input.mode, profile: input.mode === "profile" ? input.profile : undefined, joinedAt: Date.now(), status: "waiting" });
      });
      return ok("You're on the waitlist. We'll send you an SMS when a bed is found.");
    },
    leaveWaitlist(): Result {
      update((d) => {
        const e = d.waitlist.find((x) => x.studentId === d.studentSession && x.status === "waiting");
        if (e) e.status = "withdrawn";
      });
      return ok("You've left the waitlist.");
    },
    runLeftovers(): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const plan = planLeftovers(s, ix);
      if (!plan.placements.length) return fail("No one on the waitlist can be placed right now.");
      update((d) => {
        const now = Date.now();
        for (const p of plan.placements) {
          const room = d.rooms.find((x) => x.id === p.roomId)!;
          const g = d.groups.find((x) => x.roomId === p.roomId);
          if (g) g.members.push({ studentId: p.studentId, state: "accepted", joinedAt: now });
          else
            d.groups.push({
              id: `g${now}-${p.studentId}`, code: `GRP-${String(d.groups.length + 1).padStart(3, "0")}`, shareCode: randomCode(), type: room.type,
              leaderId: p.studentId, members: [{ studentId: p.studentId, state: "accepted", joinedAt: now }], roomId: p.roomId, confirmedAt: now, createdAt: now,
            });
          const e = d.waitlist.find((x) => x.id === p.entryId)!;
          e.status = "allocated";
          e.roomId = p.roomId;
          e.allocatedAt = now;
        }
        log(d, "Ran leftover allocation", `${plan.placements.length} students placed from the waitlist`, plan.unplaced.length ? `${plan.unplaced.length} could not be placed` : undefined);
      });
      return ok(`${plan.placements.length} students placed. Each gets an SMS to pay for their bed.`);
    },

    /* ---------- Swaps (VA-03) ---------- */
    requestSwap(toId: string, reason: string): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const me = ix.studentById.get(s.studentSession ?? "");
      const other = ix.studentById.get(toId.trim());
      const myRoom = me && ix.groupByStudent.get(me.id)?.roomId;
      const theirRoom = other && ix.groupByStudent.get(other.id)?.roomId;
      if (!me || !myRoom || !hasPaid(ix, me.id)) return fail("You can ask for a swap once your bed is secured.");
      if (!other || other.id === me.id) return fail("We couldn't find that student ID.");
      if (!theirRoom || !hasPaid(ix, other.id)) return fail(`${other.name} doesn't have a secured bed yet.`);
      if (other.gender !== me.gender) return fail("You can only swap with a student in a room for your gender.");
      if (theirRoom === myRoom) return fail("You are already in the same room.");
      if (ix.roomById.get(theirRoom)!.type !== ix.roomById.get(myRoom)!.type) return fail("Swaps are only between rooms of the same type, so neither fee changes.");
      if (reason.trim().length < 10) return fail("Give a short reason for the hall office.");
      if (s.swaps.some((x) => isOpenSwap(x) && [x.fromId, x.toId].some((id) => id === me.id || id === other.id))) return fail("One of you already has a swap request open.");
      let code = "";
      update((d) => {
        const n = d.swaps.reduce((m, x) => Math.max(m, Number(x.code.slice(3))), 0) + 1;
        code = `SW-${String(n).padStart(3, "0")}`;
        d.swaps.unshift({ id: `sw-${Date.now()}`, code, fromId: me.id, toId: other.id, fromRoomId: myRoom, toRoomId: theirRoom, reason: reason.trim(), status: "awaiting_student", createdAt: Date.now() });
      });
      return ok(`Request ${code} sent to ${other.name}.`);
    },
    respondSwap(id: string, accept: boolean): Result {
      update((d) => {
        const x = d.swaps.find((y) => y.id === id);
        if (!x || x.status !== "awaiting_student") return;
        x.status = accept ? "awaiting_approval" : "declined";
        x.respondedAt = Date.now();
      });
      return ok(accept ? "Accepted. The hall office will review the swap." : "Swap declined.");
    },
    cancelSwap(id: string): Result {
      update((d) => {
        const x = d.swaps.find((y) => y.id === id);
        if (x && isOpenSwap(x)) x.status = "cancelled";
      });
      return ok("Swap request cancelled.");
    },
    decideSwap(id: string, approve: boolean, note: string): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const sw = s.swaps.find((x) => x.id === id);
      if (!sw || sw.status !== "awaiting_approval") return fail("This request is no longer waiting for approval.");
      if (!approve && !note.trim()) return fail("Tell the students why the swap was rejected.");
      if (approve && swapChecks(s, ix, sw).some((c) => !c.ok)) return fail("This swap no longer passes every check.");
      update((d) => {
        const x = d.swaps.find((y) => y.id === id)!;
        x.status = approve ? "approved" : "rejected";
        x.decidedAt = Date.now();
        x.decidedBy = actorOf(d)?.name ?? "Staff";
        x.decisionNote = note.trim() || undefined;
        if (approve) {
          const ga = d.groups.find((g) => g.roomId === x.fromRoomId)!;
          const gb = d.groups.find((g) => g.roomId === x.toRoomId)!;
          const ma = ga.members.find((m) => m.studentId === x.fromId)!;
          const mb = gb.members.find((m) => m.studentId === x.toId)!;
          ma.studentId = x.toId;
          mb.studentId = x.fromId;
          if (ga.leaderId === x.fromId) ga.leaderId = x.toId;
          if (gb.leaderId === x.toId) gb.leaderId = x.fromId;
        }
        const a = d.students.find((y) => y.id === x.fromId)?.name;
        const b = d.students.find((y) => y.id === x.toId)?.name;
        log(d, approve ? "Approved swap" : "Rejected swap", `${x.code}: ${a} (${x.fromRoomId}) ↔ ${b} (${x.toRoomId})`, note.trim() || undefined);
      });
      return ok(approve ? "Swap approved. Both students are notified and their rooms are updated." : "Swap rejected. Both students are notified.");
    },

    /* ---------- Renewal (VA-13) ---------- */
    requestRenewal(): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const id = s.studentSession ?? "";
      if (renewalState(s, Date.now()) !== "open") return fail("Renewal is not open right now.");
      const failed = renewalChecks(s, ix, id).find((c) => !c.ok);
      if (failed) return fail(`You can't renew yet: ${failed.label.toLowerCase()}.`);
      if (s.renewals.some((x) => x.studentId === id && (x.status === "pending" || x.status === "approved"))) return fail("You have already asked to renew.");
      update((d) => {
        d.renewals.unshift({ id: `rn-${Date.now()}`, studentId: id, roomId: ix.groupByStudent.get(id)!.roomId!, createdAt: Date.now(), status: "pending" });
      });
      return ok("Request sent. The hall office will confirm before the next pairing window.");
    },
    withdrawRenewal(): Result {
      update((d) => {
        const x = d.renewals.find((y) => y.studentId === d.studentSession && y.status === "pending");
        if (x) x.status = "withdrawn";
      });
      return ok("Renewal request withdrawn.");
    },
    decideRenewals(ids: string[], approve: boolean, note: string): Result {
      if (!ids.length) return fail("Select at least one request.");
      if (!approve && !note.trim()) return fail("Tell the students why.");
      update((d) => {
        const by = actorOf(d)?.name ?? "Staff";
        for (const id of ids) {
          const x = d.renewals.find((y) => y.id === id);
          if (!x || x.status !== "pending") continue;
          x.status = approve ? "approved" : "declined";
          x.decidedAt = Date.now();
          x.decidedBy = by;
          x.note = note.trim() || undefined;
        }
        log(d, approve ? "Approved renewals" : "Declined renewals", `${ids.length} request${ids.length > 1 ? "s" : ""} for ${d.settings.renewal.nextYear}`, note.trim() || undefined);
      });
      return ok(`${ids.length} request${ids.length > 1 ? "s" : ""} ${approve ? "approved" : "declined"}.`);
    },
    saveRenewalSettings(input: RenewalSettings): Result {
      if (input.closesAt <= input.opensAt) return fail("The closing date must be after the opening date.");
      update((d) => {
        d.settings.renewal = input;
        log(d, "Updated renewal settings", `${input.nextYear}: levels ${input.levels.length ? input.levels.join(", ") : "all"}`);
      });
      return ok("Renewal settings saved.");
    },

    /* ---------- Visitors (VA-11) ---------- */
    registerVisitor(input: { name: string; phone: string; purpose: string; expectedAt: number }): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const me = ix.studentById.get(s.studentSession ?? "");
      if (!me || !ix.groupByStudent.get(me.id)?.roomId) return fail("You need a room in the hall to register visitors.");
      if (input.name.trim().length < 3) return fail("Enter your visitor's full name.");
      if (!/^0\d{9}$/.test(input.phone.replace(/\s/g, ""))) return fail("Enter a 10-digit phone number, e.g. 0241234567.");
      if (input.expectedAt < Date.now() - 30 * 60_000) return fail("Choose a time from now on.");
      let code = "";
      update((d) => {
        code = `V-${String(Date.now()).slice(-4)}`;
        d.visitors.unshift({ id: `v-${Date.now()}`, code, hostId: me.id, name: input.name.trim(), phone: input.phone.replace(/\s/g, ""), purpose: input.purpose.trim() || "Visit", expectedAt: input.expectedAt, registeredAt: Date.now(), registeredBy: "student", status: "expected" });
      });
      return ok(`Registered. Give your visitor the pass code ${code}.`);
    },
    cancelVisitor(id: string): Result {
      update((d) => {
        const v = d.visitors.find((x) => x.id === id);
        if (v && v.status === "expected") v.status = "cancelled";
      });
      return ok("Visit cancelled.");
    },
    walkInVisitor(input: { hostId: string; name: string; phone: string; purpose: string; idChecked: boolean }): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const host = ix.studentById.get(input.hostId.trim());
      if (!host || !ix.groupByStudent.get(host.id)?.roomId) return fail("Enter the student ID of a resident.");
      if (input.name.trim().length < 3) return fail("Enter the visitor's full name.");
      if (!/^0\d{9}$/.test(input.phone.replace(/\s/g, ""))) return fail("Enter a 10-digit phone number.");
      if (!input.idChecked) return fail("Check the visitor's ID before signing them in.");
      update((d) => {
        const now = Date.now();
        const by = actorOf(d)?.name ?? "Porter";
        d.visitors.unshift({ id: `v-${now}`, code: `V-${String(now).slice(-4)}`, hostId: host.id, name: input.name.trim(), phone: input.phone.replace(/\s/g, ""), purpose: input.purpose.trim() || "Visit", expectedAt: now, registeredAt: now, registeredBy: by, status: "in", inAt: now, idChecked: true });
      });
      return ok(`${input.name.trim()} signed in to see ${host.name}.`);
    },
    signInVisitor(id: string, idChecked: boolean): Result {
      if (!idChecked) return fail("Check the visitor's ID before signing them in.");
      update((d) => {
        const v = d.visitors.find((x) => x.id === id);
        if (v && v.status === "expected") Object.assign(v, { status: "in", inAt: Date.now(), idChecked: true });
      });
      return ok("Signed in.");
    },
    signOutVisitor(id: string): Result {
      update((d) => {
        const v = d.visitors.find((x) => x.id === id);
        if (v && v.status === "in") Object.assign(v, { status: "out", outAt: Date.now() });
      });
      return ok("Signed out.");
    },

    /* ---------- Complaints (VA-12) ---------- */
    submitComplaint(input: { category: ComplaintCategory; subject: string; body: string; anonymous: boolean; location?: string }): Result {
      const s = get();
      const ix = buildIndexes(s, Date.now());
      const me = ix.studentById.get(s.studentSession ?? "");
      if (!me) return fail("Sign in first.");
      if (input.subject.trim().length < 5) return fail("Add a short subject.");
      if (input.body.trim().length < 15) return fail("Describe what happened so the hall office can act on it.");
      let code = "";
      update((d) => {
        const now = Date.now();
        const n = d.complaints.reduce((m, x) => Math.max(m, Number(x.code.slice(3))), 0) + 1;
        code = `CP-${String(n).padStart(4, "0")}`;
        d.complaints.unshift({
          id: `cp-${now}`, code, studentId: me.id, anonymous: input.anonymous, category: input.category, subject: input.subject.trim(),
          // No block on anonymous reports: in a small block it could identify the student.
          blockId: input.anonymous ? undefined : ix.groupByStudent.get(me.id)?.roomId?.[0], location: input.location?.trim().slice(0, 120) || undefined, status: "received", createdAt: now, updatedAt: now,
          messages: [{ at: now, from: "student", text: input.body.trim() }],
        });
      });
      return ok(`Sent. Your reference is ${code}.`);
    },
    staffReplyComplaint(id: string, text: string): Result {
      if (text.trim().length < 2) return fail("Write a reply.");
      update((d) => {
        const c = d.complaints.find((x) => x.id === id);
        if (!c) return;
        c.messages.push({ at: Date.now(), from: "staff", author: actorOf(d)?.name ?? "Hall office", text: text.trim() });
        c.updatedAt = Date.now();
        if (c.status === "received") c.status = "reviewing";
      });
      return ok("Reply sent to the student.");
    },
    studentReplyComplaint(id: string, text: string): Result {
      if (text.trim().length < 2) return fail("Write a reply.");
      update((d) => {
        const c = d.complaints.find((x) => x.id === id && x.studentId === d.studentSession);
        if (!c) return;
        c.messages.push({ at: Date.now(), from: "student", text: text.trim() });
        c.updatedAt = Date.now();
        if (c.status === "resolved") c.status = "reviewing";
      });
      return ok("Reply sent.");
    },
    assignComplaint(id: string, staffId: string): Result {
      update((d) => {
        const c = d.complaints.find((x) => x.id === id);
        if (!c) return;
        c.assigneeId = staffId || undefined;
        if (staffId && c.status === "received") c.status = "reviewing";
        c.updatedAt = Date.now();
        log(d, "Assigned complaint", `${c.code} · ${d.staff.find((x) => x.id === staffId)?.name ?? "nobody"}`);
      });
      return ok("Assigned.");
    },
    setComplaintStatus(id: string, status: ComplaintStatus, note: string): Result {
      if (status === "resolved" && note.trim().length < 5) return fail("Tell the student what was done.");
      update((d) => {
        const c = d.complaints.find((x) => x.id === id);
        if (!c) return;
        c.status = status;
        c.updatedAt = Date.now();
        c.resolvedAt = status === "resolved" ? Date.now() : undefined;
        if (note.trim()) c.messages.push({ at: Date.now(), from: "staff", author: actorOf(d)?.name ?? "Hall office", text: note.trim() });
        log(d, status === "resolved" ? "Resolved complaint" : "Reopened complaint", c.code);
      });
      return ok(status === "resolved" ? "Marked resolved. The student is notified." : "Complaint reopened.");
    },
  };
}

export type Actions = ReturnType<typeof makeActions>;
export type { Group };
