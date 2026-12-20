import { cx } from "@/components/ui/primitives";

export function initials(name: string) {
  const parts = name.split(" ").filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Round initials badge used for students in the portal. */
export function Avatar({ name, className, tone = "primary" }: { name: string; className?: string; tone?: "primary" | "muted" | "solid" }) {
  return (
    <span
      aria-hidden
      className={cx(
        "grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold",
        tone === "primary" && "bg-primary-soft text-primary",
        tone === "muted" && "border border-dashed border-border-strong bg-surface text-text-muted",
        tone === "solid" && "bg-primary text-white",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
