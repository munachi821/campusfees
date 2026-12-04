import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { execute, queryOne, type ClassRow } from "@/lib/db";

interface SignupStudentBody {
  fullName?: string;
  regNumber?: string;
  email?: string;
  password?: string;
  classCode?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SignupStudentBody;

    const fullName = body.fullName?.trim() ?? "";
    const regNumber = body.regNumber?.trim().toUpperCase() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    const classCode = body.classCode?.trim().toUpperCase() ?? "";

    if (!fullName || !regNumber || !email || !password || !classCode) {
      return NextResponse.json(
        { error: "All fields including your Class Code are required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const classRow = await queryOne<ClassRow>(
      "SELECT * FROM classes WHERE LOWER(class_code) = LOWER($1) LIMIT 1",
      [classCode]
    );

    if (!classRow) {
      return NextResponse.json(
        {
          error:
            "No class found with that Class Code. Double-check the code from your Class Rep.",
        },
        { status: 404 }
      );
    }

    const existingEmail = await queryOne<{ id: string }>(
      "SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1",
      [email]
    );

    if (existingEmail) {
      return NextResponse.json(
        { error: "An account with this email already exists. Try signing in." },
        { status: 409 }
      );
    }

    const existingReg = await queryOne<{ id: string }>(
      "SELECT id FROM users WHERE class_id = $1 AND LOWER(reg_number) = LOWER($2) LIMIT 1",
      [classRow.id, regNumber]
    );

    if (existingReg) {
      return NextResponse.json(
        {
          error:
            "This Reg/Matric Number is already registered in this class.",
        },
        { status: 409 }
      );
    }

    const userId = crypto.randomUUID();
    const passwordHash = await hashPassword(password);

    await execute(
      `INSERT INTO users (id, role, full_name, email, password_hash, reg_number, class_id)
       VALUES ($1, 'student', $2, $3, $4, $5, $6)`,
      [userId, fullName, email, passwordHash, regNumber, classRow.id]
    );

    await setSessionCookie({
      userId,
      role: "student",
      fullName,
      email,
      classId: classRow.id,
    });

    return NextResponse.json(
      {
        user: {
          id: userId,
          role: "student",
          fullName,
          regNumber,
          email,
          classId: classRow.id,
        },
        classInfo: {
          id: classRow.id,
          school: classRow.school,
          department: classRow.department,
          level: classRow.level,
          classCode: classRow.class_code,
        },
        redirectTo: "/student",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("signup-student error:", error);
    return NextResponse.json(
      { error: "Could not join class right now. Please try again." },
      { status: 500 }
    );
  }
}
