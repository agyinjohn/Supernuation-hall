import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cx } from "@/components/ui/primitives";

/** KPI card with a drill-down link (guide §10). */
export function Kpi({ label, value, context, icon: Icon, href, tone = "primary" }: { label: string; value: string; context?: string; icon: LucideIcon; href?: string; tone?: "primary" | "success" | "warning" | "info" | "neutral" }) {
  const iconCls = {
    primary: "bg-primary-soft text-primary",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    info: "bg-info-soft text-info",
    neutral: "bg-neutral-soft text-neutral",
  }[tone];
  const body = (
    <>
      <span className={cx("grid size-9 shrink-0 place-items-center rounded-lg", iconCls)}>
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-xs text-text-secondary">{label}</span>
        <span className="mt-0.5 block text-2xl font-semibold tabular text-text">{value}</span>
        {context && <span className="mt-0.5 block text-xs text-text-secondary">{context}</span>}
      </span>
    </>
  );
  const cls = "flex items-start gap-3 rounded-xl border border-border bg-surface p-4";
  return href ? (
    <Link href={href} className={cx(cls, "transition-colors hover:border-primary/40")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
