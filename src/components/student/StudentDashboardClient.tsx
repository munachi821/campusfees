"use client";

import { useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { Loader2, QrCode, RefreshCw } from "lucide-react";
import type { StudentDashboardData, StudentFeeItem } from "@/lib/student-data";
import { ReceiptModal } from "@/components/receipt/ReceiptModal";
import type { ReceiptDetails } from "@/lib/receipt-png";
import { NairaAmount } from "@/components/NairaAmount";

interface PaystackPopupInstance {
  resumeTransaction: (
    accessCode: string,
    callbacks?: {
      onSuccess?: (transaction: { reference?: string }) => void;
      onCancel?: () => void;
      onError?: (error: { message?: string }) => void;
    }
  ) => void;
}

declare global {
  interface Window {
    PaystackPop?: new () => PaystackPopupInstance;
  }
}

interface StudentDashboardClientProps {
  data: StudentDashboardData;
}

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  const normalised = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(dateStr)
    ? `${dateStr.replace(" ", "T")}Z`
    : dateStr;
  const parsed = new Date(normalised);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function isOverdue(deadline: string): boolean {
  const due = new Date(`${deadline}T23:59:59`);
  return !Number.isNaN(due.getTime()) && due.getTime() < Date.now();
}

export function StudentDashboardClient({ data }: StudentDashboardClientProps) {
  const router = useRouter();
  const [busyFeeId, setBusyFeeId] = useState<string | null>(null);
  const [checkingFeeId, setCheckingFeeId] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptDetails | null>(null);
  const [message, setMessage] = useState<{
    tone: "error" | "info" | "success";
    text: string;
  } | null>(null);

  const clearancePct =
    data.metrics.totalFees > 0
      ? Math.round((data.metrics.clearedCount / data.metrics.totalFees) * 100)
      : 0;

  async function verifyPaymentOnServer(paymentId: string, feeTitle: string) {
    setCheckingFeeId(paymentId);
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId }),
      });
      const payload = await res.json();
      if (payload.status === "paid") {
        setMessage({
          tone: "success",
          text: `${feeTitle} payment confirmed! Receipt ${payload.receiptCode ?? ""} saved to your account.`,
        });
      } else if (payload.status === "failed") {
        setMessage({
          tone: "error",
          text: `${feeTitle} payment was not completed. You can try again.`,
        });
      } else {
        setMessage({
          tone: "info",
          text: `Payment for ${feeTitle} is still pending confirmation.`,
        });
      }
      router.refresh();
    } catch {
      setMessage({ tone: "error", text: "Network error while verifying payment." });
    } finally {
      setCheckingFeeId(null);
      setBusyFeeId(null);
    }
  }

  async function handlePay(fee: StudentFeeItem) {
    setMessage(null);
    setBusyFeeId(fee.id);
    try {
      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feeId: fee.id }),
      });
      const payload = await res.json();

      if (payload.alreadyPaid) {
        setMessage({ tone: "info", text: `${fee.title} is already paid.` });
        router.refresh();
        setBusyFeeId(null);
        return;
      }

      if (!res.ok) {
        setMessage({
          tone: "error",
          text: payload.error || "Could not start payment.",
        });
        setBusyFeeId(null);
        return;
      }

      // Open the official Paystack Inline Popup Modal directly over the dashboard
      if (
        payload.mode === "paystack" &&
        payload.accessCode &&
        typeof window !== "undefined" &&
        window.PaystackPop
      ) {
        const popup = new window.PaystackPop();
        popup.resumeTransaction(payload.accessCode, {
          onSuccess: () => {
            setMessage({
              tone: "info",
              text: `Verifying your ${fee.title} payment with Paystack...`,
            });
            void verifyPaymentOnServer(payload.paymentId, fee.title);
          },
          onCancel: () => {
            setMessage({
              tone: "info",
              text: "Checkout closed. You can complete payment anytime before the deadline.",
            });
            setBusyFeeId(null);
            router.refresh();
          },
          onError: (err) => {
            setMessage({
              tone: "error",
              text: err?.message || "Payment modal encountered an error.",
            });
            setBusyFeeId(null);
          },
        });
        return;
      }

      // Fallback redirect (Paystack hosted page if script blocked, or sandbox simulator)
      window.location.href = payload.paymentUrl;
    } catch {
      setMessage({ tone: "error", text: "Network error. Please try again." });
      setBusyFeeId(null);
    }
  }

  async function handleCheckStatus(fee: StudentFeeItem) {
    if (!fee.payment) return;
    setMessage(null);
    await verifyPaymentOnServer(fee.payment.id, fee.title);
  }

  return (
    <>
      {/* Official Paystack InlineJS v2 for real in-page checkout modal */}
      <Script
        src="https://js.paystack.co/v2/inline.js"
        strategy="afterInteractive"
      />

      <div className="mx-auto w-full max-w-[1280px] flex-1 px-5 py-8 sm:px-8">
        {/* Crisp Two-Zone Class Header */}
        <section className="overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-[0_2px_12px_-4px_rgba(52,64,85,0.06)]">
          <div className="h-1 w-full bg-gradient-to-r from-brand-primary via-brand-lilac to-brand-orchid" />

          <div className="flex flex-col justify-between gap-4 px-6 py-6 sm:flex-row sm:items-center sm:px-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-brand-orchid/40 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-brand-navy">
                  {data.classInfo.school}
                </span>
                <span className="text-xs font-medium text-brand-muted">
                  Class Rep:{" "}
                  <span className="font-semibold text-brand-navy">
                    {data.classInfo.repName}
                  </span>
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold capitalize tracking-[-0.03em] text-brand-navy sm:text-3xl">
                {data.classInfo.department}{" "}
                <span className="font-semibold text-brand-muted">&middot;</span>{" "}
                <span className="uppercase">{data.classInfo.level}</span>
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-md border border-brand-primary/25 bg-brand-primary/[0.06] px-3 py-1.5 font-mono text-xs font-bold tracking-[0.14em] text-brand-primary">
                {data.classInfo.classCode}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-background/70 px-6 py-3 sm:px-7">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-brand-muted">
                Student
              </span>
              <span className="font-semibold text-brand-navy">
                {data.student.fullName}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-brand-muted">
                Reg No.
              </span>
              <span className="rounded bg-surface px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-brand-navy border border-border-subtle">
                {data.student.regNumber}
              </span>
            </div>
          </div>
        </section>

        {/* Metrics */}
        <section className="mt-6 grid grid-cols-1 divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
              Total Paid
            </p>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-status-paid">
              <NairaAmount amount={data.metrics.totalPaid} />
            </p>
          </div>
          <div className="p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
              Outstanding
            </p>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-status-unpaid">
              <NairaAmount amount={data.metrics.outstanding} />
            </p>
          </div>
          <div className="p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
              Fees Cleared
            </p>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <p className="font-mono text-2xl font-bold tracking-tight text-brand-navy">
                {data.metrics.clearedCount}/{data.metrics.totalFees}
              </p>
              <span className="font-mono text-xs text-brand-muted">
                {clearancePct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border-subtle">
              <div
                className="h-full bg-brand-primary transition-all duration-300"
                style={{ width: `${clearancePct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Fee feed */}
        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-brand-navy">
                Class Fees
              </h2>
              <p className="text-xs text-brand-muted">
                Every fee your Class Rep posts appears here. Pay online and your
                receipt is saved to your account.
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.refresh()}
              className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-brand-navy transition-colors hover:border-brand-navy/30 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5 text-brand-muted" />
              Refresh
            </button>
          </div>

          {message && (
            <div
              className={`mt-4 rounded-md border px-4 py-3 text-sm font-medium ${
                message.tone === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : message.tone === "success"
                  ? "border-status-paid/30 bg-status-paid-bg text-status-paid"
                  : "border-brand-primary/25 bg-brand-primary/5 text-brand-navy"
              }`}
            >
              {message.text}
            </div>
          )}

          {data.fees.length === 0 ? (
            <div className="mt-5 rounded-lg border border-dashed border-brand-navy/25 bg-surface px-6 py-14 text-center">
              <p className="font-mono text-xs uppercase tracking-widest text-brand-muted">
                No Fees Yet
              </p>
              <h3 className="mt-2 text-lg font-bold text-brand-navy">
                Your Class Rep hasn&apos;t posted any fees
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-brand-muted">
                When {data.classInfo.repName} publishes a fee for{" "}
                {data.classInfo.classCode}, it will show up here immediately.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.fees.map((fee) => {
                const status = fee.payment?.status ?? "unpaid";
                const paid = status === "paid";
                const pending = status === "pending";
                const overdue = !paid && isOverdue(fee.deadline);
                const isVerifying =
                  fee.payment && checkingFeeId === fee.payment.id;

                return (
                  <article
                    key={fee.id}
                    className="flex flex-col justify-between overflow-hidden rounded-lg border border-border-subtle bg-surface transition-all duration-150 hover:-translate-y-0.5 hover:border-brand-navy/25 hover:shadow-[0_12px_30px_-14px_rgba(52,64,85,0.18)]"
                  >
                    {/* Top status accent hairline */}
                    <div
                      className={`h-1 w-full ${
                        paid ? "bg-status-paid" : "bg-brand-primary"
                      }`}
                    />

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-bold leading-snug text-brand-navy">
                          {fee.title}
                        </h3>
                        {paid ? (
                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded bg-status-paid-bg px-2.5 py-1 font-mono text-[11px] font-semibold text-status-paid">
                            <span className="h-1.5 w-1.5 rounded-full bg-status-paid" />
                            Paid
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded bg-status-unpaid-bg px-2.5 py-1 font-mono text-[11px] font-semibold text-status-unpaid">
                            <span className="h-1.5 w-1.5 rounded-full bg-status-unpaid" />
                            Unpaid
                          </span>
                        )}
                      </div>

                      {fee.description && (
                        <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                          {fee.description}
                        </p>
                      )}

                      <div className="mt-5 grid grid-cols-2 gap-3 rounded-md border border-border-subtle bg-background p-3.5">
                        <div>
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-muted">
                            Amount
                          </p>
                          <p className="mt-1 font-mono text-lg font-bold tracking-tight text-brand-navy">
                            <NairaAmount amount={fee.amount} />
                          </p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-muted">
                            {paid ? "Paid On" : "Deadline"}
                          </p>
                          <p
                            className={`mt-1.5 font-mono text-xs font-semibold ${
                              overdue ? "text-red-600" : "text-brand-navy"
                            }`}
                          >
                            {paid
                              ? formatDate(fee.payment?.paidAt ?? null)
                              : formatDate(fee.deadline)}
                            {overdue && " · Overdue"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-border-subtle bg-background/60 px-5 py-3.5">
                      {paid && fee.payment ? (
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-brand-muted">
                            {fee.payment.receiptCode}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveReceipt({
                                receiptCode: fee.payment!.receiptCode,
                                feeTitle: fee.title,
                                amount: fee.amount,
                                studentName: data.student.fullName,
                                regNumber: data.student.regNumber,
                                school: data.classInfo.school,
                                department: data.classInfo.department,
                                level: data.classInfo.level,
                                classCode: data.classInfo.classCode,
                                paidAt: formatDate(fee.payment!.paidAt),
                                paymentMethod:
                                  fee.payment!.paymentMethod || "Paystack",
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-md border border-brand-navy/20 bg-surface px-3.5 py-2 text-xs font-semibold text-brand-navy transition-colors hover:border-brand-primary hover:bg-brand-primary hover:text-white cursor-pointer"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            View Receipt
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          {pending && (
                            <button
                              type="button"
                              onClick={() => handleCheckStatus(fee)}
                              disabled={Boolean(isVerifying)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border-subtle bg-surface px-3 py-2.5 text-xs font-semibold text-brand-navy transition-colors hover:border-brand-navy/30 disabled:opacity-60 cursor-pointer"
                            >
                              {isVerifying ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RefreshCw className="h-3.5 w-3.5" />
                              )}
                              Verify
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handlePay(fee)}
                            disabled={busyFeeId === fee.id}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-brand-primary px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-brand-primary-hover active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                          >
                            {busyFeeId === fee.id ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Opening checkout...
                              </>
                            ) : (
                              `Pay ${formatNaira(fee.amount)}`
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {activeReceipt && (
        <ReceiptModal
          receipt={activeReceipt}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </>
  );
}
