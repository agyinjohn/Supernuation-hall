"use client";

import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { cx } from "@/components/ui/primitives";

/** One tappable row in a list card: icon, title, status tag and a short line. */
export function ActionRow({ href, icon: Icon, title, body, tag, tone, disabled }: { href: string; icon: LucideIcon; title: string; body: string; tag?: string; tone: "success" | "warning" | "muted"; disabled?: boolean }) {
  const tagCls = { success: "bg-success-soft text-success", warning: "bg-warning-soft text-warning", muted: "bg-neutral-soft text-text-secondary" }[tone];
  const inner = (
    <>
      <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl", disabled ? "bg-background text-text-muted" : "bg-primary-soft text-primary")}><Icon className="size-5" aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-medium">{title}{tag && <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-medium", tagCls)}>{tag}</span>}</span>
        <span className="block text-xs text-text-secondary">{body}</span>
      </span>
      {!disabled && <ChevronRight className="size-5 text-text-muted" aria-hidden />}
    </>
  );
  return disabled ? <div className="flex items-center gap-3 p-4">{inner}</div> : <Link href={href} className="flex items-center gap-3 p-4 transition-colors hover:bg-background/60">{inner}</Link>;
}
