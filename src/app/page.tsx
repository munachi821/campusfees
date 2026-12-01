import { Navbar } from "@/components/Navbar";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        rightSlot={
          <span className="rounded-full bg-brand-orchid/40 px-3 py-1 text-xs font-semibold text-brand-navy">
            Phase 1 Ready
          </span>
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-lilac/70 bg-brand-orchid/25 px-3.5 py-1 text-xs font-medium text-brand-navy">
          Google Classroom for University Payments
        </div>

        <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-brand-navy sm:text-5xl">
          Class-level fee tracking without the{" "}
          <span className="text-brand-primary">WhatsApp screenshot chaos.</span>
        </h1>

        <p className="mt-4 max-w-xl text-base text-brand-muted sm:text-lg">
          One class code connects students to every departmental due, handout,
          lab manual, and project levy across the semester — with instant
          tracking, digital QR receipts, and CSV clearance exports.
        </p>

        {/* Brand Palette & Status Preview */}
        <div className="mt-10 grid w-full max-w-2xl grid-cols-2 gap-3 rounded-2xl border border-border-subtle bg-surface p-5 text-left shadow-sm sm:grid-cols-5">
          <div className="flex flex-col gap-1.5">
            <div className="h-10 rounded-lg bg-brand-primary" />
            <span className="text-xs font-semibold text-brand-navy">Primary</span>
            <span className="font-mono text-[11px] text-brand-muted">#266DD3</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="h-10 rounded-lg bg-brand-navy" />
            <span className="text-xs font-semibold text-brand-navy">Navy</span>
            <span className="font-mono text-[11px] text-brand-muted">#344055</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="h-10 rounded-lg bg-brand-muted" />
            <span className="text-xs font-semibold text-brand-navy">Muted</span>
            <span className="font-mono text-[11px] text-brand-muted">#888098</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="h-10 rounded-lg bg-brand-lilac" />
            <span className="text-xs font-semibold text-brand-navy">Lilac</span>
            <span className="font-mono text-[11px] text-brand-muted">#CFB3CD</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="h-10 rounded-lg bg-brand-orchid" />
            <span className="text-xs font-semibold text-brand-navy">Orchid</span>
            <span className="font-mono text-[11px] text-brand-muted">#DFC2F2</span>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-status-paid-bg px-3 py-1 text-xs font-semibold text-status-paid">
            <span className="h-2 w-2 rounded-full bg-status-paid" />
            Paid
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-status-unpaid-bg px-3 py-1 text-xs font-semibold text-status-unpaid">
            <span className="h-2 w-2 rounded-full bg-status-unpaid" />
            Unpaid
          </span>
        </div>
      </main>
    </div>
  );
}
