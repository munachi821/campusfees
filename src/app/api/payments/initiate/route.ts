import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { generateReceiptCode } from "@/lib/codes";
import {
  execute,
  queryOne,
  type FeeRow,
  type PaymentRow,
  type UserRow,
} from "@/lib/db";
import {
  createBachsCheckoutSession,
  isBachsConfigured,
} from "@/lib/bachs";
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

    const student = await queryOne<UserRow>(
      "SELECT * FROM users WHERE id = $1 AND role = 'student' LIMIT 1",
      [session.userId]
    );

    if (!student || !student.class_id) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const fee = await queryOne<FeeRow>(
      "SELECT * FROM fees WHERE id = $1 AND class_id = $2 LIMIT 1",
      [feeId, student.class_id]
    );

    if (!fee) {
      return NextResponse.json(
        { error: "This fee does not belong to your class." },
        { status: 404 }
      );
    }

    let payment = await queryOne<PaymentRow>(
      "SELECT * FROM payments WHERE fee_id = $1 AND student_id = $2 LIMIT 1",
      [fee.id, student.id]
    );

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
      await execute(
        `INSERT INTO payments (id, fee_id, student_id, class_id, amount, status, receipt_code)
         VALUES ($1, $2, $3, $4, $5, 'pending', $6)`,
        [
          paymentId,
          fee.id,
          student.id,
          student.class_id,
          fee.amount,
          generateReceiptCode(),
        ]
      );
      payment = await queryOne<PaymentRow>(
        "SELECT * FROM payments WHERE id = $1",
        [paymentId]
      );
    }

    if (!payment) {
      return NextResponse.json(
        { error: "Could not create payment record." },
        { status: 500 }
      );
    }

    const origin = getAppOrigin(request);
    const callBackUrl = `${origin}/payment/callback?ref=${payment.id}`;

    // Primary gateway: Bachs Checkout (when BACHS_API_KEY is configured)
    if (isBachsConfigured()) {
      const session = await createBachsCheckoutSession({
        amountNgn: Number(fee.amount),
        title: fee.title,
        email: student.email,
        name: student.full_name,
        successUrl: callBackUrl,
        cancelUrl: `${origin}/student`,
        metadata: {
          paymentId: payment.id,
          feeId: fee.id,
          feeTitle: fee.title,
          studentId: student.id,
          regNumber: student.reg_number ?? "",
        },
      });

      await execute(
        `UPDATE payments
         SET tranzakt_invoice_id = $1, tranzakt_payment_url = $2, status = 'pending', amount = $3
         WHERE id = $4`,
        [`BACHS:${session.sessionId}`, session.checkoutUrl, fee.amount, payment.id]
      );

      return NextResponse.json({
        mode: "bachs",
        paymentId: payment.id,
        sessionId: session.sessionId,
        paymentUrl: session.checkoutUrl,
      });
    }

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

      await execute(
        `UPDATE payments
         SET tranzakt_invoice_id = $1, tranzakt_payment_url = $2, status = 'pending', amount = $3
         WHERE id = $4`,
        [tx.reference, tx.authorizationUrl, fee.amount, payment.id]
      );

      return NextResponse.json({
        mode: "paystack",
        paymentId: payment.id,
        reference: tx.reference,
        accessCode: tx.accessCode,
        paymentUrl: tx.authorizationUrl,
      });
    }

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

    await execute(
      `UPDATE payments
       SET tranzakt_invoice_id = $1, tranzakt_payment_url = $2, status = 'pending', amount = $3
       WHERE id = $4`,
      [invoice.invoiceId, invoice.paymentUrl, fee.amount, payment.id]
    );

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
