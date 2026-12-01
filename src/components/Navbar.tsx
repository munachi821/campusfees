import Link from "next/link";

interface NavbarProps {
  rightSlot?: React.ReactNode;
}

export function BrandWordmark() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 group">
      <span
        aria-hidden="true"
        className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary text-white font-bold text-sm tracking-tight shadow-sm transition-transform group-hover:scale-[1.03]"
      >
        CF
      </span>
      <span className="text-lg font-bold tracking-tight text-brand-navy">
        Campus<span className="text-brand-primary">Fees</span>
      </span>
    </Link>
  );
}

export function Navbar({ rightSlot }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandWordmark />
        <div className="flex items-center gap-3">{rightSlot}</div>
      </div>
    </header>
  );
}
