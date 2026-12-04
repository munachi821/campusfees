import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { loadRepDashboardData } from "@/lib/rep-data";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "rep") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await loadRepDashboardData(session.userId);
  if (!data) {
    return NextResponse.json({ error: "Class not found" }, { status: 404 });
  }

  return NextResponse.json(data);
}
