import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, QrCode } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { Navbar, BrandWordmark } from "@/components/Navbar";
import { UserMenu } from "@/components/UserMenu";
import { ScrollStatement } from "@/components/landing/ScrollStatement";

const LEDGER_STEPS = [
  {
    index: "01",
    heading: "Share one class code",
    body: "Create your class once and drop the code in your WhatsApp group.",
    meta: "CSC400-T5H",
  },
  {
    index: "02",
    heading: "Students pay & get receipts",
    body: "Every fee shows up automatically with Paystack checkout and a QR receipt.",
    meta: "Instant QR PNG",
  },
  {
    index: "03",
    heading: "Export clearance in one click",
    body: "Filter Paid or Unpaid per fee, search by Reg Number, and download CSV.",
    meta: "CSV Sheet",
  },
];

async function HomeNavActions() {
  const session = await getSessionUser();

  if (session) {
    return (
      <UserMenu
        fullName={session.fullName}
        email={session.email}
        role={session.role}
        showDashboardLink
      />
    );
  }

  return (
    <>
      <Link
        href="/login"
        className="shrink-0 whitespace-nowrap rounded-full border border-border-subtle px-3.5 py-1.5 text-xs font-semibold text-brand-navy transition-colors hover:bg-brand-navy/5 sm:border-0 sm:px-4 sm:py-2 sm:text-sm"
      >
        Sign In
      </Link>
      <Link
        href="/signup/rep"
        className="hidden shrink-0 items-center whitespace-nowrap rounded-full bg-brand-primary px-5 py-2 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-primary-hover active:translate-y-0 sm:inline-flex"
      >
        Create a Class
      </Link>
    </>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-brand-navy">
      <Navbar
        rightSlot={
          <Suspense
            fallback={
              <div className="h-9 w-28 animate-pulse rounded-md bg-background" />
            }
          >
            <HomeNavActions />
          </Suspense>
        }
      />

      <main className="flex-1">
        {/* SCREEN 1: Punchy Hero + Full-Size Uncropped Dashboard */}
        <section className="bg-arch-grid relative bg-surface">
          <div className="mx-auto w-full max-w-[1240px] px-5 pt-10 pb-16 sm:px-8 sm:pt-14 sm:pb-20">
            <div className="mx-auto max-w-5xl text-center">
              <h1 className="animate-rise text-[clamp(2.2rem,4.6vw,4.1rem)] font-extrabold leading-[1.15] tracking-[-0.04em] text-brand-navy">
                <span className="inline-flex flex-wrap items-center justify-center gap-x-2">
                  <span>Track class</span>
                  <span className="inline-flex items-baseline">
                    <span className="inline-block -rotate-2 rounded-full bg-brand-primary px-5 py-0.5 text-white shadow-sm sm:px-6">
                      fees
                    </span>
                    <span className="ml-0.5">,</span>
                  </span>
                </span>
                <span className="mt-2 inline-flex flex-wrap items-center justify-center gap-x-2.5 text-brand-muted/75 sm:whitespace-nowrap">
                  <span>not</span>
                  <span className="inline-block rotate-1 rounded-full bg-[#25D366] px-5 py-0.5 pb-1 text-white shadow-sm sm:px-6">
                    WhatsApp
                  </span>
                  <span>screenshots.</span>
                </span>
              </h1>

              <div className="animate-rise-delay-2 mt-12 flex flex-wrap items-center justify-center gap-5">
                <Link
                  href="/signup/rep"
                  className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-brand-primary-hover active:translate-y-0"
                >
                  Create a Class
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/signup/student"
                  className="inline-flex items-center gap-2 rounded-full border border-brand-navy/20 bg-surface px-7 py-3.5 text-sm font-semibold text-brand-navy transition-all hover:-translate-y-0.5 hover:border-brand-navy hover:bg-background active:translate-y-0"
                >
                  Join with Code
                </Link>
              </div>
            </div>

            {/* Full-Size Uncropped Dashboard Screenshot (Desktop / Tablet) */}
            <div className="animate-rise-delay-3 mx-auto mt-12 hidden w-full sm:mt-16 sm:block">
              <div className="overflow-hidden rounded-2xl border border-brand-navy/12 bg-surface shadow-[0_32px_80px_-24px_rgba(52,64,85,0.24)]">
                <Image
                  src="/dashboard-hero.png"
                  alt="CampusFees Class Rep dashboard"
                  width={1920}
                  height={920}
                  priority
                  sizes="(max-width: 1280px) 100vw, 1200px"
                  className="block h-auto w-full"
                />
              </div>
            </div>

            {/* Mobile-Native Dashboard Preview Card (Phones < 640px) */}
            <div className="animate-rise-delay-3 mx-auto mt-10 w-full sm:hidden">
              <div className="overflow-hidden rounded-2xl border border-brand-navy/12 bg-surface text-left shadow-[0_24px_60px_-20px_rgba(52,64,85,0.22)]">
                <div className="h-1 w-full bg-gradient-to-r from-brand-primary via-brand-lilac to-brand-orchid" />

                <div className="flex items-start justify-between gap-2 p-4">
                  <div>
                    <span className="inline-block rounded bg-brand-orchid/40 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-brand-navy">
                      ESUT
                    </span>
                    <p className="mt-1.5 text-base font-extrabold tracking-tight text-brand-navy">
                      Computer Science &middot; 400L
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md border border-brand-primary/25 bg-brand-primary/[0.06] px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider text-brand-primary">
                    CSC400-T5H
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-px border-y border-border-subtle bg-border-subtle">
                  <div className="bg-surface p-3.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-brand-muted">
                      Collected
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-brand-navy">
                      <span className="mr-0.5 font-sans text-sm font-semibold opacity-80">
                        ₦
                      </span>
                      37,500
                    </p>
                  </div>
                  <div className="bg-surface p-3.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-brand-muted">
                      Clearance
                    </p>
                    <div className="mt-1 flex items-baseline justify-between">
                      <p className="font-mono text-lg font-bold text-status-paid">
                        44%
                      </p>
                      <span className="font-mono text-[11px] text-brand-muted">
                        4/9 paid
                      </span>
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-border-subtle px-4">
                  <div className="flex items-center justify-between py-3 text-xs">
                    <div>
                      <p className="font-semibold text-brand-navy">Chiamaka Osei</p>
                      <p className="font-mono text-[10px] text-brand-muted">
                        2021/CSC/004
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded bg-status-paid-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-status-paid">
                      <span className="h-1.5 w-1.5 rounded-full bg-status-paid" />
                      Paid
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3 text-xs">
                    <div>
                      <p className="font-semibold text-brand-navy">Femi Ogunleye</p>
                      <p className="font-mono text-[10px] text-brand-muted">
                        2021/CSC/045
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded bg-status-unpaid-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-status-unpaid">
                      <span className="h-1.5 w-1.5 rounded-full bg-status-unpaid" />
                      Unpaid
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SCREEN 2: Scroll-Highlighted Statement & 3-Step Ledger */}
        <section className="flex min-h-[85svh] flex-col justify-center bg-brand-navy py-20 text-white">
          <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
            <ScrollStatement text="No more buried screenshots. No more handwritten lists. One code tracks every class fee from payment to clearance." />

            <div className="mt-14 divide-y divide-white/12 border-y border-white/12">
              {LEDGER_STEPS.map((step) => (
                <div
                  key={step.index}
                  className="grid gap-3 py-7 lg:grid-cols-12 lg:items-baseline"
                >
                  <span className="font-mono text-xs font-semibold tracking-widest text-brand-orchid lg:col-span-1">
                    {step.index}
                  </span>
                  <h2 className="text-xl font-bold tracking-tight text-white lg:col-span-4">
                    {step.heading}
                  </h2>
                  <p className="text-sm text-white/70 lg:col-span-5">
                    {step.body}
                  </p>
                  <span className="font-mono text-xs text-brand-lilac lg:col-span-2 lg:text-right">
                    {step.meta}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SCREEN 3: Class Rep vs Student */}
        <section className="bg-surface py-20">
          <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
            <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-brand-navy sm:text-4xl">
              Built for Class Reps and students.
            </h2>

            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              <div className="flex flex-col justify-between rounded-xl border border-border-subtle bg-background p-7 transition-transform duration-200 hover:-translate-y-0.5">
                <div>
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-brand-primary">
                    For Class Reps
                  </span>
                  <h3 className="mt-3 text-2xl font-bold tracking-tight text-brand-navy">
                    Post fees. Export clearance.
                  </h3>
                  <p className="mt-2 text-sm text-brand-muted">
                    Share your class code once, track Paid vs. Unpaid live, and
                    download CSV sheets anytime.
                  </p>

                  <div className="mt-6 flex items-center justify-between rounded-lg border border-border-subtle bg-surface px-4 py-3">
                    <span className="font-mono text-xs text-brand-muted">
                      Class Code
                    </span>
                    <span className="rounded bg-brand-primary/10 px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-brand-primary">
                      CSC400-T5H
                    </span>
                  </div>
                </div>

                <div className="mt-7 border-t border-border-subtle pt-5">
                  <Link
                    href="/signup/rep"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-primary hover:text-brand-primary-hover"
                  >
                    Create a Class
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-border-subtle bg-background p-7 transition-transform duration-200 hover:-translate-y-0.5">
                <div>
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-brand-navy">
                    For Students
                  </span>
                  <h3 className="mt-3 text-2xl font-bold tracking-tight text-brand-navy">
                    Pay online. Keep your QR receipt.
                  </h3>
                  <p className="mt-2 text-sm text-brand-muted">
                    Join with your class code, pay with Paystack, and download
                    permanent PNG receipts.
                  </p>

                  <div className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-border-subtle bg-surface px-4 py-3">
                    <div>
                      <p className="text-xs font-bold text-brand-navy">
                        Departmental Dues &mdash; ₦3,500
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-status-paid">
                        Paid &middot; CF-8A92-K4M1
                      </p>
                    </div>
                    <QrCode className="h-8 w-8 shrink-0 text-brand-navy" />
                  </div>
                </div>

                <div className="mt-7 border-t border-border-subtle pt-5">
                  <Link
                    href="/signup/student"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-navy hover:text-brand-primary"
                  >
                    Join with Code
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-brand-navy-deep text-white">
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-3xl">
              Ready for a cleaner semester?
            </h2>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/signup/rep"
                className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover"
              >
                Create a Class
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/signup/student"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Join Class
              </Link>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center">
            <BrandWordmark dark />
            <div className="flex flex-wrap items-center gap-6 text-xs text-white/60">
              <Link href="/signup/rep" className="hover:text-white">
                Class Rep
              </Link>
              <Link href="/signup/student" className="hover:text-white">
                Student
              </Link>
              <Link href="/login" className="hover:text-white">
                Sign In
              </Link>
              <span>&copy; 2026 CampusFees</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
