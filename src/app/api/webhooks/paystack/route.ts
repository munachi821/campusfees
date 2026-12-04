import { NextResponse } from "next/server";
import { getPaymentByInvoiceId, settlePayment } from "@/lib/payments";
import { verifyPaystackWebhookSignature } from "@/lib/paystack";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  if (!verifyPaystackWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: { event?: string; data?: { reference?: string } } | null = null;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (payload?.event !== "charge.success") {
    return NextResponse.json({ received: true });
  }

  const reference = payload.data?.reference;
  if (!reference) {
    return NextResponse.json({ received: true });
  }

  const payment = await getPaymentByInvoiceId(reference);
  if (!payment) {
    return NextResponse.json({ received: true, ignored: "unknown reference" });
  }

  const status = await settlePayment(payment.id);
  return NextResponse.json({ received: true, status });
}
