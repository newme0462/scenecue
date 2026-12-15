"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";

export default function AdminResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 10) {
      setError("Password must be at least 10 characters long.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createBrowserSupabase();
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) throw updateErr;
      setSuccess(true);
      setTimeout(() => {
        router.push("/admin");
        router.refresh();
      }, 1500);
    } catch (err: any) {
      setError(err?.message || "Failed to update password. Your recovery link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 sm:px-5 py-14 sm:py-20">
      <div className="rounded-3xl border border-line bg-card p-6 sm:p-8 shadow-xs">
        <Link href="/admin/login" className="text-xs uppercase tracking-wider text-mute hover:text-ink transition">
          ← Back to Admin Sign In
        </Link>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-ink">Set New Admin Password</h1>
        <p className="mt-1.5 text-xs text-mute">
          Choose a strong password (minimum 10 characters) for your administrator account.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-500">
            {error}
          </div>
        )}

        {success ? (
          <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-500">
            Password updated successfully. Redirecting to Admin Dashboard...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-mute">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-line bg-subtle px-4 py-3 text-sm text-ink outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-mute">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={10}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-line bg-subtle px-4 py-3 text-sm text-ink outline-none focus:border-accent"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-accent hover:bg-accent-hover px-5 py-3 text-sm font-semibold text-white transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Saving..." : "Save New Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
