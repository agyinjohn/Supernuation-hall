"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { cx } from "@/components/ui/primitives";
import { CONDITION_LABEL } from "@/lib/inventory";
import type { Condition } from "@/lib/types";

const ORDER: Condition[] = ["good", "fair", "damaged", "missing"];
const ON: Record<Condition, string> = {
  good: "border-success/40 bg-success-soft text-success",
  fair: "border-warning/40 bg-warning-soft text-warning",
  damaged: "border-danger/40 bg-danger-soft text-danger",
  missing: "border-danger/40 bg-danger-soft text-danger",
};

/** Four-way condition choice for one inventory item. */
export function ConditionPicker({ item, value, onChange }: { item: string; value: Condition; onChange: (c: Condition) => void }) {
  return (
    <div role="radiogroup" aria-label={`${item} condition`} className="inline-flex gap-1">
      {ORDER.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          onClick={() => onChange(c)}
          className={cx(
            "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
            value === c ? ON[c] : "border-border bg-surface text-text-secondary hover:border-border-strong hover:text-text",
          )}
        >
          {CONDITION_LABEL[c]}
        </button>
      ))}
    </div>
  );
}

export function ConditionText({ value }: { value: Condition }) {
  const cls = { good: "text-success", fair: "text-warning", damaged: "text-danger", missing: "text-danger" }[value];
  return <span className={cx("text-xs font-medium", cls)}>{CONDITION_LABEL[value]}</span>;
}

/**
 * Photo evidence picker. Photos stay on this device in the demo; the API will
 * upload them. Reports the count to the parent.
 */
export function PhotoPicker({ onCount, label = "Add photos" }: { onCount: (n: number) => void; label?: string }) {
  const [urls, setUrls] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  const set = (next: string[]) => {
    setUrls(next);
    onCount(next.length);
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {urls.map((u, i) => (
        <span key={u} className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={u} alt={`Photo ${i + 1}`} className="size-16 rounded-lg border border-border object-cover" />
          <button
            type="button"
            aria-label={`Remove photo ${i + 1}`}
            onClick={() => set(urls.filter((x) => x !== u))}
            className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-text text-white shadow"
          >
            <X className="size-3" aria-hidden />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="flex h-16 items-center gap-2 rounded-lg border border-dashed border-border-strong px-4 text-sm text-text-secondary transition-colors hover:border-primary hover:text-primary"
      >
        <Camera className="size-4" aria-hidden /> {label}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []).slice(0, 6 - urls.length);
          set([...urls, ...files.map((f) => URL.createObjectURL(f))]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
