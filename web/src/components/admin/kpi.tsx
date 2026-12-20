import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { cx } from "@/components/ui/primitives";

type Tone = "primary" | "success" | "warning" | "info" | "neutral";

const iconCls: Record<Tone, string> = {
  primary: "bg-primary-soft text-primary",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  info: "bg-info-soft text-info",
  neutral: "bg-neutral-soft text-neutral",
};

/**
 * Headline figure tile. Label on top, value large, one line of context.
 * With `href`, the whole tile drills down to the list behind the number.
 */
export function Kpi({
  label,
  value,
  context,
  icon: Icon,
  href,
  tone = "primary",
  meter,
}: {
  label: string;
  value: string;
  context?: string;
  icon: LucideIcon;
  href?: string;
  tone?: Tone;
  /** 0 to 1: draws a thin progress bar under the value. */
  meter?: number;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] text-text-secondary">{label}</span>
        <span className={cx("grid size-8 shrink-0 place-items-center rounded-lg", iconCls[tone])}>
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className="mt-2 whitespace-nowrap text-[26px] font-semibold leading-none tracking-tight tabular text-text">{value}</p>
      {meter !== undefined && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-grid" aria-hidden>
          <div className="h-full rounded-full bg-chart" style={{ width: `${Math.min(100, Math.max(0, meter * 100))}%` }} />
        </div>
      )}
      {context && (
        <p className="mt-2 flex items-center gap-1 text-xs text-text-secondary">
          <span className="truncate">{context}</span>
          {href && <ArrowUpRight className="ml-auto size-3.5 shrink-0 text-text-muted opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />}
        </p>
      )}
    </>
  );
  const cls = "group block min-w-0 rounded-xl border border-border bg-surface p-4 shadow-[0_1px_2px_rgba(16,32,24,0.04)]";
  return href ? (
    <Link href={href} className={cx(cls, "transition-colors hover:border-primary/35")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
