"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, FileCheck2, Lock, Printer, ScrollText } from "lucide-react";
import { Crest } from "@/components/crest";
import { QrCode } from "@/components/qr";
import { useMe } from "@/components/student/use-me";
import { Button, Card, Checkbox } from "@/components/ui/primitives";
import { letterRef } from "@/lib/derive";
import { fmtDate, fmtDateTime, ghs, roomTypeLabel } from "@/lib/format";

const RULES = [
  "Quiet hours are 10 pm to 6 am. Keep music and calls low at all times.",
  "Visitors must sign in at the porters' lodge and leave by 10 pm.",
  "No cooking in rooms. Use the kitchenettes on each floor.",
  "Report damage or faults in the app as soon as you notice them.",
  "Your bed and key are for you only. Don't sublet or lend your key.",
  "You pay for damage beyond normal wear, compared with your check-in record.",
];
const AGREEMENT = [
  "Share cleaning of the room and keep shared areas tidy.",
  "Agree on lights-out and study times with your roommates.",
  "Ask before using a roommate's belongings.",
  "Raise problems with each other first, then with the hall officer.",
];

export default function LetterPage() {
  const { me, group, room, status, state, payments, ix, actions } = useMe();
  const [agreed, setAgreed] = useState(false);
  const secured = status === "secured" || status === "checked_in" || status === "checked_out";

  if (!secured || !room || !group)
    return (
      <div className="space-y-5">
        <Back />
        <Card className="px-6 py-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-neutral-soft text-text-secondary"><Lock className="size-6" aria-hidden /></span>
          <p className="mt-4 font-semibold">Your letter is ready once your bed is secured</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-text-secondary">Pay for your bed first. The letter is created as soon as the payment is confirmed.</p>
          <Link href={group?.roomId ? "/student/pay" : "/student/group"} className="mt-5 inline-block"><Button variant="secondary">{group?.roomId ? "Go to payment" : "Go to my group"}</Button></Link>
        </Card>
      </div>
    );

  if (!me.rulesAcceptedAt)
    return (
      <div className="space-y-5">
        <Back />
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Hall rules and roommate agreement</h1>
          <p className="mt-1 text-sm text-text-secondary">Read and accept these to get your allocation letter. Your roommates accept the same agreement.</p>
        </div>
        <Card className="overflow-hidden">
          <section className="p-5">
            <h2 className="flex items-center gap-2 font-semibold"><ScrollText className="size-4 text-primary" aria-hidden /> Hall rules</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-text-secondary marker:text-text-muted">
              {RULES.map((r) => <li key={r}>{r}</li>)}
            </ol>
          </section>
          <section className="border-t border-border p-5">
            <h2 className="flex items-center gap-2 font-semibold"><FileCheck2 className="size-4 text-primary" aria-hidden /> Roommate agreement</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-text-secondary marker:text-text-muted">
              {AGREEMENT.map((r) => <li key={r}>{r}</li>)}
            </ul>
          </section>
          <div className="space-y-4 border-t border-border bg-background/50 p-5">
            <Checkbox label="I have read the hall rules and agree to the roommate agreement" checked={agreed} onChange={setAgreed} />
            <Button size="lg" className="w-full" disabled={!agreed} onClick={() => actions.acceptRules()}>Accept and get my letter</Button>
          </div>
        </Card>
      </div>
    );

  const ref = letterRef(me.id, state.settings.academicYear);
  const block = state.blocks.find((b) => b.id === room.blockId);
  const receipt = payments.find((p) => p.status === "success");
  const roommates = group.members.filter((m) => m.state === "accepted" && m.studentId !== me.id).map((m) => ix.studentById.get(m.studentId)!.name);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between print:hidden">
        <Back />
        <Button variant="secondary" size="sm" icon={<Printer className="size-4" aria-hidden />} onClick={() => window.print()}>Print or save PDF</Button>
      </div>

      <article className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_8px_24px_-12px_rgba(16,32,24,0.18)] print:rounded-none print:border-0 print:shadow-none">
        <header className="flex items-center gap-3 bg-primary px-5 py-4 text-white">
          <Crest className="size-10" />
          <div className="leading-tight">
            <p className="font-semibold">Superannuation Hall</p>
            <p className="text-xs text-white/70">Allocations office</p>
          </div>
          <p className="ml-auto text-right text-[11px] text-white/70">Issued {fmtDate(me.rulesAcceptedAt > (receipt?.createdAt ?? 0) ? me.rulesAcceptedAt : receipt!.createdAt)}</p>
        </header>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-text-secondary">Allocation letter · {state.settings.academicYear}</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">{me.name}</h1>
          <p className="text-sm text-text-secondary">{me.id} · {me.programme} · Level {me.level}</p>

          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="flex-1 space-y-4 text-sm leading-relaxed">
              <p>
                This confirms that you have been allocated a bed in <strong>Room {room.number}</strong>, {block?.name}, floor {room.floor}, a {roomTypeLabel(room.type)} room, for the {state.settings.academicYear} academic year.
              </p>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-background p-4">
                <div><dt className="text-xs text-text-secondary">Room</dt><dd className="font-semibold">{room.number}</dd></div>
                <div><dt className="text-xs text-text-secondary">Room type</dt><dd className="font-semibold">{roomTypeLabel(room.type)}</dd></div>
                <div><dt className="text-xs text-text-secondary">Fee paid</dt><dd className="font-semibold tabular">{receipt ? ghs(receipt.amount) : "—"}</dd></div>
                <div><dt className="text-xs text-text-secondary">Receipt</dt><dd className="font-mono text-xs font-semibold">{receipt?.receiptNo ?? "—"}</dd></div>
              </dl>
              {roommates.length > 0 && <p><span className="text-text-secondary">Roommates:</span> {roommates.join(", ")}</p>}
              <p className="text-text-secondary">Bring this letter or your student ID to the porters&apos; lodge to check in and collect your key. The porter scans the code to confirm your room.</p>
            </div>
            <figure className="flex shrink-0 flex-col items-center rounded-xl border border-border p-3">
              <QrCode value={ref} size={148} />
              <figcaption className="mt-2 font-mono text-[11px] font-medium tracking-wide">{ref}</figcaption>
            </figure>
          </div>

          <footer className="mt-6 flex items-end justify-between border-t border-border pt-4 text-xs text-text-secondary">
            <div>
              <p className="mb-1 h-6 w-32 border-b border-border-strong" aria-hidden />
              <p>For the Hall Master</p>
            </div>
            <p className="text-right">Rules accepted {fmtDateTime(me.rulesAcceptedAt)}<br />Verify at the porters&apos; lodge</p>
          </footer>
        </div>
      </article>
    </div>
  );
}

function Back() {
  return (
    <Link href="/student/room" className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm text-text-secondary hover:text-text">
      <ArrowLeft className="size-4" aria-hidden /> My room
    </Link>
  );
}
