import crypto from "node:crypto";
import { execute, queryOne } from "@/lib/db";

const TRANZAKT_BASE_URL =
  process.env.TRANZAKT_API_BASE_URL || "https://api.tranzakt.finance";

const PLACEHOLDER_PHONE = "+2348000000000";

export type ProviderInvoiceStatus = "paid" | "unpaid" | "cancelled" | "unknown";

export interface CreateInvoiceInput {
  title: string;
  amount: number;
  payerName: string;
  payerEmail: string;
  callBackUrl: string;
  metadata: Record<string, string>;
}

export interface CreatedInvoice {
  invoiceId: string;
  paymentUrl: string;
  mode: "live" | "simulator";
}

export interface VerifiedInvoice {
  status: ProviderInvoiceStatus;
  paymentMethod: string | null;
}

export function isTranzaktLive(): boolean {
  return Boolean(
    process.env.TRANZAKT_API_KEY && process.env.TRANZAKT_COLLECTION_ID
  );
}

function normaliseStatus(raw: unknown): ProviderInvoiceStatus {
  if (typeof raw !== "string") return "unknown";
  const value = raw.toLowerCase();
  if (value === "paid") return "paid";
  if (value === "unpaid" || value === "pending") return "unpaid";
  if (value === "invalidated" || value === "expired" || value === "cancelled")
    return "cancelled";
  return "unknown";
}

interface LiveInvoiceData {
  id?: string;
  status?: string;
  invoiceStatus?: string;
  paymentUrl?: string;
  paymentLink?: string;
  checkoutUrl?: string;
  paymentMethod?: string;
}

function parseLiveInvoice(json: unknown): LiveInvoiceData {
  if (json && typeof json === "object" && "data" in json) {
    const data = (json as { data: unknown }).data;
    if (data && typeof data === "object") return data as LiveInvoiceData;
  }
  return (json ?? {}) as LiveInvoiceData;
}

async function createLiveInvoice(
  input: CreateInvoiceInput
): Promise<CreatedInvoice> {
  const res = await fetch(`${TRANZAKT_BASE_URL}/api/v1/invoices`, {
    method: "POST",
    headers: {
      "x-api-key": process.env.TRANZAKT_API_KEY as string,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      collectionId: process.env.TRANZAKT_COLLECTION_ID,
      title: input.title,
      amount: input.amount,
      payerName: input.payerName,
      payerEmail: input.payerEmail,
      payerPhoneNumber: PLACEHOLDER_PHONE,
      callBackUrl: input.callBackUrl,
      billerMetaData: input.metadata,
    }),
    cache: "no-store",
  });

  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    console.error("Tranzakt create invoice failed:", res.status, json);
    throw new Error(`Tranzakt rejected the invoice (HTTP ${res.status}).`);
  }

  const data = parseLiveInvoice(json);
  const paymentUrl = data.paymentUrl || data.paymentLink || data.checkoutUrl;

  if (!data.id || !paymentUrl) {
    console.error("Unexpected Tranzakt invoice response:", json);
    throw new Error(
      "Tranzakt created an invoice but did not return an id and payment link."
    );
  }

  return { invoiceId: data.id, paymentUrl, mode: "live" };
}

async function verifyLiveInvoice(invoiceId: string): Promise<VerifiedInvoice> {
  const res = await fetch(
    `${TRANZAKT_BASE_URL}/api/v1/invoices/${encodeURIComponent(invoiceId)}`,
    {
      headers: { "x-api-key": process.env.TRANZAKT_API_KEY as string },
      cache: "no-store",
    }
  );

  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    console.error("Tranzakt verify failed:", res.status, json);
    return { status: "unknown", paymentMethod: null };
  }

  const data = parseLiveInvoice(json);
  return {
    status: normaliseStatus(data.invoiceStatus ?? data.status),
    paymentMethod: data.paymentMethod ?? null,
  };
}

async function createSimulatedInvoice(): Promise<CreatedInvoice> {
  const invoiceId = `TZ-SIM-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
  await execute(
    "INSERT INTO sim_invoices (id, status) VALUES ($1, 'unpaid')",
    [invoiceId]
  );

  return {
    invoiceId,
    paymentUrl: `/checkout/simulate/${invoiceId}`,
    mode: "simulator",
  };
}

async function verifySimulatedInvoice(
  invoiceId: string
): Promise<VerifiedInvoice> {
  const row = await queryOne<{
    status: string;
    payment_method: string | null;
  }>("SELECT status, payment_method FROM sim_invoices WHERE id = $1", [
    invoiceId,
  ]);

  if (!row) return { status: "unknown", paymentMethod: null };
  return {
    status: normaliseStatus(row.status),
    paymentMethod: row.payment_method,
  };
}

export async function createInvoice(
  input: CreateInvoiceInput
): Promise<CreatedInvoice> {
  return isTranzaktLive()
    ? createLiveInvoice(input)
    : createSimulatedInvoice();
}

export async function verifyInvoice(
  invoiceId: string
): Promise<VerifiedInvoice> {
  if (invoiceId.startsWith("TZ-SIM-")) {
    return verifySimulatedInvoice(invoiceId);
  }
  return verifyLiveInvoice(invoiceId);
}
