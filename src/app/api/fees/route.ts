import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb, type ClassRow } from "@/lib/db";

interface CreateFeeBody {
  title?: string;
  description?: string;
  amount?: number | string;
  deadline?: string;
}

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "rep") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as CreateFeeBody;
    const title = body.title?.trim() ?? "";
    const description = body.description?.trim() || null;
    const amount = Number(body.amount);
    const deadline = body.deadline?.trim() ?? "";

    if (!title) {
      return NextResponse.json(
        { error: "Fee title is required." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be a valid number greater than zero." },
        { status: 400 }
      );
    }

    if (!deadline) {
      return NextResponse.json(
        { error: "Please set a payment deadline." },
        { status: 400 }
      );
    }

    const db = getDb();
    const classRow = db
      .prepare("SELECT id FROM classes WHERE rep_id = ? LIMIT 1")
      .get(session.userId) as unknown as Pick<ClassRow, "id"> | undefined;

    if (!classRow) {
      return NextResponse.json({ error: "Class not found." }, { status: 404 });
    }

    const feeId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO fees (id, class_id, title, description, amount, deadline)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(feeId, classRow.id, title, description, amount, deadline);

    return NextResponse.json(
      {
        fee: {
          id: feeId,
          title,
          description,
          amount,
          deadline,
          createdAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("create fee error:", error);
    return NextResponse.json(
      { error: "Could not publish fee. Please try again." },
      { status: 500 }
    );
  }
}
