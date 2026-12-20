import Link from "next/link";
import { ArrowRight, GraduationCap, ShieldCheck } from "lucide-react";
import { Crest } from "@/components/crest";

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col bg-primary text-white">
      <header className="mx-auto flex w-full max-w-6xl items-center gap-3 px-6 py-6">
        <Crest className="size-12" />
        <div>
          <p className="text-lg font-semibold leading-tight">Superannuation Hall</p>
          <p className="text-sm text-white/70">Room Allocation System</p>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-6 pb-16 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="text-accent text-sm font-medium">Smart allocation. Secure stay.</p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight sm:text-5xl">Choose your roommates. Pay to secure your bed.</h1>
          <p className="mt-5 max-w-xl text-base text-white/75">
            Form your room group while the pairing window is open, pick a room in your block, and pay through the official gateway. Your bed is
            only secured once your payment is confirmed.
          </p>
          <ol className="mt-8 grid max-w-xl gap-3 sm:grid-cols-2">
            <li className="rounded-xl bg-white/8 p-4 ring-1 ring-white/15">
              <p className="text-xs text-white/60">Phase 1</p>
              <p className="mt-1 font-medium">Pairing</p>
              <p className="mt-1 text-sm text-white/70">Form a group that matches the room type and choose a room.</p>
            </li>
            <li className="rounded-xl bg-white/8 p-4 ring-1 ring-white/15">
              <p className="text-xs text-white/60">Phase 2</p>
              <p className="mt-1 font-medium">Payment</p>
              <p className="mt-1 text-sm text-white/70">Pay in the app. Confirmation secures your bed automatically.</p>
            </li>
          </ol>
        </div>
        <div className="grid gap-4">
          <Link href="/student/login" className="group flex items-center gap-4 rounded-2xl bg-white p-6 text-text shadow-lg transition-transform hover:-translate-y-0.5">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
              <GraduationCap className="size-6" aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block text-base font-semibold">I&apos;m a student</span>
              <span className="mt-0.5 block text-sm text-text-secondary">Register, form your group, choose a room and pay.</span>
            </span>
            <ArrowRight className="size-5 text-text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <Link href="/login" className="group flex items-center gap-4 rounded-2xl bg-white/10 p-6 ring-1 ring-white/20 transition-colors hover:bg-white/15">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/15">
              <ShieldCheck className="size-6" aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block text-base font-semibold">Hall staff</span>
              <span className="mt-0.5 block text-sm text-white/70">Hall Master, officers, finance, porters and executives.</span>
            </span>
            <ArrowRight className="size-5 text-white/60 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      </main>
      <footer className="px-6 pb-6 text-center text-xs text-white/50">© 2026 Superannuation Hall · Demo build with sample data</footer>
    </div>
  );
}
