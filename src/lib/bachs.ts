import crypto from "node:crypto";

export interface CreateBachsCheckoutInput {
  amountNgn: number;
  title: string;
  email: string;
  name: string;
  successUrl: string;
  cancelUrl: string;
  metadata: Record<string, string>;
}

export interface CreatedBachsCheckout {
  sessionId: string;
  checkoutUrl: string;
}

export interface VerifiedBachsCheckout {
  status: "paid" | "unpaid" | "failed" | "unknown";
  paymentMethod: string | null;
}

export function isBachsConfigured(): boolean {
  return Boolean(process.env.BACHS_API_KEY);
}

function getBachsBaseUrl(): string {
  if (process.env.BACHS_API_BASE_URL) {
    return process.env.BACHS_API_BASE_URL.replace(/\/$/, "");
  }
  const key = process.env.BACHS_API_KEY ?? "";
  return key.startsWith("sk_live_")
    ? "https://api.bachs.io"
    : "https://sandbox-api.bachs.io";
}

interface BachsSessionData {
  checkout_id?: string;
  id?: string;
  checkout_url?: string;
  url?: string;
  status?: string;
  payment_status?: string;
  payment_method?: string | null;
  charge?: {
    status?: string;
    payment_method?: string | null;
  } | null;
}

function unwrapData(json: unknown): BachsSessionData {
  if (json && typeof json === "object" && "data" in json) {
    const data = (json as { data: unknown }).data;
    if (data && typeof data === "object") return data as BachsSessionData;
  }
  return (json ?? {}) as BachsSessionData;
}

export async function createBachsCheckoutSession(
  input: CreateBachsCheckoutInput
): Promise<CreatedBachsCheckout> {
  const apiKey = process.env.BACHS_API_KEY;
  if (!apiKey) {
    throw new Error("BACHS_API_KEY is not configured.");
  }

  // Bachs expects major currency units as a decimal string (e.g. "3500.00")
  const amountStr = input.amountNgn.toFixed(2);

  const res = await fetch(`${getBachsBaseUrl()}/v1/checkout-sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      pricing: {
        amount: amountStr,
        currency: "NGN",
      },
      customer: {
        email: input.email,
        name: input.name,
      },
      description: input.title,
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      metadata: input.metadata,
    }),
    cache: "no-store",
  });

  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    console.error("Bachs create checkout session failed:", res.status, json);
    const detail =
      json && typeof json === "object" && "detail" in json
        ? String((json as { detail: unknown }).detail)
        : `HTTP ${res.status}`;
    throw new Error(`Bachs could not start checkout (${detail}).`);
  }

  const data = unwrapData(json);
  const sessionId = data.checkout_id || data.id;
  const checkoutUrl = data.checkout_url || data.url;

  if (!sessionId || !checkoutUrl) {
    console.error("Unexpected Bachs checkout session response:", json);
    throw new Error(
      "Bachs created a checkout session but did not return checkout_id and checkout_url."
    );
  }

  return {
    sessionId,
    checkoutUrl,
  };
}

export async function verifyBachsCheckoutSession(
  sessionId: string
): Promise<VerifiedBachsCheckout> {
  const apiKey = process.env.BACHS_API_KEY;
  if (!apiKey) {
    return { status: "unknown", paymentMethod: null };
  }

  const res = await fetch(
    `${getBachsBaseUrl()}/v1/checkout-sessions/${encodeURIComponent(sessionId)}`,
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    console.error("Bachs verify checkout session failed:", res.status, json);
    return { status: "unknown", paymentMethod: null };
  }

  const data = unwrapData(json);
  const statuses = [
    data.payment_status,
    data.status,
    data.charge?.status,
  ]
    .filter((s): s is string => typeof s === "string")
    .map((s) => s.toLowerCase());

  const paymentMethod =
    data.charge?.payment_method ?? data.payment_method ?? "Bachs";

  if (
    statuses.some((s) =>
      ["paid", "completed", "succeeded", "success"].includes(s)
    )
  ) {
    return { status: "paid", paymentMethod };
  }

  if (
    statuses.some((s) =>
      ["failed", "expired", "cancelled", "canceled"].includes(s)
    )
  ) {
    return { status: "failed", paymentMethod: null };
  }

  if (
    statuses.some((s) =>
      [
        "open",
        "pending",
        "unpaid",
        "processing",
        "requires_payment_method",
        "requires_action",
      ].includes(s)
    )
  ) {
    return { status: "unpaid", paymentMethod: null };
  }

  return { status: "unknown", paymentMethod: null };
}

export function verifyBachsWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.BACHS_WEBHOOK_SECRET;
  if (!secret) return true;
  if (!signatureHeader) return false;

  let providedSig = signatureHeader.trim();
  let signedPayload = rawBody;

  if (providedSig.includes("v1=")) {
    const parts = Object.fromEntries(
      providedSig.split(",").map((kv) => {
        const [k, v] = kv.split("=");
        return [k?.trim(), v?.trim()];
      })
    );
    if (parts.v1) providedSig = parts.v1;
    if (parts.t) signedPayload = `${parts.t}.${rawBody}`;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const sigBuf = Buffer.from(providedSig, "utf8");
  if (expectedBuf.length !== sigBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, sigBuf);
}
