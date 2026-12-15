"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCustomer } from "@/components/CustomerContext";
import { showToast } from "@/components/Toast";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { prepareOAuthRedirect } from "@/lib/urls";
import { naira } from "@/lib/data";

interface SkillPurchaseButtonProps {
  skillId: string;
  skillSlug: string;
  skillName: string;
  priceKobo: number;
  isOwnedInitially?: boolean;
}

export default function SkillPurchaseButton({
  skillId,
  skillSlug,
  skillName,
  priceKobo,
  isOwnedInitially = false,
}: SkillPurchaseButtonProps) {
  const { isAuthenticated, customerEmail } = useCustomer();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [owned, setOwned] = useState(isOwnedInitially);

  useEffect(() => {
    const verifyRef = searchParams.get("verify_ref") || searchParams.get("reference");
    if (!verifyRef || owned) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/skills/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reference: verifyRef }),
        });
        const data = await res.json();
        if (!cancelled && res.ok && data.verified) {
          setOwned(true);
          showToast(`${skillName} unlocked!`, "success");
        }
      } catch {
        // Ignore transient verify error; webhook will also fulfill
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, owned, skillName]);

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
      showToast(err?.message || "Failed to start sign in", "error");
    }
  };

  const handlePurchase = async () => {
    if (!isAuthenticated || !customerEmail) {
      await handleSignIn();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/skills/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skillId, slug: skillSlug }),
      });
      const data = await res.json();

      if (res.status === 409 && data.already_owned) {
        setOwned(true);
        showToast("You already own this Agent Skill!", "success");
        return;
      }

      if (!res.ok) {
        showToast(data?.error || "Could not start Paystack checkout.", "error");
        return;
      }

      if (data.free_unlocked) {
        setOwned(true);
        showToast(`${skillName} unlocked!`, "success");
        return;
      }

      if (data.authorization_url) {
        window.location.href = data.authorization_url;
      }
    } catch (err: any) {
      showToast(err?.message || "Checkout initialization failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await fetch(`/api/skills/download?skillId=${encodeURIComponent(skillId)}`);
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
          {downloading ? "Preparing Secure Download..." : "Download Skill File"}
        </button>
        <p className="text-center text-xs text-mute">
          Owned permanently • Also available in{" "}
          <Link href="/account?tab=skills" className="text-accent hover:underline font-medium">
            My Skills
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={handlePurchase}
        disabled={loading}
        className="w-full rounded-full bg-accent hover:bg-accent-hover px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-accent/20 transition disabled:opacity-60 cursor-pointer"
      >
        {loading
          ? "Connecting to Paystack..."
          : isAuthenticated
          ? priceKobo > 0
            ? `Buy Skill — ${naira(priceKobo)}`
            : "Unlock Free Skill"
          : `Sign in with Google to Buy — ${priceKobo > 0 ? naira(priceKobo) : "Free"}`}
      </button>
      <p className="text-center text-[11px] text-mute">
        One-time Paystack payment • Instant permanent download access
      </p>
    </div>
  );
}
