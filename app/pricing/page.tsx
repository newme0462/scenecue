import type { Metadata } from "next";
import { Suspense } from "react";
import PricingClient from "@/components/PricingClient";
import { getMembershipPlans, getPricingSettings } from "@/lib/wallet";
import { getCanonicalUrl } from "@/lib/urls";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pricing & Credits — SceneCue AI Prompt Library",
  description:
    "Compare SceneCue Explorer, Pay-As-You-Go SceneCue Credits with volume discounts, and SceneCue Pro monthly membership.",
  alternates: { canonical: getCanonicalUrl("/pricing") },
};

export default async function PricingPage() {
  const [settings, plans] = await Promise.all([
    getPricingSettings(),
    getMembershipPlans(false),
  ]);

  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl px-5 py-24 text-center text-sm text-mute">
          Loading pricing...
        </main>
      }
    >
      <PricingClient initialSettings={settings} initialPlans={plans} />
    </Suspense>
  );
}
