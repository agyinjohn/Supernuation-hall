"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, KeyRound } from "lucide-react";
import { Crest } from "@/components/crest";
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
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-primary p-10 text-white lg:flex">
        <Link href="/" className="flex items-center gap-3">
          <Crest className="size-11" />
          <span className="leading-tight">
            <span className="block font-semibold">Superannuation Hall</span>
            <span className="block text-sm text-white/70">Room Allocation System</span>
          </span>
        </Link>
        <div>
          <p className="text-accent text-sm font-medium">Staff portal</p>
          <p className="mt-2 max-w-md text-3xl font-semibold leading-snug">Manage rooms, pairing, payments and allocation in one place.</p>
        </div>
        <p className="text-xs text-white/50">Access is limited to the modules and blocks the Hall Master assigns to you.</p>
      </div>

      <div className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex flex-col items-center text-center lg:hidden">
            <Crest className="size-14" />
            <p className="mt-3 font-semibold">Superannuation Hall</p>
          </div>

          {step === "password" && (
            <form onSubmit={submitPassword} noValidate className="space-y-4">
              <div>
                <h1 className="text-xl font-semibold">Staff sign in</h1>
                <p className="mt-1 text-sm text-text-secondary">Use your hall staff email and password.</p>
              </div>
              <Field label="Email or staff ID">
                {(id) => <Input id={id} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@superannuation.ug.edu.gh" />}
              </Field>
              <Field label="Password">
                {(id) => (
                  <div className="relative">
                    <Input id={id} type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" />
                    <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-text-muted hover:text-text" aria-label={show ? "Hide password" : "Show password"}>
                      {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                )}
              </Field>
              {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
              <div className="flex justify-end">
                <button type="button" onClick={() => { setStep("reset"); setError(null); }} className="text-xs font-medium text-primary hover:underline">
                  Forgot password?
                </button>
              </div>
              <Button type="submit" className="w-full" loading={busy}>Continue</Button>

              <div className="rounded-xl border border-dashed border-border-strong p-3">
                <p className="text-xs font-medium text-text">Demo accounts</p>
                <p className="mt-0.5 text-xs text-text-secondary">Any password of 4+ characters. Code: {DEMO_CODE}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {state.staff.filter((s) => s.active).map((s) => (
                    <button key={s.id} type="button" onClick={() => { setEmail(s.email); setPassword("demo1234"); setError(null); }} className="rounded-md bg-neutral-soft px-2 py-1 text-xs text-text-secondary hover:text-text">
                      {ROLE_LABEL[s.role]}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          )}

          {step === "otp" && (
            <form onSubmit={submitCode} className="space-y-5">
              <button type="button" onClick={() => { setStep("password"); setCode(""); setError(null); }} className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-text">
                <ArrowLeft className="size-3.5" /> Back
              </button>
              <div>
                <span className="mb-3 grid size-10 place-items-center rounded-full bg-primary-soft text-primary"><KeyRound className="size-5" aria-hidden /></span>
                <h1 className="text-xl font-semibold">Enter your sign-in code</h1>
                <p className="mt-1 text-sm text-text-secondary">We sent a 6-digit code by SMS to the phone on your staff account.</p>
              </div>
              <OtpInput value={code} onChange={(v) => { setCode(v); setError(null); }} invalid={!!error} autoFocus />
              {error && <p role="alert" className="text-sm text-danger">{error}</p>}
              <Button type="submit" className="w-full" disabled={code.length < 6}>Sign in</Button>
              <p className="text-center text-xs text-text-secondary">Demo code: {DEMO_CODE}</p>
            </form>
          )}

          {step === "reset" && (
            <div className="space-y-4">
              <button type="button" onClick={() => { setStep("password"); setResetSent(false); }} className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-text">
                <ArrowLeft className="size-3.5" /> Back to sign in
              </button>
              <h1 className="text-xl font-semibold">Reset your password</h1>
              {resetSent ? (
                <p className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">
                  If an account exists for that email, we&apos;ve sent a reset link. Check your inbox.
                </p>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); setResetSent(true); }} className="space-y-4">
                  <Field label="Staff email">{(id) => <Input id={id} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
                  <Button type="submit" className="w-full" disabled={!email.includes("@")}>Send reset link</Button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
