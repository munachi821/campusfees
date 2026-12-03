"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut } from "lucide-react";

interface UserMenuProps {
  fullName: string;
  email: string;
  role: "rep" | "student";
  subtitle?: string;
  showDashboardLink?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function UserMenu({
  fullName,
  email,
  role,
  subtitle,
  showDashboardLink = false,
}: UserMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const dashboardHref = role === "rep" ? "/rep" : "/student";

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setOpen(false);
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex h-9 items-center gap-2 rounded-full border border-border-subtle bg-surface py-1 pr-2.5 pl-1 text-left transition-colors hover:border-brand-navy/25 hover:bg-background cursor-pointer"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-navy font-mono text-[11px] font-bold tracking-tight text-white">
          {getInitials(fullName)}
        </span>
        <span className="hidden max-w-[120px] truncate text-xs font-semibold text-brand-navy sm:inline">
          {fullName}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-brand-muted transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-[0_14px_34px_-10px_rgba(52,64,85,0.2)]"
        >
          <div className="border-b border-border-subtle px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-bold text-brand-navy">
                {fullName}
              </p>
              <span className="shrink-0 rounded bg-brand-orchid/45 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-brand-navy">
                {role === "rep" ? "Rep" : "Student"}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-brand-muted">{email}</p>
            {subtitle && (
              <p className="mt-1 font-mono text-[11px] font-semibold text-brand-primary">
                {subtitle}
              </p>
            )}
          </div>

          <div className="p-1.5">
            {showDashboardLink && (
              <Link
                href={dashboardHref}
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-brand-navy transition-colors hover:bg-background"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-brand-primary" />
                Open Dashboard
              </Link>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {signingOut ? "Signing out..." : "Sign Out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
