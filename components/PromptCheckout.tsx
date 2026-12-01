"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { naira, type Prompt } from "@/lib/data";
import { showToast } from "./Toast";
import PriceDisplay from "./PriceDisplay";
import { useCustomer } from "./CustomerContext";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { prepareOAuthRedirect } from "@/lib/urls";

interface PromptCheckoutProps {
  prompt: Prompt;
  initialContent?: string | null;
}

export default function PromptCheckout({ prompt, initialContent }: PromptCheckoutProps) {
  const searchParams = useSearchParams();
  const paymentParam = searchParams.get("payment");
  const referenceParam = searchParams.get("reference");

  const {
    isAuthenticated,
    user,
    isPurchased,
    purchases,
    refreshSession,
    customerEmail: verifiedEmail,
  } = useCustomer();

  // Find if customer already permanently owns this prompt
  const ownedPurchase = useMemo(() => {
    return purchases.find((p) => p.slug === prompt.slug);
  }, [purchases, prompt.slug]);

  const isPermanentlyOwned = !prompt.is_free && (isPurchased(prompt.slug) || Boolean(ownedPurchase));

  // Loading and interaction states
  const [loading, setLoading] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  // Promo code modal state
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Copied indicator
  const [copied, setCopied] = useState(false);

  // Verified purchase state (from immediate redirect from Paystack)
  const [verifiedDownloadUrl, setVerifiedDownloadUrl] = useState<string | null>(null);
  const [verifiedCharacterSheetUrl, setVerifiedCharacterSheetUrl] = useState<string | null>(null);
  const [hasCharacterSheet, setHasCharacterSheet] = useState<boolean>(
    Boolean(prompt.has_character_sheet)
  );
  const [verifiedReference, setVerifiedReference] = useState<string | null>(null);
  const [verifiedContent, setVerifiedContent] = useState<string | null>(null);
  const [verifyingPayment, setVerifyingPayment] = useState(false);

  // Sync owned purchase data when available
  useEffect(() => {
    if (ownedPurchase) {
      if (ownedPurchase.downloadUrl) setVerifiedDownloadUrl(ownedPurchase.downloadUrl);
      if (ownedPurchase.characterSheetDownloadUrl)
        setVerifiedCharacterSheetUrl(ownedPurchase.characterSheetDownloadUrl);
      if (ownedPurchase.promptContent) setVerifiedContent(ownedPurchase.promptContent);
      if (ownedPurchase.reference) setVerifiedReference(ownedPurchase.reference);
      if (typeof ownedPurchase.hasCharacterSheet === "boolean") {
        setHasCharacterSheet(ownedPurchase.hasCharacterSheet);
      }
    }
  }, [ownedPurchase]);

  // Active prompt content for access
  const activeContent = prompt.is_free
    ? initialContent || prompt.content || ""
    : verifiedContent || ownedPurchase?.promptContent || "";

  const safeTitle =
    prompt.title
      .replace(/[<>:"/\\|?*]+/g, "")
      .trim()
      .replace(/\s+/g, "_") || prompt.slug;

  const modelName = prompt.model_name || "Seedance 2.5";

  // Automatically verify when returning from Paystack redirect
  useEffect(() => {
    if (paymentParam === "verify" && referenceParam) {
      setVerifyingPayment(true);
      fetch(`/api/paystack/verify?reference=${encodeURIComponent(referenceParam)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.downloadUrl) {
            setVerifiedDownloadUrl(data.downloadUrl);
            setVerifiedReference(data.reference);
            if (data.promptContent) {
              setVerifiedContent(data.promptContent);
            }
            if (data.characterSheetDownloadUrl) {
              setVerifiedCharacterSheetUrl(data.characterSheetDownloadUrl);
              setHasCharacterSheet(true);
            } else if (data.hasCharacterSheet === false) {
              setHasCharacterSheet(false);
            }
            // Refresh customer session so ownership persists across the app
            refreshSession();
            showToast("Payment verified! Your prompt is unlocked.", "success");
          } else {
            const err = data.error || "Payment verification failed. Please contact support.";
            showToast(err, "error");
          }
        })
        .catch((err) => {
          showToast("Failed to verify transaction: " + err.message, "error");
        })
        .finally(() => {
          setVerifyingPayment(false);
        });
    }
  }, [paymentParam, referenceParam, refreshSession]);

  // Robust Copy to Clipboard with mobile fallback
  const handleCopyPrompt = useCallback(
    async (text: string) => {
      let targetText = text;

      // If text not in memory yet (e.g. for free prompt), fetch it
      if (!targetText && prompt.is_free) {
        try {
          const res = await fetch(`/api/download/free?slug=${encodeURIComponent(prompt.slug)}&format=json`);
          const data = await res.json();
          if (data.promptContent) {
            targetText = data.promptContent;
          }
        } catch (_) {}
      }

      if (!targetText) {
        showToast("Could not retrieve prompt text to copy.", "error");
        return;
      }

      let success = false;
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(targetText);
          success = true;
        } catch (_) {
          success = false;
        }
      }

      if (!success && typeof document !== "undefined") {
        try {
          const textArea = document.createElement("textarea");
          textArea.value = targetText;
          textArea.style.position = "fixed";
          textArea.style.left = "-999999px";
          textArea.style.top = "-999999px";
          document.body.appendChild(textArea);
          textArea.focus();
          textArea.select();
          success = document.execCommand("copy");
          document.body.removeChild(textArea);
        } catch (_) {
          success = false;
        }
      }

      if (success) {
        setCopied(true);
        showToast("Prompt copied to clipboard!", "success");
        setTimeout(() => setCopied(false), 2200);
      } else {
        showToast("Clipboard access denied. Please copy manually.", "error");
      }
    },
    [prompt.is_free, prompt.slug]
  );

  // Robust TXT file download
  const handleDownloadTxt = useCallback(
    (customUrl?: string | null) => {
      showToast("TXT download started!", "success");

      if (customUrl) {
        window.location.href = customUrl;
        return;
      }

      if (prompt.is_free) {
        window.location.href = `/api/download/free?slug=${encodeURIComponent(prompt.slug)}`;
      } else if (verifiedDownloadUrl) {
        window.location.href = verifiedDownloadUrl;
      } else if (ownedPurchase?.downloadUrl) {
        window.location.href = ownedPurchase.downloadUrl;
      }
    },
    [prompt.is_free, prompt.slug, verifiedDownloadUrl, ownedPurchase]
  );

  // Robust Character Sheet PNG download
  const handleDownloadCharacterSheet = useCallback(() => {
    showToast("Character sheet download started!", "success");

    const targetUrl = verifiedCharacterSheetUrl || ownedPurchase?.characterSheetDownloadUrl;
    if (targetUrl) {
      window.location.href = targetUrl;
      return;
    }

    const baseDl = verifiedDownloadUrl || ownedPurchase?.downloadUrl;
    if (baseDl) {
      const match = baseDl.match(/token=([^&]+)/);
      if (match && match[1]) {
        window.location.href = `/api/download/character-sheet?token=${match[1]}`;
      }
    }
  }, [verifiedCharacterSheetUrl, ownedPurchase, verifiedDownloadUrl]);

  // Google OAuth Sign-in handler
  const handleGoogleSignIn = async () => {
    try {
      setSigningIn(true);
      const supabase = createBrowserSupabase();
      const returnPath = window.location.pathname + window.location.search;
      const redirectTo = prepareOAuthRedirect(returnPath);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });
      if (error) {
        showToast(error.message || "Failed to start Google sign-in", "error");
        setSigningIn(false);
      }
    } catch (err: any) {
      showToast(err.message || "Sign-in error", "error");
      setSigningIn(false);
    }
  };

  // Direct 1-Click Paystack Checkout for Authenticated Customer
  const handleBuyNow = async () => {
    if (!isAuthenticated) {
      showToast("Please sign in with your Google account to buy.", "info");
      await handleGoogleSignIn();
      return;
    }

    setLoading(true);

    try {
      const initRes = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: prompt.slug }),
      });

      const initData = await initRes.json();

      // DUPLICATE PURCHASE GUARD: If customer already purchased or owned this prompt
      if (initRes.status === 409 || initData.already_owned) {
        await refreshSession();
        showToast("You already own this prompt! Opening your prompt...", "success");
        return;
      }

      if (initRes.status === 401 && initData.require_auth) {
        showToast("Please sign in with Google to complete your purchase.", "info");
        await handleGoogleSignIn();
        return;
      }

      if (!initRes.ok) {
        throw new Error(initData.error || "Could not start Paystack checkout.");
      }

      if (initData.authorization_url) {
        showToast("Connecting to Paystack...", "info");
        window.location.href = initData.authorization_url;
      } else {
        throw new Error("Paystack checkout URL not returned.");
      }
    } catch (err: any) {
      showToast(err.message || "Checkout failed", "error");
    } finally {
      setLoading(false);
    }
  };

  // Handle Promotional Code Redemption
  const handleRedeemPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError(null);

    const cleanCode = promoCode.trim().toUpperCase();
    if (!cleanCode) {
      setPromoError("Please enter a promotional code.");
      return;
    }

    if (!isAuthenticated) {
      showToast("Please sign in with Google to redeem this code.", "info");
      await handleGoogleSignIn();
      return;
    }

    setPromoLoading(true);

    try {
      const promoRes = await fetch("/api/promos/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: cleanCode,
          slug: prompt.slug,
        }),
      });

      const promoData = await promoRes.json();

      if (promoRes.status === 409 || promoData.already_owned) {
        await refreshSession();
        setPromoModalOpen(false);
        showToast("You already own this prompt!", "info");
        return;
      }

      if (!promoRes.ok) {
        throw new Error(promoData.error || "Invalid or expired promotional code.");
      }

      setVerifiedDownloadUrl(promoData.downloadUrl);
      setVerifiedReference(promoData.reference);
      if (promoData.promptContent) {
        setVerifiedContent(promoData.promptContent);
      }
      if (promoData.characterSheetDownloadUrl) {
        setVerifiedCharacterSheetUrl(promoData.characterSheetDownloadUrl);
        setHasCharacterSheet(true);
      } else if (promoData.hasCharacterSheet === false) {
        setHasCharacterSheet(false);
      }

      await refreshSession();
      setPromoModalOpen(false);
      showToast("Promo code accepted! Prompt unlocked permanently.", "success");
    } catch (err: any) {
      setPromoError(err.message || "Redemption failed.");
    } finally {
      setPromoLoading(false);
    }
  };

  // State: Currently verifying Paystack return
  if (verifyingPayment) {
    return (
      <div className="rounded-2xl border border-line bg-card p-6 text-center shadow-xs">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        <p className="mt-3 text-sm font-medium text-ink">Verifying payment with Paystack...</p>
        <p className="mt-1 text-xs text-mute">Unlocking your prompt in a few seconds.</p>
      </div>
    );
  }

  // STATE A: Unlocked (Customer Owns This Prompt — via Google Auth, Paystack, Promo, or Legacy Claim)
  if (verifiedDownloadUrl || isPermanentlyOwned) {
    const effectiveDownload = verifiedDownloadUrl || ownedPurchase?.downloadUrl;
    const effectiveSheet = verifiedCharacterSheetUrl || ownedPurchase?.characterSheetDownloadUrl;
    const effectiveRef = verifiedReference || ownedPurchase?.reference || "Verified Customer Access";
    const effectiveHasSheet = hasCharacterSheet || Boolean(ownedPurchase?.hasCharacterSheet);

    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-card p-6 shadow-xs">
        {/* Verification Badge */}
        <div className="flex items-center justify-between border-b border-line/60 pb-3.5">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
              ✓
            </span>
            <span className="font-serif text-lg font-semibold text-ink">Purchased — Open Prompt</span>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            Permanent Ownership Verified
          </span>
        </div>

        <p className="mt-3 text-xs text-mute">
          Reference: <span className="font-mono font-medium text-ink">{effectiveRef}</span>
          {verifiedEmail && (
            <span className="ml-2 text-mute">
              • Licensed to <strong className="text-ink">{verifiedEmail}</strong>
            </span>
          )}
        </p>

        {/* Actions: Copy Prompt, Download TXT, and optional Download Character Sheet */}
        {effectiveHasSheet ? (
          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleCopyPrompt(activeContent || "")}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-accent px-3 py-2.5 text-xs font-semibold text-paper shadow-xs transition hover:bg-accent-hover focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
              >
                <span>{copied ? "✓ Copied!" : "📋 Copy Prompt"}</span>
              </button>

              <button
                onClick={() => handleDownloadTxt(effectiveDownload)}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-line bg-subtle px-3 py-2.5 text-xs font-semibold text-ink transition hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
              >
                <span>📥 Download TXT</span>
              </button>
            </div>

            <button
              onClick={handleDownloadCharacterSheet}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-purple-300/80 bg-purple-50/80 px-4 py-2.5 text-xs font-semibold text-purple-900 transition hover:bg-purple-100 dark:border-purple-800/60 dark:bg-purple-950/40 dark:text-purple-200 dark:hover:bg-purple-900/50 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              <span>🖼️ Download Character Sheet (.png)</span>
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              onClick={() => handleCopyPrompt(activeContent || "")}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-3 text-xs font-semibold text-paper shadow-xs transition hover:bg-accent-hover focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              <span>{copied ? "✓ Copied!" : "📋 Copy Prompt"}</span>
            </button>

            <button
              onClick={() => handleDownloadTxt(effectiveDownload)}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-line bg-subtle px-4 py-3 text-xs font-semibold text-ink transition hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              <span>📥 Download TXT</span>
            </button>
          </div>
        )}

        {/* Unlocked Prompt Text Viewer */}
        {activeContent && (
          <div className="mt-4 rounded-xl border border-line bg-subtle/50 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-mute pb-2 border-b border-line/40">
              <span>Full Prompt Directives</span>
              <button
                onClick={() => handleCopyPrompt(activeContent)}
                className="text-accent hover:underline font-semibold"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-ink select-all">
              {activeContent}
            </pre>
          </div>
        )}

        <div className="mt-4 border-t border-line/60 pt-3 text-[11px] text-mute flex items-center justify-between">
          <span className="text-emerald-700 dark:text-emerald-400 font-medium">✓ Permanent access active</span>
          <span>Deliverable: {safeTitle}.txt</span>
        </div>
      </div>
    );
  }

  // STATE B: Free Prompt (Immediate Access to Both Copy and Download)
  if (prompt.is_free) {
    return (
      <div className="rounded-2xl border border-line bg-card p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <p className="font-serif text-3xl font-semibold text-ink">Free</p>
          <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-accent">
            Instant Access
          </span>
        </div>
        <p className="mt-1.5 text-xs text-mute">
          Free prompt. Copy directly to your clipboard or download as a TXT file.
        </p>

        {/* Dual Action Buttons: Copy Prompt & Download TXT */}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            onClick={() => handleCopyPrompt(activeContent || "")}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-3 text-xs font-semibold text-white shadow-md shadow-accent/20 transition-all hover:bg-accent-hover hover:shadow-lg focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none cursor-pointer"
          >
            <span>{copied ? "✓ Copied!" : "📋 Copy Prompt"}</span>
          </button>

          <button
            onClick={() => handleDownloadTxt()}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-line bg-subtle px-4 py-3 text-xs font-semibold text-ink transition hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            <span>📥 Download TXT</span>
          </button>
        </div>

        {/* Free Prompt Text Preview Card */}
        {activeContent && (
          <div className="mt-4 rounded-xl border border-line bg-subtle/50 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-mute pb-2 border-b border-line/40">
              <span>Prompt Preview</span>
              <button
                onClick={() => handleCopyPrompt(activeContent)}
                className="text-accent hover:underline font-semibold"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <pre className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-ink select-all">
              {activeContent}
            </pre>
          </div>
        )}

        <div className="mt-5 border-t border-line/60 pt-4 text-xs text-mute space-y-2">
          <p className="flex items-center gap-2">
            <span className="text-accent">✓</span> Tested with {modelName}
          </p>
          <p className="flex items-center gap-2">
            <span className="text-accent">✓</span> No account or registration needed
          </p>
          <p className="flex items-center gap-2">
            <span className="text-accent">✓</span> Instant .txt file deliverable
          </p>
        </div>
      </div>
    );
  }

  // STATE C: Locked Premium Prompt (Before Purchase)
  return (
    <div>
      <div className="rounded-2xl border border-line bg-card p-6 shadow-xs">
        <div className="flex items-start justify-between gap-4">
          <PriceDisplay
            priceKobo={prompt.price_kobo}
            isFree={prompt.is_free}
            variant="checkout"
            showDisclaimer
          />
          <span className="rounded-full bg-ink/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-ink dark:bg-white/10 dark:text-paper shrink-0 mt-1">
            Premium Scene
          </span>
        </div>
        <p className="mt-1.5 text-xs text-mute">
          Buy once. Permanent access across devices with instant clipboard copy & TXT download.
        </p>

        {isAuthenticated && user ? (
          /* AUTHENTICATED: Display Google Account Pill & 1-Click Buy Button */
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-line/80 bg-subtle/60 p-3 sm:p-3.5">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-8 w-8 rounded-full border border-line object-cover shrink-0"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-bold text-white shrink-0">
                    {user.name?.[0]?.toUpperCase() || "U"}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">{user.name}</p>
                  <p className="truncate text-[11px] text-mute">{user.email}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 sm:px-2.5 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Google Verified
              </span>
            </div>

            <button
              onClick={handleBuyNow}
              disabled={loading}
              className="w-full min-h-[48px] rounded-full bg-accent hover:bg-accent-hover text-white px-5 py-3.5 text-sm font-semibold shadow-md shadow-accent/20 transition-all hover:shadow-lg hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none cursor-pointer"
            >
              {loading
                ? "Connecting to Paystack..."
                : `Buy and download (${naira(prompt.price_kobo)})`}
            </button>

            <p className="text-center text-[10px] text-mute leading-tight">
              One-time payment via Paystack. Subject to our{" "}
              <Link href="/terms" className="underline hover:text-ink">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="underline hover:text-ink">
                Privacy Policy
              </Link>
              .
            </p>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setPromoModalOpen(true);
                  setPromoError(null);
                  setPromoCode("");
                }}
                className="text-xs text-mute hover:text-ink transition underline py-1"
              >
                Have a promotional access code?
              </button>
            </div>
          </div>
        ) : (
          /* UNAUTHENTICATED: Require Google Sign In Before Purchase */
          <div className="mt-5 space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="w-full min-h-[48px] flex items-center justify-center gap-3 rounded-full border border-line bg-canvas hover:bg-subtle px-5 py-3.5 text-sm font-semibold text-ink shadow-xs transition hover:border-accent disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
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
              <span>{signingIn ? "Connecting to Google..." : "Sign in with Google to Buy"}</span>
            </button>
            <p className="text-center text-[11px] text-mute leading-snug">
              Sign in with Google to associate permanent prompt ownership across your devices. By continuing, you agree to our{" "}
              <Link href="/terms" className="underline hover:text-ink">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="underline hover:text-ink">
                Privacy Policy
              </Link>
              .
            </p>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="text-xs text-mute hover:text-ink transition underline py-1"
              >
                Have a promotional code? Sign in to redeem
              </button>
            </div>
          </div>
        )}

        <div className="mt-5 border-t border-line/60 pt-4 text-xs text-mute space-y-2">
          <p className="flex items-center gap-2">
            <span className="text-accent">✓</span> Tested with {modelName}
          </p>
          {prompt.has_character_sheet && (
            <p className="flex items-center gap-2 font-medium text-purple-700 dark:text-purple-300">
              <span className="text-purple-600 dark:text-purple-400">✓</span> Includes downloadable PNG Character Sheet
            </p>
          )}
          <p className="flex items-center gap-2">
            <span className="text-accent">✓</span> Permanent ownership — never pay twice
          </p>
          <p className="flex items-center gap-2">
            <span className="text-accent">✓</span> Copy to clipboard + .txt deliverable
          </p>
        </div>

        {/* WhatsApp Channel Promo Callout */}
        <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-50/50 dark:bg-emerald-950/20 p-3 text-[11px] text-mute">
          Looking for a free access code?{" "}
          <a
            href="https://whatsapp.com/channel/0029VbDpgRLAjPXDYj9DmP04"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5"
          >
            Follow our WhatsApp Channel
            <span className="text-[9px]">↗</span>
          </a>{" "}
          for giveaways.
        </div>
      </div>

      {/* Promotional Access Code Modal (Clean & Simple) */}
      {promoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl sm:rounded-3xl border border-line bg-card p-5 sm:p-7 shadow-2xl">
            <button
              onClick={() => {
                setPromoModalOpen(false);
                setPromoError(null);
              }}
              className="absolute right-4 sm:right-5 top-4 sm:top-5 flex h-9 w-9 min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-line bg-subtle text-xs text-mute hover:text-ink focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
              aria-label="Close modal"
            >
              ✕
            </button>

            <span className="text-xs font-semibold uppercase tracking-wider text-accent">
              Promotional Access
            </span>
            <h3 className="mt-1 font-serif text-xl sm:text-2xl font-semibold text-ink">Redeem Access Code</h3>
            <p className="mt-1.5 text-xs text-mute">
              {prompt.title} — Unlocks permanently to <strong className="text-ink">{user?.email}</strong>.
            </p>

            {promoError && (
              <div className="mt-4 rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">
                {promoError}
              </div>
            )}

            <form onSubmit={handleRedeemPromo} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-mute">
                  Access Code
                </label>
                <input
                  type="text"
                  required
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="e.g. LAUNCH-XXXX-XXXX"
                  className="mt-1.5 w-full rounded-xl border border-line bg-subtle px-4 py-3 text-base sm:text-sm font-mono uppercase text-ink outline-none transition focus:border-accent"
                />
              </div>

              <button
                type="submit"
                disabled={promoLoading}
                className="w-full min-h-[48px] rounded-full bg-accent px-5 py-3.5 text-sm font-semibold text-paper shadow-xs transition hover:bg-accent-hover disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
              >
                {promoLoading ? "Redeeming..." : "Redeem Code & Unlock Prompt"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
