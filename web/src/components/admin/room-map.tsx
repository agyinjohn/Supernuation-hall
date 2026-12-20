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
export function RoomMap({ rooms, onSelect, compact, bare }: { rooms: Room[]; onSelect: (id: string) => void; compact?: boolean; bare?: boolean }) {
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
          <div key={b.id} className={bare ? "" : "rounded-xl border border-border p-3"}>
            <p className={cx("mb-2 flex items-center justify-between text-xs font-medium text-text", bare && "hidden")}>
              {b.name}
              <span className="font-normal text-text-secondary">{b.gender === "mixed" ? "Mixed" : b.gender === "male" ? "Male" : "Female"}</span>
            </p>
            <div className={bare ? "space-y-2" : "space-y-1.5"}>
              {[...byBlock.get(b.id)!.entries()]
                .sort((a, c) => c[0] - a[0])
                .map(([floor, list]) => (
                  <div key={floor} className="flex items-center gap-2">
                    <span className="w-12 shrink-0 text-[11px] text-text-muted">Floor {floor}</span>
                    <div className={cx("grid flex-1 gap-1", bare ? "grid-cols-5 gap-1.5 sm:grid-cols-10" : "grid-cols-[repeat(auto-fill,minmax(54px,1fr))]")}>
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
                            className={cx("flex flex-col items-center justify-center rounded-md border font-medium leading-tight transition-[transform,box-shadow] hover:-translate-y-px hover:shadow-sm focus-visible:-translate-y-px", bare ? "h-12 text-[11px]" : "h-10 text-[10px]", cellCls[s])}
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
