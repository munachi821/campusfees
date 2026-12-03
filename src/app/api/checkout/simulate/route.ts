import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { isTranzaktLive } from "@/lib/tranzakt";

interface SimCheckoutRow {
  payment_id: string;
  student_id: string;
  amount: number;
  payment_status: string;
  fee_title: string;
  full_name: string;
  reg_number: string | null;
  class_code: string;
  sim_status: string;
}

function loadCheckout(invoiceId: string): SimCheckoutRow | undefined {
  return getDb()
    .prepare(
      `SELECT p.id AS payment_id, p.student_id, p.amount, p.status AS payment_status,
              f.title AS fee_title, u.full_name, u.reg_number, c.class_code,
              s.status AS sim_status
       FROM payments p
       JOIN sim_invoices s ON s.id = p.tranzakt_invoice_id
       JOIN fees f ON f.id = p.fee_id
       JOIN users u ON u.id = p.student_id
       JOIN classes c ON c.id = p.class_id
       WHERE p.tranzakt_invoice_id = ?
       LIMIT 1`
    )
    .get(invoiceId) as unknown as SimCheckoutRow | undefined;
}

async function authorise(invoiceId: string | null) {
  if (isTranzaktLive()) {
    return { error: "Simulator is disabled when Tranzakt keys are set.", status: 404 } as const;
  }
  const session = await getSessionUser();
  if (!session || session.role !== "student") {
    return { error: "Unauthorized", status: 401 } as const;
  }
  if (!invoiceId) {
    return { error: "Missing invoice.", status: 400 } as const;
  }
  const row = loadCheckout(invoiceId);
  if (!row || row.student_id !== session.userId) {
    return { error: "Invoice not found.", status: 404 } as const;
  }
  return { row } as const;
}

export async function GET(request: Request) {
  const invoiceId = new URL(request.url).searchParams.get("invoiceId");
  const result = await authorise(invoiceId);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const { row } = result;
  return NextResponse.json({
    invoiceId,
    paymentId: row.payment_id,
    feeTitle: row.fee_title,
    amount: Number(row.amount),
    payerName: row.full_name,
    regNumber: row.reg_number,
    classCode: row.class_code,
    status: row.sim_status,
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    invoiceId?: string;
    action?: "pay" | "cancel";
    method?: string;
  };

  const result = await authorise(body.invoiceId ?? null);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  if (result.row.sim_status !== "unpaid") {
    return NextResponse.json(
      { error: `This invoice is already ${result.row.sim_status}.` },
      { status: 409 }
    );
  }

  const method = body.method === "Bank Transfer" ? "Bank Transfer" : "Card";
  const nextStatus = body.action === "pay" ? "paid" : "cancelled";

  getDb()
    .prepare(
      `UPDATE sim_invoices
       SET status = ?, payment_method = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
    .run(nextStatus, nextStatus === "paid" ? method : null, body.invoiceId as string);

  return NextResponse.json({
    status: nextStatus,
    paymentId: result.row.payment_id,
  });
}
