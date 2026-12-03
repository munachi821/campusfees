import { getDb, type PaymentRow } from "@/lib/db";
import { verifyPaystackTransaction } from "@/lib/paystack";
import { verifyInvoice } from "@/lib/tranzakt";

export type SettleResult = "paid" | "pending" | "failed" | "not_found";

export function getPaymentById(paymentId: string): PaymentRow | undefined {
  return getDb()
    .prepare("SELECT * FROM payments WHERE id = ? LIMIT 1")
    .get(paymentId) as unknown as PaymentRow | undefined;
}

export function getPaymentByInvoiceId(
  invoiceId: string
): PaymentRow | undefined {
  return getDb()
    .prepare("SELECT * FROM payments WHERE tranzakt_invoice_id = ? LIMIT 1")
    .get(invoiceId) as unknown as PaymentRow | undefined;
}

/**
 * Verifies the real status with the payment gateway (Paystack, Tranzakt, or
 * sandbox simulator) and updates SQLite. The browser's word is never trusted.
 */
export async function settlePayment(paymentId: string): Promise<SettleResult> {
  const payment = getPaymentById(paymentId);
  if (!payment) return "not_found";
  if (payment.status === "paid") return "paid";
  if (!payment.tranzakt_invoice_id) return "pending";

  const ref = payment.tranzakt_invoice_id;
  const db = getDb();

  if (ref.startsWith("CFPAY-")) {
    const verified = await verifyPaystackTransaction(ref);

    if (
      verified.status === "paid" &&
      verified.amountNgn !== null &&
      verified.amountNgn + 0.01 >= Number(payment.amount)
    ) {
      db.prepare(
        `UPDATE payments
         SET status = 'paid',
             paid_at = COALESCE(paid_at, datetime('now')),
             payment_method = ?
         WHERE id = ? AND status != 'paid'`
      ).run(verified.channel ?? "Paystack", payment.id);
      return "paid";
    }

    if (verified.status === "failed") {
      db.prepare(
        "UPDATE payments SET status = 'failed' WHERE id = ? AND status != 'paid'"
      ).run(payment.id);
      return "failed";
    }

    return "pending";
  }

  // Fallback for Tranzakt or local simulator invoices
  const verified = await verifyInvoice(ref);

  if (verified.status === "paid") {
    db.prepare(
      `UPDATE payments
       SET status = 'paid',
           paid_at = COALESCE(paid_at, datetime('now')),
           payment_method = ?
       WHERE id = ? AND status != 'paid'`
    ).run(verified.paymentMethod, payment.id);
    return "paid";
  }

  if (verified.status === "cancelled") {
    db.prepare(
      "UPDATE payments SET status = 'failed' WHERE id = ? AND status != 'paid'"
    ).run(payment.id);
    return "failed";
  }

  return "pending";
}
