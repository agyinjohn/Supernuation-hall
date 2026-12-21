import { Ban, CheckCircle2, CircleDot, Clock, Hourglass, LogIn, LogOut, Undo2, UserCheck, XCircle, type LucideIcon } from "lucide-react";
import { Badge, type Tone } from "@/components/ui/status";
import type { ComplaintCategory, ComplaintStatus, RenewalRequest, SwapStatus, Visitor, WaitlistEntry } from "@/lib/types";

/** Status words for the Release 3 features: waitlist, swaps, renewal, visitors, complaints. */

type Meta = { label: string; tone: Tone; icon: LucideIcon };

export const SWAP_STATUS: Record<SwapStatus, Meta> = {
  awaiting_student: { label: "Waiting for student", tone: "info", icon: Hourglass },
  awaiting_approval: { label: "Waiting for approval", tone: "warning", icon: Clock },
  approved: { label: "Approved", tone: "success", icon: CheckCircle2 },
  declined: { label: "Declined by student", tone: "muted", icon: XCircle },
  rejected: { label: "Rejected", tone: "danger", icon: XCircle },
  cancelled: { label: "Cancelled", tone: "muted", icon: Ban },
};

export const RENEWAL_STATUS: Record<RenewalRequest["status"], Meta> = {
  pending: { label: "Pending", tone: "warning", icon: Clock },
  approved: { label: "Approved", tone: "success", icon: CheckCircle2 },
  declined: { label: "Declined", tone: "danger", icon: XCircle },
  withdrawn: { label: "Withdrawn", tone: "muted", icon: Undo2 },
};

export const VISITOR_STATUS: Record<Visitor["status"], Meta> = {
  expected: { label: "Expected", tone: "info", icon: Clock },
  in: { label: "In the hall", tone: "success", icon: LogIn },
  out: { label: "Signed out", tone: "muted", icon: LogOut },
  cancelled: { label: "Cancelled", tone: "muted", icon: Ban },
};

export const WAITLIST_STATUS: Record<WaitlistEntry["status"], Meta> = {
  waiting: { label: "Waiting", tone: "warning", icon: Hourglass },
  allocated: { label: "Bed found", tone: "success", icon: CheckCircle2 },
  withdrawn: { label: "Left the list", tone: "muted", icon: Undo2 },
};

export const COMPLAINT_STATUS: Record<ComplaintStatus, Meta> = {
  received: { label: "Received", tone: "info", icon: CircleDot },
  reviewing: { label: "Being looked at", tone: "warning", icon: UserCheck },
  resolved: { label: "Resolved", tone: "success", icon: CheckCircle2 },
};

export const COMPLAINT_CATEGORY: Record<ComplaintCategory, { label: string; hint: string }> = {
  noise: { label: "Noise", hint: "Music, parties, late noise" },
  roommate: { label: "Roommate", hint: "Problems sharing a room" },
  facilities: { label: "Facilities", hint: "Water, Wi-Fi, bins, common areas" },
  security: { label: "Security", hint: "Gates, lighting, strangers" },
  staff: { label: "Staff", hint: "How you were treated" },
  other: { label: "Something else", hint: "Ideas and other concerns" },
};

/** Quick answers for "Where did it happen?" on the complaint form. */
export const COMPLAINT_PLACES = ["My room", "Corridor", "Bathrooms", "Common room", "Stairs", "Gate or entrance", "Outside the building"];

/** How staff see where a complaint happened. Anonymous reports never fall back to the student's block. */
export function complaintWhere(c: { anonymous: boolean; blockId?: string; location?: string }) {
  const block = !c.anonymous && c.blockId ? `Block ${c.blockId}` : "";
  if (c.location) return block && !/block/i.test(c.location) ? `${c.location} · ${block}` : c.location;
  return block || "";
}

export function StatusBadge({ meta }: { meta: Meta }) {
  return <Badge tone={meta.tone} icon={meta.icon}>{meta.label}</Badge>;
}

