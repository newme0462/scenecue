"use client";

import { useState } from "react";
import Link from "next/link";
import { naira } from "@/lib/data";
import type { PricingSettings } from "@/lib/credits";
import type { MembershipPlan } from "@/lib/wallet";
import { useCustomer } from "./CustomerContext";
import { showToast } from "./Toast";
import PriceDisplay from "./PriceDisplay";
import CreditPurchaseWidget from "./CreditPurchaseWidget";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { prepareOAuthRedirect } from "@/lib/urls";

interface PricingClientProps {
  initialSettings: PricingSettings;
  initialPlans: MembershipPlan[];
}

export default function PricingClient({
  initialSettings,
  initialPlans,
}: PricingClientProps) {
  const { isAuthenticated, hasActiveProAccess } = useCustomer();
  const [subscribing, setSubscribing] = useState(false);

  const proPlan = initialPlans.find((p) => p.id === "pro_monthly");
  const proPriceKobo = proPlan?.price_kobo || 499900;
  const proCredits = proPlan?.monthly_credits || 75;
  const basePriceKobo = initialSettings.credit_price_kobo || 10000;

  const handleSubscribePro = async () => {
    if (!isAuthenticated) {
      try {
        const supabase = createBrowserSupabase();
        const redirectTo = prepareOAuthRedirect("/pricing");
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo },
        });
      } catch (err: any) {
        showToast(err?.message || "Failed to start Google sign-in", "error");
      }
      return;
    }

    setSubscribing(true);
    try {
      const res = await fetch("/api/subscriptions/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: "pro_monthly" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start subscription.");
      if (data.authorization_url) {
        window.location.href = data.authorization_url;
      }
    } catch (err: any) {
      showToast(err?.message || "Subscription error", "error");
    } finally {
      setSubscribing(false);
    }
  };

  const tiers = initialSettings.volume_discounts || [];

  const comparisonRows = [
    { feature: "Browse all prompts & watch previews", explorer: "✓", credits: "✓", pro: "✓" },
    { feature: "Access free prompts & .txt downloads", explorer: "✓", credits: "✓", pro: "✓" },
    { feature: "Save favourites & Where to Use directory", explorer: "✓", credits: "✓", pro: "✓" },
    { feature: "Buy individual prompts directly", explorer: "✓", credits: "✓", pro: "✓" },
    { feature: "Monthly prompt credits", explorer: "—", credits: "Pay as you go", pro: `${proCredits} / month` },
    { feature: "Credit expiration", explorer: "—", credits: "Never expire", pro: "Monthly billing cycle" },
    { feature: "Exclusive Pro prompt collections", explorer: "—", credits: "—", pro: "✓ Included" },
    { feature: "Early access to new prompts", explorer: "—", credits: "—", pro: "✓ Included" },
    { feature: "Permanent ownership of unlocked prompts", explorer: "✓", credits: "✓", pro: "✓" },
  ];

  const pricingFaqs = [
    {
      q: "Do SceneCue credits or Pro generate AI videos directly?",
      a: "No. SceneCue plans and credits unlock production-tested animation prompt directives and character sheets. You paste those prompts into your preferred AI video platform (Seedance, Kling, Runway, Google Flow, Dreamina, Luma, etc.).",
    },
    {
      q: "What is the difference between Purchased Credits and Pro Monthly Credits?",
      a: "Purchased credits never expire and remain in your wallet even if you cancel a subscription. Monthly Pro credits (75/month) expire at the end of each billing cycle and are spent first whenever you unlock prompts.",
    },
    {
      q: "Can I still buy an individual prompt without buying credits or subscribing?",
      a: "Yes! Every premium prompt supports direct one-time Paystack checkout in addition to credit unlocking.",
    },
    {
      q: "What happens if I cancel SceneCue Pro?",
      a: "Auto-renewal stops immediately, and you retain your Pro benefits and any remaining monthly credits until the end of your already-paid billing period. Prompts you already unlocked remain yours permanently.",
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-5 py-10 sm:py-16 space-y-16">
      {/* Hero */}
      <section className="text-center max-w-2xl mx-auto space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-accent">
          Flexible Membership & Credits
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-ink">
          Choose How You Unlock SceneCue Prompts
        </h1>
        <p className="text-sm text-mute leading-relaxed">
          Start free with Explorer, top up non-expiring credits with up to 20% volume discounts, or save ~33% every month with SceneCue Pro.
        </p>
        <p className="text-[11px] text-mute bg-subtle/60 border border-line rounded-full px-4 py-1.5 inline-block">
          Note: SceneCue provides curated AI video prompts & character sheets — not AI video rendering compute.
        </p>
      </section>

      {/* 3 Pricing Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {/* Card 1: Explorer */}
        <div className="rounded-3xl border border-line bg-card p-6 sm:p-7 flex flex-col justify-between shadow-xs">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-mute">
              Free Forever
            </span>
            <h2 className="mt-1 font-serif text-2xl font-bold text-ink">SceneCue Explorer</h2>
            <div className="mt-4">
              <p className="font-serif text-3xl font-bold text-ink">₦0</p>
              <p className="text-xs text-mute mt-1">No card required</p>
            </div>
            <ul className="mt-6 space-y-2.5 text-xs text-mute">
              <li className="flex gap-2"><span className="text-accent">✓</span> Access all free prompts</li>
              <li className="flex gap-2"><span className="text-accent">✓</span> Browse entire library & previews</li>
              <li className="flex gap-2"><span className="text-accent">✓</span> Save favourite prompts</li>
              <li className="flex gap-2"><span className="text-accent">✓</span> Where to Use platform directory</li>
              <li className="flex gap-2"><span className="text-accent">✓</span> Buy individual prompts or credits</li>
            </ul>
          </div>
          <Link
            href="/#browse"
            className="mt-8 flex min-h-[44px] w-full items-center justify-center rounded-full border border-line bg-subtle px-5 py-2.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition"
          >
            Browse Free Prompts
          </Link>
        </div>

        {/* Card 2: Pro (Recommended) */}
        <div className="rounded-3xl border-2 border-accent bg-card p-6 sm:p-7 flex flex-col justify-between shadow-lg relative">
          <span className="absolute -top-3 left-6 rounded-full bg-accent px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            Recommended
          </span>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-accent">
              Best Value for Creators
            </span>
            <h2 className="mt-1 font-serif text-2xl font-bold text-ink">SceneCue Pro</h2>
            <div className="mt-4">
              <PriceDisplay priceKobo={proPriceKobo} variant="checkout" showDisclaimer />
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                {proCredits} credits/month ({naira(proCredits * basePriceKobo)} value • ~33% off)
              </p>
            </div>
            <ul className="mt-6 space-y-2.5 text-xs text-ink">
              <li className="flex gap-2"><span className="text-accent">✓</span> {proCredits} monthly prompt credits</li>
              <li className="flex gap-2"><span className="text-accent">✓</span> Exclusive Pro prompt collections</li>
              <li className="flex gap-2"><span className="text-accent">✓</span> Early access to selected new prompts</li>
              <li className="flex gap-2"><span className="text-accent">✓</span> All Explorer benefits included</li>
              <li className="flex gap-2"><span className="text-accent">✓</span> Permanent access to unlocked prompts</li>
            </ul>
          </div>
          {hasActiveProAccess ? (
            <Link
              href="/account?tab=membership"
              className="mt-8 flex min-h-[44px] w-full items-center justify-center rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white"
            >
              Active Pro Member — Manage →
            </Link>
          ) : (
            <button
              type="button"
              disabled={subscribing}
              onClick={handleSubscribePro}
              className="mt-8 min-h-[44px] w-full rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-accent/20 hover:bg-accent-hover transition cursor-pointer disabled:opacity-50"
            >
              {subscribing ? "Connecting to Paystack..." : "Upgrade to SceneCue Pro"}
            </button>
          )}
        </div>

        {/* Card 3: Pay As You Go Credits */}
        <div className="rounded-3xl border border-line bg-card p-6 sm:p-7 flex flex-col justify-between shadow-xs">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-accent">
              Flexible Top-Ups
            </span>
            <h2 className="mt-1 font-serif text-2xl font-bold text-ink">SceneCue Credits</h2>
            <div className="mt-4">
              <PriceDisplay priceKobo={basePriceKobo} variant="checkout" />
              <p className="text-xs text-mute mt-1">Per credit • As low as ₦80/credit</p>
            </div>
            <ul className="mt-6 space-y-2.5 text-xs text-mute">
              <li className="flex gap-2"><span className="text-accent">✓</span> Buy any quantity (min {initialSettings.min_credit_purchase})</li>
              <li className="flex gap-2"><span className="text-accent">✓</span> Automatic up to 20% volume discount</li>
              <li className="flex gap-2"><span className="text-accent">✓</span> Purchased credits never expire</li>
              <li className="flex gap-2"><span className="text-accent">✓</span> No recurring commitment</li>
              <li className="flex gap-2"><span className="text-accent">✓</span> 1 Credit = ₦100 prompt value</li>
            </ul>
          </div>
          <a
            href="#credit-calculator"
            className="mt-8 flex min-h-[44px] w-full items-center justify-center rounded-full border border-accent bg-accent/10 px-5 py-2.5 text-xs font-semibold text-accent hover:bg-accent hover:text-white transition"
          >
            Calculate & Buy Credits ↓
          </a>
        </div>
      </section>

      {/* Interactive Custom Credit Calculator & Volume Discounts */}
      <section id="credit-calculator" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start scroll-mt-24">
        <div className="lg:col-span-7">
          <CreditPurchaseWidget returnPath="/pricing" />
        </div>
        <div className="lg:col-span-5 rounded-2xl border border-line bg-card p-6 shadow-xs space-y-4">
          <h3 className="font-serif text-xl font-semibold text-ink">Volume Discount Tiers</h3>
          <p className="text-xs text-mute">
            Discounts apply automatically to your entire selected quantity.
          </p>
          <div className="overflow-hidden rounded-xl border border-line">
            <table className="w-full text-left text-xs">
              <thead className="bg-subtle/60 text-[11px] uppercase tracking-wider text-mute">
                <tr>
                  <th className="px-4 py-2.5">Quantity</th>
                  <th className="px-4 py-2.5">Unit Price</th>
                  <th className="px-4 py-2.5 text-right">Discount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {tiers.map((t, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-2.5 font-medium text-ink">
                      {t.max ? `${t.min}–${t.max}` : `${t.min}+`} credits
                    </td>
                    <td className="px-4 py-2.5 text-ink">{naira(t.unit_price_kobo)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                      {t.discount_percent}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Feature Comparison Table */}
      <section className="rounded-2xl border border-line bg-card p-6 shadow-xs overflow-x-auto">
        <h2 className="font-serif text-2xl font-semibold text-ink mb-4">Compare Plans</h2>
        <table className="w-full text-left text-xs min-w-[540px]">
          <thead className="border-b border-line text-[11px] uppercase tracking-wider text-mute">
            <tr>
              <th className="py-3">Feature</th>
              <th className="py-3">Explorer (₦0)</th>
              <th className="py-3">Credits (PAYG)</th>
              <th className="py-3 text-accent">Pro (₦4,999/mo)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {comparisonRows.map((row) => (
              <tr key={row.feature}>
                <td className="py-3 font-medium text-ink">{row.feature}</td>
                <td className="py-3 text-mute">{row.explorer}</td>
                <td className="py-3 text-mute">{row.credits}</td>
                <td className="py-3 font-semibold text-ink">{row.pro}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Pricing FAQ */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-ink">Membership & Credit FAQs</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pricingFaqs.map((f) => (
            <div key={f.q} className="rounded-2xl border border-line bg-card p-5 space-y-2">
              <h3 className="font-semibold text-sm text-ink">{f.q}</h3>
              <p className="text-xs text-mute leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
