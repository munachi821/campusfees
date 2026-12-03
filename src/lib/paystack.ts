import crypto from "node:crypto";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

export interface InitializePaystackInput {
  email: string;
  amountNgn: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, string>;
}

export interface InitializedPaystackTx {
  reference: string;
  accessCode: string;
  authorizationUrl: string;
}

export interface VerifiedPaystackTx {
  status: "paid" | "unpaid" | "failed" | "unknown";
  amountNgn: number | null;
  channel: string | null;
}

export function isPaystackConfigured(): boolean {
  return Boolean(process.env.PAYSTACK_SECRET_KEY);
}

export async function initializePaystackTransaction(
  input: InitializePaystackInput
): Promise<InitializedPaystackTx> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  }

  // Paystack expects amounts in kobo (NGN * 100)
  const amountKobo = Math.round(input.amountNgn * 100);

  const res = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      amount: amountKobo,
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
    cache: "no-store",
  });

  const json = (await res.json().catch(() => null)) as {
    status?: boolean;
    message?: string;
    data?: {
      authorization_url?: string;
      access_code?: string;
      reference?: string;
    };
  } | null;

  if (!res.ok || !json?.status || !json.data?.access_code || !json.data?.authorization_url) {
    console.error("Paystack initialize failed:", res.status, json);
    throw new Error(
      json?.message || `Paystack could not start checkout (HTTP ${res.status}).`
    );
  }

  return {
    reference: json.data.reference || input.reference,
    accessCode: json.data.access_code,
    authorizationUrl: json.data.authorization_url,
  };
}

export async function verifyPaystackTransaction(
  reference: string
): Promise<VerifiedPaystackTx> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return { status: "unknown", amountNgn: null, channel: null };
  }

  const res = await fetch(
    `${PAYSTACK_BASE_URL}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
      cache: "no-store",
    }
  );

  const json = (await res.json().catch(() => null)) as {
    status?: boolean;
    data?: {
      status?: string;
      amount?: number;
      channel?: string;
    };
  } | null;

  if (!res.ok || !json?.status || !json.data) {
    console.error("Paystack verify failed:", res.status, json);
    return { status: "unknown", amountNgn: null, channel: null };
  }

  const rawStatus = (json.data.status || "").toLowerCase();
  const amountNgn =
    typeof json.data.amount === "number" ? json.data.amount / 100 : null;
  const channel = formatChannel(json.data.channel);

  if (rawStatus === "success") {
    return { status: "paid", amountNgn, channel };
  }
  if (rawStatus === "failed" || rawStatus === "reversed") {
    return { status: "failed", amountNgn, channel };
  }
  if (
    rawStatus === "abandoned" ||
    rawStatus === "ongoing" ||
    rawStatus === "pending" ||
    rawStatus === "queued"
  ) {
    return { status: "unpaid", amountNgn, channel };
  }

  return { status: "unknown", amountNgn, channel };
}

export function verifyPaystackWebhookSignature(
  rawBody: string,
  signature: string | null
): boolean {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey || !signature) return false;

  const expected = crypto
    .createHmac("sha512", secretKey)
    .update(rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const sigBuf = Buffer.from(signature, "utf8");
  if (expectedBuf.length !== sigBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, sigBuf);
}

function formatChannel(channel?: string): string | null {
  if (!channel) return null;
  const map: Record<string, string> = {
    card: "Card",
    bank: "Bank",
    bank_transfer: "Bank Transfer",
    ussd: "USSD",
    qr: "QR",
    mobile_money: "Mobile Money",
  };
  return map[channel.toLowerCase()] || channel;
}
