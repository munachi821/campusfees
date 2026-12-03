import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { generateUniqueClassCode } from "@/lib/codes";
import { getDb } from "@/lib/db";

interface SignupRepBody {
  fullName?: string;
  email?: string;
  password?: string;
  school?: string;
  department?: string;
  level?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SignupRepBody;

    const fullName = body.fullName?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    const school = body.school?.trim() ?? "";
    const department = body.department?.trim() ?? "";
    const level = body.level?.trim() ?? "";

    if (!fullName || !email || !password || !school || !department || !level) {
      return NextResponse.json(
        { error: "All fields are required to create your class." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const db = getDb();

    const existingEmail = db
      .prepare("SELECT id FROM users WHERE email = ? LIMIT 1")
      .get(email);

    if (existingEmail) {
      return NextResponse.json(
        { error: "An account with this email already exists. Try signing in." },
        { status: 409 }
      );
    }

    const userId = crypto.randomUUID();
    const classId = crypto.randomUUID();
    const passwordHash = await hashPassword(password);
    const classCode = generateUniqueClassCode(db, department, level);

    db.exec("BEGIN");
    try {
      db.prepare(
        `INSERT INTO users (id, role, full_name, email, password_hash, reg_number, class_id)
         VALUES (?, 'rep', ?, ?, ?, NULL, NULL)`
      ).run(userId, fullName, email, passwordHash);

      db.prepare(
        `INSERT INTO classes (id, rep_id, school, department, level, class_code)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(classId, userId, school, department, level, classCode);

      db.prepare("UPDATE users SET class_id = ? WHERE id = ?").run(
        classId,
        userId
      );

      db.exec("COMMIT");
    } catch (txError) {
      db.exec("ROLLBACK");
      throw txError;
    }

    await setSessionCookie({
      userId,
      role: "rep",
      fullName,
      email,
      classId,
    });

    return NextResponse.json(
      {
        user: { id: userId, role: "rep", fullName, email, classId },
        classInfo: { id: classId, school, department, level, classCode },
        redirectTo: "/rep",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("signup-rep error:", error);
    return NextResponse.json(
      { error: "Could not create your Class Rep account. Please try again." },
      { status: 500 }
    );
  }
}
