"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LayoutGrid, List, Plus, Upload } from "lucide-react";
import { RoomDrawer } from "@/components/admin/room-drawer";
import { MAP_ORDER, RoomLegend, RoomMap } from "@/components/admin/room-map";
import { RoomImportDialog } from "@/components/admin/room-import";
import { Dialog, useRun } from "@/components/ui/overlays";
import { Button, Card, Field, Input, PageHeader, SearchInput, Segmented, Select } from "@/components/ui/primitives";
import { ROOM_STATUS, RoomStatusBadge } from "@/components/ui/status";
import { DataTable, ExportButton, Toolbar, type Column } from "@/components/ui/table";
import { acceptedMembers, roomStatus } from "@/lib/derive";
import { roomTypeLabel } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { GenderRule, Room, RoomStatus, RoomType } from "@/lib/types";

export default function RoomsPage() {
  const { state, ix, staff } = useStore();
  const params = useSearchParams();
  const [view, setView] = useState<"table" | "grid">("table");
  const [q, setQ] = useState("");
  const [block, setBlock] = useState("all");
  const [floor, setFloor] = useState("all");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState<string>(params.get("status") ?? "all");
  const [roomId, setRoomId] = useState<string | null>(params.get("room"));
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const canCreate = staff && can(staff.permissions, "rooms", "create");

  const rows = useMemo(
    () =>
      state.rooms.filter(
        (r) =>
          (block === "all" || r.blockId === block) &&
          (floor === "all" || r.floor === +floor) &&
          (type === "all" || r.type === +type) &&
          (status === "all" || roomStatus(ix, r) === status) &&
          (!q || r.number.toLowerCase().includes(q.trim().toLowerCase())),
      ),
    [state.rooms, ix, block, floor, type, status, q],
  );

  const columns: Column<Room>[] = [
    { key: "room", header: "Room", cell: (r) => <span className="font-medium">{r.number}</span>, csv: (r) => r.number },
    { key: "block", header: "Block", cell: (r) => r.blockId, csv: (r) => r.blockId },
    { key: "floor", header: "Floor", cell: (r) => r.floor, csv: (r) => r.floor },
    { key: "type", header: "Type", cell: (r) => roomTypeLabel(r.type), csv: (r) => roomTypeLabel(r.type) },
    { key: "gender", header: "Gender", cell: (r) => <span className="capitalize">{r.gender}</span>, csv: (r) => r.gender },
    {
      key: "occ",
      header: "Occupancy",
      cell: (r) => {
        const g = ix.groupByRoom.get(r.id);
        return <span className="tabular">{g ? acceptedMembers(g).length : 0} / {r.type}</span>;
      },
      csv: (r) => `${ix.groupByRoom.get(r.id) ? acceptedMembers(ix.groupByRoom.get(r.id)!).length : 0}/${r.type}`,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <span className="flex flex-col items-start gap-0.5">
          <RoomStatusBadge status={roomStatus(ix, r)} />
          {r.statusNote && <span className="text-[11px] text-text-secondary">{r.statusNote}</span>}
        </span>
      ),
      csv: (r) => ROOM_STATUS[roomStatus(ix, r)].label,
    },
  ];

  const floors = Math.max(...state.blocks.map((b) => b.floors));

  return (
    <>
      <PageHeader
        title="Rooms & beds"
        description={`${state.rooms.length} rooms · ${state.rooms.reduce((a, r) => a + r.type, 0)} beds`}
        actions={
          canCreate && (
            <>
              <Button variant="secondary" icon={<Upload className="size-4" aria-hidden />} onClick={() => setImporting(true)}>Import spreadsheet</Button>
              <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setAdding(true)}>Add room</Button>
            </>
          )
        }
      />
      <Card>
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Room number" label="Search rooms" className="w-full sm:w-44" />
          <Select aria-label="Block" className="w-auto" value={block} onChange={(e) => setBlock(e.target.value)}>
            <option value="all">All blocks</option>
            {state.blocks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
          <Select aria-label="Floor" className="w-auto" value={floor} onChange={(e) => setFloor(e.target.value)}>
            <option value="all">All floors</option>
            {Array.from({ length: floors }, (_, i) => <option key={i} value={i + 1}>Floor {i + 1}</option>)}
          </Select>
          <Select aria-label="Room type" className="w-auto" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">All types</option>
            {[1, 2, 3, 4].map((t) => <option key={t} value={t}>{t} in 1</option>)}
          </Select>
          <Select aria-label="Status" className="w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            {MAP_ORDER.map((s) => <option key={s} value={s}>{ROOM_STATUS[s as RoomStatus].label}</option>)}
          </Select>
          <div className="ml-auto flex items-center gap-2">
            <Segmented
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: "table", label: <span className="flex items-center gap-1"><List className="size-3.5" aria-hidden />Table</span> },
                { value: "grid", label: <span className="flex items-center gap-1"><LayoutGrid className="size-3.5" aria-hidden />Room grid</span> },
              ]}
            />
            <ExportButton rows={rows} columns={columns} filename="rooms" />
          </div>
        </Toolbar>
        {view === "table" ? (
          <DataTable rows={rows} columns={columns} rowKey={(r) => r.id} onRowClick={(r) => setRoomId(r.id)} label="Rooms" />
        ) : (
          <div className="space-y-4 p-4">
            <RoomLegend />
            <RoomMap rooms={rows} onSelect={setRoomId} />
          </div>
        )}
      </Card>

      <RoomDrawer roomId={roomId} onClose={() => setRoomId(null)} />
      <AddRoomDialog open={adding} onClose={() => setAdding(false)} />
      <RoomImportDialog open={importing} onClose={() => setImporting(false)} />
    </>
  );
}

function AddRoomDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, actions } = useStore();
  const run = useRun();
  const [blockId, setBlockId] = useState(state.blocks[0]?.id ?? "");
  const [floor, setFloor] = useState(1);
  const [number, setNumber] = useState("");
  const [type, setType] = useState<RoomType>(4);
  const block = state.blocks.find((b) => b.id === blockId);
  const [gender, setGender] = useState<GenderRule | "block">("block");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = run(
      actions.addRooms([{ blockId, floor, number: number.trim().toUpperCase(), type, gender: gender === "block" ? block!.gender : gender }]),
    );
    if (ok) {
      setNumber("");
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add room"
      description="The bed count follows the room type."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="add-room">Add room</Button>
        </>
      }
    >
      <form id="add-room" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Block">
          {(id) => (
            <Select id={id} value={blockId} onChange={(e) => setBlockId(e.target.value)}>
              {state.blocks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Floor">
          {(id) => (
            <Select id={id} value={floor} onChange={(e) => setFloor(+e.target.value)}>
              {Array.from({ length: block?.floors ?? 1 }, (_, i) => <option key={i} value={i + 1}>Floor {i + 1}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Room number" hint={`For example ${blockId}${floor}11`}>
          {(id) => <Input id={id} value={number} onChange={(e) => setNumber(e.target.value)} required />}
        </Field>
        <Field label="Room type" hint={`${type} ${type === 1 ? "bed" : "beds"}`}>
          {(id) => (
            <Select id={id} value={type} onChange={(e) => setType(+e.target.value as RoomType)}>
              {[1, 2, 3, 4].map((t) => <option key={t} value={t}>{t} in 1</option>)}
            </Select>
          )}
        </Field>
        <Field label="Gender rule" className="sm:col-span-2">
          {(id) => (
            <Select id={id} value={gender} onChange={(e) => setGender(e.target.value as GenderRule | "block")}>
              <option value="block">Same as block ({block?.gender})</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="mixed">Mixed</option>
            </Select>
          )}
        </Field>
      </form>
    </Dialog>
  );
}
