"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { prepareOAuthRedirect, sanitizeNextPath } from "@/lib/urls";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = sanitizeNextPath(searchParams.get("next"), "/admin");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleGoogleAdminSignIn = async () => {
    setError(null);
    setNotice(null);
    try {
      const supabase = createBrowserSupabase();
      const redirectTo = prepareOAuthRedirect(next);
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (oauthErr) setError(oauthErr.message);
    } catch (err: any) {
      setError(err?.message || "Failed to start Google sign in.");
    }
  };

  const handlePasswordReset = async () => {
    setError(null);
    setNotice(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Enter your administrator email address above first, then click Forgot Password.");
      return;
    }
    setResetLoading(true);
    try {
      const supabase = createBrowserSupabase();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/admin/reset-password")}`;
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
      if (resetErr) throw resetErr;
      setNotice("If this email is registered, a password reset link has been sent. Open it to set your new password.");
    } catch (err: any) {
      setError(err?.message || "Could not send password reset email.");
    } finally {
      setResetLoading(false);
    }
  };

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

        {notice && (
          <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-600 dark:text-emerald-300">
            {notice}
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
            className="mt-2 w-full min-h-[48px] rounded-full bg-accent px-5 py-3.5 text-sm font-semibold text-paper shadow-xs transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none cursor-pointer"
          >
            {loading ? "Verifying..." : "Sign in to Dashboard"}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={handlePasswordReset}
            disabled={resetLoading}
            className="text-accent hover:underline font-medium cursor-pointer disabled:opacity-50"
          >
            {resetLoading ? "Sending reset link..." : "Forgot / Set Password?"}
          </button>
        </div>

        <div className="mt-6 border-t border-line pt-5">
          <button
            type="button"
            onClick={handleGoogleAdminSignIn}
            className="w-full min-h-[44px] rounded-full border border-line bg-subtle hover:bg-card px-5 py-2.5 text-xs font-semibold text-ink transition cursor-pointer"
          >
            Sign in with Authorized Google Account
          </button>
        </div>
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
