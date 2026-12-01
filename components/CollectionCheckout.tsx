"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { naira, type PromptCollection } from "@/lib/data";
import { getPromptCreditCost } from "@/lib/credits";
import { useCustomer } from "./CustomerContext";
import { showToast } from "./Toast";
import PriceDisplay from "./PriceDisplay";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { prepareOAuthRedirect } from "@/lib/urls";

export default function CollectionCheckout({ collection }: { collection: PromptCollection }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    isAuthenticated,
    hasActiveProAccess,
    ownedCollectionIds,
    isPurchased,
    wallet,
    refreshSession,
  } = useCustomer();

  const [loadingMethod, setLoadingMethod] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const alreadyOwnedCollection = ownedCollectionIds.includes(collection.id);
  const unownedPrompts = collection.prompts.filter((p) => !p.is_free && !isPurchased(p.slug));
  const allPromptsOwned = collection.prompts.length > 0 && unownedPrompts.length === 0;
  const ownedCount = collection.prompts.length - unownedPrompts.length;

  // Transparent remaining-content pricing
  const totalValueKobo = collection.combinedValueKobo || 1;
  const unownedValueKobo = unownedPrompts.reduce((sum, p) => sum + (Number(p.price_kobo) || 0), 0);
  const ratio = ownedCount === 0 ? 1 : Math.min(1, Math.max(0.1, unownedValueKobo / totalValueKobo));

  const effectiveCashKobo =
    collection.cash_price_kobo > 0
      ? Math.max(10000, Math.round((collection.cash_price_kobo * ratio) / 100) * 100)
      : unownedValueKobo;

  const totalCreditValue = collection.combinedCreditValue || 1;
  const unownedCreditValue = unownedPrompts.reduce((sum, p) => sum + getPromptCreditCost(p), 0);
  const creditRatio = ownedCount === 0 ? 1 : Math.min(1, Math.max(0.1, unownedCreditValue / totalCreditValue));
  const effectiveCredits =
    collection.credit_price > 0
      ? Math.max(1, Math.round(collection.credit_price * creditRatio))
      : unownedCreditValue;

  // Verify Paystack redirect for collection purchase
  useEffect(() => {
    const colPayment = searchParams.get("collection_payment");
    const reference = searchParams.get("reference") || searchParams.get("trxref");
    if (colPayment === "verify" && reference && !verifying) {
      setVerifying(true);
      fetch(`/api/collections/verify?reference=${encodeURIComponent(reference)}`)
        .then((r) => r.json())
        .then(async (data) => {
          if (data?.success && data?.verified) {
            await refreshSession();
            showToast("Collection unlocked! All prompts added to your library.", "success");
            const url = new URL(window.location.href);
            url.searchParams.delete("collection_payment");
            url.searchParams.delete("reference");
            url.searchParams.delete("trxref");
            router.replace(url.pathname + url.search, { scroll: false });
          } else {
            showToast(data?.error || "Collection verification failed.", "error");
          }
        })
        .finally(() => setVerifying(false));
    }
  }, [searchParams, verifying, refreshSession, router]);

  const handleSignIn = async () => {
    const supabase = createBrowserSupabase();
    const redirectTo = prepareOAuthRedirect(`/collections/${collection.slug}`);
    await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  };

  const handleUnlock = async (method: "pro" | "credits" | "paystack") => {
    if (!isAuthenticated) {
      await handleSignIn();
      return;
    }

    setLoadingMethod(method);
    try {
      const res = await fetch("/api/collections/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: collection.slug, method }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.insufficient_credits) {
          showToast(data.error, "error");
          router.push("/account?tab=credits");
          return;
        }
        throw new Error(data.error || "Could not unlock collection.");
      }

      if (data.authorization_url) {
        window.location.href = data.authorization_url;
        return;
      }

      await refreshSession();
      showToast("Collection unlocked! Prompts added to your library.", "success");
    } catch (err: any) {
      showToast(err.message || "Unlock failed", "error");
    } finally {
      setLoadingMethod(null);
    }
  };

  if (alreadyOwnedCollection || allPromptsOwned) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-card p-6 space-y-3">
        <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          ✓ Collection Unlocked
        </span>
        <p className="text-xs text-mute">
          All prompts in this collection are permanently unlocked in your library.
        </p>
        <Link
          href="/account?tab=library"
          className="inline-flex rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-white"
        >
          Open My Library →
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-card p-6 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-accent">
          Collection Bundle
        </span>
        {collection.pro_included && (
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
            Included in Pro
          </span>
        )}
      </div>

      {collection.combinedValueKobo > 0 && (
        <div className="text-xs text-mute">
          Individual combined value:{" "}
          <span className="line-through font-semibold text-ink">
            {naira(collection.combinedValueKobo)}
          </span>
        </div>
      )}

      {ownedCount > 0 && (
        <div className="rounded-xl border border-accent/30 bg-accent/5 p-3 text-xs text-ink">
          You already own <strong>{ownedCount}</strong> of {collection.prompts.length} prompts in this collection — paying only for the remaining {unownedPrompts.length}.
        </div>
      )}

      {collection.pro_included && hasActiveProAccess ? (
        <button
          type="button"
          disabled={loadingMethod !== null}
          onClick={() => handleUnlock("pro")}
          className="w-full min-h-[46px] rounded-full bg-accent px-5 py-3 text-xs font-semibold text-white hover:bg-accent-hover transition cursor-pointer"
        >
          {loadingMethod === "pro" ? "Unlocking..." : "Claim Free with SceneCue Pro"}
        </button>
      ) : collection.pro_exclusive && !hasActiveProAccess ? (
        <Link
          href="/pricing"
          className="flex min-h-[46px] w-full items-center justify-center rounded-full bg-accent px-5 py-3 text-xs font-semibold text-white"
        >
          Upgrade to Pro to Unlock Collection →
        </Link>
      ) : (
        <div className="space-y-3">
          {effectiveCredits > 0 && (
            <button
              type="button"
              disabled={loadingMethod !== null}
              onClick={() => handleUnlock("credits")}
              className="w-full min-h-[46px] rounded-full bg-accent px-5 py-3 text-xs font-semibold text-white hover:bg-accent-hover transition cursor-pointer"
            >
              {loadingMethod === "credits"
                ? "Unlocking..."
                : `Unlock with ${effectiveCredits} Credits (Balance: ${wallet?.totalBalance ?? 0})`}
            </button>
          )}

          {effectiveCashKobo > 0 && (
            <button
              type="button"
              disabled={loadingMethod !== null}
              onClick={() => handleUnlock("paystack")}
              className="w-full min-h-[46px] rounded-full border border-line bg-subtle px-5 py-3 text-xs font-semibold text-ink hover:border-accent transition cursor-pointer"
            >
              {loadingMethod === "paystack" ? (
                "Connecting..."
              ) : (
                <span>
                  Buy Bundle Directly — <PriceDisplay priceKobo={effectiveCashKobo} variant="compact" />
                </span>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
