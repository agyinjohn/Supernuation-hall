"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, MessageSquareText } from "lucide-react";
import { Crest } from "@/components/crest";
import { OtpInput } from "@/components/otp-input";
import { Button, Field, Input, cx } from "@/components/ui/primitives";
import { DEMO_STUDENTS } from "@/lib/seed";
import { useStore } from "@/lib/store";

const DEMO_CODE = "123456";
const DEMOS = [
  { id: DEMO_STUDENTS.newStudent, label: "Has an invitation" },
  { id: DEMO_STUDENTS.inviteWaiting, label: "Group leader" },
  { id: DEMO_STUDENTS.awaitingPayment, label: "Not paid yet" },
  { id: DEMO_STUDENTS.secured, label: "Secured" },
  { id: DEMO_STUDENTS.unregistered, label: "First time" },
];

/** Register or sign in with student ID + phone, then an SMS code (RA-07, TR-23). */
export default function StudentLogin() {
  const { ix, actions } = useStore();
  const router = useRouter();
  const [step, setStep] = useState<"details" | "code">("details");
  const [studentId, setStudentId] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const student = ix.studentById.get(studentId.trim());
  const firstTime = student && !student.registered;

  const sendCode = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{8}$/.test(studentId.trim())) return setError("Enter your 8-digit student ID.");
    if (phone.replace(/\D/g, "").length < 9) return setError("Enter the phone number you gave the university.");
    const r = actions.registerStudent(studentId, phone);
    if (!r.ok) return setError(r.error);
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setStep("code");
      setResendIn(30);
    }, 600);
  };

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    if (code !== DEMO_CODE) return setError("That code is not correct. Check the SMS and try again.");
    actions.completeRegistration(studentId.trim());
    router.replace("/student");
  };

  const masked = phone.replace(/\D/g, "").replace(/^(\d{3})\d+(\d{2})$/, "$1 ••• ••$2");

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-8">
      <Link href="/" className="mb-8 flex flex-col items-center text-center">
        <Crest className="size-14" />
        <p className="mt-3 text-base font-semibold">Superannuation Hall</p>
        <p className="text-xs text-text-secondary">Room Allocation</p>
      </Link>

      {step === "details" ? (
        <form onSubmit={sendCode} noValidate className="space-y-4">
          <div>
            <h1 className="text-xl font-semibold">Sign in or register</h1>
            <p className="mt-1 text-sm text-text-secondary">Use your student ID and the phone number on your university record. We&apos;ll text you a code.</p>
          </div>
          <Field label="Student ID">
            {(id) => <Input id={id} inputMode="numeric" autoComplete="username" value={studentId} onChange={(e) => { setStudentId(e.target.value); setError(null); }} placeholder="e.g. 10900001" maxLength={8} />}
          </Field>
          <Field label="Phone number">
            {(id) => <Input id={id} type="tel" autoComplete="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setError(null); }} placeholder="024 000 0000" />}
          </Field>
          {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            {firstTime ? "Register and send code" : "Send code"}
          </Button>

          <div className="rounded-xl border border-dashed border-border-strong p-3">
            <p className="text-xs font-medium">Demo students</p>
            <p className="mt-0.5 text-xs text-text-secondary">Tap one to fill in the details. Code: {DEMO_CODE}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DEMOS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => { const s = ix.studentById.get(d.id)!; setStudentId(s.id); setPhone(s.phone); setError(null); }}
                  className={cx("rounded-md bg-neutral-soft px-2 py-1 text-xs text-text-secondary hover:text-text", studentId === d.id && "bg-primary-soft text-primary")}
                >
                  {ix.studentById.get(d.id)?.name.split(" ")[0]} · {d.label}
                </button>
              ))}
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-5">
          <button type="button" onClick={() => { setStep("details"); setCode(""); setError(null); }} className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-text">
            <ArrowLeft className="size-3.5" /> Change details
          </button>
          <div>
            <span className="mb-3 grid size-10 place-items-center rounded-full bg-primary-soft text-primary"><MessageSquareText className="size-5" aria-hidden /></span>
            <h1 className="text-xl font-semibold">Enter the code we sent</h1>
            <p className="mt-1 text-sm text-text-secondary">A 6-digit code was sent by SMS to {masked}.</p>
          </div>
          <OtpInput value={code} onChange={(v) => { setCode(v); setError(null); }} invalid={!!error} autoFocus />
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={code.length < 6}>Verify</Button>
          <p className="text-center text-sm text-text-secondary">
            {resendIn > 0 ? (
              <>Resend code in 0:{String(resendIn).padStart(2, "0")}</>
            ) : (
              <button type="button" className="font-medium text-primary hover:underline" onClick={() => setResendIn(30)}>Resend code</button>
            )}
          </p>
          <p className="text-center text-xs text-text-muted">Demo code: {DEMO_CODE}</p>
        </form>
      )}
    </div>
  );
}
