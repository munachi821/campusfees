import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDb, type ClassRow } from "@/lib/db";
import { Navbar } from "@/components/Navbar";
import { SignOutButton } from "@/components/SignOutButton";

async function RepShellContent() {
  const session = await getSessionUser();
  if (!session || session.role !== "rep") {
    redirect("/login");
  }

  const db = getDb();
  const classRow = db
    .prepare("SELECT * FROM classes WHERE rep_id = ? LIMIT 1")
    .get(session.userId) as unknown as ClassRow | undefined;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar
        rightSlot={
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium text-brand-muted sm:inline">
              {session.fullName}
            </span>
            <SignOutButton />
          </div>
        }
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-sm sm:p-8">
          <span className="inline-flex rounded-full bg-brand-primary/10 px-3 py-1 text-xs font-semibold text-brand-primary">
            Class Rep Account Active
          </span>
          <h1 className="mt-3 text-2xl font-bold text-brand-navy">
            Welcome, {session.fullName}
          </h1>

          {classRow && (
            <div className="mt-5 rounded-xl bg-brand-navy p-5 text-white">
              <p className="text-xs font-medium uppercase tracking-wider text-brand-orchid">
                {classRow.school} &middot; {classRow.department} ({classRow.level})
              </p>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm text-brand-lilac">Your Class Code:</span>
                <span className="font-mono text-2xl font-bold tracking-widest text-white">
                  {classRow.class_code}
                </span>
              </div>
            </div>
          )}

          <p className="mt-5 text-sm text-brand-muted">
            Phase 3 auth &amp; class creation is verified! In{" "}
            <strong className="text-brand-navy">Phase 4</strong>, we&apos;ll
            replace this stub with the full Rep Dashboard (fee publishing,
            one-click WhatsApp invite copy, Paid/Unpaid roster filters, and CSV
            clearance export).
          </p>
        </div>
      </main>
    </div>
  );
}

export default function RepPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-brand-muted">
          Loading Class Rep dashboard...
        </div>
      }
    >
      <RepShellContent />
    </Suspense>
  );
}
