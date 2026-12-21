"use client";

import { createContext, forwardRef, useContext, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, useId } from "react";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";

export function cx(...xs: (string | false | null | undefined)[]) {
  return xs.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variantCls: Record<Variant, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover disabled:bg-primary/50",
  secondary: "bg-surface text-text border border-border-strong hover:bg-neutral-soft disabled:text-text-muted",
  ghost: "text-text-secondary hover:bg-neutral-soft hover:text-text disabled:text-text-muted",
  danger: "bg-danger text-white hover:bg-danger/90 disabled:bg-danger/50",
};
const sizeCls: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-5 text-base gap-2",
};

/** Button looks for links (next/link) that act as buttons. */
export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cx("inline-flex shrink-0 items-center justify-center rounded-lg font-medium transition-colors", variantCls[variant], sizeCls[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, icon, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-lg font-medium transition-colors disabled:cursor-not-allowed",
        variantCls[variant],
        sizeCls[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("rounded-xl border border-border bg-surface shadow-[0_1px_2px_rgba(16,32,24,0.04)]", className)} {...rest}>
      {children}
    </div>
  );
}

export function CardHeader({ title, description, actions, className }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cx("flex flex-wrap items-start justify-between gap-3 px-5 pt-5", className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold leading-tight text-text">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-text-secondary">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

/** The top bar's title slot. The admin shell provides it; PageHeader fills it. */
export const PageTitleSlot = createContext<HTMLElement | null>(null);

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  const slot = useContext(PageTitleSlot);
  const heading = (
    <div className="min-w-0">
      <h1 className="truncate text-[17px] font-semibold leading-snug tracking-tight text-text">{title}</h1>
      {description && <p className="line-clamp-2 text-[13px] leading-snug text-text-secondary">{description}</p>}
    </div>
  );
  return (
    <>
      {slot ? createPortal(heading, slot) : <div className="mb-6">{heading}</div>}
      {actions && <div className="mb-6 flex flex-wrap items-center justify-end gap-2">{actions}</div>}
    </>
  );
}

/* ---------- Form fields ---------- */

export function Field({ label, hint, error, children, id, className }: { label: string; hint?: ReactNode; error?: string | null; children: (id: string) => ReactNode; id?: string; className?: string }) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={fid} className="text-xs font-medium text-text">
        {label}
      </label>
      {children(fid)}
      {error ? (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-text-secondary">{hint}</p>
      ) : null}
    </div>
  );
}

const inputCls =
  "h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-text shadow-[0_1px_1px_rgba(16,32,24,0.03)] transition-colors placeholder:text-text-muted hover:border-text-muted focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/12 disabled:cursor-not-allowed disabled:bg-neutral-soft disabled:text-text-secondary";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cx(inputCls, className)} {...rest} />;
});

/** Styled native select. `className` sizes the wrapper; default is full width. */
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={cx("relative inline-flex", className ?? "w-full")}>
      <select className={cx(inputCls, "cursor-pointer appearance-none pr-9")} {...rest}>
        {children}
      </select>
      <svg className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="m6 9 6 6 6-6" />
      </svg>
    </span>
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(inputCls, "h-auto min-h-20 py-2", className)} {...rest} />;
}

export function Checkbox({ label, checked, onChange, disabled }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={cx("inline-flex items-center gap-2 text-sm", disabled ? "text-text-muted" : "cursor-pointer text-text")}>
      <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

/* ---------- Tabs (segmented) ---------- */

export function Segmented<T extends string>({ value, onChange, options, label, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string; className?: string }) {
  return (
    <div role="tablist" aria-label={label} className={cx("inline-flex max-w-full overflow-x-auto rounded-lg border border-border bg-neutral-soft p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
            value === o.value ? "bg-surface text-text shadow-[0_1px_2px_rgba(16,32,24,0.08)]" : "text-text-secondary hover:text-text",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function UnderlineTabs<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-border">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors",
            value === o.value ? "border-primary text-primary" : "border-transparent text-text-secondary hover:text-text",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Empty / skeleton ---------- */

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {icon && <div className="mb-1 text-text-muted">{icon}</div>}
      <p className="font-medium text-text">{title}</p>
      {body && <p className="max-w-sm text-sm text-text-secondary">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-lg bg-border/60", className)} />;
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-border bg-neutral-soft px-1.5 py-0.5 text-[10px] font-medium text-text-secondary">{children}</kbd>;
}

export function SearchInput({ value, onChange, placeholder, label, className }: { value: string; onChange: (v: string) => void; placeholder: string; label: string; className?: string }) {
  return (
    <div className={cx("relative", className ?? "w-full sm:w-64")}>
      <svg className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-lg border border-border-strong bg-surface pl-9 pr-3 text-sm shadow-[0_1px_1px_rgba(16,32,24,0.03)] transition-colors placeholder:text-text-muted hover:border-text-muted focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/12"
      />
    </div>
  );
}
