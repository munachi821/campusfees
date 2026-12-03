import Link from "next/link";

interface NavbarProps {
  rightSlot?: React.ReactNode;
  dark?: boolean;
}

export function BrandLogoMark({
  className = "h-8 w-8",
  dark = false,
}: {
  className?: string;
  dark?: boolean;
}) {
  const fill = dark ? "#FFFFFF" : "#266DD3";
  const knockout = dark ? "#252E3E" : "#FFFFFF";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M15.5 15.5L47.5 4.8C50.6 3.8 53.8 5.8 54.4 9L56 17.5"
        stroke={fill}
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="10" y="14" width="50" height="39" rx="7" fill={fill} />
      <rect x="44" y="25" width="17" height="17" rx="3.5" fill={knockout} />
      <rect x="47" y="28" width="14" height="11" rx="2" fill={fill} />
      <circle cx="53.2" cy="33.5" r="2.2" fill={knockout} />
      <circle cx="17.5" cy="46.5" r="15.5" fill={knockout} />
      <circle cx="17.5" cy="46.5" r="12.8" fill={fill} />
      <path
        d="M11.8 46.6L15.6 50.4L23.5 42.5"
        stroke={knockout}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandWordmark({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 group">
      <BrandLogoMark
        dark={dark}
        className="size-9.5 shrink-0 transition-transform duration-150 group-hover:-translate-y-0.5"
      />
      <span
        className={`text-[20px] font-extrabold tracking-[-0.03em] ${
          dark ? "text-white" : "text-brand-navy"
        }`}
      >
        CampusFees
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
