import type { Action, Module, PermissionSet, StaffRole } from "./types";

export const ROLE_LABEL: Record<StaffRole, string> = {
  hall_master: "Hall Master",
  hall_officer: "Hall officer",
  finance_officer: "Finance officer",
  porter: "Porter",
  executive: "Executive viewer",
  maintenance_supervisor: "Maintenance supervisor",
  technician: "Technician",
};

export const MODULE_LABEL: Record<Module, string> = {
  dashboard: "Dashboard",
  blocks: "Blocks & floors",
  rooms: "Rooms & beds",
  students: "Students",
  groups: "Groups & pairing",
  window: "Pairing window",
  allocations: "Allocations",
  payments: "Payments",
  fees: "Fees & deadline",
  staff: "Staff & permissions",
  audit: "Audit log",
};

export const ALL_ACTIONS: Action[] = ["view", "create", "edit", "approve", "export", "override"];
export const ALL_MODULES = Object.keys(MODULE_LABEL) as Module[];

const all = (): PermissionSet =>
  Object.fromEntries(ALL_MODULES.map((m) => [m, [...ALL_ACTIONS]])) as PermissionSet;

/** Role templates (guide screen 12). The Hall Master can adjust each account. */
export const ROLE_TEMPLATES: Record<StaffRole, PermissionSet> = {
  hall_master: all(),
  hall_officer: {
    dashboard: ["view"],
    blocks: ["view"],
    rooms: ["view", "create", "edit"],
    students: ["view", "edit", "export"],
    groups: ["view", "approve"],
    window: ["view"],
    allocations: ["view", "approve", "export"],
    payments: ["view"],
  },
  finance_officer: {
    dashboard: ["view"],
    students: ["view"],
    allocations: ["view"],
    payments: ["view", "create", "approve", "export"],
    fees: ["view"],
  },
  porter: {
    rooms: ["view"],
    students: ["view"],
    allocations: ["view"],
  },
  executive: {
    dashboard: ["view", "export"],
    rooms: ["view"],
    allocations: ["view", "export"],
    payments: ["view", "export"],
  },
  maintenance_supervisor: {
    rooms: ["view", "edit"],
  },
  technician: {},
};

export function can(perms: PermissionSet, module: Module, action: Action = "view") {
  return perms[module]?.includes(action) ?? false;
}
