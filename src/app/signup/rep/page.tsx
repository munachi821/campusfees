"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { AuthSplitShell } from "@/components/AuthSplitShell";

const LEVELS = ["100L", "200L", "300L", "400L", "500L", "600L"];

export default function RepSignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [school, setSchool] = useState("");
  const [department, setDepartment] = useState("");
  const [level, setLevel] = useState("300L");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup-rep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          school,
          department,
          level,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create your class.");
        return;
      }

      router.push(data.redirectTo || "/rep");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSplitShell
      eyebrow="Class Rep Onboarding"
      asideHeading="One class code for every levy this semester."
      asideBody="Register your department and level once. Your class code is generated immediately so you can drop it in your WhatsApp group and start publishing fees."
      asideBadgeLabel="Example Generated Class Code"
      asideBadgeValue="CSC300-4K9"
      topRightHref="/login"
      topRightText="Already have a class?"
      topRightAction="Sign In"
    >
      <div>
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-brand-primary">
          Class Rep Account
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-brand-navy">
          Create your class
        </h1>
        <p className="mt-1.5 text-sm text-brand-muted">
          No email confirmation required. You&apos;ll land directly on your
          dashboard.
        </p>

        {error && (
          <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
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
              placeholder="Chinedu Okafor"
              className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-brand-navy outline-none transition-colors focus:border-brand-primary focus:bg-surface"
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
                placeholder="rep@university.edu"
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

          <div className="border-t border-border-subtle pt-4">
            <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-muted">
              Class Details
            </p>
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="school"
                  className="mb-1.5 block text-xs font-semibold text-brand-navy"
                >
                  School / University
                </label>
                <input
                  id="school"
                  type="text"
                  required
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder="University of Lagos"
                  className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-brand-navy outline-none transition-colors focus:border-brand-primary focus:bg-surface"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="department"
                    className="mb-1.5 block text-xs font-semibold text-brand-navy"
                  >
                    Department
                  </label>
                  <input
                    id="department"
                    type="text"
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Computer Science"
                    className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-brand-navy outline-none transition-colors focus:border-brand-primary focus:bg-surface"
                  />
                </div>

                <div>
                  <label
                    htmlFor="level"
                    className="mb-1.5 block text-xs font-semibold text-brand-navy"
                  >
                    Level
                  </label>
                  <select
                    id="level"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="w-full rounded-md border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-brand-navy outline-none transition-colors focus:border-brand-primary focus:bg-surface"
                  >
                    {LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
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
                Creating class...
              </>
            ) : (
              <>
                Create Class &amp; Get Code
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-xs text-brand-muted">
          Joining an existing class as a student?{" "}
          <Link
            href="/signup/student"
            className="font-semibold text-brand-primary hover:underline"
          >
            Join with Class Code
          </Link>
        </p>
      </div>
    </AuthSplitShell>
  );
}
