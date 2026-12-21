"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, BedDouble, CreditCard, MessageSquareText, UsersRound } from "lucide-react";
import { AuthHeading, AuthLayout, DemoAccounts } from "@/components/auth-layout";
import { OtpInput } from "@/components/otp-input";
import { Button, Field, Input } from "@/components/ui/primitives";
import { DEMO_STUDENTS } from "@/lib/seed";
import { useStore } from "@/lib/store";

const DEMO_CODE = "123456";
const DEMOS = [
  { id: DEMO_STUDENTS.newStudent, label: "Has an invitation" },
  { id: DEMO_STUDENTS.inviteWaiting, label: "Group leader" },
  { id: DEMO_STUDENTS.awaitingPayment, label: "Not paid yet" },
  { id: DEMO_STUDENTS.secured, label: "Secured, swap request" },
  { id: DEMO_STUDENTS.checkedIn, label: "Checked in" },
  { id: DEMO_STUDENTS.waitlisted, label: "On the waitlist" },
  { id: DEMO_STUDENTS.unregistered, label: "First time" },
];

/** Register or sign in with student ID + phone, then an SMS code. */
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
    <AuthLayout
      heading="Your room for next year starts here."
      intro="Sign in once with your student ID. Everything else happens in the app."
      points={POINTS}
      switchTo={{ prompt: "Hall staff?", label: "Staff sign in", href: "/login" }}
    >
      {step === "details" ? (
        <form onSubmit={sendCode} noValidate>
          <AuthHeading title="Sign in or register" text="Use your student ID and the phone number on your university record. We'll text you a code." />
          <div className="space-y-4">
            <Field label="Student ID">
              {(id) => <Input id={id} inputMode="numeric" autoComplete="username" value={studentId} onChange={(e) => { setStudentId(e.target.value); setError(null); }} placeholder="8 digits, e.g. 10900001" maxLength={8} className="h-11" />}
            </Field>
            <Field label="Phone number">
              {(id) => <Input id={id} type="tel" autoComplete="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setError(null); }} placeholder="024 000 0000" className="h-11" />}
            </Field>
            {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
            <Button type="submit" size="lg" className="w-full" loading={busy}>
              {firstTime ? "Register and send code" : "Send code"}
            </Button>
            <p className="text-center text-xs text-text-secondary">First time here? The same form registers you.</p>
          </div>
          <DemoAccounts
            hint={`Pick a student to fill in the form. Code ${DEMO_CODE}.`}
            items={DEMOS.map((d) => ({ key: d.id, name: ix.studentById.get(d.id)?.name ?? d.id, detail: d.label }))}
            selected={studentId}
            onPick={(id) => { const s = ix.studentById.get(id)!; setStudentId(s.id); setPhone(s.phone); setError(null); }}
          />
        </form>
      ) : (
        <form onSubmit={verify}>
          <button type="button" onClick={() => { setStep("details"); setCode(""); setError(null); }} className="mb-6 inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text">
            <ArrowLeft className="size-4" aria-hidden /> Change details
          </button>
          <AuthHeading icon={MessageSquareText} title="Enter the code we sent" text={`A 6-digit code was sent by SMS to ${masked}.`} />
          <div className="space-y-5">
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
          </div>
        </form>
      )}
    </AuthLayout>
  );
}

const POINTS = [
  { icon: UsersRound, title: "Pick your roommates", text: "Form a group and invite friends with a code." },
  { icon: BedDouble, title: "Choose your room", text: "See free rooms in your block and hold one for your group." },
  { icon: CreditCard, title: "Pay in the app", text: "Your bed is secured the moment payment is confirmed." },
];
