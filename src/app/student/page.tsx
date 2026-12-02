import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDb, type ClassRow, type UserRow } from "@/lib/db";
import { Navbar } from "@/components/Navbar";
import { SignOutButton } from "@/components/SignOutButton";

async function StudentShellContent() {
  const session = await getSessionUser();
  if (!session || session.role !== "student") {
    redirect("/login");
  }

  const db = getDb();
  const userRow = db
    .prepare("SELECT * FROM users WHERE id = ? LIMIT 1")
    .get(session.userId) as unknown as UserRow | undefined;

  const classRow = userRow?.class_id
    ? (db
        .prepare("SELECT * FROM classes WHERE id = ? LIMIT 1")
        .get(userRow.class_id) as unknown as ClassRow | undefined)
    : undefined;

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
          <span className="inline-flex rounded-full bg-brand-orchid/40 px-3 py-1 text-xs font-semibold text-brand-navy">
            Student Account Active
          </span>
          <h1 className="mt-3 text-2xl font-bold text-brand-navy">
            Welcome, {session.fullName}
          </h1>

          <div className="mt-5 grid gap-4 rounded-xl border border-border-subtle bg-background p-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                Reg / Matric Number
              </p>
              <p className="mt-1 font-mono text-base font-bold text-brand-navy">
                {userRow?.reg_number || "—"}
              </p>
            </div>
            {classRow && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Joined Class ({classRow.class_code})
                </p>
                <p className="mt-1 text-sm font-semibold text-brand-navy">
                  {classRow.department} &middot; {classRow.level} ({classRow.school})
                </p>
              </div>
            )}
          </div>

          <p className="mt-5 text-sm text-brand-muted">
            Phase 3 student onboarding is verified! In{" "}
            <strong className="text-brand-navy">Phase 5 &amp; Phase 6</strong>,
            this page will display all active class fees, Tranzakt checkout, and
            your permanent downloadable QR receipts.
          </p>
        </div>
      </main>
    </div>
  );
}

export default function StudentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-brand-muted">
          Loading Student dashboard...
        </div>
      }
    >
      <StudentShellContent />
    </Suspense>
  );
}
