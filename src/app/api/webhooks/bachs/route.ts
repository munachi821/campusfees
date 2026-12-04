import { NextResponse } from "next/server";
import { verifyBachsWebhookSignature } from "@/lib/bachs";
import {
  getPaymentById,
  getPaymentByInvoiceId,
  settlePayment,
} from "@/lib/payments";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-bachs-signature");

  if (!verifyBachsWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: {
    event?: string;
    data?: {
      checkout_id?: string;
      id?: string;
      checkout_session_id?: string;
      metadata?: { paymentId?: string };
      meta?: { paymentId?: string };
    };
  } | null = null;

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const sessionId =
    payload?.data?.checkout_id ??
    payload?.data?.checkout_session_id ??
    payload?.data?.id;
  const metaPaymentId =
    payload?.data?.metadata?.paymentId ?? payload?.data?.meta?.paymentId;

  const payment =
    (metaPaymentId ? await getPaymentById(metaPaymentId) : undefined) ??
    (sessionId ? await getPaymentByInvoiceId(`BACHS:${sessionId}`) : undefined);

  if (!payment) {
    return NextResponse.json({ received: true, ignored: "unknown payment" });
  }

  // Always re-verify status against Bachs API before marking Paid
  const status = await settlePayment(payment.id);
  return NextResponse.json({ received: true, status });
}
