"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { AuthSplitShell } from "@/components/AuthSplitShell";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
        return;
      }

      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSplitShell
      eyebrow="CampusFees Ledger"
      asideHeading="Back to your class payments and clearance sheet."
      asideBody="Sign in with your email and password. Class Reps land on their live roster and CSV export tools; students land on their fee feed and receipts."
      asideBadgeLabel="Role Routing"
      asideBadgeValue="REP / STUDENT"
      topRightHref="/signup/rep"
      topRightText="New Class Rep?"
      topRightAction="Create a Class"
    >
      <div>
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-brand-primary">
          Sign In
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-brand-navy">
          Welcome back
        </h1>
        <p className="mt-1.5 text-sm text-brand-muted">
          Enter your credentials to open your dashboard.
        </p>

        {error && (
          <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-semibold text-brand-navy"
            >
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-brand-navy outline-none transition-colors focus:border-brand-primary focus:bg-surface"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold text-brand-navy"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-brand-navy outline-none transition-colors focus:border-brand-primary focus:bg-surface"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md bg-brand-primary px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-brand-primary-hover active:scale-[0.99] disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 grid grid-cols-2 gap-3 border-t border-border-subtle pt-6 text-center text-xs">
          <Link
            href="/signup/rep"
            className="rounded-md border border-border-subtle py-2.5 font-semibold text-brand-navy transition-colors hover:border-brand-navy hover:bg-background"
          >
            Create a Class (Rep)
          </Link>
          <Link
            href="/signup/student"
            className="rounded-md border border-border-subtle py-2.5 font-semibold text-brand-navy transition-colors hover:border-brand-navy hover:bg-background"
          >
            Join Class (Student)
          </Link>
        </div>
      </div>
    </AuthSplitShell>
  );
}
