import {
  AlertTriangle,
  Ban,
  BedDouble,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  Clock,
  Hourglass,
  Loader2,
  LogIn,
  LogOut,
  Lock,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  Users,
  Wrench,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { PaymentStatus, RoomStatus, StudentStatus } from "@/lib/types";
import { cx } from "./primitives";

export type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "muted";

const toneCls: Record<Tone, string> = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  neutral: "bg-neutral-soft text-neutral",
  muted: "bg-neutral-soft text-text-muted",
};

/** Status badge: always text plus icon, never colour alone (guide §10). */
export function Badge({ tone, icon: Icon, children, className }: { tone: Tone; icon?: LucideIcon; children: React.ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full py-0.5 pl-1.5 pr-2 text-xs font-medium ring-1 ring-inset ring-current/15", toneCls[tone], className)}>
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden />}
      {children}
    </span>
  );
}

/* One vocabulary for every screen (guide §11). */

export const ROOM_STATUS: Record<RoomStatus, { label: string; tone: Tone; icon: LucideIcon; description: string }> = {
  available: { label: "Available", tone: "success", icon: CheckCircle2, description: "Free to select during the window" },
  held: { label: "Temporarily held", tone: "warning", icon: Hourglass, description: "A group is confirming this room" },
  awaiting_payment: { label: "Awaiting payment", tone: "warning", icon: Clock, description: "Group confirmed; not every bed is paid" },
  secured: { label: "Secured", tone: "info", icon: ShieldCheck, description: "Every bed is paid" },
  occupied: { label: "Occupied", tone: "neutral", icon: BedDouble, description: "Residents checked in" },
  reserved: { label: "Reserved", tone: "muted", icon: Lock, description: "Kept for a special case; not in open pairing" },
  maintenance: { label: "Under maintenance", tone: "danger", icon: Wrench, description: "Cannot be allocated" },
};

export const STUDENT_STATUS: Record<StudentStatus, { label: string; tone: Tone; icon: LucideIcon }> = {
  unregistered: { label: "Not registered", tone: "muted", icon: CircleDashed },
  registered: { label: "Registered", tone: "neutral", icon: UserCheck },
  grouped: { label: "In a group", tone: "neutral", icon: Users },
  awaiting_payment: { label: "Awaiting payment — not secured", tone: "warning", icon: Clock },
  payment_processing: { label: "Payment processing", tone: "warning", icon: Loader2 },
  secured: { label: "Paid and secured", tone: "success", icon: ShieldCheck },
  checked_in: { label: "Checked in", tone: "success", icon: LogIn },
  checked_out: { label: "Checked out", tone: "neutral", icon: LogOut },
};

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone; icon: LucideIcon }> = {
  success: { label: "Paid", tone: "success", icon: CheckCircle2 },
  pending: { label: "Processing", tone: "warning", icon: Loader2 },
  failed: { label: "Failed", tone: "danger", icon: XCircle },
  reversed: { label: "Reversed", tone: "danger", icon: RotateCcw },
  refunded: { label: "Refunded", tone: "neutral", icon: RotateCcw },
};

export function RoomStatusBadge({ status, className }: { status: RoomStatus; className?: string }) {
  const s = ROOM_STATUS[status];
  return <Badge tone={s.tone} icon={s.icon} className={className}>{s.label}</Badge>;
}

export function StudentStatusBadge({ status, short }: { status: StudentStatus; short?: boolean }) {
  const s = STUDENT_STATUS[status];
  const label = short && status === "awaiting_payment" ? "Not secured" : s.label;
  return <Badge tone={s.tone} icon={s.icon}>{label}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const s = PAYMENT_STATUS[status];
  return <Badge tone={s.tone} icon={s.icon}>{s.label}</Badge>;
}

export function PaidProgress({ paid, total }: { paid: number; total: number }) {
  const tone: Tone = paid === total ? "success" : paid === 0 ? "danger" : "warning";
  const Icon = paid === total ? CheckCircle2 : paid === 0 ? Ban : CircleDot;
  return (
    <Badge tone={tone} icon={Icon}>
      {paid} of {total} paid
    </Badge>
  );
}

export function AlertIcon() {
  return <AlertTriangle className="size-4" aria-hidden />;
}
