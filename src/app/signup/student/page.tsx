"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { AuthSplitShell } from "@/components/AuthSplitShell";

function StudentSignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code")?.toUpperCase() ?? "";

  const [fullName, setFullName] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [classCode, setClassCode] = useState(initialCode);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          regNumber,
          email,
          password,
          classCode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not join class.");
        return;
      }

      router.push(data.redirectTo || "/student");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-brand-primary">
        Student Account
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-brand-navy">
        Join your class
      </h1>
      <p className="mt-1.5 text-sm text-brand-muted">
        Enter the Class Code shared by your rep to view active fees and store
        your QR receipts.
      </p>

      {error && (
        <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        <div>
          <label
            htmlFor="classCode"
            className="mb-1.5 block text-xs font-semibold text-brand-navy"
          >
            Class Code
          </label>
          <input
            id="classCode"
            type="text"
            required
            value={classCode}
            onChange={(e) => setClassCode(e.target.value.toUpperCase())}
            placeholder="CSC300-4K9"
            className="w-full rounded-md border border-brand-primary/50 bg-brand-primary/[0.04] px-3.5 py-2.5 font-mono text-sm font-bold tracking-widest text-brand-navy uppercase outline-none transition-colors focus:border-brand-primary focus:bg-surface"
          />
        </div>

        <div>
          <label
            htmlFor="fullName"
            className="mb-1.5 block text-xs font-semibold text-brand-navy"
          >
            Full Name
          </label>
          <input
            id="fullName"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Amina Bello"
            className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-brand-navy outline-none transition-colors focus:border-brand-primary focus:bg-surface"
          />
        </div>

        <div>
          <label
            htmlFor="regNumber"
            className="mb-1.5 block text-xs font-semibold text-brand-navy"
          >
            Reg / Matric Number
          </label>
          <input
            id="regNumber"
            type="text"
            required
            value={regNumber}
            onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
            placeholder="2022/CSC/041"
            className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 font-mono text-sm text-brand-navy uppercase outline-none transition-colors focus:border-brand-primary focus:bg-surface"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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
              placeholder="student@university.edu"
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
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 characters"
              className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-brand-navy outline-none transition-colors focus:border-brand-primary focus:bg-surface"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md bg-brand-primary px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-brand-primary-hover active:scale-[0.99] disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Joining class...
            </>
          ) : (
            <>
              Join Class
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-xs text-brand-muted">
        Setting up a new class as a Class Rep?{" "}
        <Link
          href="/signup/rep"
          className="font-semibold text-brand-primary hover:underline"
        >
          Create a Class
        </Link>
      </p>
    </div>
  );
}

export default function StudentSignupPage() {
  return (
    <AuthSplitShell
      eyebrow="Student Onboarding"
      asideHeading="Every class fee and digital receipt in one feed."
      asideBody="Join your department class once using the code from your Class Rep. Pay active levies online and keep permanent downloadable QR receipts."
      asideBadgeLabel="Instant Receipt Format"
      asideBadgeValue="CF-8A92-K4M1"
      topRightHref="/login"
      topRightText="Already joined your class?"
      topRightAction="Sign In"
    >
      <Suspense
        fallback={
          <div className="py-12 text-center text-sm text-brand-muted">
            Loading form...
          </div>
        }
      >
        <StudentSignupForm />
      </Suspense>
    </AuthSplitShell>
  );
}
