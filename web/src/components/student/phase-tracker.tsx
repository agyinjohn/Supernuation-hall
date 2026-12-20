import { Check } from "lucide-react";
import { cx } from "@/components/ui/primitives";
import type { StudentStatus } from "@/lib/types";

const STEPS = [
  { key: "group", label: "Form group" },
  { key: "room", label: "Choose room" },
  { key: "pay", label: "Pay" },
  { key: "secured", label: "Secured" },
];

function stepIndex(status: StudentStatus, full: boolean) {
  switch (status) {
    case "registered": return 0;
    case "grouped": return full ? 1 : 0;
    case "awaiting_payment":
    case "payment_processing": return 2;
    case "secured":
    case "checked_in": return 4;
    default: return 0;
  }
}

/** Shows where the student is: Phase 1 (group, room) then Phase 2 (pay). */
export function PhaseTracker({ status, full }: { status: StudentStatus; full: boolean }) {
  const current = stepIndex(status, full);
  return (
    <ol className="grid grid-cols-4 gap-1" aria-label="Allocation progress">
      {STEPS.map((s, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={s.key} className="flex flex-col items-center gap-1.5 text-center" aria-current={now ? "step" : undefined}>
            <div className="flex w-full items-center">
              <span className={cx("h-0.5 flex-1", i === 0 ? "opacity-0" : done || now ? "bg-primary" : "bg-border")} />
              <span
                className={cx(
                  "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold",
                  done ? "bg-primary text-white" : now ? "border-2 border-primary bg-surface text-primary" : "border border-border-strong bg-surface text-text-muted",
                )}
              >
                {done ? <Check className="size-4" aria-label="Done" /> : i + 1}
              </span>
              <span className={cx("h-0.5 flex-1", i === STEPS.length - 1 ? "opacity-0" : done ? "bg-primary" : "bg-border")} />
            </div>
            <span className={cx("text-[11px]", now ? "font-medium text-text" : "text-text-secondary")}>{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
