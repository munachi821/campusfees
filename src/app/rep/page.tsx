import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { loadRepDashboardData } from "@/lib/rep-data";
import { Navbar } from "@/components/Navbar";
import { SignOutButton } from "@/components/SignOutButton";
import { RepDashboardClient } from "@/components/rep/RepDashboardClient";

async function RepDashboardContent() {
  const session = await getSessionUser();
  if (!session || session.role !== "rep") {
    redirect("/login");
  }

  const initialData = loadRepDashboardData(session.userId);
  if (!initialData) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar
        rightSlot={
          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-xs font-semibold text-brand-muted sm:inline">
              {initialData.classInfo.classCode}
            </span>
            <SignOutButton />
          </div>
        }
      />
      <RepDashboardClient initialData={initialData} />
    </div>
  );
}

export default function RepPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background font-mono text-xs uppercase tracking-widest text-brand-muted">
          Loading Class Rep dashboard...
        </div>
      }
    >
      <RepDashboardContent />
    </Suspense>
  );
}
