import Link from "next/link";

interface NavbarProps {
  rightSlot?: React.ReactNode;
  dark?: boolean;
}

export function BrandWordmark({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 group">
      <span
        aria-hidden="true"
        className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-primary font-mono text-xs font-bold tracking-tighter text-white transition-transform duration-150 group-hover:-translate-y-0.5"
      >
        CF
      </span>
      <span
        className={`text-[17px] font-extrabold tracking-[-0.03em] ${
          dark ? "text-white" : "text-brand-navy"
        }`}
      >
        Campus
        <span className={dark ? "text-brand-orchid" : "text-brand-primary"}>
          Fees
        </span>
      </span>
    </Link>
  );
}

export function Navbar({ rightSlot, dark = false }: NavbarProps) {
  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md ${
        dark
          ? "border-white/10 bg-brand-navy/90 text-white"
          : "border-border-subtle/90 bg-surface/90 text-brand-navy"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-5 sm:px-8">
        <BrandWordmark dark={dark} />
        <div className="flex items-center gap-2.5 sm:gap-3">{rightSlot}</div>
      </div>
    </header>
  );
}
