import {
  queryOne,
  queryRows,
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

export async function loadStudentDashboardData(
  studentId: string
): Promise<StudentDashboardData | null> {
  const student = await queryOne<UserRow>(
    "SELECT * FROM users WHERE id = $1 AND role = 'student' LIMIT 1",
    [studentId]
  );

  if (!student || !student.class_id) return null;

  const classRow = await queryOne<ClassRow>(
    "SELECT * FROM classes WHERE id = $1 LIMIT 1",
    [student.class_id]
  );

  if (!classRow) return null;

  const [rep, feeRows, paymentRows] = await Promise.all([
    queryOne<{ full_name: string }>(
      "SELECT full_name FROM users WHERE id = $1 LIMIT 1",
      [classRow.rep_id]
    ),
    queryRows<FeeRow>(
      "SELECT * FROM fees WHERE class_id = $1 ORDER BY deadline ASC",
      [classRow.id]
    ),
    queryRows<PaymentRow>(
      "SELECT * FROM payments WHERE student_id = $1",
      [student.id]
    ),
  ]);

  const paymentByFee = new Map(paymentRows.map((p) => [p.fee_id, p]));

  const fees: StudentFeeItem[] = feeRows.map((fee) => {
    const payment = paymentByFee.get(fee.id);
    return {
      id: fee.id,
      title: fee.title,
      description: fee.description,
      amount: Number(fee.amount),
      deadline: fee.deadline,
      createdAt: String(fee.created_at),
      payment: payment
        ? {
            id: payment.id,
            status: payment.status,
            receiptCode: payment.receipt_code,
            paidAt: payment.paid_at ? String(payment.paid_at) : null,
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
