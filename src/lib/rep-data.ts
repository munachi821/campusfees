import {
  queryOne,
  queryRows,
  type ClassRow,
  type FeeRow,
  type PaymentRow,
  type UserRow,
} from "@/lib/db";

export interface RepDashboardData {
  rep: {
    id: string;
    fullName: string;
    email: string;
  };
  classInfo: {
    id: string;
    school: string;
    department: string;
    level: string;
    classCode: string;
  };
  metrics: {
    totalCollected: number;
    studentsCount: number;
    feesCount: number;
  };
  fees: {
    id: string;
    title: string;
    description: string | null;
    amount: number;
    deadline: string;
    createdAt: string;
  }[];
  students: {
    id: string;
    fullName: string;
    regNumber: string;
    email: string;
    joinedAt: string;
  }[];
  paidPayments: {
    feeId: string;
    studentId: string;
    amount: number;
    receiptCode: string;
    paymentMethod: string | null;
    paidAt: string | null;
  }[];
}

export async function loadRepDashboardData(
  repId: string
): Promise<RepDashboardData | null> {
  const repRow = await queryOne<Pick<UserRow, "id" | "full_name" | "email">>(
    "SELECT id, full_name, email FROM users WHERE id = $1 AND role = 'rep' LIMIT 1",
    [repId]
  );

  if (!repRow) return null;

  const classRow = await queryOne<ClassRow>(
    "SELECT * FROM classes WHERE rep_id = $1 LIMIT 1",
    [repId]
  );

  if (!classRow) return null;

  const [feeRows, studentRows, paidRows] = await Promise.all([
    queryRows<FeeRow>(
      "SELECT * FROM fees WHERE class_id = $1 ORDER BY created_at DESC",
      [classRow.id]
    ),
    queryRows<Pick<UserRow, "id" | "full_name" | "reg_number" | "email" | "created_at">>(
      "SELECT id, full_name, reg_number, email, created_at FROM users WHERE class_id = $1 AND role = 'student' ORDER BY full_name ASC",
      [classRow.id]
    ),
    queryRows<
      Pick<
        PaymentRow,
        "fee_id" | "student_id" | "amount" | "receipt_code" | "payment_method" | "paid_at"
      >
    >(
      "SELECT fee_id, student_id, amount, receipt_code, payment_method, paid_at FROM payments WHERE class_id = $1 AND status = 'paid'",
      [classRow.id]
    ),
  ]);

  const totalCollected = paidRows.reduce((sum, p) => sum + Number(p.amount), 0);

  return {
    rep: {
      id: repRow.id,
      fullName: repRow.full_name,
      email: repRow.email,
    },
    classInfo: {
      id: classRow.id,
      school: classRow.school,
      department: classRow.department,
      level: classRow.level,
      classCode: classRow.class_code,
    },
    metrics: {
      totalCollected,
      studentsCount: studentRows.length,
      feesCount: feeRows.length,
    },
    fees: feeRows.map((f) => ({
      id: f.id,
      title: f.title,
      description: f.description,
      amount: Number(f.amount),
      deadline: f.deadline,
      createdAt: String(f.created_at),
    })),
    students: studentRows.map((s) => ({
      id: s.id,
      fullName: s.full_name,
      regNumber: s.reg_number || "—",
      email: s.email,
      joinedAt: String(s.created_at),
    })),
    paidPayments: paidRows.map((p) => ({
      feeId: p.fee_id,
      studentId: p.student_id,
      amount: Number(p.amount),
      receiptCode: p.receipt_code,
      paymentMethod: p.payment_method,
      paidAt: p.paid_at ? String(p.paid_at) : null,
    })),
  };
}
