import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getPaymentById, settlePayment } from "@/lib/payments";

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    paymentId?: string;
  };
  const paymentId = body.paymentId?.trim();
  if (!paymentId) {
    return NextResponse.json({ error: "Missing payment." }, { status: 400 });
  }

  const payment = await getPaymentById(paymentId);
  if (!payment || payment.student_id !== session.userId) {
    return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  }

  const status = await settlePayment(paymentId);
  const updated = await getPaymentById(paymentId);

  return NextResponse.json({
    status,
    receiptCode: status === "paid" ? updated?.receipt_code ?? null : null,
  });
}
