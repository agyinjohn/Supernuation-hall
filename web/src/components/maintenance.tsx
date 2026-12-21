import { AlertOctagon, ArrowDown, ArrowUp, CheckCircle2, CircleDot, Clock, Hammer, Package, Minus, UserCheck, type LucideIcon } from "lucide-react";
import { Badge, type Tone } from "@/components/ui/status";
import type { JobCategory, JobPriority, JobSource, JobStatus } from "@/lib/types";

export const JOB_STATUS: Record<JobStatus, { label: string; tone: Tone; icon: LucideIcon }> = {
  open: { label: "Open", tone: "info", icon: CircleDot },
  assigned: { label: "Assigned", tone: "info", icon: UserCheck },
  in_progress: { label: "In progress", tone: "warning", icon: Hammer },
  waiting_parts: { label: "Waiting for parts", tone: "warning", icon: Package },
  fixed: { label: "Fixed", tone: "success", icon: CheckCircle2 },
  closed: { label: "Closed", tone: "muted", icon: CheckCircle2 },
};

export const PRIORITY: Record<JobPriority, { label: string; tone: Tone; icon: LucideIcon; target: string }> = {
  urgent: { label: "Urgent", tone: "danger", icon: AlertOctagon, target: "4 hours" },
  high: { label: "High", tone: "warning", icon: ArrowUp, target: "1 day" },
  normal: { label: "Normal", tone: "neutral", icon: Minus, target: "3 days" },
  low: { label: "Low", tone: "muted", icon: ArrowDown, target: "7 days" },
};

export const CATEGORY_LABEL: Record<JobCategory, string> = {
  plumbing: "Plumbing",
  electrical: "Electrical",
  carpentry: "Carpentry",
  furniture: "Furniture",
  cleaning: "Cleaning",
};

export const SOURCE_LABEL: Record<JobSource, string> = {
  student: "Student report",
  inspection: "Staff inspection",
  checkout: "Check-out",
  recurring: "Recurring schedule",
};

export function JobStatusBadge({ status }: { status: JobStatus }) {
  const s = JOB_STATUS[status];
  return <Badge tone={s.tone} icon={s.icon}>{s.label}</Badge>;
}

export function PriorityBadge({ priority }: { priority: JobPriority }) {
  const p = PRIORITY[priority];
  return <Badge tone={p.tone} icon={p.icon}>{p.label}</Badge>;
}

export function OverdueBadge() {
  return <Badge tone="danger" icon={Clock}>Overdue</Badge>;
}
