"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import type { RepDashboardData } from "@/lib/rep-data";
import { buildClearanceCsv, downloadCsvFile } from "@/lib/csv";

type RosterFilter = "all" | "paid" | "unpaid";

interface RepDashboardClientProps {
  initialData: RepDashboardData;
}

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

function formatShortDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "fee"
  );
}

export function RepDashboardClient({ initialData }: RepDashboardClientProps) {
  const [data, setData] = useState<RepDashboardData>(initialData);
  const [selectedFeeId, setSelectedFeeId] = useState<string>(
    initialData.fees[0]?.id ?? "",
  );
  const [filter, setFilter] = useState<RosterFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Post New Fee Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [feeTitle, setFeeTitle] = useState("");
  const [feeAmount, setFeeAmount] = useState("");
  const [feeDeadline, setFeeDeadline] = useState("");
  const [feeDescription, setFeeDescription] = useState("");
  const [submittingFee, setSubmittingFee] = useState(false);
  const [feeError, setFeeError] = useState<string | null>(null);

  const selectedFee = useMemo(() => {
    if (data.fees.length === 0) return null;
    return data.fees.find((f) => f.id === selectedFeeId) ?? data.fees[0];
  }, [data.fees, selectedFeeId]);

  // Quick lookup: feeId -> Map<studentId, paidPayment>
  const paidByFeeMap = useMemo(() => {
    const map = new Map<
      string,
      Map<string, RepDashboardData["paidPayments"][number]>
    >();
    for (const payment of data.paidPayments) {
      let feeMap = map.get(payment.feeId);
      if (!feeMap) {
        feeMap = new Map();
        map.set(payment.feeId, feeMap);
      }
      feeMap.set(payment.studentId, payment);
    }
    return map;
  }, [data.paidPayments]);

  const rosterRows = useMemo(() => {
    if (!selectedFee) return [];
    const feePaidMap = paidByFeeMap.get(selectedFee.id);

    return data.students.map((student) => {
      const payment = feePaidMap?.get(student.id) ?? null;
      return {
        student,
        paid: Boolean(payment),
        receiptCode: payment?.receiptCode ?? null,
        paidAt: payment?.paidAt ?? null,
      };
    });
  }, [data.students, paidByFeeMap, selectedFee]);

  const paidCount = useMemo(
    () => rosterRows.filter((r) => r.paid).length,
    [rosterRows],
  );
  const unpaidCount = rosterRows.length - paidCount;
  const clearancePct =
    rosterRows.length > 0
      ? Math.round((paidCount / rosterRows.length) * 100)
      : 0;

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rosterRows.filter((row) => {
      if (filter === "paid" && !row.paid) return false;
      if (filter === "unpaid" && row.paid) return false;
      if (!q) return true;
      return (
        row.student.regNumber.toLowerCase().includes(q) ||
        row.student.fullName.toLowerCase().includes(q)
      );
    });
  }, [rosterRows, filter, searchQuery]);

  async function refreshDashboard(selectId?: string) {
    setRefreshing(true);
    try {
      const res = await fetch("/api/rep/dashboard", { cache: "no-store" });
      if (!res.ok) return;
      const fresh = (await res.json()) as RepDashboardData;
      setData(fresh);
      if (selectId) {
        setSelectedFeeId(selectId);
      } else if (!selectedFeeId && fresh.fees[0]) {
        setSelectedFeeId(fresh.fees[0].id);
      }
    } finally {
      setRefreshing(false);
    }
  }

  function handleCopyCode() {
    navigator.clipboard?.writeText(data.classInfo.classCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  }

  function handleCopyWhatsAppInvite() {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const inviteUrl = `${origin}/signup/student?code=${encodeURIComponent(
      data.classInfo.classCode,
    )}`;
    const message = `Join ${data.classInfo.department} (${data.classInfo.level}) on CampusFees!\n\nClass Code: ${data.classInfo.classCode}\nSign up here: ${inviteUrl}`;
    navigator.clipboard?.writeText(message).catch(() => {});
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  }

  async function handleCreateFee(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeeError(null);
    setSubmittingFee(true);

    try {
      const res = await fetch("/api/fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: feeTitle,
          amount: Number(feeAmount),
          deadline: feeDeadline,
          description: feeDescription,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        setFeeError(payload.error || "Could not publish fee.");
        return;
      }

      setFeeTitle("");
      setFeeAmount("");
      setFeeDeadline("");
      setFeeDescription("");
      setModalOpen(false);
      await refreshDashboard(payload.fee?.id);
    } catch {
      setFeeError("Network error. Please try again.");
    } finally {
      setSubmittingFee(false);
    }
  }

  function handleExportCsv() {
    if (!selectedFee) return;
    const csvRows = filteredRows.map((row) => ({
      regNumber: row.student.regNumber,
      fullName: row.student.fullName,
      feeTitle: selectedFee.title,
      amount: selectedFee.amount,
      status: (row.paid ? "Paid" : "Unpaid") as "Paid" | "Unpaid",
      receiptCode: row.receiptCode ?? "",
      paidAt: row.paidAt ? formatShortDate(row.paidAt) : "",
    }));

    const csv = buildClearanceCsv(csvRows);
    const filterSuffix = filter === "all" ? "" : `-${filter}`;
    const filename = `${data.classInfo.classCode}-${slugify(
      selectedFee.title,
    )}${filterSuffix}-clearance.csv`;
    downloadCsvFile(filename, csv);
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] flex-1 px-5 py-8 sm:px-8">
      {/* Crisp Two-Zone Class Header */}
      <section className="overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-[0_2px_12px_-4px_rgba(52,64,85,0.06)]">
        {/* Upper Identity & Primary CTA Row */}
        <div className="flex flex-col justify-between gap-5 px-6 py-6 sm:flex-row sm:items-center sm:px-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-brand-orchid/40 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-brand-navy">
                {data.classInfo.school}
              </span>
              <span className="text-xs font-medium text-brand-muted">
                Class Rep:{" "}
                <span className="font-semibold text-brand-navy">
                  {data.rep.fullName}
                </span>
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold capitalize tracking-[-0.03em] text-brand-navy sm:text-3xl">
              {data.classInfo.department}{" "}
              <span className="font-semibold text-brand-muted">&middot;</span>{" "}
              <span className="uppercase">{data.classInfo.level}</span>
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-primary px-5 text-sm font-semibold text-white shadow-xs transition-all hover:-translate-y-0.5 hover:bg-brand-primary-hover active:translate-y-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Post New Fee
          </button>
        </div>

        {/* Lower Class Code & Invite Utility Strip */}
        <div className="flex flex-col justify-between gap-3 border-t border-border-subtle bg-background/70 px-6 py-3.5 sm:flex-row sm:items-center sm:px-7">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-brand-muted">
              Class Code
            </span>
            <span className="inline-flex items-center rounded-md border border-brand-primary/25 bg-brand-primary/[0.06] px-3 py-1 font-mono text-sm font-bold tracking-[0.14em] text-brand-primary">
              {data.classInfo.classCode}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-3.5 text-xs font-semibold text-brand-navy transition-colors hover:border-brand-navy/30 hover:bg-background cursor-pointer"
            >
              {copiedCode ? (
                <>
                  <Check className="h-3.5 w-3.5 text-status-paid" />
                  Code Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-brand-muted" />
                  Copy Code
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyWhatsAppInvite}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-3.5 text-xs font-semibold text-brand-navy transition-colors hover:border-brand-primary/40 hover:text-brand-primary cursor-pointer"
            >
              {copiedInvite ? (
                <>
                  <Check className="h-3.5 w-3.5 text-status-paid" />
                  Invite Copied
                </>
              ) : (
                <>
                  <MessageSquare className="h-3.5 w-3.5 text-brand-primary" />
                  Copy WhatsApp Invite
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Architectural 4-Column Metrics Strip */}
      <section className="mt-6 grid grid-cols-2 divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
            Total Collected
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-brand-navy">
            {formatNaira(data.metrics.totalCollected)}
          </p>
          <p className="mt-1 text-xs text-brand-muted">Across all class fees</p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
            Students Joined
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-brand-navy">
            {data.metrics.studentsCount}
          </p>
          <p className="mt-1 text-xs text-brand-muted">
            Registered via {data.classInfo.classCode}
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
            Published Fees
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-brand-navy">
            {data.metrics.feesCount}
          </p>
          <p className="mt-1 text-xs text-brand-muted">
            Active on student feed
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
            Selected Fee Clearance
          </p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <p className="font-mono text-2xl font-bold tracking-tight text-status-paid">
              {clearancePct}%
            </p>
            <span className="font-mono text-xs text-brand-muted">
              {paidCount}/{rosterRows.length} paid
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

      {/* Main Reconciliation Workspace */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-brand-navy">
              Fee Roster &amp; Clearance
            </h2>
            <p className="text-xs text-brand-muted">
              Select a fee to filter Paid vs. Unpaid students, search by Reg
              Number, or export a CSV clearance sheet.
            </p>
          </div>
          <button
            type="button"
            onClick={() => refreshDashboard()}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-brand-navy transition-colors hover:border-brand-navy/30 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-brand-muted ${
                refreshing ? "animate-spin" : ""
              }`}
            />
            Refresh Live Data
          </button>
        </div>

        {/* Empty State: No Fees Yet */}
        {data.fees.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed border-brand-navy/25 bg-surface px-6 py-14 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-brand-muted">
              No Fees Published Yet
            </p>
            <h3 className="mt-2 text-lg font-bold text-brand-navy">
              Post your first class fee to start tracking payments
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-brand-muted">
              Every fee you publish appears immediately on all joined
              students&apos; feeds with an Unpaid status until their payment
              clears.
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-6 inline-flex items-center gap-2 rounded-md bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Post First Fee
            </button>
          </div>
        ) : (
          <div className="mt-5 overflow-hidden rounded-lg border border-border-subtle bg-surface">
            {/* Fee Selector Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-border-subtle bg-background px-5 py-3.5">
              {data.fees.map((fee) => {
                const active = selectedFee?.id === fee.id;
                const feePaidCount = paidByFeeMap.get(fee.id)?.size ?? 0;
                return (
                  <button
                    key={fee.id}
                    type="button"
                    onClick={() => setSelectedFeeId(fee.id)}
                    className={`flex items-center gap-2.5 rounded-md border px-3.5 py-2 text-left transition-all cursor-pointer ${
                      active
                        ? "border-brand-primary bg-brand-primary text-white shadow-xs"
                        : "border-border-subtle bg-surface text-brand-navy hover:border-brand-navy/30"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold leading-tight">
                        {fee.title}
                      </p>
                      <p
                        className={`mt-0.5 font-mono text-[11px] ${
                          active ? "text-white/80" : "text-brand-muted"
                        }`}
                      >
                        {formatNaira(fee.amount)} &middot; Due{" "}
                        {formatShortDate(fee.deadline)}
                      </p>
                    </div>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-background text-brand-muted"
                      }`}
                    >
                      {feePaidCount}/{data.students.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Filter + Search + CSV Export Controls */}
            <div className="flex flex-col justify-between gap-3 border-b border-border-subtle px-5 py-3.5 md:flex-row md:items-center">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: "all", label: "All", count: rosterRows.length },
                    { key: "paid", label: "Paid", count: paidCount },
                    { key: "unpaid", label: "Unpaid", count: unpaidCount },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setFilter(item.key)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      filter === item.key
                        ? "bg-brand-navy text-white"
                        : "bg-background text-brand-muted hover:text-brand-navy"
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`font-mono text-[11px] ${
                        filter === item.key
                          ? "text-brand-orchid"
                          : "text-brand-muted"
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:w-64 sm:flex-initial">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-brand-muted" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Reg No. or Name..."
                    className="w-full rounded-md border border-border-subtle bg-background py-2 pr-3 pl-9 text-xs text-brand-navy outline-none transition-colors focus:border-brand-primary focus:bg-surface"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredRows.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-md border border-brand-primary/30 bg-brand-primary/8 px-3.5 py-2 text-xs font-semibold text-brand-primary transition-colors hover:bg-brand-primary hover:text-white disabled:opacity-40 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            {/* Roster Table */}
            {data.students.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="font-mono text-xs uppercase tracking-widest text-brand-muted">
                  Waiting for Students
                </p>
                <p className="mt-1.5 text-sm font-semibold text-brand-navy">
                  No students have joined{" "}
                  <span className="font-mono text-brand-primary">
                    {data.classInfo.classCode}
                  </span>{" "}
                  yet.
                </p>
                <p className="mt-1 text-xs text-brand-muted">
                  Share your Class Code in the class WhatsApp group. As soon as
                  students register, they will appear here automatically.
                </p>
              </div>
            ) : filteredRows.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-brand-muted">
                No students match your current filter or search query.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle bg-background/70 font-mono text-[11px] uppercase tracking-wider text-brand-muted">
                      <th className="px-5 py-3 font-semibold">Student</th>
                      <th className="px-5 py-3 font-semibold">Reg Number</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold">Receipt Code</th>
                      <th className="px-5 py-3 text-right font-semibold">
                        Paid Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {filteredRows.map((row) => (
                      <tr
                        key={row.student.id}
                        className="transition-colors hover:bg-background/60"
                      >
                        <td className="px-5 py-3.5 font-semibold text-brand-navy">
                          {row.student.fullName}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-brand-navy">
                          {row.student.regNumber}
                        </td>
                        <td className="px-5 py-3.5">
                          {row.paid ? (
                            <span className="inline-flex items-center gap-1.5 rounded bg-status-paid-bg px-2.5 py-1 font-mono text-[11px] font-semibold text-status-paid">
                              <span className="h-1.5 w-1.5 rounded-full bg-status-paid" />
                              Paid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded bg-status-unpaid-bg px-2.5 py-1 font-mono text-[11px] font-semibold text-status-unpaid">
                              <span className="h-1.5 w-1.5 rounded-full bg-status-unpaid" />
                              Unpaid
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-brand-muted">
                          {row.receiptCode ?? "—"}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs text-brand-muted">
                          {formatShortDate(row.paidAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Post New Fee Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy-deep/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-lg border border-border-subtle bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-brand-primary">
                  Publish to {data.classInfo.classCode}
                </p>
                <h3 className="mt-1 text-xl font-extrabold tracking-tight text-brand-navy">
                  Post a new class fee
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-brand-muted hover:bg-background hover:text-brand-navy cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {feeError && (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {feeError}
              </div>
            )}

            <form onSubmit={handleCreateFee} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="feeTitle"
                  className="mb-1.5 block text-xs font-semibold text-brand-navy"
                >
                  Fee Title
                </label>
                <input
                  id="feeTitle"
                  type="text"
                  required
                  value={feeTitle}
                  onChange={(e) => setFeeTitle(e.target.value)}
                  placeholder="e.g. Departmental Dues, CSC 301 Lab Manual"
                  className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-brand-navy outline-none focus:border-brand-primary focus:bg-surface"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="feeAmount"
                    className="mb-1.5 block text-xs font-semibold text-brand-navy"
                  >
                    Amount (NGN ₦)
                  </label>
                  <input
                    id="feeAmount"
                    type="number"
                    required
                    min="100"
                    step="50"
                    value={feeAmount}
                    onChange={(e) => setFeeAmount(e.target.value)}
                    placeholder="3500"
                    className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 font-mono text-sm text-brand-navy outline-none focus:border-brand-primary focus:bg-surface"
                  />
                </div>

                <div>
                  <label
                    htmlFor="feeDeadline"
                    className="mb-1.5 block text-xs font-semibold text-brand-navy"
                  >
                    Deadline
                  </label>
                  <input
                    id="feeDeadline"
                    type="date"
                    required
                    value={feeDeadline}
                    onChange={(e) => setFeeDeadline(e.target.value)}
                    className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 font-mono text-sm text-brand-navy outline-none focus:border-brand-primary focus:bg-surface"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="feeDescription"
                  className="mb-1.5 block text-xs font-semibold text-brand-navy"
                >
                  Short Note{" "}
                  <span className="font-normal text-brand-muted">
                    (optional)
                  </span>
                </label>
                <textarea
                  id="feeDescription"
                  rows={2}
                  value={feeDescription}
                  onChange={(e) => setFeeDescription(e.target.value)}
                  placeholder="e.g. Covers practical manual + exam clearance booklet"
                  className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2 text-sm text-brand-navy outline-none focus:border-brand-primary focus:bg-surface"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md border border-border-subtle px-4 py-2.5 text-xs font-semibold text-brand-navy hover:bg-background cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingFee}
                  className="inline-flex items-center gap-2 rounded-md bg-brand-primary px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-primary-hover disabled:opacity-60 cursor-pointer"
                >
                  {submittingFee ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Publishing...
                    </>
                  ) : (
                    "Publish Fee"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
