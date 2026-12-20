"use client";

import { useState } from "react";
import { CheckCircle2, FileSpreadsheet, XCircle } from "lucide-react";
import { Dialog, useRun } from "@/components/ui/overlays";
import { Button, Textarea, cx } from "@/components/ui/primitives";
import { useStore } from "@/lib/store";
import type { GenderRule, Room, RoomType } from "@/lib/types";

const TEMPLATE = `block,floor,room,type,gender
A,1,A111,4,male
A,1,A112,2,male
C,2,C211,3,female`;

type Row = { line: number; raw: string; room?: Omit<Room, "id" | "manualStatus">; error?: string };

/** Bulk import: upload → preview → validate → confirm (guide §10). */
export function RoomImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, actions } = useStore();
  const run = useRun();
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);

  const parse = (src: string) => {
    const existing = new Set(state.rooms.map((r) => r.number));
    const seen = new Set<string>();
    const lines = src.trim().split(/\r?\n/).filter(Boolean);
    const body = /^block/i.test(lines[0] ?? "") ? lines.slice(1) : lines;
    const out: Row[] = body.map((raw, i) => {
      const [b, f, n, t, g] = raw.split(",").map((x) => x.trim());
      const line = i + 2;
      const block = state.blocks.find((x) => x.code === b?.toUpperCase());
      const number = (n ?? "").toUpperCase();
      const floor = Number(f);
      const type = Number(t) as RoomType;
      const gender = (g?.toLowerCase() || block?.gender) as GenderRule;
      if (!block) return { line, raw, error: `Unknown block "${b ?? ""}". Add the block first.` };
      if (!Number.isInteger(floor) || floor < 1 || floor > block.floors) return { line, raw, error: `Floor must be 1–${block.floors} for block ${block.code}.` };
      if (!number) return { line, raw, error: "Room number is missing." };
      if (existing.has(number)) return { line, raw, error: `Room ${number} already exists.` };
      if (seen.has(number)) return { line, raw, error: `Room ${number} appears twice in this file.` };
      if (![1, 2, 3, 4].includes(type)) return { line, raw, error: "Type must be 1, 2, 3 or 4." };
      if (!["male", "female", "mixed"].includes(gender)) return { line, raw, error: "Gender must be male, female or mixed." };
      seen.add(number);
      return { line, raw, room: { blockId: block.id, floor, number, type, gender } };
    });
    setRows(out);
  };

  const valid = rows?.filter((r) => r.room) ?? [];
  const errors = rows?.filter((r) => r.error) ?? [];

  const close = () => {
    setRows(null);
    setText("");
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      size="lg"
      title="Import rooms from a spreadsheet"
      description="Save your sheet as CSV with the columns block, floor, room, type, gender."
      footer={
        rows ? (
          <>
            <Button variant="ghost" onClick={() => setRows(null)}>Back</Button>
            <Button
              disabled={valid.length === 0}
              onClick={() => run(actions.addRooms(valid.map((r) => r.room!))) && close()}
            >
              Import {valid.length} rooms{errors.length ? `, skip ${errors.length}` : ""}
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={close}>Cancel</Button>
            <Button disabled={!text.trim()} onClick={() => parse(text)}>Preview</Button>
          </>
        )
      }
    >
      {!rows ? (
        <div className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-border-strong px-4 py-6 text-center hover:bg-background">
            <FileSpreadsheet className="size-7 text-text-muted" aria-hidden />
            <span className="text-sm font-medium">Choose a CSV file</span>
            <span className="text-xs text-text-secondary">or paste the rows below</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setText(await f.text());
              }}
            />
          </label>
          <Textarea aria-label="CSV rows" value={text} onChange={(e) => setText(e.target.value)} placeholder={TEMPLATE} className="min-h-36 font-mono text-xs" />
          <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => setText(TEMPLATE)}>
            Use the example rows
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm">
            <span className="font-medium text-success">{valid.length} ready</span>
            {errors.length > 0 && <span className="font-medium text-danger"> · {errors.length} with errors</span>}
          </p>
          <ul className="divide-y divide-border rounded-xl border border-border text-sm">
            {rows.map((r) => (
              <li key={r.line} className={cx("flex items-start gap-2 px-3 py-2", r.error && "bg-danger-soft/50")}>
                {r.error ? <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-label="Error" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-label="Ready" />}
                <span className="w-12 shrink-0 text-xs text-text-muted">Row {r.line}</span>
                <span className="flex-1">
                  {r.room ? `${r.room.number} · Block ${r.room.blockId} · Floor ${r.room.floor} · ${r.room.type} in 1 · ${r.room.gender}` : <code className="text-xs">{r.raw}</code>}
                  {r.error && <span className="block text-xs text-danger">{r.error}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Dialog>
  );
}
