"use client";

import { useMemo } from "react";
import { AlertTriangle, ArrowLeftRight, Clock, Hourglass, MessageSquareWarning, Wrench, XCircle, type LucideIcon } from "lucide-react";
import { can } from "@/lib/roles";
import type { Module } from "@/lib/types";
import { useStore } from "@/lib/store";
import { acceptedMembers, hasPaid, isOpenJob, roomStatus, windowState } from "@/lib/derive";
import { fmtDuration } from "@/lib/format";

export interface Alert {
  id: string;
  tone: "warning" | "danger";
  icon: LucideIcon;
  text: string;
  href: string;
}

/** ED-06 alerts, computed from live state. */
export function useAlerts(): Alert[] {
  const { state, ix, now, staff } = useStore();
  return useMemo(() => {
    const out: Alert[] = [];
    const unpaid = state.groups
      .filter((g) => g.roomId)
      .flatMap((g) => acceptedMembers(g))
      .filter((m) => !hasPaid(ix, m.studentId)).length;
    const toDeadline = state.settings.paymentDeadline - now;
    if (unpaid > 0 && toDeadline < 48 * 3_600_000 && toDeadline > 0) {
      out.push({ id: "deadline", tone: "danger", icon: Clock, text: `Payment deadline in ${fmtDuration(toDeadline)} with ${unpaid} unpaid beds`, href: "/admin/allocations?view=unpaid" });
    }
    const toClose = state.window.closesAt - now;
    if (windowState(state, now) === "open" && toClose < 24 * 3_600_000) {
      out.push({ id: "window", tone: "warning", icon: Hourglass, text: `Pairing window closes in ${fmtDuration(toClose)}`, href: "/admin/window" });
    }
    const failed = state.payments.filter((p) => p.status === "failed" && now - p.createdAt < 3 * 86_400_000).length;
    if (failed) out.push({ id: "failed", tone: "danger", icon: XCircle, text: `${failed} failed payments in the last 3 days`, href: "/admin/payments?status=failed" });
    const maint = state.rooms.filter((r) => roomStatus(ix, r) === "maintenance").length;
    if (maint) out.push({ id: "maint", tone: "warning", icon: Wrench, text: `${maint} rooms under maintenance`, href: "/admin/rooms?status=maintenance" });
    const stale = state.jobs.filter((j) => isOpenJob(j) && now - j.createdAt > 7 * 86_400_000).length;
    if (stale) out.push({ id: "stale", tone: "warning", icon: Wrench, text: `${stale} maintenance request${stale > 1 ? "s" : ""} open longer than 7 days`, href: "/admin/maintenance?status=overdue" });
    const over = state.groups.filter((g) => g.roomId && acceptedMembers(g).length > g.type).length;
    if (over) out.push({ id: "over", tone: "danger", icon: AlertTriangle, text: `${over} rooms over capacity`, href: "/admin/allocations" });
    const swaps = state.swaps.filter((x) => x.status === "awaiting_approval").length;
    if (swaps) out.push({ id: "swaps", tone: "warning", icon: ArrowLeftRight, text: `${swaps} room swap${swaps > 1 ? "s" : ""} waiting for approval`, href: "/admin/swaps" });
    const fresh = state.complaints.filter((c) => c.status === "received").length;
    if (fresh) out.push({ id: "complaints", tone: "warning", icon: MessageSquareWarning, text: `${fresh} new complaint${fresh > 1 ? "s" : ""} not yet picked up`, href: "/admin/complaints" });
    // Only show alerts for pages this staff member can open.
    const MODULE_OF: Record<string, Module> = { deadline: "allocations", window: "window", failed: "payments", maint: "rooms", stale: "maintenance", over: "allocations", swaps: "swaps", complaints: "complaints" };
    return out.filter((a) => !staff || can(staff.permissions, MODULE_OF[a.id] ?? "dashboard"));
  }, [state, ix, now, staff]);
}
