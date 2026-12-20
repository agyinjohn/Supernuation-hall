"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useMe } from "@/components/student/use-me";
import { Button, Card, Checkbox, cx } from "@/components/ui/primitives";
import { PaymentStatusBadge } from "@/components/ui/status";
import { CHANNEL_LABEL, fmtDateTime, fmtDuration, ghs, roomTypeLabel } from "@/lib/format";
import type { PaymentChannel } from "@/lib/types";

const CHANNEL_ICON: Record<PaymentChannel, LucideIcon> = { momo: Smartphone, card: CreditCard, bank: Landmark, manual: ReceiptText };

const METHODS = [
  { value: "momo", icon: Smartphone, label: "Mobile Money", hint: "MTN MoMo, Telecel Cash, AirtelTigo Money" },
  { value: "card", icon: CreditCard, label: "Card", hint: "Visa or Mastercard" },
] as const;

export default function PayPage() {
  const { group, status, payments, fee, state, now, actions, paid, room } = useMe();
  const [method, setMethod] = useState<"momo" | "card">("momo");
  const [failDemo, setFailDemo] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = payments.find((p) => p.id === activeId) ?? payments.find((p) => p.status === "pending");
  const lastFailed = activeId ? payments.find((p) => p.id === activeId && p.status === "failed") : undefined;
  const toDeadline = state.settings.paymentDeadline - now;
  const block = room ? state.blocks.find((b) => b.id === room.blockId) : undefined;

  if (!group?.roomId)
    return (
      <div className="space-y-5">
        <Title>Payments</Title>
        <Card className="px-6 py-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-neutral-soft text-text-secondary"><Lock className="size-6" aria-hidden /></span>
          <p className="mt-4 font-semibold">Payment opens once your group confirms a room</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-text-secondary">Form a full group and choose a room first. You&apos;ll then pay for your own bed here.</p>
          <Link href="/student/group" className="mt-5 inline-block"><Button variant="secondary">Go to my group</Button></Link>
        </Card>
        <History />
      </div>
    );

  if (paid) {
    const receipt = payments.find((p) => p.status === "success")!;
    return (
      <div className="space-y-5">
        <Title>Payments</Title>
        <Card className="overflow-hidden">
          <div className="bg-success-soft px-5 pb-5 pt-6 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-surface text-success shadow-sm"><CheckCircle2 className="size-8" aria-hidden /></span>
            <h2 className="mt-3 text-lg font-semibold">Payment confirmed</h2>
            <p className="mt-0.5 text-sm text-text-secondary">Your bed in room {group.roomId} is secured.</p>
            <p className="mt-3 text-3xl font-semibold tracking-tight tabular">{ghs(receipt.amount)}</p>
          </div>
          <dl className="divide-y divide-border border-t border-border px-5 text-sm">
            <Row label="Receipt number"><span className="font-mono text-xs">{receipt.receiptNo}</span></Row>
            <Row label="Paid on">{fmtDateTime(receipt.createdAt)}</Row>
            <Row label="Method">{CHANNEL_LABEL[receipt.channel]}</Row>
            <Row label="Room">{group.roomId} · {roomTypeLabel(group.type)}</Row>
          </dl>
          <div className="border-t border-border bg-background/50 p-4">
            <Link href="/student/room" className="block"><Button size="lg" className="w-full">View my room <ArrowRight className="size-4" aria-hidden /></Button></Link>
            <p className="mt-3 text-center text-xs text-text-secondary">A copy of this receipt was sent to you by SMS and email.</p>
          </div>
        </Card>
        <History />
      </div>
    );
  }

  if (active?.status === "pending")
    return (
      <div className="space-y-5">
        <Title>Payments</Title>
        <Card className="px-6 py-8 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-primary"><Loader2 className="size-7 animate-spin" aria-hidden /></span>
          <h2 className="mt-4 text-lg font-semibold">Waiting for confirmation</h2>
          <p className="mx-auto mt-1 max-w-xs text-sm text-text-secondary">
            {active.channel === "momo" ? "Approve the prompt on your phone with your Mobile Money PIN." : "Complete the card check in the payment window."} Don&apos;t close this page.
          </p>
          <dl className="mx-auto mt-5 max-w-xs divide-y divide-border rounded-xl border border-border text-left text-sm">
            <Row label="Amount" className="px-4"><span className="font-semibold tabular">{ghs(active.amount)}</span></Row>
            <Row label="Method" className="px-4">{CHANNEL_LABEL[active.channel]}</Row>
            <Row label="Reference" className="px-4"><span className="font-mono text-xs">{active.reference}</span></Row>
          </dl>
          <p className="mx-auto mt-4 flex max-w-xs items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-left text-sm text-warning">
            <Clock className="mt-0.5 size-4 shrink-0" aria-hidden /> Your bed is not secured until the payment provider confirms.
          </p>
          <Button variant="ghost" className="mt-3" onClick={() => actions.cancelPayment(active.id)}>Cancel payment</Button>
        </Card>
      </div>
    );

  return (
    <div className="space-y-5">
      <Title sub={`Room ${room?.number} · ${roomTypeLabel(group.type)}`}>Payment</Title>

      {lastFailed && (
        <div role="alert" className="flex gap-3 rounded-xl border border-danger/25 bg-danger-soft p-4 text-sm text-danger">
          <XCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span>
            <strong className="block font-semibold">Payment didn&apos;t go through</strong>
            You were not charged. Check your balance or try another method.
          </span>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="p-5">
          <p className="text-sm text-text-secondary">Amount due</p>
          <p className="mt-0.5 text-[34px] font-semibold leading-tight tracking-tight tabular">{ghs(fee)}</p>
          <dl className="mt-4 divide-y divide-border border-t border-border text-sm">
            <Row label="Room">{room?.number} · {block?.name}, floor {room?.floor}</Row>
            <Row label="Room type">{roomTypeLabel(group.type)} · one bed</Row>
            <Row label="Academic year">{state.settings.academicYear}</Row>
          </dl>
        </div>
        <div className="flex items-start gap-3 border-t border-warning/25 bg-warning-soft px-5 py-3.5 text-sm">
          <Clock className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          <p>
            <span className="font-semibold">Pay by {fmtDateTime(state.settings.paymentDeadline)}</span>
            <span className="text-text-secondary"> · {fmtDuration(toDeadline)} left. Your bed is not secured until payment is confirmed, and unpaid beds are released at the deadline.</span>
          </p>
        </div>
      </Card>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Pay with</legend>
        <div className="space-y-2">
          {METHODS.map((m) => {
            const on = method === m.value;
            return (
              <label
                key={m.value}
                className={cx(
                  "flex cursor-pointer items-center gap-3 rounded-xl border bg-surface p-4 transition-[border-color,box-shadow] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary",
                  on ? "border-primary shadow-[0_0_0_3px_rgb(23_77_58/0.12)]" : "border-border hover:border-border-strong",
                )}
              >
                <input type="radio" name="method" value={m.value} checked={on} onChange={() => setMethod(m.value)} className="sr-only" />
                <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl transition-colors", on ? "bg-primary text-white" : "bg-background text-text-secondary")}>
                  <m.icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{m.label}</span>
                  <span className="block text-xs text-text-secondary">{m.hint}</span>
                </span>
                <span className={cx("grid size-5 shrink-0 place-items-center rounded-full border-2", on ? "border-primary" : "border-border-strong")} aria-hidden>
                  {on && <span className="size-2.5 rounded-full bg-primary" />}
                </span>
              </label>
            );
          })}
        </div>
        <p className="mt-2 px-1 text-xs text-text-secondary">Paying by bank deposit? Take your slip to the hall bursar, who records it for you.</p>
      </fieldset>

      <div className="space-y-3">
        <Button size="lg" className="w-full" icon={<Lock className="size-4" aria-hidden />} onClick={() => {
            setActiveId(actions.startPayment(method, failDemo));
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}>
          Pay {ghs(fee)}
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-text-secondary">
          <ShieldCheck className="size-3.5 shrink-0 text-success" aria-hidden /> Processed by the hall&apos;s official payment gateway. Never pay to a personal number.
        </p>
      </div>

      <div className="rounded-lg border border-dashed border-border-strong px-3 py-2.5">
        <Checkbox label={<span className="text-xs text-text-secondary">Demo only: make this payment fail</span>} checked={failDemo} onChange={setFailDemo} />
      </div>

      <History />
      <p className="sr-only" aria-live="polite">{status}</p>
    </div>
  );
}

function Title({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div>
      <h1 className="text-[22px] font-semibold tracking-tight">{children}</h1>
      {sub && <p className="mt-0.5 text-sm text-text-secondary">{sub}</p>}
    </div>
  );
}

function Row({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cx("flex items-center justify-between gap-4 py-2.5", className)}>
      <dt className="text-text-secondary">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

function History() {
  const { payments } = useMe();
  if (!payments.length) return null;
  return (
    <section aria-labelledby="history">
      <h2 id="history" className="mb-2 text-sm font-semibold">Payment history</h2>
      <Card>
        <ul className="divide-y divide-border">
          {payments.map((p) => {
            const Icon = CHANNEL_ICON[p.channel];
            return (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-background text-text-secondary"><Icon className="size-4" aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    <span className="tabular">{ghs(p.amount)}</span> <span className="font-normal text-text-secondary">· {CHANNEL_LABEL[p.channel]}</span>
                  </span>
                  <span className="block truncate text-xs text-text-secondary">{fmtDateTime(p.createdAt)} · {p.receiptNo ?? p.reference}</span>
                </span>
                <PaymentStatusBadge status={p.status} />
              </li>
            );
          })}
        </ul>
      </Card>
    </section>
  );
}
