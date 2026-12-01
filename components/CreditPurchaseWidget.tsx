"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { naira } from "@/lib/data";
import { calculateCreditPurchaseQuote } from "@/lib/credits";
import { useCustomer } from "./CustomerContext";
import { showToast } from "./Toast";
import PriceDisplay from "./PriceDisplay";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { prepareOAuthRedirect } from "@/lib/urls";

interface CreditPurchaseWidgetProps {
  initialQuantity?: number;
  returnPath?: string;
  compact?: boolean;
  onSuccess?: (creditsAdded: number) => void;
}

const QUICK_AMOUNTS = [10, 25, 50, 100, 250];

export default function CreditPurchaseWidget({
  initialQuantity = 25,
  returnPath,
  compact = false,
  onSuccess,
}: CreditPurchaseWidgetProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isAuthenticated, pricingSettings, refreshSession } = useCustomer();

  const minQty = pricingSettings.min_credit_purchase || 5;
  const maxQty = pricingSettings.max_credit_purchase || 5000;

  const [rawInput, setRawInput] = useState<string>(
    String(Math.max(minQty, initialQuantity))
  );
  const [submitting, setSubmitting] = useState(false);
  const [verifyingState, setVerifyingState] = useState<"idle" | "verifying" | "success" | "failed">("idle");
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);

  const numericQty = useMemo(() => {
    const parsed = parseInt(rawInput, 10);
    return isNaN(parsed) ? 0 : parsed;
  }, [rawInput]);

  const quote = useMemo(
    () => calculateCreditPurchaseQuote(numericQty, pricingSettings),
    [numericQty, pricingSettings]
  );

  // Handle return from Paystack credit checkout
  useEffect(() => {
    const creditPayment = searchParams.get("credit_payment");
    const reference = searchParams.get("reference") || searchParams.get("trxref");

    if (creditPayment === "verify" && reference && verifyingState === "idle") {
      setVerifyingState("verifying");
      fetch(`/api/credits/verify?reference=${encodeURIComponent(reference)}`)
        .then((r) => r.json())
        .then(async (data) => {
          if (data?.success && data?.verified) {
            setVerifyingState("success");
            setVerifyMessage(
              `${data.creditsAdded} SceneCue credits added to your wallet!`
            );
            await refreshSession();
            showToast(`${data.creditsAdded} credits added to your wallet!`, "success");
            if (onSuccess) onSuccess(data.creditsAdded);

            // Clean query params cleanly without full reload
            const url = new URL(window.location.href);
            url.searchParams.delete("credit_payment");
            url.searchParams.delete("reference");
            url.searchParams.delete("trxref");
            router.replace(url.pathname + url.search, { scroll: false });
          } else {
            setVerifyingState("failed");
            setVerifyMessage(data?.error || "Credit payment verification failed.");
            showToast(data?.error || "Credit verification failed", "error");
          }
        })
        .catch(() => {
          setVerifyingState("failed");
          setVerifyMessage("Network error verifying your credit purchase.");
        });
    }
  }, [searchParams, verifyingState, refreshSession, router, onSuccess]);

  const handleStep = (delta: number) => {
    const base = numericQty > 0 ? numericQty : minQty;
    const next = Math.min(maxQty, Math.max(minQty, base + delta));
    setRawInput(String(next));
  };

  const handleCheckout = async () => {
    if (!quote.valid) {
      showToast(quote.error || "Please enter a valid credit quantity.", "error");
      return;
    }

    if (!isAuthenticated) {
      try {
        const supabase = createBrowserSupabase();
        const currentPath =
          returnPath ||
          (typeof window !== "undefined" ? window.location.pathname + window.location.search : "/account?tab=credits");
        const redirectTo = prepareOAuthRedirect(currentPath);
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo },
        });
      } catch (err: any) {
        showToast(err?.message || "Failed to start Google sign-in", "error");
      }
      return;
    }

    setSubmitting(true);
    try {
      const targetReturnPath =
        returnPath ||
        (typeof window !== "undefined" ? window.location.pathname + window.location.search : "/account?tab=credits");

      const res = await fetch("/api/credits/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quantity: quote.quantity,
          returnPath: targetReturnPath,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to initialize credit checkout.");
      }

      if (data.authorization_url) {
        showToast("Redirecting to Paystack checkout...", "info");
        window.location.href = data.authorization_url;
      } else {
        throw new Error("Paystack checkout URL missing.");
      }
    } catch (err: any) {
      showToast(err?.message || "Credit purchase failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`rounded-2xl border border-line bg-card ${compact ? "p-4 sm:p-5" : "p-5 sm:p-6"} shadow-xs`}>
      {/* Verification Status Banner */}
      {verifyingState === "verifying" && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-accent/30 bg-accent/10 p-3.5 text-xs text-ink">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent shrink-0" />
          <span>Verifying your Paystack credit purchase...</span>
        </div>
      )}

      {verifyingState === "success" && verifyMessage && (
        <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          ✓ {verifyMessage}
        </div>
      )}

      {verifyingState === "failed" && verifyMessage && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs font-medium text-red-700 dark:text-red-300">
          {verifyMessage}
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
            Pay As You Go
          </span>
          <h3 className="mt-0.5 font-serif text-lg sm:text-xl font-semibold text-ink">
            Buy Custom SceneCue Credits
          </h3>
          <p className="mt-1 text-xs text-mute">
            Purchased credits never expire. Minimum {minQty} credits • Volume discounts up to 20% off.
          </p>
        </div>
        {quote.valid && quote.discountPercent > 0 && (
          <span className="shrink-0 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            {quote.discountPercent}% OFF
          </span>
        )}
      </div>

      {/* Quick Selection Pills */}
      <div className="mt-4 flex flex-wrap gap-2">
        {QUICK_AMOUNTS.map((amt) => {
          const active = numericQty === amt;
          return (
            <button
              key={amt}
              type="button"
              onClick={() => setRawInput(String(amt))}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                active
                  ? "bg-accent text-white shadow-xs"
                  : "border border-line bg-subtle text-ink hover:border-accent"
              }`}
            >
              {amt} credits
            </button>
          );
        })}
      </div>

      {/* Custom Editable Numerical Input + Plus / Minus */}
      <div className="mt-4">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-mute mb-1.5">
          Exact Credit Quantity
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleStep(-5)}
            aria-label="Decrease credits by 5"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-subtle text-sm font-bold text-ink hover:border-accent transition cursor-pointer"
          >
            -5
          </button>
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label="Decrease credits by 1"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-subtle text-base font-bold text-ink hover:border-accent transition cursor-pointer"
          >
            −
          </button>

          <input
            type="number"
            min={minQty}
            max={maxQty}
            step={1}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            aria-label="Custom credit quantity"
            className="h-11 w-full rounded-xl border border-line bg-canvas px-4 text-center font-mono text-base font-bold text-ink outline-none focus:border-accent"
          />

          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Increase credits by 1"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-subtle text-base font-bold text-ink hover:border-accent transition cursor-pointer"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => handleStep(5)}
            aria-label="Increase credits by 5"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-subtle text-sm font-bold text-ink hover:border-accent transition cursor-pointer"
          >
            +5
          </button>
        </div>
        {!quote.valid && quote.error && (
          <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{quote.error}</p>
        )}
      </div>

      {/* Smart Threshold Recommendation (Never auto-increases) */}
      {quote.valid && quote.recommendation && (
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="text-amber-900 dark:text-amber-200">
              <strong className="font-semibold">Volume Tip:</strong> Selecting{" "}
              <strong>{quote.recommendation.recommendedQuantity} credits</strong> ({quote.recommendation.recommendedDiscountPercent}% off) costs{" "}
              <strong>{naira(quote.recommendation.recommendedTotalKobo)}</strong> — saving you{" "}
              <strong>{naira(quote.recommendation.cashSavedKobo)}</strong> while giving{" "}
              <strong>+{quote.recommendation.extraCredits} extra credits</strong>!
            </div>
            <button
              type="button"
              onClick={() => setRawInput(String(quote.recommendation!.recommendedQuantity))}
              className="shrink-0 rounded-full bg-amber-600 px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-500 transition cursor-pointer"
            >
              Switch to {quote.recommendation.recommendedQuantity}
            </button>
          </div>
        </div>
      )}

      {/* Real-Time Pricing Breakdown */}
      <div className="mt-4 rounded-xl border border-line bg-subtle/50 p-4 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-mute">Price per credit</span>
          <span className="font-semibold text-ink">
            {naira(quote.unitPriceKobo)}{" "}
            {quote.discountPercent > 0 && (
              <span className="text-mute line-through ml-1 font-normal">
                {naira(quote.baseUnitPriceKobo)}
              </span>
            )}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-mute">Volume discount</span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            {quote.discountPercent}%
          </span>
        </div>
        {quote.savingsKobo > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-mute">Total savings</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              −{naira(quote.savingsKobo)}
            </span>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-line pt-2.5">
          <span className="font-semibold text-ink">Total payable</span>
          <div className="text-right">
            {quote.valid ? (
              <PriceDisplay priceKobo={quote.totalKobo} variant="compact" />
            ) : (
              <span className="font-semibold text-mute">—</span>
            )}
          </div>
        </div>
      </div>

      {/* Paystack Checkout Button */}
      <button
        type="button"
        disabled={!quote.valid || submitting}
        onClick={handleCheckout}
        className="mt-4 w-full min-h-[46px] rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white shadow-md shadow-accent/20 transition hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
      >
        {submitting
          ? "Connecting to Paystack..."
          : !isAuthenticated
          ? "Sign in with Google to Buy Credits"
          : quote.valid
          ? `Buy ${quote.quantity} Credits — ${naira(quote.totalKobo)}`
          : "Enter a valid quantity"}
      </button>
    </div>
  );
}
