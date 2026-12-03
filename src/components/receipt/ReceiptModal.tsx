"use client";

import { useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, Download, Loader2, X } from "lucide-react";
import {
  downloadReceiptPng,
  generateReceiptQrDataUrl,
  type ReceiptDetails,
} from "@/lib/receipt-png";

interface ReceiptModalProps {
  receipt: ReceiptDetails;
  onClose: () => void;
}

export function ReceiptModal({ receipt, onClose }: ReceiptModalProps) {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    generateReceiptQrDataUrl(receipt)
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {});

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      active = false;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [receipt, onClose]);

  function handleCopyCode() {
    navigator.clipboard?.writeText(receipt.receiptCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleDownload() {
    setDownloading(true);
    try {
      await downloadReceiptPng(receipt);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy-deep/70 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-lg border border-border-subtle bg-surface shadow-2xl">
        {/* Top Navy Header */}
        <div className="flex items-start justify-between gap-4 bg-brand-navy px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-primary font-mono text-xs font-bold text-white">
              CF
            </span>
            <div>
              <p className="text-base font-extrabold tracking-tight text-white">
                Campus<span className="text-brand-orchid">Fees</span>
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand-lilac">
                Official Payment Receipt
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-white/70 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close receipt"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Amount & Verified Banner */}
        <div className="border-b border-border-subtle px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
              Amount Paid
            </span>
            <span className="inline-flex items-center gap-1.5 rounded bg-status-paid-bg px-2.5 py-1 font-mono text-[11px] font-bold text-status-paid">
              <CheckCircle2 className="h-3.5 w-3.5" />
              PAID &middot; VERIFIED
            </span>
          </div>

          <p className="mt-1.5 font-mono text-3xl font-extrabold tracking-tight text-brand-navy">
            ₦{receipt.amount.toLocaleString("en-NG")}
          </p>
          <p className="mt-1 text-sm font-bold text-brand-primary">
            {receipt.feeTitle}
          </p>
        </div>

        {/* Receipt Details Grid */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-4 px-6 py-5 text-xs">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-brand-muted">
              Student Name
            </p>
            <p className="mt-1 font-semibold text-brand-navy">
              {receipt.studentName}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-brand-muted">
              Reg / Matric No.
            </p>
            <p className="mt-1 font-mono font-semibold text-brand-navy">
              {receipt.regNumber}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-brand-muted">
              Department &amp; Level
            </p>
            <p className="mt-1 font-semibold text-brand-navy">
              {receipt.department} ({receipt.level})
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-brand-muted">
              Class Code
            </p>
            <p className="mt-1 font-mono font-semibold text-brand-navy">
              {receipt.classCode}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-brand-muted">
              School
            </p>
            <p className="mt-1 font-semibold text-brand-navy">
              {receipt.school}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-brand-muted">
              Payment Method
            </p>
            <p className="mt-1 font-semibold text-brand-navy">
              {receipt.paymentMethod}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-brand-muted">
              Receipt Code
            </p>
            <button
              type="button"
              onClick={handleCopyCode}
              className="mt-1 inline-flex items-center gap-1.5 font-mono font-bold text-brand-primary hover:underline cursor-pointer"
              title="Copy receipt code"
            >
              {receipt.receiptCode}
              {copied ? (
                <Check className="h-3 w-3 text-status-paid" />
              ) : (
                <Copy className="h-3 w-3 text-brand-muted" />
              )}
            </button>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-brand-muted">
              Date Paid
            </p>
            <p className="mt-1 font-mono font-semibold text-brand-navy">
              {receipt.paidAt}
            </p>
          </div>
        </div>

        {/* Dashed Tear Line + QR Code */}
        <div className="border-t-2 border-dashed border-brand-lilac/70 bg-background/70 px-6 py-5">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-surface p-1.5">
              {qrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrUrl}
                  alt={`QR code for receipt ${receipt.receiptCode}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <Loader2 className="h-5 w-5 animate-spin text-brand-muted" />
              )}
            </div>

            <div className="text-center sm:text-left">
              <p className="text-sm font-bold text-brand-navy">
                Permanent QR Receipt
              </p>
              <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                Saved permanently in your CampusFees account. Download a crisp
                PNG copy to keep offline or share when requested.
              </p>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-border-subtle bg-surface px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-border-subtle px-4 py-2.5 text-xs font-semibold text-brand-navy hover:bg-background cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-md bg-brand-primary px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-primary-hover disabled:opacity-60 cursor-pointer"
          >
            {downloading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Generating PNG...
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                Download Receipt (PNG)
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
