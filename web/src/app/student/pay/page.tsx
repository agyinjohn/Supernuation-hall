"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, CreditCard, Loader2, Lock, ShieldCheck, Smartphone, XCircle } from "lucide-react";
import { useMe } from "@/components/student/use-me";
import { Button, Card, Checkbox, cx } from "@/components/ui/primitives";
import { PaymentStatusBadge } from "@/components/ui/status";
import { CHANNEL_LABEL, fmtDateTime, fmtDuration, ghs, roomTypeLabel } from "@/lib/format";

export default function PayPage() {
  const { group, status, payments, fee, state, now, actions, paid, room } = useMe();
  const [method, setMethod] = useState<"momo" | "card">("momo");
  const [failDemo, setFailDemo] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = payments.find((p) => p.id === activeId) ?? payments.find((p) => p.status === "pending");
  const lastFailed = activeId ? payments.find((p) => p.id === activeId && p.status === "failed") : undefined;
  const toDeadline = state.settings.paymentDeadline - now;

  if (!group?.roomId)
    return (
      <div className="space-y-4">
        <h1 className="text-[22px] font-semibold tracking-tight">Payments</h1>
        <Card className="p-6 text-center">
          <Lock className="mx-auto size-7 text-text-muted" aria-hidden />
          <p className="mt-3 font-medium">Payment opens once your group confirms a room</p>
          <p className="mt-1 text-sm text-text-secondary">Form a full group and choose a room first.</p>
          <Link href="/student/group" className="mt-4 inline-block"><Button variant="secondary">Go to my group</Button></Link>
        </Card>
        <History />
      </div>
    );

  if (paid) {
    const receipt = payments.find((p) => p.status === "success")!;
    return (
      <div className="space-y-4">
        <Card className="p-6 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-success-soft text-success"><CheckCircle2 className="size-8" aria-hidden /></span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight">Payment confirmed</h1>
          <p className="mt-1 text-sm text-text-secondary">Your bed in room {group.roomId} is secured. A receipt was sent by SMS and email.</p>
          <dl className="mx-auto mt-5 max-w-xs space-y-1.5 text-left text-sm">
            <div className="flex justify-between"><dt className="text-text-secondary">Amount</dt><dd className="font-medium tabular">{ghs(receipt.amount)}</dd></div>
            <div className="flex justify-between"><dt className="text-text-secondary">Receipt</dt><dd className="font-mono text-xs">{receipt.receiptNo}</dd></div>
            <div className="flex justify-between"><dt className="text-text-secondary">Paid</dt><dd>{fmtDateTime(receipt.createdAt)}</dd></div>
            <div className="flex justify-between"><dt className="text-text-secondary">Method</dt><dd>{CHANNEL_LABEL[receipt.channel]}</dd></div>
          </dl>
          <Link href="/student/room" className="mt-5 block"><Button size="lg" className="w-full">View my room</Button></Link>
        </Card>
        <History />
      </div>
    );
  }

  if (active?.status === "pending")
    return (
      <Card className="space-y-4 p-6 text-center">
        <Loader2 className="mx-auto size-10 animate-spin text-primary" aria-hidden />
        <h1 className="text-[22px] font-semibold tracking-tight">Waiting for confirmation</h1>
        <p className="text-sm text-text-secondary">
          {active.channel === "momo" ? "Approve the prompt on your phone with your Mobile Money PIN." : "Complete the card check in the payment window."} Don&apos;t close this page.
        </p>
        <p className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">Your bed is not secured until the payment provider confirms.</p>
        <p className="text-xs text-text-muted">Reference {active.reference}</p>
        <Button variant="ghost" onClick={() => actions.cancelPayment(active.id)}>Cancel payment</Button>
      </Card>
    );

  return (
    <div className="space-y-4">
      <h1 className="text-[22px] font-semibold tracking-tight">Payment</h1>

      {lastFailed && (
        <div role="alert" className="flex gap-2 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">
          <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>The payment didn&apos;t go through and you were not charged. Check your balance and try again.</span>
        </div>
      )}

      <div className="flex gap-2 rounded-xl border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-warning">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span><strong>Not secured until payment is confirmed.</strong> Pay before {fmtDateTime(state.settings.paymentDeadline)} ({fmtDuration(toDeadline)} left) or your bed is released.</span>
      </div>

      <Card className="p-5 text-center">
        <p className="text-xs text-text-secondary">Room allocation fee</p>
        <p className="mt-1 text-3xl font-semibold tabular">{ghs(fee)}</p>
        <p className="mt-1 text-sm text-text-secondary">Room {room?.number} · {roomTypeLabel(group.type)} · {state.settings.academicYear}</p>
      </Card>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Pay with</legend>
        <div className="space-y-2">
          {([
            ["momo", Smartphone, "Mobile Money", "MTN MoMo, Telecel Cash, AirtelTigo Money"],
            ["card", CreditCard, "Card", "Visa or Mastercard"],
          ] as const).map(([v, Icon, label, hint]) => (
            <label key={v} className={cx("flex cursor-pointer items-center gap-3 rounded-xl border bg-surface p-4", method === v ? "border-primary ring-2 ring-primary/20" : "border-border")}>
              <input type="radio" name="method" value={v} checked={method === v} onChange={() => setMethod(v)} className="size-4 accent-[var(--primary)]" />
              <Icon className="size-5 text-text-secondary" aria-hidden />
              <span>
                <span className="block font-medium">{label}</span>
                <span className="text-xs text-text-secondary">{hint}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-text-secondary">Bank deposit? Take your slip to the hall bursar; they record it for you.</p>
      </fieldset>

      <Button size="lg" className="w-full" onClick={() => setActiveId(actions.startPayment(method, failDemo))}>
        Pay {ghs(fee)}
      </Button>
      <p className="flex items-center justify-center gap-1.5 text-xs text-text-secondary">
        <ShieldCheck className="size-3.5" aria-hidden /> Secured by the hall&apos;s official payment gateway. Never pay to a personal number.
      </p>
      <div className="rounded-lg border border-dashed border-border-strong p-3">
        <Checkbox label={<span className="text-xs">Demo: make this payment fail</span>} checked={failDemo} onChange={setFailDemo} />
      </div>
      <History />
      <p className="sr-only" aria-live="polite">{status}</p>
    </div>
  );
}

function History() {
  const { payments } = useMe();
  if (!payments.length) return null;
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold">Payment history</h2>
      <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
        {payments.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span>
              <span className="font-medium tabular">{ghs(p.amount)}</span> · {CHANNEL_LABEL[p.channel]}
              <span className="block text-xs text-text-secondary">{fmtDateTime(p.createdAt)}{p.receiptNo ? ` · ${p.receiptNo}` : ""}</span>
            </span>
            <PaymentStatusBadge status={p.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}
