"use client";

import { useState } from "react";
import Link from "next/link";
import { useCustomer } from "@/components/CustomerContext";
import { showToast } from "@/components/Toast";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { prepareOAuthRedirect } from "@/lib/urls";

interface AssetUnlockButtonProps {
  assetId: string;
  assetTitle: string;
  creditCost: number;
  isFree: boolean;
  isOwnedInitially?: boolean;
}

export default function AssetUnlockButton({
  assetId,
  assetTitle,
  creditCost,
  isFree,
  isOwnedInitially = false,
}: AssetUnlockButtonProps) {
  const { isAuthenticated, wallet, refreshSession } = useCustomer();
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [owned, setOwned] = useState(isOwnedInitially);

  const handleSignIn = async () => {
    try {
      const supabase = createBrowserSupabase();
      const redirectTo = prepareOAuthRedirect(window.location.pathname + window.location.search);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) showToast(error.message, "error");
    } catch (err: any) {
      showToast(err?.message || "Failed to start Google sign in", "error");
    }
  };

  const handleUnlock = async () => {
    if (!isAuthenticated) {
      await handleSignIn();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/assets/unlock-with-credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetId }),
      });
      const data = await res.json();

      if (res.status === 409 && data.already_owned) {
        setOwned(true);
        showToast("You already own this asset!", "success");
        return;
      }

      if (res.status === 402 && data.insufficient_credits) {
        showToast(data.error || "Insufficient credits. Top up in Pricing.", "error");
        return;
      }

      if (!res.ok) {
        showToast(data?.error || "Could not unlock asset.", "error");
        return;
      }

      setOwned(true);
      await refreshSession();
      showToast(`${assetTitle} unlocked!`, "success");
    } catch (err: any) {
      showToast(err?.message || "Unlock failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await fetch(`/api/assets/download?assetId=${encodeURIComponent(assetId)}`);
      const data = await res.json();
      if (!res.ok) {
        showToast(data?.error || "Could not generate download link.", "error");
        return;
      }
      if (data.downloadUrl) {
        window.location.href = data.downloadUrl;
      }
    } catch (err: any) {
      showToast(err?.message || "Download failed.", "error");
    } finally {
      setDownloading(false);
    }
  };

  if (owned) {
    return (
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="w-full rounded-full bg-emerald-600 hover:bg-emerald-500 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition disabled:opacity-60 cursor-pointer"
        >
          {downloading ? "Preparing Secure Download..." : "Download Original Asset"}
        </button>
        <p className="text-center text-xs text-mute">
          Owned permanently • View in{" "}
          <Link href="/account?tab=assets" className="text-accent hover:underline font-medium">
            My Assets
          </Link>
        </p>
      </div>
    );
  }

  const effectiveCost = isFree ? 0 : creditCost;
  const availableCredits = wallet?.totalBalance ?? 0;
  const needsCredits = isAuthenticated && effectiveCost > 0 && availableCredits < effectiveCost;

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={handleUnlock}
        disabled={loading}
        className="w-full rounded-full bg-accent hover:bg-accent-hover px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-accent/20 transition disabled:opacity-60 cursor-pointer"
      >
        {loading
          ? "Unlocking..."
          : !isAuthenticated
          ? `Sign in with Google to ${effectiveCost === 0 ? "Download Free" : `Unlock (${effectiveCost} Credits)`}`
          : effectiveCost === 0
          ? "Unlock Free Asset"
          : `Unlock with ${effectiveCost} ${effectiveCost === 1 ? "Credit" : "Credits"}`}
      </button>

      {needsCredits && (
        <p className="text-center text-xs text-amber-600 dark:text-amber-400">
          You have {availableCredits} credits.{" "}
          <Link href="/pricing" className="underline font-semibold">
            Get {effectiveCost - availableCredits} more credits →
          </Link>
        </p>
      )}
    </div>
  );
}
