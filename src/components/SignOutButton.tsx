"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-brand-navy transition-all hover:border-brand-lilac hover:bg-brand-orchid/20 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
    >
      <LogOut className="h-4 w-4 text-brand-muted" />
      {loading ? "Signing out..." : "Sign Out"}
    </button>
  );
}
