"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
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
        throw new Error(data.error || "Login failed");
      }

      router.push(next);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 sm:px-5 py-12 sm:py-20">
      <div className="rounded-3xl border border-line bg-card p-6 sm:p-8 md:p-10 shadow-xs">
        <div className="mb-6">
          <Link href="/" className="text-xs uppercase tracking-wider text-mute hover:text-ink transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none">
            ← Back to library
          </Link>
          <span className="mt-4 block text-xs font-semibold uppercase tracking-wider text-accent">Authorized Staff</span>
          <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-ink">Admin Sign In</h1>
          <p className="mt-1.5 text-xs text-mute">
            Enter your approved Supabase administrator credentials.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-mute">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="mt-1.5 w-full rounded-xl border border-line bg-subtle px-4 py-3 text-base sm:text-sm text-ink outline-none transition focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-mute">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="mt-1.5 w-full rounded-xl border border-line bg-subtle px-4 py-3 text-base sm:text-sm text-ink outline-none transition focus:border-accent"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full min-h-[48px] rounded-full bg-accent px-5 py-3.5 text-sm font-semibold text-paper shadow-xs transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            {loading ? "Verifying..." : "Sign in to Dashboard"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-mute">Loading login form...</div>}>
      <LoginForm />
    </Suspense>
  );
}
