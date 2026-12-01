"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { naira, type Prompt } from "@/lib/data";
import { getPromptCreditCost } from "@/lib/credits";
import { showToast } from "./Toast";
import PriceDisplay from "./PriceDisplay";
import CreditPurchaseWidget from "./CreditPurchaseWidget";
import { useCustomer } from "./CustomerContext";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { prepareOAuthRedirect } from "@/lib/urls";

interface PromptCheckoutProps {
  prompt: Prompt;
  initialContent?: string | null;
}

export default function PromptCheckout({ prompt, initialContent }: PromptCheckoutProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const paymentParam = searchParams.get("payment");
  const referenceParam = searchParams.get("reference") || searchParams.get("trxref");

  const {
    isAuthenticated,
    user,
    isPurchased,
    purchases,
    wallet,
    hasActiveProAccess,
    refreshSession,
    customerEmail: verifiedEmail,
  } = useCustomer();

  const ownedPurchase = useMemo(() => {
    return purchases.find((p) => p.slug === prompt.slug);
  }, [purchases, prompt.slug]);

  const isPermanentlyOwned = !prompt.is_free && (isPurchased(prompt.slug) || Boolean(ownedPurchase));
  const creditCost = useMemo(() => getPromptCreditCost(prompt), [prompt]);
  const availableCredits = wallet?.totalBalance ?? 0;
  const hasEnoughCredits = availableCredits >= creditCost;
  const shortage = Math.max(0, creditCost - availableCredits);
  const remainingAfterUnlock = Math.max(0, availableCredits - creditCost);

  // Loading & interaction states
  const [loading, setLoading] = useState(false);
  const [creditConfirming, setCreditConfirming] = useState(false);
  const [unlockingCredits, setUnlockingCredits] = useState(false);
  const [topUpModalOpen, setTopUpModalOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  // Promo code modal state
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);

  // Verified purchase state
  const [verifiedDownloadUrl, setVerifiedDownloadUrl] = useState<string | null>(null);
  const [verifiedCharacterSheetUrl, setVerifiedCharacterSheetUrl] = useState<string | null>(null);
  const [hasCharacterSheet, setHasCharacterSheet] = useState<boolean>(
    Boolean(prompt.has_character_sheet)
  );
  const [verifiedReference, setVerifiedReference] = useState<string | null>(null);
  const [verifiedContent, setVerifiedContent] = useState<string | null>(null);
  const [verifyingPayment, setVerifyingPayment] = useState(false);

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

  const activeContent = prompt.is_free
    ? initialContent || prompt.content || ""
    : verifiedContent || ownedPurchase?.promptContent || "";

  const safeTitle =
    prompt.title
      .replace(/[<>:"/\\|?*]+/g, "")
      .trim()
      .replace(/\s+/g, "_") || prompt.slug;

  const modelName = prompt.model_name || "Seedance 2.5";

  // Automatically verify when returning from Paystack direct purchase redirect
  useEffect(() => {
    if (paymentParam === "verify" && referenceParam) {
      setVerifyingPayment(true);
      fetch(`/api/paystack/verify?reference=${encodeURIComponent(referenceParam)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.downloadUrl) {
            setVerifiedDownloadUrl(data.downloadUrl);
            setVerifiedReference(data.reference);
            if (data.promptContent) setVerifiedContent(data.promptContent);
            if (data.characterSheetDownloadUrl) {
              setVerifiedCharacterSheetUrl(data.characterSheetDownloadUrl);
              setHasCharacterSheet(true);
            } else if (data.hasCharacterSheet === false) {
              setHasCharacterSheet(false);
            }
            refreshSession();
            showToast("Payment verified! Your prompt is unlocked.", "success");
          } else {
            showToast(data.error || "Payment verification failed. Please contact support.", "error");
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

  // Also handle returning from Credit Top-up on this prompt page
  useEffect(() => {
    const creditPayment = searchParams.get("credit_payment");
    if (creditPayment === "verify" && referenceParam) {
      fetch(`/api/credits/verify?reference=${encodeURIComponent(referenceParam)}`)
        .then((r) => r.json())
        .then(async (data) => {
          if (data?.success && data?.verified) {
            await refreshSession();
            showToast(`${data.creditsAdded} credits added! You can now unlock this prompt.`, "success");
            const url = new URL(window.location.href);
            url.searchParams.delete("credit_payment");
            url.searchParams.delete("reference");
            url.searchParams.delete("trxref");
            router.replace(url.pathname + url.search, { scroll: false });
          }
        })
        .catch(() => {});
    }
  }, [searchParams, referenceParam, refreshSession, router]);

  const handleCopyPrompt = useCallback(
    async (text: string) => {
      let targetText = text;
      if (!targetText && prompt.is_free) {
        try {
          const res = await fetch(`/api/download/free?slug=${encodeURIComponent(prompt.slug)}&format=json`);
          const data = await res.json();
          if (data.promptContent) targetText = data.promptContent;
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
          queryParams: { access_type: "offline", prompt: "consent" },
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

  // Option A: Unlock with Credits
  const handleUnlockWithCredits = async () => {
    if (!isAuthenticated) {
      await handleGoogleSignIn();
      return;
    }

    setUnlockingCredits(true);
    try {
      const res = await fetch("/api/prompts/unlock-with-credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: prompt.slug }),
      });

      const data = await res.json();

      if (res.status === 409 || data.already_owned) {
        await refreshSession();
        setCreditConfirming(false);
        showToast("You already own this prompt!", "info");
        return;
      }

      if (res.status === 402 || data.insufficient_credits) {
        setCreditConfirming(false);
        setTopUpModalOpen(true);
        showToast(data.error || "Insufficient credits.", "error");
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Could not unlock prompt with credits.");
      }

      setVerifiedDownloadUrl(data.downloadUrl);
      setVerifiedReference(data.reference);
      if (data.promptContent) setVerifiedContent(data.promptContent);
      if (data.characterSheetDownloadUrl) {
        setVerifiedCharacterSheetUrl(data.characterSheetDownloadUrl);
        setHasCharacterSheet(true);
      } else if (data.hasCharacterSheet === false) {
        setHasCharacterSheet(false);
      }

      setCreditConfirming(false);
      await refreshSession();
      showToast(`Unlocked with ${data.creditsSpent} credits!`, "success");
    } catch (err: any) {
      showToast(err.message || "Credit unlock failed", "error");
    } finally {
      setUnlockingCredits(false);
    }
  };

  // Option B: Pay Directly via Paystack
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

      if (initRes.status === 409 || initData.already_owned) {
        await refreshSession();
        showToast("You already own this prompt! Opening your prompt...", "success");
        return;
      }

      if (initRes.status === 401 && initData.require_auth) {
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
      await handleGoogleSignIn();
      return;
    }

    setPromoLoading(true);
    try {
      const promoRes = await fetch("/api/promos/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: cleanCode, slug: prompt.slug }),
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
      if (promoData.promptContent) setVerifiedContent(promoData.promptContent);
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

  if (verifyingPayment) {
    return (
      <div className="rounded-2xl border border-line bg-card p-6 text-center shadow-xs">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        <p className="mt-3 text-sm font-medium text-ink">Verifying payment with Paystack...</p>
        <p className="mt-1 text-xs text-mute">Unlocking your prompt in a few seconds.</p>
      </div>
    );
  }

  // STATE A: Unlocked / Owned
  if (verifiedDownloadUrl || isPermanentlyOwned) {
    const effectiveDownload = verifiedDownloadUrl || ownedPurchase?.downloadUrl;
    const effectiveHasSheet = hasCharacterSheet || Boolean(ownedPurchase?.hasCharacterSheet);
    const effectiveRef = verifiedReference || ownedPurchase?.reference || "Verified Customer Access";

    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-card p-6 shadow-xs">
        <div className="flex items-center justify-between border-b border-line/60 pb-3.5">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
              ✓
            </span>
            <span className="font-serif text-lg font-semibold text-ink">Unlocked — Open Prompt</span>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            Owned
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

        {effectiveHasSheet ? (
          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleCopyPrompt(activeContent || "")}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-accent px-3 py-2.5 text-xs font-semibold text-paper shadow-xs transition hover:bg-accent-hover cursor-pointer"
              >
                <span>{copied ? "✓ Copied!" : "📋 Copy Prompt"}</span>
              </button>
              <button
                onClick={() => handleDownloadTxt(effectiveDownload)}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-line bg-subtle px-3 py-2.5 text-xs font-semibold text-ink transition hover:border-accent hover:text-accent cursor-pointer"
              >
                <span>📥 Download TXT</span>
              </button>
            </div>
            <button
              onClick={handleDownloadCharacterSheet}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-purple-300/80 bg-purple-50/80 px-4 py-2.5 text-xs font-semibold text-purple-900 transition hover:bg-purple-100 dark:border-purple-800/60 dark:bg-purple-950/40 dark:text-purple-200 cursor-pointer"
            >
              <span>🖼️ Download Character Sheet (.png)</span>
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              onClick={() => handleCopyPrompt(activeContent || "")}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-3 text-xs font-semibold text-paper shadow-xs transition hover:bg-accent-hover cursor-pointer"
            >
              <span>{copied ? "✓ Copied!" : "📋 Copy Prompt"}</span>
            </button>
            <button
              onClick={() => handleDownloadTxt(effectiveDownload)}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-line bg-subtle px-4 py-3 text-xs font-semibold text-ink transition hover:border-accent hover:text-accent cursor-pointer"
            >
              <span>📥 Download TXT</span>
            </button>
          </div>
        )}

        {activeContent && (
          <div className="mt-4 rounded-xl border border-line bg-subtle/50 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-mute pb-2 border-b border-line/40">
              <span>Full Prompt Directives</span>
              <button
                onClick={() => handleCopyPrompt(activeContent)}
                className="text-accent hover:underline font-semibold cursor-pointer"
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

  // STATE B: Free Prompt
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
          Free prompt. Copy directly to your clipboard or download as a TXT file without credit deductions.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            onClick={() => handleCopyPrompt(activeContent || "")}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-3 text-xs font-semibold text-white shadow-md shadow-accent/20 transition-all hover:bg-accent-hover cursor-pointer"
          >
            <span>{copied ? "✓ Copied!" : "📋 Copy Prompt"}</span>
          </button>

          <button
            onClick={() => handleDownloadTxt()}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-line bg-subtle px-4 py-3 text-xs font-semibold text-ink transition hover:border-accent hover:text-accent cursor-pointer"
          >
            <span>📥 Download TXT</span>
          </button>
        </div>

        {activeContent && (
          <div className="mt-4 rounded-xl border border-line bg-subtle/50 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-mute pb-2 border-b border-line/40">
              <span>Prompt Preview</span>
              <button
                onClick={() => handleCopyPrompt(activeContent)}
                className="text-accent hover:underline font-semibold cursor-pointer"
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
          <p className="flex items-center gap-2"><span className="text-accent">✓</span> Tested with {modelName}</p>
          <p className="flex items-center gap-2"><span className="text-accent">✓</span> No account or credits needed</p>
          <p className="flex items-center gap-2"><span className="text-accent">✓</span> Instant .txt file deliverable</p>
        </div>
      </div>
    );
  }

  // Early Access Pro Gate
  if (prompt.early_access_pro && !hasActiveProAccess) {
    return (
      <div className="rounded-2xl border border-purple-500/30 bg-card p-6 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="rounded-full bg-purple-500/15 border border-purple-500/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-300">
              SceneCue Pro Early Access
            </span>
            <h3 className="mt-2 font-serif text-2xl font-semibold text-ink">
              Pro Early Release
            </h3>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-mute">
          This new prompt is currently reserved for <strong>SceneCue Pro</strong> members. Upgrade to SceneCue Pro to get 75 monthly credits and immediate early access.
        </p>
        <Link
          href="/pricing"
          className="flex min-h-[46px] w-full items-center justify-center rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white shadow-md shadow-accent/20 hover:bg-accent-hover transition"
        >
          Upgrade to SceneCue Pro — ₦4,999/mo →
        </Link>
      </div>
    );
  }

  // STATE C: Locked Premium Prompt (Option A: Credits + Option B: Pay Directly)
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-card p-6 shadow-xs">
        {/* Price Header */}
        <div className="flex items-start justify-between gap-4">
          <PriceDisplay
            priceKobo={prompt.price_kobo}
            isFree={prompt.is_free}
            variant="checkout"
            showDisclaimer
          />
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="rounded-full bg-ink/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-ink dark:bg-white/10 dark:text-paper">
              Premium Scene
            </span>
            {creditCost > 0 && (
              <span className="rounded-full bg-accent/15 border border-accent/25 px-2.5 py-0.5 text-[11px] font-bold text-accent">
                {creditCost} Credits
              </span>
            )}
          </div>
        </div>
        <p className="mt-1.5 text-xs text-mute">
          Unlock with SceneCue credits or pay once directly via Paystack for permanent access.
        </p>

        {isAuthenticated && user ? (
          <div className="mt-5 space-y-4">
            {/* OPTION A: UNLOCK WITH CREDITS */}
            {creditCost > 0 && (
              <div className="rounded-2xl border border-accent/30 bg-accent/5 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">Option A: Unlock with Credits</span>
                  <span className="font-mono font-bold text-accent">{creditCost} credits</span>
                </div>

                <div className="rounded-xl border border-line/70 bg-card/80 p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-mute">Your available balance</span>
                    <span className="font-semibold text-ink">{availableCredits} credits</span>
                  </div>
                  {hasEnoughCredits ? (
                    <div className="flex items-center justify-between">
                      <span className="text-mute">Balance after unlock</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {remainingAfterUnlock} credits
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-amber-700 dark:text-amber-300">
                      <span>Shortage</span>
                      <span className="font-semibold">Need {shortage} more credit{shortage === 1 ? "" : "s"}</span>
                    </div>
                  )}
                </div>

                {hasEnoughCredits ? (
                  creditConfirming ? (
                    <div className="space-y-2">
                      <p className="text-[11px] text-ink font-medium">
                        Confirm deducting <strong>{creditCost} credits</strong> for permanent access?
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handleUnlockWithCredits}
                          disabled={unlockingCredits}
                          className="min-h-[42px] rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover transition disabled:opacity-50 cursor-pointer"
                        >
                          {unlockingCredits ? "Unlocking..." : `Confirm (${creditCost} cr)`}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCreditConfirming(false)}
                          disabled={unlockingCredits}
                          className="min-h-[42px] rounded-full border border-line bg-card px-4 py-2 text-xs font-medium text-mute hover:text-ink transition cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCreditConfirming(true)}
                      className="w-full min-h-[44px] rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-accent-hover transition cursor-pointer"
                    >
                      Unlock with {creditCost} Credits
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => setTopUpModalOpen(true)}
                    className="w-full min-h-[44px] rounded-full border border-accent bg-card px-4 py-2.5 text-xs font-semibold text-accent hover:bg-accent hover:text-white transition cursor-pointer"
                  >
                    Top Up {Math.max(5, shortage)} Credits to Unlock →
                  </button>
                )}
              </div>
            )}

            {/* OPTION B: PAY DIRECTLY VIA PAYSTACK */}
            <div className="rounded-2xl border border-line bg-subtle/40 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">Option B: Pay Directly</span>
                <span className="font-semibold text-ink">{naira(prompt.price_kobo)}</span>
              </div>

              <button
                onClick={handleBuyNow}
                disabled={loading}
                className="w-full min-h-[44px] rounded-full border border-line bg-card hover:border-accent hover:text-accent text-ink px-5 py-2.5 text-xs font-semibold shadow-2xs transition disabled:opacity-60 cursor-pointer"
              >
                {loading
                  ? "Connecting to Paystack..."
                  : `Buy Directly with Paystack (${naira(prompt.price_kobo)})`}
              </button>

              <p className="text-center text-[10px] text-mute leading-tight">
                Signed in as <strong className="text-ink">{user.email}</strong>. Subject to our{" "}
                <Link href="/terms" className="underline hover:text-ink">Terms</Link> &{" "}
                <Link href="/privacy" className="underline hover:text-ink">Privacy Policy</Link>.
              </p>
            </div>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setPromoModalOpen(true);
                  setPromoError(null);
                  setPromoCode("");
                }}
                className="text-xs text-mute hover:text-ink transition underline py-1 cursor-pointer"
              >
                Have a promotional access code?
              </button>
            </div>
          </div>
        ) : (
          /* UNAUTHENTICATED */
          <div className="mt-5 space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="w-full min-h-[48px] flex items-center justify-center gap-3 rounded-full bg-accent hover:bg-accent-hover px-5 py-3.5 text-sm font-semibold text-white shadow-md shadow-accent/20 transition disabled:opacity-60 cursor-pointer"
            >
              <span>{signingIn ? "Connecting to Google..." : "Sign in with Google to Unlock or Buy"}</span>
            </button>
            <p className="text-center text-[11px] text-mute leading-snug">
              Sign in with Google to unlock with SceneCue credits ({creditCost} cr) or buy directly ({naira(prompt.price_kobo)}).
            </p>
          </div>
        )}

        <div className="mt-5 border-t border-line/60 pt-4 text-xs text-mute space-y-2">
          <p className="flex items-center gap-2"><span className="text-accent">✓</span> Tested with {modelName}</p>
          {prompt.has_character_sheet && (
            <p className="flex items-center gap-2 font-medium text-purple-700 dark:text-purple-300">
              <span className="text-purple-600 dark:text-purple-400">✓</span> Includes downloadable PNG Character Sheet
            </p>
          )}
          <p className="flex items-center gap-2"><span className="text-accent">✓</span> Permanent ownership — never pay twice</p>
          <p className="flex items-center gap-2"><span className="text-accent">✓</span> Copy to clipboard + .txt deliverable</p>
        </div>
      </div>

      {/* Top-Up Credits Modal returning directly to this prompt */}
      {topUpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-lg my-8">
            <button
              onClick={() => setTopUpModalOpen(false)}
              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-line bg-subtle text-xs text-mute hover:text-ink cursor-pointer"
              aria-label="Close top-up modal"
            >
              ✕
            </button>
            <CreditPurchaseWidget
              initialQuantity={Math.max(5, shortage)}
              returnPath={`/prompts/${prompt.slug}`}
              compact
              onSuccess={() => setTopUpModalOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Promotional Access Code Modal */}
      {promoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl sm:rounded-3xl border border-line bg-card p-5 sm:p-7 shadow-2xl">
            <button
              onClick={() => {
                setPromoModalOpen(false);
                setPromoError(null);
              }}
              className="absolute right-4 sm:right-5 top-4 sm:top-5 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-subtle text-xs text-mute hover:text-ink cursor-pointer"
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
                className="w-full min-h-[48px] rounded-full bg-accent px-5 py-3.5 text-sm font-semibold text-paper shadow-xs transition hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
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
