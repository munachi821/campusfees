import {
  getDb,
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

export function loadRepDashboardData(repId: string): RepDashboardData | null {
  const db = getDb();

  const repRow = db
    .prepare(
      "SELECT id, full_name, email FROM users WHERE id = ? AND role = 'rep' LIMIT 1"
    )
    .get(repId) as unknown as Pick<UserRow, "id" | "full_name" | "email"> | undefined;

  if (!repRow) return null;

  const classRow = db
    .prepare("SELECT * FROM classes WHERE rep_id = ? LIMIT 1")
    .get(repId) as unknown as ClassRow | undefined;

  if (!classRow) return null;

  const feeRows = db
    .prepare("SELECT * FROM fees WHERE class_id = ? ORDER BY created_at DESC")
    .all(classRow.id) as unknown as FeeRow[];

  const studentRows = db
    .prepare(
      "SELECT id, full_name, reg_number, email, created_at FROM users WHERE class_id = ? AND role = 'student' ORDER BY full_name ASC"
    )
    .all(classRow.id) as unknown as Pick<
    UserRow,
    "id" | "full_name" | "reg_number" | "email" | "created_at"
  >[];

  const paidRows = db
    .prepare(
      "SELECT fee_id, student_id, amount, receipt_code, payment_method, paid_at FROM payments WHERE class_id = ? AND status = 'paid'"
    )
    .all(classRow.id) as unknown as Pick<
    PaymentRow,
    "fee_id" | "student_id" | "amount" | "receipt_code" | "payment_method" | "paid_at"
  >[];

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
      createdAt: f.created_at,
    })),
    students: studentRows.map((s) => ({
      id: s.id,
      fullName: s.full_name,
      regNumber: s.reg_number || "—",
      email: s.email,
      joinedAt: s.created_at,
    })),
    paidPayments: paidRows.map((p) => ({
      feeId: p.fee_id,
      studentId: p.student_id,
      amount: Number(p.amount),
      receiptCode: p.receipt_code,
      paymentMethod: p.payment_method,
      paidAt: p.paid_at,
    })),
  };
}
