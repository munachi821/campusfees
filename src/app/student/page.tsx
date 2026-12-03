import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { loadStudentDashboardData } from "@/lib/student-data";
import { Navbar } from "@/components/Navbar";
import { SignOutButton } from "@/components/SignOutButton";
import { StudentDashboardClient } from "@/components/student/StudentDashboardClient";

async function StudentDashboardContent() {
  const session = await getSessionUser();
  if (!session || session.role !== "student") {
    redirect("/login");
  }

  const data = loadStudentDashboardData(session.userId);
  if (!data) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar
        rightSlot={
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium text-brand-muted sm:inline">
              {data.student.fullName}
            </span>
            <SignOutButton />
          </div>
        }
      />
      <StudentDashboardClient data={data} />
    </div>
  );
}

export default function StudentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background font-mono text-xs uppercase tracking-widest text-brand-muted">
          Loading your class fees...
        </div>
      }
    >
      <StudentDashboardContent />
    </Suspense>
  );
}
