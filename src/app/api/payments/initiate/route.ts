import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { generateReceiptCode } from "@/lib/codes";
import { getDb, type FeeRow, type PaymentRow, type UserRow } from "@/lib/db";
import { settlePayment } from "@/lib/payments";
import {
  initializePaystackTransaction,
  isPaystackConfigured,
} from "@/lib/paystack";
import { createInvoice } from "@/lib/tranzakt";

function getAppOrigin(request: Request): string {
  return process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
}

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "student") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as { feeId?: string };
    const feeId = body.feeId?.trim();
    if (!feeId) {
      return NextResponse.json({ error: "Missing fee." }, { status: 400 });
    }

    const db = getDb();
    const student = db
      .prepare("SELECT * FROM users WHERE id = ? AND role = 'student' LIMIT 1")
      .get(session.userId) as unknown as UserRow | undefined;

    if (!student || !student.class_id) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const fee = db
      .prepare("SELECT * FROM fees WHERE id = ? AND class_id = ? LIMIT 1")
      .get(feeId, student.class_id) as unknown as FeeRow | undefined;

    if (!fee) {
      return NextResponse.json(
        { error: "This fee does not belong to your class." },
        { status: 404 }
      );
    }

    let payment = db
      .prepare(
        "SELECT * FROM payments WHERE fee_id = ? AND student_id = ? LIMIT 1"
      )
      .get(fee.id, student.id) as unknown as PaymentRow | undefined;

    // A previous attempt may have been paid without the callback completing.
    if (payment && payment.status !== "paid") {
      const result = await settlePayment(payment.id);
      if (result === "paid") {
        return NextResponse.json({ alreadyPaid: true, paymentId: payment.id });
      }
    }

    if (payment?.status === "paid") {
      return NextResponse.json(
        { error: "You have already paid this fee.", alreadyPaid: true },
        { status: 409 }
      );
    }

    if (!payment) {
      const paymentId = crypto.randomUUID();
      db.prepare(
        `INSERT INTO payments (id, fee_id, student_id, class_id, amount, status, receipt_code)
         VALUES (?, ?, ?, ?, ?, 'pending', ?)`
      ).run(
        paymentId,
        fee.id,
        student.id,
        student.class_id,
        fee.amount,
        generateReceiptCode()
      );
      payment = db
        .prepare("SELECT * FROM payments WHERE id = ?")
        .get(paymentId) as unknown as PaymentRow;
    }

    const callBackUrl = `${getAppOrigin(request)}/payment/callback?ref=${payment.id}`;

    // Primary gateway: Paystack Test/Live Popup Modal
    if (isPaystackConfigured()) {
      const reference = `CFPAY-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
      const tx = await initializePaystackTransaction({
        email: student.email,
        amountNgn: Number(fee.amount),
        reference,
        callbackUrl: callBackUrl,
        metadata: {
          paymentId: payment.id,
          feeId: fee.id,
          feeTitle: fee.title,
          studentId: student.id,
          studentName: student.full_name,
          regNumber: student.reg_number ?? "",
        },
      });

      db.prepare(
        `UPDATE payments
         SET tranzakt_invoice_id = ?, tranzakt_payment_url = ?, status = 'pending', amount = ?
         WHERE id = ?`
      ).run(tx.reference, tx.authorizationUrl, fee.amount, payment.id);

      return NextResponse.json({
        mode: "paystack",
        paymentId: payment.id,
        reference: tx.reference,
        accessCode: tx.accessCode,
        paymentUrl: tx.authorizationUrl,
      });
    }

    // Fallback: Tranzakt or local simulator
    const invoice = await createInvoice({
      title: fee.title,
      amount: Number(fee.amount),
      payerName: student.full_name,
      payerEmail: student.email,
      callBackUrl,
      metadata: {
        paymentId: payment.id,
        feeId: fee.id,
        studentId: student.id,
        regNumber: student.reg_number ?? "",
      },
    });

    db.prepare(
      `UPDATE payments
       SET tranzakt_invoice_id = ?, tranzakt_payment_url = ?, status = 'pending', amount = ?
       WHERE id = ?`
    ).run(invoice.invoiceId, invoice.paymentUrl, fee.amount, payment.id);

    return NextResponse.json({
      paymentId: payment.id,
      paymentUrl: invoice.paymentUrl,
      mode: invoice.mode,
    });
  } catch (error) {
    console.error("initiate payment error:", error);
    const message =
      error instanceof Error ? error.message : "Could not start payment.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
