import { NextResponse } from "next/server";
import { getPaymentByInvoiceId, settlePayment } from "@/lib/payments";

/**
 * Tranzakt webhook. The body is only used to find which invoice changed;
 * the real status is always re-fetched from Tranzakt in settlePayment(),
 * so a forged webhook cannot mark anything as paid.
 */
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);

  let invoiceId: string | undefined;
  if (body && typeof body === "object") {
    const record = body as { id?: unknown; data?: { id?: unknown } };
    const candidate = record.data?.id ?? record.id;
    if (typeof candidate === "string") invoiceId = candidate;
  }

  if (!invoiceId) {
    return NextResponse.json({ received: true, ignored: "no invoice id" });
  }

  const payment = await getPaymentByInvoiceId(invoiceId);
  if (!payment) {
    return NextResponse.json({ received: true, ignored: "unknown invoice" });
  }

  const status = await settlePayment(payment.id);
  return NextResponse.json({ received: true, status });
}
