import type { Metadata } from "next";
import { Suspense } from "react";
import PricingClient from "@/components/PricingClient";
import { getPrompts } from "@/lib/data";
import { getPromptCreditCost } from "@/lib/credits";
import { getMembershipPlans, getPricingSettings } from "@/lib/wallet";
import { getCanonicalUrl } from "@/lib/urls";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pricing & Credits — SceneCue AI Animation Prompt Library",
  description:
    "Compare SceneCue Explorer, Pay-As-You-Go SceneCue Credits with volume discounts, and SceneCue Pro monthly membership.",
  alternates: { canonical: getCanonicalUrl("/pricing") },
};

export default async function PricingPage() {
  const [settings, plans, prompts] = await Promise.all([
    getPricingSettings(),
    getMembershipPlans(false),
    getPrompts(),
  ]);

  // Select 1 actual published prompt per distinct price tier for real example prompt credit costs
  const tierMap = new Map<number, { slug: string; title: string; priceKobo: number; credits: number; isFree: boolean }>();
  for (const p of prompts) {
    if (p.status !== "published") continue;
    const credits = getPromptCreditCost(p);
    if (!tierMap.has(credits)) {
      tierMap.set(credits, {
        slug: p.slug,
        title: p.title,
        priceKobo: p.is_free ? 0 : p.price_kobo,
        credits,
        isFree: p.is_free,
      });
    }
  }

  const examplePrompts = Array.from(tierMap.values())
    .sort((a, b) => a.credits - b.credits)
    .slice(0, 5);

  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl px-5 py-24 text-center text-sm text-mute">
          Loading pricing...
        </main>
      }
    >
      <PricingClient
        initialSettings={settings}
        initialPlans={plans}
        examplePrompts={examplePrompts}
      />
    </Suspense>
  );
}
