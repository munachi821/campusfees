import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { loadStudentDashboardData } from "@/lib/student-data";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await loadStudentDashboardData(session.userId);
  if (!data) {
    return NextResponse.json({ error: "Class not found" }, { status: 404 });
  }

  return NextResponse.json(data);
}
