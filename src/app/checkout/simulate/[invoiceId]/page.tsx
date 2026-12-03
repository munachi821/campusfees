"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CreditCard, Landmark, Loader2, ShieldAlert } from "lucide-react";

interface CheckoutInfo {
  invoiceId: string;
  paymentId: string;
  feeTitle: string;
  amount: number;
  payerName: string;
  regNumber: string | null;
  classCode: string;
  status: string;
}

type Method = "Card" | "Bank Transfer";

function SimulatedCheckout() {
  const router = useRouter();
  const params = useParams<{ invoiceId: string }>();
  const invoiceId = params.invoiceId;

  const [info, setInfo] = useState<CheckoutInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [method, setMethod] = useState<Method>("Card");
  const [submitting, setSubmitting] = useState<"pay" | "cancel" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/checkout/simulate?invoiceId=${encodeURIComponent(invoiceId)}`)
      .then(async (res) => {
        const payload = await res.json();
        if (cancelled) return;
        if (!res.ok) setLoadError(payload.error || "Invoice not found.");
        else setInfo(payload as CheckoutInfo);
      })
      .catch(() => !cancelled && setLoadError("Network error."));
    return () => {
      cancelled = true;
    };
  }, [invoiceId]);

  async function submit(action: "pay" | "cancel") {
    if (!info) return;
    setActionError(null);
    setSubmitting(action);
    try {
      const res = await fetch("/api/checkout/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, action, method }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setActionError(payload.error || "Could not complete action.");
        setSubmitting(null);
        return;
      }
      router.push(`/payment/callback?ref=${info.paymentId}`);
    } catch {
      setActionError("Network error. Please try again.");
      setSubmitting(null);
    }
  }

  if (loadError) {
    return (
      <div className="text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-red-500" />
        <p className="mt-3 text-sm font-semibold text-brand-navy">{loadError}</p>
        <Link
          href="/student"
          className="mt-4 inline-block text-sm font-semibold text-brand-primary hover:underline"
        >
          Back to your fees
        </Link>
      </div>
    );
  }

  if (!info) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-brand-muted">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading invoice...
      </div>
    );
  }

  const alreadyClosed = info.status !== "unpaid";

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-brand-muted">
          Tranzakt Checkout
        </p>
        <span className="rounded bg-status-unpaid-bg px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-status-unpaid">
          Sandbox
        </span>
      </div>

      <div className="mt-5 rounded-md border border-border-subtle bg-background p-5">
        <p className="text-sm font-semibold text-brand-navy">{info.feeTitle}</p>
        <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-brand-navy">
          ₦{info.amount.toLocaleString("en-NG")}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border-subtle pt-4 text-xs">
          <div>
            <p className="font-mono uppercase tracking-wider text-brand-muted">Payer</p>
            <p className="mt-0.5 font-semibold text-brand-navy">{info.payerName}</p>
          </div>
          <div>
            <p className="font-mono uppercase tracking-wider text-brand-muted">Reg No.</p>
            <p className="mt-0.5 font-mono font-semibold text-brand-navy">
              {info.regNumber ?? "—"}
            </p>
          </div>
          <div className="col-span-2">
            <p className="font-mono uppercase tracking-wider text-brand-muted">Invoice</p>
            <p className="mt-0.5 font-mono text-brand-navy">{info.invoiceId}</p>
          </div>
        </div>
      </div>

      {alreadyClosed ? (
        <div className="mt-5 rounded-md border border-border-subtle px-4 py-3 text-sm text-brand-navy">
          This invoice is already <strong>{info.status}</strong>.{" "}
          <Link
            href={`/payment/callback?ref=${info.paymentId}`}
            className="font-semibold text-brand-primary hover:underline"
          >
            Check payment status
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-6 text-xs font-semibold text-brand-navy">Payment method</p>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            {(
              [
                { key: "Card", icon: CreditCard },
                { key: "Bank Transfer", icon: Landmark },
              ] as const
            ).map(({ key, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setMethod(key)}
                className={`flex items-center gap-2 rounded-md border px-3.5 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                  method === key
                    ? "border-brand-primary bg-brand-primary/5 text-brand-primary"
                    : "border-border-subtle text-brand-navy hover:border-brand-navy/30"
                }`}
              >
                <Icon className="h-4 w-4" />
                {key}
              </button>
            ))}
          </div>

          {actionError && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {actionError}
            </div>
          )}

          <button
            type="button"
            onClick={() => submit("pay")}
            disabled={submitting !== null}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-brand-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover disabled:opacity-60 cursor-pointer"
          >
            {submitting === "pay" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              `Complete Test Payment of ₦${info.amount.toLocaleString("en-NG")}`
            )}
          </button>
          <button
            type="button"
            onClick={() => submit("cancel")}
            disabled={submitting !== null}
            className="mt-2.5 w-full rounded-md border border-border-subtle px-5 py-3 text-sm font-semibold text-brand-navy transition-colors hover:bg-background disabled:opacity-60 cursor-pointer"
          >
            {submitting === "cancel" ? "Cancelling..." : "Cancel Payment"}
          </button>
        </>
      )}

      <p className="mt-6 text-center text-[11px] leading-relaxed text-brand-muted">
        Sandbox mode: no real money moves. Add Tranzakt API keys to switch to
        live checkout.
      </p>
    </div>
  );
}

export default function SimulatedCheckoutPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-border-subtle bg-surface p-6 shadow-[0_24px_60px_-20px_rgba(52,64,85,0.22)] sm:p-8">
        <Suspense
          fallback={
            <div className="py-10 text-center text-sm text-brand-muted">
              Loading checkout...
            </div>
          }
        >
          <SimulatedCheckout />
        </Suspense>
      </div>
    </div>
  );
}
