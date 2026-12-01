"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCustomer, type PurchasedPromptSummary } from "@/components/CustomerContext";
import { showToast } from "@/components/Toast";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { naira } from "@/lib/data";
import { prepareOAuthRedirect } from "@/lib/urls";
import PromptCard from "@/components/PromptCard";

function AccountPageContent({ defaultTab = "library" }: { defaultTab?: "library" | "favorites" | "receipts" }) {
  const {
    isAuthenticated,
    customerEmail,
    purchases,
    receipts,
    savedPrompts,
    loadingFavorites,
    user,
    loading,
    signOut,
  } = useCustomer();

  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<"library" | "favorites" | "receipts">(defaultTab);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Sync tab from query parameter if present (e.g. /account?tab=favorites or /account?tab=saved)
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "favorites" || tabParam === "saved") {
      setActiveTab("favorites");
    } else if (tabParam === "receipts") {
      setActiveTab("receipts");
    } else if (tabParam === "library") {
      setActiveTab("library");
    }
  }, [searchParams]);

  // Trigger Google Sign-In
  const handleGoogleSignIn = async () => {
    try {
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
      }
    } catch (err: any) {
      showToast(err.message || "Failed to initialize Google sign-in", "error");
    }
  };

  // Handle Copy Prompt
  const handleCopyPrompt = async (item: PurchasedPromptSummary) => {
    let text = item.promptContent;

    if (!text && item.downloadUrl) {
      try {
        const res = await fetch(item.downloadUrl + "&format=json");
        const data = await res.json();
        if (data.promptContent) {
          text = data.promptContent;
        }
      } catch (_) {}
    }

    if (!text) {
      showToast("Could not retrieve prompt text to copy.", "error");
      return;
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }

      setCopiedSlug(item.slug);
      showToast(`Prompt "${item.title}" copied!`, "success");
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      showToast("Failed to copy prompt to clipboard.", "error");
    }
  };

  // Loading spinner
  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-5 py-24 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        <p className="mt-3 text-sm font-medium text-ink">Loading account and purchases...</p>
      </main>
    );
  }

  // STATE A: Unauthenticated Visitor -> Sign In with Google
  if (!isAuthenticated) {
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
              🔐
            </span>
          </div>

          <h1 className="mt-4 font-serif text-2xl sm:text-3xl font-semibold text-ink md:text-4xl">
            Customer Account
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-mute max-w-sm mx-auto">
            Sign in with Google to purchase premium prompts, save favorites to your personal wishlist, and manage your
            account across all devices.
          </p>

          <div className="mt-6 sm:mt-8">
            <button
              onClick={handleGoogleSignIn}
              className="inline-flex w-full min-h-[48px] items-center justify-center gap-3 rounded-full border border-line bg-card px-6 py-3.5 sm:py-4 text-sm font-semibold text-ink shadow-xs transition hover:border-accent hover:bg-subtle focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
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
              <span>Continue with Google</span>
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

          <div className="mt-6 border-t border-line/60 pt-6">
            <p className="text-xs text-mute">
              All previous purchases matching your Google email are automatically recognized and added to your library.
            </p>
          </div>
        </div>
      </main>
    );
  }

  // STATE B: Authenticated User -> Customer Dashboard & Library
  return (
    <main className="mx-auto max-w-5xl px-4 sm:px-5 py-8 sm:py-12 md:py-16">
      {/* Account Profile Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-6 rounded-3xl border border-line bg-card p-5 sm:p-8 shadow-xs">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name || "User Avatar"}
              className="h-12 w-12 sm:h-16 sm:w-16 rounded-full border border-line object-cover shadow-2xs shrink-0"
            />
          ) : (
            <div className="flex h-12 w-12 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-accent text-lg sm:text-xl font-bold text-paper shrink-0">
              {(user?.name || customerEmail || "U")[0].toUpperCase()}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h1 className="font-serif text-xl sm:text-2xl md:text-3xl font-semibold text-ink truncate">
                {user?.name || "Customer Account"}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-50/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300 shrink-0">
                <span>✓</span> Verified Google
              </span>
            </div>
            <p className="mt-0.5 sm:mt-1 text-xs text-mute truncate">{customerEmail}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => {
              signOut();
              showToast("Signed out successfully.", "info");
            }}
            className="w-full sm:w-auto text-center rounded-full border border-line bg-card px-5 py-2.5 text-xs font-medium text-mute transition hover:border-red-300 hover:text-red-600 focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:outline-none"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Tabs Navigation: My Library vs Saved Prompts vs Order Receipts */}
      <div className="mt-8 sm:mt-10 flex items-center justify-between border-b border-line pb-3 gap-4">
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab("library")}
            className={`text-sm font-semibold pb-3 border-b-2 transition whitespace-nowrap focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
              activeTab === "library"
                ? "border-accent text-accent"
                : "border-transparent text-mute hover:text-ink"
            }`}
          >
            My Prompt Library ({purchases.length})
          </button>

          <button
            onClick={() => setActiveTab("favorites")}
            className={`text-sm font-semibold pb-3 border-b-2 transition whitespace-nowrap flex items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
              activeTab === "favorites"
                ? "border-accent text-accent"
                : "border-transparent text-mute hover:text-ink"
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill={activeTab === "favorites" ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
            </svg>
            <span>Saved Prompts ({savedPrompts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("receipts")}
            className={`text-sm font-semibold pb-3 border-b-2 transition whitespace-nowrap focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
              activeTab === "receipts"
                ? "border-accent text-accent"
                : "border-transparent text-mute hover:text-ink"
            }`}
          >
            Order Receipts ({receipts.length})
          </button>
        </div>

        <span className="text-xs text-mute hidden md:inline-block shrink-0">
          Permanent ownership bound to {customerEmail}
        </span>
      </div>

      {/* TAB 1: UNIQUE PROMPT OWNERSHIP LIBRARY */}
      {activeTab === "library" && (
        <div className="mt-6">
          {purchases.length === 0 ? (
            <div className="rounded-3xl border border-line bg-card p-8 sm:p-12 text-center shadow-xs">
              <span className="text-4xl">🎬</span>
              <h2 className="mt-4 font-serif text-xl font-semibold text-ink">Your Library is Empty</h2>
              <p className="mt-1 text-xs text-mute max-w-md mx-auto">
                You haven&apos;t purchased any premium animation prompts under this Google account yet. Any past purchases made with <strong>{customerEmail}</strong> are automatically recognized.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link
                  href="/#browse"
                  className="rounded-full bg-accent px-6 py-3 text-xs font-semibold text-paper shadow-xs hover:bg-accent-hover transition"
                >
                  Explore Animation Prompts
                </Link>
              </div>
              <p className="mt-4 text-[11px] text-mute">
                Purchased using a different email address? Reach out via direct{" "}
                <a
                  href="https://wa.me/2348146054930"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent underline font-medium"
                >
                  WhatsApp Support (+234 814 605 4930)
                </a>{" "}
                or contact DicksonGrafiks Academy with your Paystack payment reference.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {purchases.map((item) => (
                  <div
                    key={item.promptId || item.slug}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-card shadow-xs transition hover:border-accent/40 hover:shadow-md"
                  >
                    <div className="p-4 sm:p-5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium uppercase tracking-wider text-mute">
                          {item.category}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                          ✓ Permanent Access
                        </span>
                      </div>

                      <h3 className="mt-2 font-serif text-base sm:text-lg font-semibold text-ink">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-[11px] text-mute flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>Model: <strong className="text-ink">{item.modelName}</strong></span>
                        {item.paidAt && (
                          <span>• Purchased {new Date(item.paidAt).toLocaleDateString()}</span>
                        )}
                      </p>

                      {item.promptContent && (
                        <div className="mt-3 rounded-xl border border-line bg-subtle/50 p-3">
                          <pre className="max-h-24 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-ink select-all">
                            {item.promptContent}
                          </pre>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-line/60 bg-subtle/30 p-3.5 sm:p-4 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleCopyPrompt(item)}
                          className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-accent px-3 py-2 text-xs font-semibold text-paper shadow-xs transition hover:bg-accent-hover focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                        >
                          <span>{copiedSlug === item.slug ? "✓ Copied!" : "📋 Copy Prompt"}</span>
                        </button>

                        <a
                          href={item.downloadUrl}
                          className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-line bg-card px-3 py-2 text-xs font-semibold text-ink transition hover:border-accent hover:text-accent text-center focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                        >
                          <span>📥 Download .txt</span>
                        </a>
                      </div>

                      {item.hasCharacterSheet && item.characterSheetDownloadUrl && (
                        <a
                          href={item.characterSheetDownloadUrl}
                          className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full border border-purple-300 bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-900 transition hover:bg-purple-100 dark:border-purple-800 dark:bg-purple-950/40 dark:text-purple-300 text-center focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                        >
                          <span>🖼️ Download Character Sheet (.png)</span>
                        </a>
                      )}

                      <div className="text-right pt-1">
                        <Link
                          href={`/prompts/${item.slug}`}
                          className="text-[11px] text-accent hover:underline inline-flex items-center gap-1"
                        >
                          <span>Open Prompt Details</span>
                          <span>→</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-line/60 bg-subtle/40 p-4 text-xs text-mute flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <span>
                  ✓ All purchases made with <strong className="text-ink">{customerEmail}</strong> are automatically linked to your account.
                </span>
                <span className="text-[11px]">
                  Purchased with a different email? Reach out via direct{" "}
                  <a
                    href="https://wa.me/2348146054930"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent underline font-medium"
                  >
                    WhatsApp Support (+234 814 605 4930)
                  </a>
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SAVED PROMPTS / PERSONAL WISHLIST */}
      {activeTab === "favorites" && (
        <div className="mt-6">
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line/60 pb-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-ink uppercase tracking-tight">
                YOUR SAVED PROMPTS
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-mute">
                Your personal collection of prompts worth keeping. Find them here whenever you&apos;re ready to create.
              </p>
            </div>
            {savedPrompts.length > 0 && (
              <span className="text-xs text-mute">
                {savedPrompts.length} {savedPrompts.length === 1 ? "prompt" : "prompts"} saved
              </span>
            )}
          </div>

          {loadingFavorites ? (
            <div className="py-16 text-center">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
              <p className="mt-2 text-xs text-mute">Loading your saved prompts...</p>
            </div>
          ) : savedPrompts.length === 0 ? (
            <div className="rounded-3xl border border-line bg-card p-8 sm:p-14 text-center shadow-xs">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-2xl mb-4">
                🔖
              </div>
              <h3 className="font-serif text-xl font-semibold text-ink">Nothing saved yet.</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-mute max-w-md mx-auto">
                When you find a prompt you like, save it here and come back whenever you&apos;re ready.
              </p>
              <div className="mt-6">
                <Link
                  href="/#browse"
                  className="inline-flex items-center gap-1.5 rounded-full bg-accent px-6 py-3 text-xs font-semibold text-paper shadow-xs hover:bg-accent-hover transition"
                >
                  <span>Explore Prompts</span>
                  <span>→</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {savedPrompts.map((p) => (
                  <PromptCard key={p.id || p.slug} p={p} />
                ))}
              </div>

              <div className="rounded-2xl border border-line/60 bg-subtle/40 p-4 text-xs text-mute flex items-center justify-between gap-3">
                <span>
                  💡 <strong>Tip:</strong> Tap the bookmark icon on any card to remove it from your saved collection. Saving a premium prompt does not unlock it until purchased.
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SEPARATE ORDER RECEIPTS & FINANCIAL HISTORY */}
      {activeTab === "receipts" && (
        <div className="mt-6">
          {receipts.length === 0 ? (
            <div className="rounded-2xl border border-line bg-card p-8 text-center text-xs text-mute">
              No payment receipts recorded for this account.
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-xs">
              <div className="p-3 bg-subtle/30 sm:hidden border-b border-line text-[11px] text-mute flex items-center justify-between">
                <span>Scroll table horizontally for full details</span>
                <span>→</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[540px]">
                  <thead className="border-b border-line bg-subtle/50 text-[11px] uppercase tracking-wider text-mute">
                    <tr>
                      <th className="px-4 sm:px-5 py-3.5 font-semibold">Order Reference</th>
                      <th className="px-4 sm:px-5 py-3.5 font-semibold">Prompt</th>
                      <th className="px-4 sm:px-5 py-3.5 font-semibold">Amount Paid</th>
                      <th className="px-4 sm:px-5 py-3.5 font-semibold">Date</th>
                      <th className="px-4 sm:px-5 py-3.5 font-semibold">Payment Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {receipts.map((r) => (
                      <tr key={r.id} className="hover:bg-subtle/30 transition">
                        <td className="px-4 sm:px-5 py-3.5 sm:py-4 font-mono font-medium text-ink">
                          {r.reference}
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 sm:py-4 font-medium text-ink">
                          <Link href={`/prompts/${r.promptSlug}`} className="hover:text-accent hover:underline">
                            {r.promptTitle}
                          </Link>
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 sm:py-4 font-semibold text-ink whitespace-nowrap">
                          {naira(r.amountKobo)}
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 sm:py-4 text-mute whitespace-nowrap">
                          {new Date(r.paidAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 sm:py-4">
                          <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 whitespace-nowrap">
                            ✓ {r.paymentStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl px-5 py-24 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          <p className="mt-3 text-sm font-medium text-ink">Loading account...</p>
        </main>
      }
    >
      <AccountPageContent />
    </Suspense>
  );
}

export { AccountPageContent };
