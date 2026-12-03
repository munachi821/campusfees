import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, QrCode } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { Navbar, BrandWordmark } from "@/components/Navbar";
import { SignOutButton } from "@/components/SignOutButton";
import { InteractiveHeroStage } from "@/components/landing/InteractiveHeroStage";
import { ScrollStatement } from "@/components/landing/ScrollStatement";

const LEDGER_STEPS = [
  {
    index: "01",
    heading: "Generate one class code",
    body: "The Class Rep enters School, Department, and Level once. CampusFees issues a unique code like CSC300-4K9 to drop in the class WhatsApp group.",
    meta: "10 seconds to set up",
  },
  {
    index: "02",
    heading: "Publish fees to every joined student",
    body: "Post departmental dues, handouts, lab manuals, or project levies with an amount and deadline. Every joined student automatically starts as Unpaid until payment clears.",
    meta: "Zero manual entry",
  },
  {
    index: "03",
    heading: "Export clearance in one click",
    body: "Pick any fee, filter Paid or Unpaid, search by Reg Number, and download a clean CSV clearance sheet. Students keep a permanent downloadable QR receipt.",
    meta: "CSV + PNG receipt",
  },
];

async function HomeNavActions() {
  const session = await getSessionUser();

  if (session) {
    const dashboardHref = session.role === "rep" ? "/rep" : "/student";
    return (
      <>
        <span className="hidden items-center gap-2 text-xs font-medium text-brand-muted md:inline-flex">
          <span className="font-semibold text-brand-navy">{session.fullName}</span>
          <span className="rounded bg-brand-orchid/40 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-brand-navy">
            {session.role === "rep" ? "Class Rep" : "Student"}
          </span>
        </span>
        <Link
          href={dashboardHref}
          className="inline-flex items-center gap-1.5 rounded-md bg-brand-primary px-4 py-2 text-xs font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-primary-hover active:translate-y-0 sm:text-sm"
        >
          Dashboard
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <SignOutButton />
      </>
    );
  }

  return (
    <>
      <Link
        href="/login"
        className="rounded-md px-3.5 py-2 text-sm font-semibold text-brand-navy transition-colors hover:bg-brand-navy/5"
      >
        Sign In
      </Link>
      <Link
        href="/signup/rep"
        className="inline-flex items-center gap-1.5 rounded-md bg-brand-primary px-4 py-2 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-primary-hover active:translate-y-0"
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
              <div className="h-9 w-32 animate-pulse rounded-md bg-background" />
            }
          >
            <HomeNavActions />
          </Suspense>
        }
      />

      <main className="flex-1">
        {/* SCREEN 1: Full-Viewport Editorial Hero */}
        <section className="bg-arch-grid relative flex min-h-[calc(100svh-4rem)] flex-col justify-between bg-surface">
          <div className="mx-auto grid w-full max-w-[1280px] flex-1 items-center gap-12 px-5 py-14 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:py-16">
            {/* Left Editorial Column */}
            <div className="lg:col-span-6">
              <p className="animate-rise font-mono text-xs font-semibold uppercase tracking-[0.16em] text-brand-primary">
                University Non-Tuition Fee Ledger
              </p>

              <h1 className="animate-rise-delay-1 mt-4 text-[clamp(2.5rem,4.6vw,4.15rem)] font-extrabold leading-[1.04] tracking-[-0.04em] text-brand-navy">
                Class fee tracking for university reps and students.
              </h1>

              <p className="animate-rise-delay-2 mt-6 max-w-lg text-[17px] leading-[1.6] text-brand-muted">
                One class code connects every student to departmental dues,
                handouts, lab manuals, and project levies — with live Paid and
                Unpaid tracking, digital QR receipts, and instant CSV clearance
                sheets.
              </p>

              <div className="animate-rise-delay-2 mt-9 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/signup/rep"
                  className="inline-flex items-center gap-2 rounded-md bg-brand-primary px-6 py-3.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-primary-hover active:translate-y-0"
                >
                  Create a Class
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/signup/student"
                  className="inline-flex items-center gap-2 rounded-md border border-brand-navy/25 bg-surface px-6 py-3.5 text-sm font-semibold text-brand-navy transition-all hover:-translate-y-0.5 hover:border-brand-navy hover:bg-background active:translate-y-0"
                >
                  Join with Class Code
                </Link>
              </div>
            </div>

            {/* Right Interactive Product Stage */}
            <div className="animate-rise-delay-3 lg:col-span-6">
              <InteractiveHeroStage />
            </div>
          </div>

          {/* Docked Fact Bar */}
          <div className="border-t border-border-subtle bg-surface/95">
            <div className="mx-auto grid max-w-[1280px] grid-cols-1 divide-y divide-border-subtle px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8">
              <div className="flex items-baseline justify-between py-4 sm:pr-6">
                <span className="font-mono text-xs uppercase tracking-wider text-brand-muted">
                  Onboarding
                </span>
                <span className="text-sm font-semibold text-brand-navy">
                  1 Class Code per Semester
                </span>
              </div>
              <div className="flex items-baseline justify-between py-4 sm:px-6">
                <span className="font-mono text-xs uppercase tracking-wider text-brand-muted">
                  Reconciliation
                </span>
                <span className="text-sm font-semibold text-brand-navy">
                  Auto Paid / Unpaid Roster
                </span>
              </div>
              <div className="flex items-baseline justify-between py-4 sm:pl-6">
                <span className="font-mono text-xs uppercase tracking-wider text-brand-muted">
                  Proof &amp; Export
                </span>
                <span className="text-sm font-semibold text-brand-navy">
                  QR Receipt PNG &amp; CSV Sheet
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* SCREEN 2: Scroll-Highlighted Statement & Hairline Ledger on Deep Navy */}
        <section className="flex min-h-[100svh] flex-col justify-center bg-brand-navy py-24 text-white">
          <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-brand-lilac">
              Why CampusFees Exists
            </p>

            <div className="mt-6">
              <ScrollStatement text="No more buried WhatsApp transfer screenshots. No more handwritten clearance lists. One class code tracks every due, handout, and lab manual from payment to clearance." />
            </div>

            {/* Architectural Hairline Ledger Rows (zero cliché cards) */}
            <div className="mt-16 divide-y divide-white/12 border-y border-white/12">
              {LEDGER_STEPS.map((step) => (
                <div
                  key={step.index}
                  className="grid gap-4 py-8 lg:grid-cols-12 lg:items-baseline"
                >
                  <span className="font-mono text-xs font-semibold tracking-widest text-brand-orchid lg:col-span-1">
                    {step.index}
                  </span>
                  <h2 className="text-xl font-bold tracking-tight text-white lg:col-span-4">
                    {step.heading}
                  </h2>
                  <p className="text-sm leading-relaxed text-white/72 lg:col-span-5">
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

        {/* SCREEN 3: Two-Track Split — Class Rep vs Student */}
        <section className="flex min-h-[100svh] flex-col justify-center bg-surface py-24">
          <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-brand-primary">
                Two Roles, One Shared Ledger
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-brand-navy sm:text-4xl">
                Built for the Class Rep collecting and the student paying.
              </h2>
            </div>

            <div className="mt-14 grid gap-8 lg:grid-cols-2">
              {/* Track A: Class Rep */}
              <div className="flex flex-col justify-between rounded-lg border border-border-subtle bg-background p-8 transition-transform duration-200 hover:-translate-y-0.5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-brand-primary">
                      For Class Reps
                    </span>
                    <span className="rounded bg-brand-orchid/45 px-2.5 py-1 font-mono text-[11px] font-semibold text-brand-navy">
                      Instant Code
                    </span>
                  </div>

                  <h3 className="mt-4 text-2xl font-bold tracking-tight text-brand-navy">
                    Post once. Track every student live.
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-brand-muted">
                    Create a class for your department and level, publish every
                    semester levy in seconds, filter by Paid or Unpaid per fee,
                    search by Reg Number, and export a clean CSV clearance list.
                  </p>

                  {/* Crisp Mini WhatsApp Code Snippet */}
                  <div className="mt-7 rounded-md border border-brand-navy/12 bg-surface p-4">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-brand-muted">
                      Ready to paste in class group
                    </p>
                    <p className="mt-2 font-mono text-xs leading-relaxed text-brand-navy">
                      Join CSC 300L on CampusFees with code{" "}
                      <span className="rounded bg-brand-primary/10 px-1.5 py-0.5 font-bold text-brand-primary">
                        CSC300-4K9
                      </span>{" "}
                      to pay Departmental Dues and download your QR receipt.
                    </p>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-border-subtle">
                  <Link
                    href="/signup/rep"
                    className="inline-flex items-center gap-2 text-sm font-bold text-brand-primary transition-colors hover:text-brand-primary-hover"
                  >
                    Create a Class as Rep
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {/* Track B: Student */}
              <div className="flex flex-col justify-between rounded-lg border border-border-subtle bg-background p-8 transition-transform duration-200 hover:-translate-y-0.5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-brand-navy">
                      For Students
                    </span>
                    <span className="rounded bg-status-paid-bg px-2.5 py-1 font-mono text-[11px] font-semibold text-status-paid">
                      Permanent Receipt
                    </span>
                  </div>

                  <h3 className="mt-4 text-2xl font-bold tracking-tight text-brand-navy">
                    Pay online. Keep your QR receipt forever.
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-brand-muted">
                    Join once with your Reg Number and Class Code. Every fee
                    your rep posts appears immediately with clear Paid and
                    Unpaid badges, instant Paystack checkout, and a downloadable
                    PNG receipt.
                  </p>

                  {/* Crisp Mini Receipt Artifact */}
                  <div className="mt-7 flex items-center justify-between gap-4 rounded-md border border-brand-navy/12 bg-surface p-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-status-paid" />
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-status-paid">
                          Payment Cleared
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-brand-navy">
                        Departmental Dues &mdash; ₦3,500
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-brand-muted">
                        2022/CSC/041 &middot; CF-8A92-K4M1
                      </p>
                    </div>
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-background text-brand-navy">
                      <QrCode className="h-7 w-7" />
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-border-subtle">
                  <Link
                    href="/signup/student"
                    className="inline-flex items-center gap-2 text-sm font-bold text-brand-navy transition-colors hover:text-brand-primary"
                  >
                    Join with Class Code
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* SCREEN 4: Combined Closing & Footer */}
      <footer className="bg-brand-navy-deep text-white">
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between px-5 py-20 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-brand-orchid">
                Start This Semester Clean
              </p>
              <h2 className="mt-4 text-3xl font-extrabold leading-[1.08] tracking-[-0.035em] text-white sm:text-5xl">
                Set up your class ledger in under thirty seconds.
              </h2>
            </div>
            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
              <Link
                href="/signup/rep"
                className="inline-flex items-center gap-2 rounded-md bg-brand-primary px-6 py-3.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-primary-hover"
              >
                Create a Class
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/signup/student"
                className="inline-flex items-center gap-2 rounded-md border border-white/20 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Join Class
              </Link>
            </div>
          </div>

          <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center">
            <BrandWordmark dark />
            <div className="flex flex-wrap items-center gap-6 text-xs text-white/60">
              <Link href="/signup/rep" className="hover:text-white">
                Class Rep Signup
              </Link>
              <Link href="/signup/student" className="hover:text-white">
                Student Signup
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
