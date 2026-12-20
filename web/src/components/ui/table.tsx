"use client";

import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Download, Inbox } from "lucide-react";
import { Button, EmptyState, cx } from "./primitives";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  /** Plain value for CSV export. Omit to leave the column out. */
  csv?: (row: T) => string | number;
}

/** Paginated table with an empty state; rows can open a drawer. */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  onRowClick,
  pageSize = 15,
  empty = "Nothing matches these filters.",
  label,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  pageSize?: number;
  empty?: string;
  label: string;
}) {
  const [rawPage, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  // Clamp when filters shrink the list.
  const page = Math.min(rawPage, pages - 1);
  const slice = rows.slice(page * pageSize, page * pageSize + pageSize);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm" aria-label={label}>
          <thead>
            <tr className="border-b border-border bg-background/60 text-left text-xs text-text-secondary">
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cx("whitespace-nowrap px-4 py-2.5 font-medium first:pl-5 last:pr-5", c.className)}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.map((r) => (
              <tr
                key={rowKey(r)}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                onKeyDown={onRowClick ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onRowClick(r)) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                className={cx("border-b border-border/70 transition-colors last:border-0", onRowClick && "cursor-pointer hover:bg-primary-soft/35 focus-visible:bg-primary-soft/35")}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cx("px-4 py-3 align-middle first:pl-5 last:pr-5", c.className)}>
                    {c.cell(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyState icon={<Inbox className="size-8" />} title={empty} />}
      </div>
      {rows.length > pageSize && (
        <div className="flex items-center justify-between border-t border-border px-5 py-2.5 text-xs text-text-secondary">
          <span>
            Showing {page * pageSize + 1}–{Math.min(rows.length, (page + 1) * pageSize)} of {rows.length}
          </span>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setPage(page - 1)} disabled={page === 0} aria-label="Previous page">
              <ChevronLeft className="size-4" />
            </Button>
            <span className="px-1 tabular">
              {page + 1} / {pages}
            </span>
            <Button variant="ghost" size="sm" onClick={() => setPage(page + 1)} disabled={page >= pages - 1} aria-label="Next page">
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Downloads the filtered rows as CSV (opens in Excel). PDF export comes with the API. */
export function ExportButton<T>({ rows, columns, filename }: { rows: T[]; columns: Column<T>[]; filename: string }) {
  const download = () => {
    const cols = columns.filter((c) => c.csv);
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [cols.map((c) => esc(typeof c.header === "string" ? c.header : c.key)).join(",")];
    for (const r of rows) lines.push(cols.map((c) => esc(c.csv!(r))).join(","));
    const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${filename}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <Button variant="secondary" size="md" onClick={download} icon={<Download className="size-4" aria-hidden />}>
      Export
    </Button>
  );
}

/** Filter toolbar row above a table. */
export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">{children}</div>;
}
