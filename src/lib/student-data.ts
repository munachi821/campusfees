import {
  getDb,
  type ClassRow,
  type FeeRow,
  type PaymentRow,
  type PaymentStatus,
  type UserRow,
} from "@/lib/db";

export interface StudentFeeItem {
  id: string;
  title: string;
  description: string | null;
  amount: number;
  deadline: string;
  createdAt: string;
  payment: {
    id: string;
    status: PaymentStatus;
    receiptCode: string;
    paidAt: string | null;
    paymentMethod: string | null;
  } | null;
}

export interface StudentDashboardData {
  student: {
    id: string;
    fullName: string;
    regNumber: string;
    email: string;
  };
  classInfo: {
    school: string;
    department: string;
    level: string;
    classCode: string;
    repName: string;
  };
  metrics: {
    totalPaid: number;
    outstanding: number;
    clearedCount: number;
    totalFees: number;
  };
  fees: StudentFeeItem[];
}

export function loadStudentDashboardData(
  studentId: string
): StudentDashboardData | null {
  const db = getDb();

  const student = db
    .prepare(
      "SELECT * FROM users WHERE id = ? AND role = 'student' LIMIT 1"
    )
    .get(studentId) as unknown as UserRow | undefined;

  if (!student || !student.class_id) return null;

  const classRow = db
    .prepare("SELECT * FROM classes WHERE id = ? LIMIT 1")
    .get(student.class_id) as unknown as ClassRow | undefined;

  if (!classRow) return null;

  const rep = db
    .prepare("SELECT full_name FROM users WHERE id = ? LIMIT 1")
    .get(classRow.rep_id) as unknown as { full_name: string } | undefined;

  const feeRows = db
    .prepare("SELECT * FROM fees WHERE class_id = ? ORDER BY deadline ASC")
    .all(classRow.id) as unknown as FeeRow[];

  const paymentRows = db
    .prepare("SELECT * FROM payments WHERE student_id = ?")
    .all(student.id) as unknown as PaymentRow[];

  const paymentByFee = new Map(paymentRows.map((p) => [p.fee_id, p]));

  const fees: StudentFeeItem[] = feeRows.map((fee) => {
    const payment = paymentByFee.get(fee.id);
    return {
      id: fee.id,
      title: fee.title,
      description: fee.description,
      amount: Number(fee.amount),
      deadline: fee.deadline,
      createdAt: fee.created_at,
      payment: payment
        ? {
            id: payment.id,
            status: payment.status,
            receiptCode: payment.receipt_code,
            paidAt: payment.paid_at,
            paymentMethod: payment.payment_method,
          }
        : null,
    };
  });

  const paidFees = fees.filter((f) => f.payment?.status === "paid");
  const totalPaid = paidFees.reduce((sum, f) => sum + f.amount, 0);
  const totalDue = fees.reduce((sum, f) => sum + f.amount, 0);

  return {
    student: {
      id: student.id,
      fullName: student.full_name,
      regNumber: student.reg_number || "—",
      email: student.email,
    },
    classInfo: {
      school: classRow.school,
      department: classRow.department,
      level: classRow.level,
      classCode: classRow.class_code,
      repName: rep?.full_name ?? "Class Rep",
    },
    metrics: {
      totalPaid,
      outstanding: totalDue - totalPaid,
      clearedCount: paidFees.length,
      totalFees: fees.length,
    },
    fees,
  };
}
