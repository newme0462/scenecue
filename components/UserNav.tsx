"use client";

import Link from "next/link";
import { useCustomer } from "./CustomerContext";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { showToast } from "./Toast";
import { prepareOAuthRedirect } from "@/lib/urls";

export default function UserNav() {
  const { isAuthenticated, user, customerEmail, wallet, hasActiveProAccess, loading } = useCustomer();

  const handleGoogleSignIn = async () => {
    try {
      const supabase = createBrowserSupabase();
      const currentPath =
        typeof window !== "undefined"
          ? window.location.pathname + window.location.search + window.location.hash
          : "/account";
      const redirectTo = prepareOAuthRedirect(currentPath);

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
        },
      });

      if (error) {
        showToast(error.message, "error");
      }
    } catch (err: any) {
      showToast(err.message || "Failed to start Google sign in", "error");
    }
  };

  if (loading) {
    return <div className="h-9 w-16 animate-pulse rounded-full bg-subtle" />;
  }

  if (isAuthenticated) {
    const displayName = user?.name ? user.name.split(" ")[0] : "Account";

    return (
      <Link
        href="/account"
        className="flex h-9 items-center gap-1.5 sm:gap-2 rounded-full border border-line bg-card py-1 pl-1 pr-2.5 sm:pr-3 text-xs font-semibold text-ink shadow-2xs transition hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none shrink-0"
        title={`Signed in as ${customerEmail}`}
      >
        {user?.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={displayName}
            className="h-6 w-6 rounded-full object-cover border border-line/60"
          />
        ) : (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white">
            {(user?.name || customerEmail || "U")[0].toUpperCase()}
          </span>
        )}
        <span className="truncate max-w-[64px] xs:max-w-[80px] sm:max-w-[110px]">{displayName}</span>
        {wallet && (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-accent/15 border border-accent/25 px-2 py-0.5 text-[10px] font-bold text-accent"
            title={`Available balance: ${wallet.totalBalance} SceneCue ${wallet.totalBalance === 1 ? "Credit" : "Credits"}`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v10" />
              <path d="M9.5 10.5c0-.9 1.1-1.4 2.5-1.4s2.5.5 2.5 1.4-1.1 1.4-2.5 1.4-2.5.5-2.5 1.4 1.1 1.4 2.5 1.4 2.5-.5 2.5-1.4" />
            </svg>
            <span>
              {wallet.totalBalance} <span className="hidden sm:inline">{wallet.totalBalance === 1 ? "Credit" : "Credits"}</span>
            </span>
          </span>
        )}
        {hasActiveProAccess && (
          <span className="hidden md:inline-block rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
            Pro
          </span>
        )}
      </Link>
    );
  }

  return (
    <button
      onClick={handleGoogleSignIn}
      type="button"
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card hover:bg-subtle px-2.5 sm:px-3 text-xs font-semibold text-ink shadow-2xs transition hover:border-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none shrink-0"
      aria-label="Sign in with Google"
    >
      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        />
      </svg>
      <span>Sign in</span>
    </button>
  );
}
