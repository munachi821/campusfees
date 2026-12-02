"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";

type FilterState = "all" | "paid" | "unpaid";

interface DemoFee {
  id: string;
  title: string;
  amount: number;
  deadline: string;
  students: {
    name: string;
    reg: string;
    paid: boolean;
    receipt: string | null;
  }[];
}

const DEMO_FEES: DemoFee[] = [
  {
    id: "dues",
    title: "Departmental Dues",
    amount: 3500,
    deadline: "18 Dec",
    students: [
      { name: "Chinedu Okafor", reg: "2022/CSC/041", paid: true, receipt: "CF-8A92-K4M1" },
      { name: "Amina Bello", reg: "2022/CSC/018", paid: true, receipt: "CF-3P71-R9W2" },
      { name: "Tunde Adeyemi", reg: "2022/CSC/074", paid: false, receipt: null },
      { name: "Ngozi Eze", reg: "2022/CSC/055", paid: true, receipt: "CF-6N44-T2X8" },
      { name: "Ibrahim Musa", reg: "2022/CSC/029", paid: false, receipt: null },
    ],
  },
  {
    id: "manual",
    title: "CSC 301 Lab Manual",
    amount: 2000,
    deadline: "22 Dec",
    students: [
      { name: "Chinedu Okafor", reg: "2022/CSC/041", paid: true, receipt: "CF-5M19-Q8V3" },
      { name: "Amina Bello", reg: "2022/CSC/018", paid: false, receipt: null },
      { name: "Tunde Adeyemi", reg: "2022/CSC/074", paid: true, receipt: "CF-9K42-H7P5" },
      { name: "Ngozi Eze", reg: "2022/CSC/055", paid: true, receipt: "CF-2R88-W6C4" },
      { name: "Ibrahim Musa", reg: "2022/CSC/029", paid: true, receipt: "CF-7D61-Y3N9" },
    ],
  },
];

export function InteractiveHeroStage() {
  const [selectedFeeId, setSelectedFeeId] = useState<string>("dues");
  const [filter, setFilter] = useState<FilterState>("all");
  const [copied, setCopied] = useState(false);

  const fee = DEMO_FEES.find((f) => f.id === selectedFeeId) ?? DEMO_FEES[0];
  const paidCount = fee.students.filter((s) => s.paid).length;
  const totalCount = fee.students.length;
  const collected = paidCount * fee.amount;
  const clearancePct = Math.round((paidCount / totalCount) * 100);

  const visibleStudents = fee.students.filter((s) => {
    if (filter === "paid") return s.paid;
    if (filter === "unpaid") return !s.paid;
    return true;
  });

  function copyDemoCode() {
    navigator.clipboard?.writeText("CSC300-4K9").catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="overflow-hidden rounded-lg border border-brand-navy/15 bg-surface shadow-[0_24px_60px_-20px_rgba(52,64,85,0.22)]">
      {/* Top Bar: Class Identity & One-Click Code */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-brand-navy px-5 py-4 text-white">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand-orchid">
            Computer Science &middot; 300L
          </p>
          <p className="mt-0.5 text-sm font-semibold tracking-tight text-white">
            Live Class Ledger
          </p>
        </div>
        <button
          type="button"
          onClick={copyDemoCode}
          className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/10 px-3 py-1.5 font-mono text-xs font-semibold tracking-widest text-white transition-colors hover:bg-white/15 active:scale-[0.98] cursor-pointer"
          title="Copy class code"
        >
          <span>CSC300-4K9</span>
          {copied ? (
            <Check className="h-3.5 w-3.5 text-brand-orchid" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-brand-lilac" />
          )}
        </button>
      </div>

      {/* Fee Switcher Tabs */}
      <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-background px-5 py-2.5">
        <div className="flex items-center gap-1.5">
          {DEMO_FEES.map((item) => {
            const active = item.id === fee.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedFeeId(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-brand-primary text-white shadow-xs"
                    : "text-brand-muted hover:bg-surface hover:text-brand-navy"
                }`}
              >
                {item.title}
              </button>
            );
          })}
        </div>
        <span className="hidden font-mono text-[11px] text-brand-muted sm:inline">
          Due {fee.deadline}
        </span>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-3 divide-x divide-border-subtle border-b border-border-subtle bg-surface">
        <div className="px-5 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-brand-muted">
            Collected
          </p>
          <p className="mt-1 font-mono text-lg font-bold tracking-tight text-brand-navy">
            ₦{collected.toLocaleString()}
          </p>
        </div>
        <div className="px-5 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-brand-muted">
            Cleared
          </p>
          <p className="mt-1 font-mono text-lg font-bold tracking-tight text-status-paid">
            {paidCount}/{totalCount}
          </p>
        </div>
        <div className="px-5 py-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-brand-muted">
            Rate
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-border-subtle">
              <div
                className="h-full bg-brand-primary transition-all duration-300"
                style={{ width: `${clearancePct}%` }}
              />
            </div>
            <span className="font-mono text-xs font-bold text-brand-navy">
              {clearancePct}%
            </span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-5 py-2.5">
        <div className="flex items-center gap-1">
          {(["all", "paid", "unpaid"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                filter === tab
                  ? "bg-brand-navy text-white"
                  : "text-brand-muted hover:bg-background hover:text-brand-navy"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-brand-primary">
          <Download className="h-3 w-3" />
          clearance.csv
        </span>
      </div>

      {/* Roster Table */}
      <div className="divide-y divide-border-subtle">
        {visibleStudents.map((student) => (
          <div
            key={student.reg}
            className="grid grid-cols-12 items-center px-5 py-3 text-xs transition-colors hover:bg-background/70"
          >
            <div className="col-span-5">
              <p className="font-semibold text-brand-navy">{student.name}</p>
              <p className="font-mono text-[11px] text-brand-muted">
                {student.reg}
              </p>
            </div>
            <div className="col-span-4 font-mono text-[11px] text-brand-muted">
              {student.receipt ?? "Pending payment"}
            </div>
            <div className="col-span-3 flex justify-end">
              {student.paid ? (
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
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
