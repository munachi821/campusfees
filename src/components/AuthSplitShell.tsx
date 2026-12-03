import Link from "next/link";
import { BrandWordmark } from "@/components/Navbar";

interface AuthSplitShellProps {
  eyebrow: string;
  asideHeading: string;
  asideBody: string;
  asideBadgeLabel: string;
  asideBadgeValue: string;
  topRightHref: string;
  topRightText: string;
  topRightAction: string;
  children: React.ReactNode;
}

export function AuthSplitShell({
  eyebrow,
  asideHeading,
  asideBody,
  asideBadgeLabel,
  asideBadgeValue,
  topRightHref,
  topRightText,
  topRightAction,
  children,
}: AuthSplitShellProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left Architectural Brand Column */}
      <aside className="relative hidden flex-col justify-between bg-brand-navy p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <BrandWordmark dark />

        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-brand-orchid">
            {eyebrow}
          </p>
          <h2 className="mt-4 text-3xl font-extrabold leading-[1.12] tracking-[-0.03em] text-white xl:text-4xl">
            {asideHeading}
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70">
            {asideBody}
          </p>

          <div className="mt-8 rounded-md border border-white/15 bg-white/5 p-5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-brand-lilac">
              {asideBadgeLabel}
            </p>
            <p className="mt-1.5 font-mono text-xl font-bold tracking-widest text-white">
              {asideBadgeValue}
            </p>
          </div>
        </div>

        <p className="font-mono text-xs text-white/45">
          CampusFees &middot; University Class Payment Ledger
        </p>
      </aside>

      {/* Right Crisp Form Surface */}
      <div className="flex flex-col bg-surface lg:col-span-7">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-border-subtle px-4 sm:px-10">
          <div className="shrink-0 lg:hidden">
            <BrandWordmark />
          </div>
          <div className="hidden lg:block" />
          <Link
            href={topRightHref}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs text-brand-muted transition-colors hover:text-brand-navy sm:text-sm"
          >
            <span className="hidden sm:inline">{topRightText}</span>
            <span className="rounded-md border border-brand-primary/25 bg-brand-primary/5 px-3 py-1.5 font-semibold text-brand-primary sm:border-0 sm:bg-transparent sm:p-0">
              {topRightAction}
            </span>
          </Link>
        </header>

        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-12 sm:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
