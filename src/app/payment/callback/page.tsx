"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";

type VerifyState =
  | { kind: "verifying" }
  | { kind: "paid"; receiptCode: string | null }
  | { kind: "pending" }
  | { kind: "failed" }
  | { kind: "error"; message: string };

function PaymentCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ref = searchParams.get("ref");
  const [state, setState] = useState<VerifyState>({ kind: "verifying" });

  const verify = useCallback(async () => {
    if (!ref) {
      setState({ kind: "error", message: "Missing payment reference." });
      return;
    }
    setState({ kind: "verifying" });
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId: ref }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setState({ kind: "error", message: payload.error || "Could not verify payment." });
        return;
      }
      if (payload.status === "paid") {
        setState({ kind: "paid", receiptCode: payload.receiptCode });
      } else if (payload.status === "failed") {
        setState({ kind: "failed" });
      } else {
        setState({ kind: "pending" });
      }
    } catch {
      setState({ kind: "error", message: "Network error while verifying." });
    }
  }, [ref]);

  useEffect(() => {
    // Defer so the initial render isn't a synchronous setState inside the effect.
    const timer = setTimeout(verify, 0);
    return () => clearTimeout(timer);
  }, [verify]);

  useEffect(() => {
    if (state.kind !== "paid") return;
    const timer = setTimeout(() => {
      router.push("/student");
      router.refresh();
    }, 2500);
    return () => clearTimeout(timer);
  }, [state, router]);

  if (state.kind === "verifying") {
    return (
      <div className="text-center">
        <Loader2 className="mx-auto h-9 w-9 animate-spin text-brand-primary" />
        <h1 className="mt-4 text-xl font-extrabold tracking-tight text-brand-navy">
          Confirming your payment
        </h1>
        <p className="mt-1.5 text-sm text-brand-muted">
          Checking with the payment gateway. This takes a few seconds.
        </p>
      </div>
    );
  }

  if (state.kind === "paid") {
    return (
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-status-paid" />
        <h1 className="mt-4 text-xl font-extrabold tracking-tight text-brand-navy">
          Payment confirmed
        </h1>
        {state.receiptCode && (
          <p className="mt-2 font-mono text-sm font-semibold text-brand-navy">
            Receipt {state.receiptCode}
          </p>
        )}
        <p className="mt-1.5 text-sm text-brand-muted">
          Your receipt is saved. Taking you back to your fees...
        </p>
        <Link
          href="/student"
          className="mt-5 inline-flex rounded-md bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-primary-hover"
        >
          Go to my fees
        </Link>
      </div>
    );
  }

  if (state.kind === "pending") {
    return (
      <div className="text-center">
        <Clock className="mx-auto h-10 w-10 text-status-unpaid" />
        <h1 className="mt-4 text-xl font-extrabold tracking-tight text-brand-navy">
          Payment not confirmed yet
        </h1>
        <p className="mt-1.5 text-sm text-brand-muted">
          If you completed the transfer, it can take a moment to clear.
        </p>
        <div className="mt-5 flex justify-center gap-2.5">
          <button
            type="button"
            onClick={verify}
            className="rounded-md bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-primary-hover cursor-pointer"
          >
            Check again
          </button>
          <Link
            href="/student"
            className="rounded-md border border-border-subtle px-5 py-2.5 text-sm font-semibold text-brand-navy hover:bg-background"
          >
            Back to fees
          </Link>
        </div>
      </div>
    );
  }

  if (state.kind === "failed") {
    return (
      <div className="text-center">
        <XCircle className="mx-auto h-10 w-10 text-red-500" />
        <h1 className="mt-4 text-xl font-extrabold tracking-tight text-brand-navy">
          Payment cancelled
        </h1>
        <p className="mt-1.5 text-sm text-brand-muted">
          No money was taken. You can start the payment again from your fees.
        </p>
        <Link
          href="/student"
          className="mt-5 inline-flex rounded-md bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-primary-hover"
        >
          Back to fees
        </Link>
      </div>
    );
  }

  return (
    <div className="text-center">
      <XCircle className="mx-auto h-10 w-10 text-red-500" />
      <h1 className="mt-4 text-xl font-extrabold tracking-tight text-brand-navy">
        Something went wrong
      </h1>
      <p className="mt-1.5 text-sm text-brand-muted">{state.message}</p>
      <Link
        href="/student"
        className="mt-5 inline-flex rounded-md border border-border-subtle px-5 py-2.5 text-sm font-semibold text-brand-navy hover:bg-background"
      >
        Back to fees
      </Link>
    </div>
  );
}

export default function PaymentCallbackPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-border-subtle bg-surface p-8 shadow-[0_24px_60px_-20px_rgba(52,64,85,0.22)]">
        <Suspense
          fallback={
            <div className="py-10 text-center text-sm text-brand-muted">
              Loading...
            </div>
          }
        >
          <PaymentCallback />
        </Suspense>
      </div>
    </div>
  );
}
