"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCustomer } from "@/components/CustomerContext";
import { showToast } from "@/components/Toast";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { prepareOAuthRedirect } from "@/lib/urls";

export default function RecoveryPage() {
  const router = useRouter();
  const { isAuthenticated, loading } = useCustomer();
  const [signingIn, setSigningIn] = useState(false);

  // If already authenticated, redirect directly to their account library
  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.replace("/account");
    }
  }, [loading, isAuthenticated, router]);

  const handleGoogleSignIn = async () => {
    try {
      setSigningIn(true);
      const supabase = createBrowserSupabase();
      const redirectTo = prepareOAuthRedirect("/account");
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
        },
      });
      if (error) {
        showToast(error.message, "error");
        setSigningIn(false);
      }
    } catch (err: any) {
      showToast(err.message || "Failed to initialize Google sign-in", "error");
      setSigningIn(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-xl px-5 py-24 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        <p className="mt-3 text-sm font-medium text-ink">Checking account status...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-xl px-4 sm:px-5 py-12 sm:py-16 md:py-24">
      <div className="rounded-3xl border border-line bg-card p-6 sm:p-8 md:p-12 text-center shadow-xs">
        <Link
          href="/"
          className="text-xs uppercase tracking-wider text-mute hover:text-ink transition inline-flex items-center gap-1 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          ← Back to library
        </Link>

        <div className="mt-6 flex justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-2xl">
            🎬
          </span>
        </div>

        <h1 className="mt-4 font-serif text-2xl sm:text-3xl md:text-4xl font-semibold text-ink">
          Access Your Purchases
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-mute max-w-md mx-auto">
          SceneCue uses Google Authentication to provide permanent, cross-device ownership. Sign in with the
          Google account matching the email you used at checkout to automatically access all your purchased prompts.
        </p>

        <div className="mt-6 sm:mt-8">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="w-full min-h-[48px] flex items-center justify-center gap-3 rounded-full border border-line bg-card hover:bg-subtle px-6 py-3.5 sm:py-4 text-sm font-semibold text-ink shadow-xs transition hover:border-accent disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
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
            <span>{signingIn ? "Connecting to Google..." : "Sign in with Google"}</span>
          </button>
          <p className="mt-3 text-[11px] text-mute">
            By continuing, you agree to SceneCue&apos;s{" "}
            <Link href="/terms" className="underline hover:text-ink">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline hover:text-ink">
              Privacy Policy
            </Link>
            .
          </p>
        </div>

        <div className="mt-6 border-t border-line/60 pt-6 text-xs text-mute space-y-2">
          <p className="flex items-center justify-center gap-1.5">
            <span className="text-accent">✓</span> Automatic purchase recognition upon sign-in
          </p>
          <p className="flex items-center justify-center gap-1.5">
            <span className="text-accent">✓</span> Permanent ownership across all your devices
          </p>
          <p className="pt-2 text-[11px]">
            Purchased using a different email address? Reach out via direct{" "}
            <a
              href="https://wa.me/2348146054930"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent underline font-medium"
            >
              WhatsApp Support (+234 814 605 4930)
            </a>{" "}
            with your Paystack order reference.
          </p>
        </div>
      </div>
    </main>
  );
}
