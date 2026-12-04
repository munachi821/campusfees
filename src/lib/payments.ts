import { verifyBachsCheckoutSession } from "@/lib/bachs";
import { execute, queryOne, type PaymentRow } from "@/lib/db";
import { verifyPaystackTransaction } from "@/lib/paystack";
import { verifyInvoice } from "@/lib/tranzakt";

export type SettleResult = "paid" | "pending" | "failed" | "not_found";

export async function getPaymentById(
  paymentId: string
): Promise<PaymentRow | undefined> {
  return queryOne<PaymentRow>("SELECT * FROM payments WHERE id = $1 LIMIT 1", [
    paymentId,
  ]);
}

export async function getPaymentByInvoiceId(
  invoiceId: string
): Promise<PaymentRow | undefined> {
  return queryOne<PaymentRow>(
    "SELECT * FROM payments WHERE tranzakt_invoice_id = $1 LIMIT 1",
    [invoiceId]
  );
}

/**
 * Verifies the real status with the payment gateway (Paystack, Tranzakt, or
 * sandbox simulator) and updates Postgres. The browser's word is never trusted.
 */
export async function settlePayment(paymentId: string): Promise<SettleResult> {
  const payment = await getPaymentById(paymentId);
  if (!payment) return "not_found";
  if (payment.status === "paid") return "paid";
  if (!payment.tranzakt_invoice_id) return "pending";

  const ref = payment.tranzakt_invoice_id;

  if (ref.startsWith("BACHS:")) {
    const sessionId = ref.slice("BACHS:".length);
    const verified = await verifyBachsCheckoutSession(sessionId);

    if (verified.status === "paid") {
      await execute(
        `UPDATE payments
         SET status = 'paid',
             paid_at = COALESCE(paid_at, NOW()),
             payment_method = $1
         WHERE id = $2 AND status != 'paid'`,
        [verified.paymentMethod ?? "Bachs", payment.id]
      );
      return "paid";
    }

    if (verified.status === "failed") {
      await execute(
        "UPDATE payments SET status = 'failed' WHERE id = $1 AND status != 'paid'",
        [payment.id]
      );
      return "failed";
    }

    return "pending";
  }

  if (ref.startsWith("CFPAY-")) {
    const verified = await verifyPaystackTransaction(ref);

    if (
      verified.status === "paid" &&
      verified.amountNgn !== null &&
      verified.amountNgn + 0.01 >= Number(payment.amount)
    ) {
      await execute(
        `UPDATE payments
         SET status = 'paid',
             paid_at = COALESCE(paid_at, NOW()),
             payment_method = $1
         WHERE id = $2 AND status != 'paid'`,
        [verified.channel ?? "Paystack", payment.id]
      );
      return "paid";
    }

    if (verified.status === "failed") {
      await execute(
        "UPDATE payments SET status = 'failed' WHERE id = $1 AND status != 'paid'",
        [payment.id]
      );
      return "failed";
    }

    return "pending";
  }

  const verified = await verifyInvoice(ref);

  if (verified.status === "paid") {
    await execute(
      `UPDATE payments
       SET status = 'paid',
           paid_at = COALESCE(paid_at, NOW()),
           payment_method = $1
       WHERE id = $2 AND status != 'paid'`,
      [verified.paymentMethod, payment.id]
    );
    return "paid";
  }

  if (verified.status === "cancelled") {
    await execute(
      "UPDATE payments SET status = 'failed' WHERE id = $1 AND status != 'paid'",
      [payment.id]
    );
    return "failed";
  }

  return "pending";
}
