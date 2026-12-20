"use client";

import { useState } from "react";
import { Table2, BarChart3 } from "lucide-react";
import { cx } from "@/components/ui/primitives";

export interface Datum {
  label: string;
  value: number;
  /** Shown in tooltip and table instead of the raw value. */
  display?: string;
  sub?: string;
}

/** Toggle between a chart and its table view (dataviz accessibility rule). */
export function ChartFrame({ title, data, valueHeader, children }: { title: string; data: Datum[]; valueHeader: string; children: React.ReactNode }) {
  const [table, setTable] = useState(false);
  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          onClick={() => setTable(!table)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-text-secondary hover:bg-neutral-soft hover:text-text"
          aria-pressed={table}
        >
          {table ? <BarChart3 className="size-3.5" aria-hidden /> : <Table2 className="size-3.5" aria-hidden />}
          {table ? "Chart" : "Table"}
        </button>
      </div>
      {table ? (
        <table className="w-full text-sm">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="text-left text-xs text-text-secondary">
              <th className="py-1.5 font-medium">Label</th>
              <th className="py-1.5 text-right font-medium">{valueHeader}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-t border-border">
                <td className="py-1.5">{d.label}</td>
                <td className="py-1.5 text-right tabular">{d.display ?? d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        children
      )}
    </div>
  );
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/** Single-series column chart, one bar per period. Hover shows the value. */
export function ColumnChart({ data, title, height = 180, formatTick = (v: number) => compact.format(v) }: { data: Datum[]; title: string; height?: number; formatTick?: (v: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const ticks = [0, max / 2, max];
  return (
    <ChartFrame title={title} data={data} valueHeader="Amount">
      <div className="relative" style={{ height }} role="img" aria-label={title}>
        <div className="absolute inset-y-0 left-0 w-10">
          {ticks.map((t) => (
            <span key={t} className="absolute right-2 -translate-y-1/2 text-[11px] text-text-muted tabular" style={{ bottom: `calc(${(t / max) * 100}% - 0px)`, transform: "translateY(50%)" }}>
              {formatTick(t)}
            </span>
          ))}
        </div>
        <div className="absolute inset-y-0 left-10 right-0">
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-grid" style={{ bottom: `${(t / max) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end justify-between gap-[2px]">
            {data.map((d, i) => (
              <div
                key={d.label}
                className="relative flex h-full flex-1 items-end justify-center"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                tabIndex={0}
                aria-label={`${d.label}: ${d.display ?? d.value}`}
              >
                <div
                  className={cx("w-full max-w-6 rounded-t transition-opacity", hover !== null && hover !== i && "opacity-50")}
                  style={{ height: `${(d.value / max) * 100}%`, background: "var(--chart)", minHeight: d.value > 0 ? 2 : 0 }}
                />
                {hover === i && (
                  <div className="pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-md border border-border bg-surface px-2 py-1 text-xs shadow-md">
                    <p className="text-text-secondary">{d.label}</p>
                    <p className="font-medium tabular text-text">{d.display ?? d.value}</p>
                    {d.sub && <p className="text-text-secondary">{d.sub}</p>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="ml-10 mt-1.5 flex justify-between text-[11px] text-text-muted">
        <span>{data[0]?.label}</span>
        <span>{data[Math.floor(data.length / 2)]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </ChartFrame>
  );
}

/** Horizontal bars with the value at the tip. For shares (0-100) pass max=100. */
export function BarList({ data, title, max, valueHeader = "Value" }: { data: Datum[]; title: string; max?: number; valueHeader?: string }) {
  const m = max ?? Math.max(...data.map((d) => d.value), 1);
  return (
    <ChartFrame title={title} data={data} valueHeader={valueHeader}>
      <ul className="space-y-3" aria-label={title}>
        {data.map((d) => (
          <li key={d.label} title={d.sub ? `${d.label}: ${d.display ?? d.value} · ${d.sub}` : undefined}>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
              <span className="text-text">{d.label}</span>
              <span className="font-medium tabular text-text">{d.display ?? d.value}</span>
            </div>
            <div className="h-2 rounded-full bg-grid">
              <div className="h-2 rounded-full" style={{ width: `${Math.min(100, (d.value / m) * 100)}%`, background: "var(--chart)" }} />
            </div>
            {d.sub && <p className="mt-0.5 text-[11px] text-text-secondary">{d.sub}</p>}
          </li>
        ))}
      </ul>
    </ChartFrame>
  );
}
