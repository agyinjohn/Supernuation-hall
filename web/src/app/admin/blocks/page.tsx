"use client";

import Link from "next/link";
import { useState } from "react";
import { Building2, Plus } from "lucide-react";
import { Dialog, useRun } from "@/components/ui/overlays";
import { Button, Card, Field, Input, PageHeader, Select } from "@/components/ui/primitives";
import { totals } from "@/lib/derive";
import { pct } from "@/lib/format";
import { can } from "@/lib/roles";
import { useStore } from "@/lib/store";
import type { GenderRule } from "@/lib/types";

export default function BlocksPage() {
  const { state, ix, staff } = useStore();
  const [adding, setAdding] = useState(false);
  const all = totals(state, ix);

  return (
    <>
      <PageHeader
        title="Blocks & floors"
        description={`${state.blocks.length} blocks · ${state.rooms.length} rooms · ${all.beds} beds`}
        actions={staff && can(staff.permissions, "blocks", "create") && <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => setAdding(true)}>Add block</Button>}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {state.blocks.map((b) => {
          const rooms = state.rooms.filter((r) => r.blockId === b.id);
          const t = totals({ ...state, rooms }, ix);
          return (
            <Card key={b.id} className="p-5">
              <div className="flex items-start justify-between">
                <span className="grid size-10 place-items-center rounded-lg bg-primary-soft text-primary"><Building2 className="size-5" aria-hidden /></span>
                <span className="rounded-full bg-neutral-soft px-2 py-0.5 text-xs capitalize text-text-secondary">{b.gender}</span>
              </div>
              <h2 className="mt-3 text-base font-semibold">{b.name}</h2>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[["Floors", b.floors], ["Rooms", rooms.length], ["Beds", t.beds]].map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-background py-2">
                    <dt className="text-[11px] text-text-secondary">{k}</dt>
                    <dd className="font-semibold tabular">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs"><span className="text-text-secondary">Secured</span><span className="font-medium tabular">{pct(t.secured, t.beds)}</span></div>
                <div className="h-2 rounded-full bg-grid"><div className="h-2 rounded-full bg-chart" style={{ width: pct(t.secured, t.beds) }} /></div>
              </div>
              <ul className="mt-4 space-y-1 text-xs text-text-secondary">
                {Array.from({ length: b.floors }, (_, i) => {
                  const fr = rooms.filter((r) => r.floor === i + 1);
                  return (
                    <li key={i} className="flex justify-between">
                      <span>Floor {i + 1}</span>
                      <span className="tabular">{fr.length} rooms · {fr.reduce((a, r) => a + r.type, 0)} beds</span>
                    </li>
                  );
                })}
              </ul>
              <Link href={`/admin/rooms`} className="mt-4 inline-block text-xs font-medium text-primary hover:underline">View rooms</Link>
            </Card>
          );
        })}
      </div>
      <AddBlockDialog open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

function AddBlockDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { actions } = useStore();
  const run = useRun();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [floors, setFloors] = useState(3);
  const [gender, setGender] = useState<GenderRule>("male");
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add block"
      description="Add rooms to it afterwards, one by one or from a spreadsheet."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="add-block">Add block</Button>
        </>
      }
    >
      <form
        id="add-block"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (run(actions.addBlock({ code, name, floors, gender }))) {
            setCode("");
            setName("");
            onClose();
          }
        }}
      >
        <Field label="Block code" hint="One letter or short code, e.g. E">{(id) => <Input id={id} value={code} onChange={(e) => setCode(e.target.value)} maxLength={4} required />}</Field>
        <Field label="Name">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder={code ? `Block ${code.toUpperCase()}` : "Block E"} />}</Field>
        <Field label="Floors">{(id) => <Input id={id} type="number" min={1} max={20} value={floors} onChange={(e) => setFloors(+e.target.value)} />}</Field>
        <Field label="Gender">
          {(id) => (
            <Select id={id} value={gender} onChange={(e) => setGender(e.target.value as GenderRule)}>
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
