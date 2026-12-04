import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { loadRepDashboardData } from "@/lib/rep-data";
import { Navbar } from "@/components/Navbar";
import { UserMenu } from "@/components/UserMenu";
import { RepDashboardClient } from "@/components/rep/RepDashboardClient";

async function RepDashboardContent() {
  const session = await getSessionUser();
  if (!session || session.role !== "rep") {
    redirect("/login");
  }

  const initialData = await loadRepDashboardData(session.userId);
  if (!initialData) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar
        rightSlot={
          <UserMenu
            fullName={initialData.rep.fullName}
            email={initialData.rep.email}
            role="rep"
            subtitle={initialData.classInfo.classCode}
          />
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
