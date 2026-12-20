"use client";

import { useMemo } from "react";
import { cx } from "@/components/ui/primitives";
import { ROOM_STATUS } from "@/components/ui/status";
import { acceptedMembers, roomStatus } from "@/lib/derive";
import { useStore } from "@/lib/store";
import type { Room, RoomStatus } from "@/lib/types";

const cellCls: Record<RoomStatus, string> = {
  available: "bg-success-soft text-success border-success/25",
  held: "bg-warning-soft text-warning border-warning/40 border-dashed",
  awaiting_payment: "bg-warning-soft text-warning border-warning/30",
  secured: "bg-info-soft text-info border-info/25",
  occupied: "bg-neutral-soft text-neutral border-border-strong",
  reserved: "bg-surface text-text-muted border-border-strong border-dashed",
  maintenance: "bg-danger-soft text-danger border-danger/25",
};

export const MAP_ORDER: RoomStatus[] = ["available", "held", "awaiting_payment", "secured", "occupied", "reserved", "maintenance"];

export function RoomLegend({ counts }: { counts?: Partial<Record<RoomStatus, number>> }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-text-secondary">
      {MAP_ORDER.map((s) => {
        const Icon = ROOM_STATUS[s].icon;
        return (
          <li key={s} className="flex items-center gap-1.5">
            <span className={cx("grid size-4 place-items-center rounded border", cellCls[s])}>
              <Icon className="size-2.5" aria-hidden />
            </span>
            {ROOM_STATUS[s].label}
            {counts && <span className="tabular text-text-muted">{counts[s] ?? 0}</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** Block-by-block room map (ED-02). Each cell opens the room drawer. */
export function RoomMap({ rooms, onSelect, compact }: { rooms: Room[]; onSelect: (id: string) => void; compact?: boolean }) {
  const { state, ix } = useStore();
  const byBlock = useMemo(() => {
    const m = new Map<string, Map<number, Room[]>>();
    for (const r of rooms) {
      if (!m.has(r.blockId)) m.set(r.blockId, new Map());
      const floors = m.get(r.blockId)!;
      floors.set(r.floor, [...(floors.get(r.floor) ?? []), r]);
    }
    return m;
  }, [rooms]);

  return (
    <div className={cx("grid gap-4", compact ? "md:grid-cols-2" : "2xl:grid-cols-2")}>
      {state.blocks
        .filter((b) => byBlock.has(b.id))
        .map((b) => (
          <div key={b.id} className="rounded-xl border border-border p-3">
            <p className="mb-2 flex items-center justify-between text-xs font-medium text-text">
              {b.name}
              <span className="font-normal text-text-secondary">{b.gender === "mixed" ? "Mixed" : b.gender === "male" ? "Male" : "Female"}</span>
            </p>
            <div className="space-y-1.5">
              {[...byBlock.get(b.id)!.entries()]
                .sort((a, c) => c[0] - a[0])
                .map(([floor, list]) => (
                  <div key={floor} className="flex items-center gap-2">
                    <span className="w-6 shrink-0 text-[11px] text-text-muted">F{floor}</span>
                    <div className="grid flex-1 grid-cols-[repeat(auto-fill,minmax(54px,1fr))] gap-1">
                      {list.map((r) => {
                        const s = roomStatus(ix, r);
                        const g = ix.groupByRoom.get(r.id);
                        const filled = g ? acceptedMembers(g).length : 0;
                        const Icon = ROOM_STATUS[s].icon;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => onSelect(r.id)}
                            title={`${r.number} · ${r.type} in 1 · ${ROOM_STATUS[s].label}${g ? ` · ${filled}/${r.type} members` : ""}`}
                            aria-label={`Room ${r.number}, ${r.type} in 1, ${ROOM_STATUS[s].label}`}
                            className={cx("flex h-10 flex-col items-center justify-center rounded-md border text-[10px] font-medium leading-tight transition-transform hover:scale-105 focus-visible:scale-105", cellCls[s])}
                          >
                            <span className="flex items-center gap-1">
                              <Icon className="size-3" aria-hidden />
                              {r.number}
                            </span>
                            <span className="font-normal opacity-80">{r.type} in 1</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ))}
    </div>
  );
}
