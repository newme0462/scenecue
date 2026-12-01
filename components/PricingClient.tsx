"use client";

import { useState } from "react";
import Link from "next/link";
import { naira } from "@/lib/data";
import type { PricingSettings } from "@/lib/credits";
import type { MembershipPlan } from "@/lib/wallet";
import { formatUsdEstimate, useExchangeRate } from "@/lib/exchange-rate-client";
import { useCustomer } from "./CustomerContext";
import { showToast } from "./Toast";
import CreditPurchaseWidget from "./CreditPurchaseWidget";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { prepareOAuthRedirect } from "@/lib/urls";

export interface ExamplePromptTier {
  slug: string;
  title: string;
  priceKobo: number;
  credits: number;
  isFree: boolean;
}

interface PricingClientProps {
  initialSettings: PricingSettings;
  initialPlans: MembershipPlan[];
  examplePrompts: ExamplePromptTier[];
}

export default function PricingClient({
  initialSettings,
  initialPlans,
  examplePrompts,
}: PricingClientProps) {
  const { isAuthenticated, hasActiveProAccess } = useCustomer();
  const { rate } = useExchangeRate();
  const [subscribing, setSubscribing] = useState(false);

  const explorerPlan = initialPlans.find((p) => p.id === "explorer");
  const proPlan = initialPlans.find((p) => p.id === "pro_monthly");
  const proPriceKobo = proPlan?.price_kobo || 499900;
  const proCredits = proPlan?.monthly_credits || 75;
  const basePriceKobo = initialSettings.credit_price_kobo || 10000;

  const proUsd = formatUsdEstimate(proPriceKobo, rate);
  const creditUsd = formatUsdEstimate(basePriceKobo, rate);

  const explorerBenefits =
    explorerPlan?.benefits?.length
      ? explorerPlan.benefits
      : [
          "Access to all free prompts",
          "Browse the entire prompt library",
          "Watch all video previews",
          "Save favourite prompts",
          "Purchase individual prompts or credits",
        ];

  const proBenefits =
    proPlan?.benefits?.length
      ? proPlan.benefits
      : [
          `${proCredits} monthly prompt credits`,
          "Early access to selected new prompts",
          "All Explorer benefits included",
          "Buy additional non-expiring credits anytime",
          "Permanent access to unlocked prompts",
        ];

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
      showToast(err.message || "Subscription error", "error");
    } finally {
      setSubscribing(false);
    }
  };

  const tiers = initialSettings.volume_discounts || [];

  const comparisonRows = [
    { feature: "Browse all prompts & watch previews", explorer: "✓", credits: "✓", pro: "✓" },
    { feature: "Access free prompts & .txt downloads", explorer: "✓", credits: "✓", pro: "✓" },
    { feature: "Buy individual prompts directly", explorer: "✓", credits: "✓", pro: "✓" },
    { feature: "Prompt credit allocation", explorer: "—", credits: "Pay as you go", pro: `${proCredits} / month` },
    { feature: "Credit expiration", explorer: "—", credits: "Never expire", pro: "Unused monthly credits expire" },
    { feature: "Early access to selected new prompts", explorer: "—", credits: "—", pro: "✓ Included" },
    { feature: "Permanent ownership of unlocked prompts", explorer: "✓", credits: "✓", pro: "✓" },
  ];

  const pricingFaqs = [
    {
      q: "What is the difference between SceneCue prompt credits and AI video generation credits?",
      a: "SceneCue Credits unlock curated AI animation prompt directives and character sheets inside SceneCue—they are not AI video rendering or GPU generation credits. You paste unlocked prompts into your chosen AI video platform (such as Seedance, Kling, Runway, Google Flow, Dreamina, or Luma).",
    },
    {
      q: "Do unused monthly subscription credits roll over?",
      a: "No. Unused SceneCue Pro monthly credits expire at the end of your billing cycle, while purchased Pay-As-You-Go credits never expire and stay intact even if you cancel.",
    },
    {
      q: "Can I still buy an individual prompt without buying credits or subscribing?",
      a: "Yes. Every premium prompt supports direct one-time Paystack checkout in addition to unlocking with credits.",
    },
    {
      q: "What happens if I cancel SceneCue Pro?",
      a: "Auto-renewal stops immediately while your Pro benefits and remaining monthly credits stay active until the end of your already-paid billing period. Prompts you unlocked remain yours permanently.",
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-5 py-10 sm:py-16 space-y-14">
      {/* Hero */}
      <section className="text-center max-w-2xl mx-auto space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-accent">
          Flexible Membership &amp; Credits
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-ink">
          Choose How You Unlock SceneCue Prompts
        </h1>
        <p className="text-sm text-mute leading-relaxed">
          Start free with Explorer, top up non-expiring credits from {naira(basePriceKobo)}/credit, or save with SceneCue Pro.
        </p>
      </section>

      {/* 3 Equal-Height Pricing Cards + Consolidated Disclaimer */}
      <section className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Card 1: Explorer */}
          <div className="rounded-3xl border border-line bg-card p-6 sm:p-7 flex flex-col justify-between shadow-xs h-full">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-mute">
                Free Forever
              </span>
              <h2 className="mt-1 font-serif text-2xl font-bold text-ink">
                {explorerPlan?.name || "SceneCue Explorer"}
              </h2>
              <div className="mt-4 min-h-[76px]">
                <p className="font-serif text-3xl font-bold text-ink">Free</p>
                <p className="text-xs text-mute mt-1.5">No card required</p>
              </div>
              <ul className="mt-5 space-y-2.5 text-xs text-mute">
                {explorerBenefits.map((b) => (
                  <li key={b} className="flex gap-2">
                    <span className="text-accent shrink-0">✓</span>
                    <span>{b}</span>
                  </li>
                ))}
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
          <div className="rounded-3xl border-2 border-accent bg-card p-6 sm:p-7 flex flex-col justify-between shadow-lg relative h-full">
            <span className="absolute -top-3 left-6 rounded-full bg-accent px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Recommended
            </span>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                Best Value for Creators
              </span>
              <h2 className="mt-1 font-serif text-2xl font-bold text-ink">
                {proPlan?.name || "SceneCue Pro"}
              </h2>
              <div className="mt-4 min-h-[76px]">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <p className="font-serif text-3xl font-bold text-ink">
                    {naira(proPriceKobo)}/month
                  </p>
                  {proUsd && (
                    <span className="text-xs font-medium text-mute">≈ {proUsd} USD</span>
                  )}
                </div>
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1.5">
                  {proCredits} monthly credits ({naira(proCredits * basePriceKobo)} value) • Unused credits expire monthly
                </p>
              </div>
              <ul className="mt-5 space-y-2.5 text-xs text-ink">
                {proBenefits.map((b) => (
                  <li key={b} className="flex gap-2">
                    <span className="text-accent shrink-0">✓</span>
                    <span>{b}</span>
                  </li>
                ))}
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
          <div className="rounded-3xl border border-line bg-card p-6 sm:p-7 flex flex-col justify-between shadow-xs h-full">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                Flexible Top-Ups
              </span>
              <h2 className="mt-1 font-serif text-2xl font-bold text-ink">SceneCue Credits</h2>
              <div className="mt-4 min-h-[76px]">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <p className="font-serif text-3xl font-bold text-ink">
                    {naira(basePriceKobo)}/credit
                  </p>
                  {creditUsd && (
                    <span className="text-xs font-medium text-mute">≈ {creditUsd} USD</span>
                  )}
                </div>
                <p className="text-xs text-mute mt-1.5">
                  Purchased credits never expire • Up to 20% volume discount
                </p>
              </div>
              <ul className="mt-5 space-y-2.5 text-xs text-mute">
                <li className="flex gap-2">
                  <span className="text-accent shrink-0">✓</span>
                  <span>Buy any quantity (min {initialSettings.min_credit_purchase} credits)</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-accent shrink-0">✓</span>
                  <span>Automatic volume discounts from 50+ credits</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-accent shrink-0">✓</span>
                  <span>Purchased credits never expire</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-accent shrink-0">✓</span>
                  <span>No recurring commitment</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-accent shrink-0">✓</span>
                  <span>1 Credit = {naira(basePriceKobo)} prompt value</span>
                </li>
              </ul>
            </div>
            <a
              href="#credit-calculator"
              className="mt-8 flex min-h-[44px] w-full items-center justify-center rounded-full border border-accent bg-accent/10 px-5 py-2.5 text-xs font-semibold text-accent hover:bg-accent hover:text-white transition"
            >
              Calculate &amp; Buy Credits ↓
            </a>
          </div>
        </div>

        {/* Consolidated Currency & Credit Clarification Notice */}
        <div className="rounded-2xl border border-line bg-subtle/40 px-4 py-3 text-[11px] text-mute flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            USD figures are approximate estimates. All Paystack transactions settle in Nigerian Naira (NGN); your card issuer determines final conversion and fees.
          </span>
          <span className="font-medium text-ink shrink-0">
            Prompt credits only — not AI video generation compute.
          </span>
        </div>
      </section>

      {/* Compact Example Prompt Credit Costs (Actual Published Prompt Pricing) */}
      {examplePrompts.length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">
                Example Prompt Credit Costs
              </h2>
              <p className="text-xs text-mute">
                1 SceneCue Credit equals {naira(basePriceKobo)} in standard prompt value. Examples from published library prompts:
              </p>
            </div>
            <Link href="/#browse" className="text-xs font-semibold text-accent hover:underline shrink-0">
              Browse all prompts →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {examplePrompts.map((ep) => (
              <Link
                key={ep.slug}
                href={`/prompts/${ep.slug}`}
                className="rounded-xl border border-line bg-subtle/40 p-3.5 hover:border-accent transition flex flex-col justify-between gap-2"
              >
                <p className="text-xs font-medium text-ink line-clamp-2">{ep.title}</p>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-line/50">
                  <span className="font-semibold text-accent">
                    {ep.isFree ? "Free" : `${ep.credits} ${ep.credits === 1 ? "Credit" : "Credits"}`}
                  </span>
                  <span className="text-[11px] text-mute">
                    {ep.isFree ? "₦0" : naira(ep.priceKobo)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Custom Credit Calculator & Volume Discounts */}
      <section id="credit-calculator" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start scroll-mt-24">
        <div className="lg:col-span-7">
          <CreditPurchaseWidget returnPath="/pricing" />
        </div>
        <div className="lg:col-span-5 rounded-2xl border border-line bg-card p-6 shadow-xs space-y-4">
          <h3 className="font-serif text-xl font-semibold text-ink">Volume Discount Tiers</h3>
          <p className="text-xs text-mute">
            Discounts apply automatically to your entire selected quantity. Purchased credits never expire.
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
              <th className="py-3">Explorer (Free)</th>
              <th className="py-3">Credits ({naira(basePriceKobo)}/credit)</th>
              <th className="py-3 text-accent">Pro ({naira(proPriceKobo)}/month)</th>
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
        <h2 className="font-serif text-2xl font-semibold text-ink">Membership &amp; Credit FAQs</h2>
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
