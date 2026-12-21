"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, KeyRound, LayoutDashboard, ShieldCheck, Users } from "lucide-react";
import { AuthHeading, AuthLayout, DemoAccounts } from "@/components/auth-layout";
import { OtpInput } from "@/components/otp-input";
import { Button, Field, Input } from "@/components/ui/primitives";
import { useStore } from "@/lib/store";
import { ROLE_LABEL } from "@/lib/roles";

const DEMO_CODE = "123456";

export default function StaffLogin() {
  const { state, actions } = useStore();
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/admin";
  const [step, setStep] = useState<"password" | "otp" | "reset">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const account = state.staff.find((s) => s.email.toLowerCase() === email.trim().toLowerCase());

  const submitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) return setError("Enter your email and password.");
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      if (!account || password.length < 4) return setError("That email and password don't match. Try again or reset your password.");
      if (!account.active) return setError("This account has been deactivated. Contact the Hall Master.");
      setStep("otp");
    }, 500);
  };

  const submitCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (code !== DEMO_CODE) return setError("That code is not correct. Check the SMS and try again.");
    actions.staffSignIn(account!.id);
    router.replace(next.startsWith("/admin") ? next : "/admin");
  };

  return (
    <AuthLayout
      heading="Run the hall from one place."
      intro="Rooms, pairing, payments, check-in and repairs, with the same live figures for every officer."
      points={POINTS}
      switchTo={{ prompt: "A student?", label: "Student sign in", href: "/student/login" }}
    >
      {step === "password" && (
        <form onSubmit={submitPassword} noValidate>
          <AuthHeading title="Staff sign in" text="Use your hall staff email and password. We'll then text a code to your phone." />
          <div className="space-y-4">
            <Field label="Staff email">
              {(id) => <Input id={id} type="email" autoComplete="username" value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} placeholder="you@superannuation.ug.edu.gh" className="h-11" />}
            </Field>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="staff-password" className="text-xs font-medium text-text">Password</label>
                <button type="button" onClick={() => { setStep("reset"); setError(null); }} className="text-xs font-medium text-primary hover:underline">
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Input id="staff-password" type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} className="h-11 pr-10" />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-text-muted hover:text-text" aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
            <Button type="submit" size="lg" className="w-full" loading={busy}>Continue</Button>
          </div>
          <DemoAccounts
            hint={`Any password of 4 or more characters. Code ${DEMO_CODE}.`}
            items={state.staff.filter((s) => s.active).map((s) => ({ key: s.id, name: s.name, detail: ROLE_LABEL[s.role] }))}
            selected={account?.id}
            onPick={(id) => { const s = state.staff.find((x) => x.id === id)!; setEmail(s.email); setPassword("demo1234"); setError(null); }}
          />
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={submitCode}>
          <BackLink onClick={() => { setStep("password"); setCode(""); setError(null); }}>Back</BackLink>
          <AuthHeading icon={KeyRound} title="Enter your sign-in code" text="We sent a 6-digit code by SMS to the phone on your staff account." />
          <div className="space-y-5">
            <OtpInput value={code} onChange={(v) => { setCode(v); setError(null); }} invalid={!!error} autoFocus />
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={code.length < 6}>Sign in</Button>
            <p className="text-center text-xs text-text-muted">Demo code: {DEMO_CODE}</p>
          </div>
        </form>
      )}

      {step === "reset" && (
        <div>
          <BackLink onClick={() => { setStep("password"); setResetSent(false); }}>Back to sign in</BackLink>
          <AuthHeading title="Reset your password" text="Enter your staff email. If it matches an account, we'll send a link to set a new password." />
          {resetSent ? (
            <p role="status" className="rounded-lg bg-success-soft px-3 py-2.5 text-sm text-success">
              If an account exists for that email, we&apos;ve sent a reset link. Check your inbox.
            </p>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); setResetSent(true); }} className="space-y-4">
              <Field label="Staff email">{(id) => <Input id={id} type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />}</Field>
              <Button type="submit" size="lg" className="w-full" disabled={!email.includes("@")}>Send reset link</Button>
            </form>
          )}
        </div>
      )}
    </AuthLayout>
  );
}

const POINTS = [
  { icon: LayoutDashboard, title: "Live overview", text: "Beds, groups and payments by block, updated as students act." },
  { icon: Users, title: "Every role covered", text: "Hall Master, officers, finance, porters and technicians." },
  { icon: ShieldCheck, title: "Access by role", text: "You see only the modules and blocks the Hall Master assigns you." },
];

function BackLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="mb-6 inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text">
      <ArrowLeft className="size-4" aria-hidden /> {children}
    </button>
  );
}
