import type { Metadata } from "next";
import { getPublishedAssets, getUserOwnedAssetIds } from "@/lib/marketplace";
import { getCurrentCustomer } from "@/lib/auth";
import { getCanonicalUrl } from "@/lib/urls";
import AssetStoreClient from "@/components/AssetStoreClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Asset Store — Characters & Backgrounds for AI Animation",
  description:
    "Discover high-quality characters, character reference sheets, and cinematic backgrounds designed for AI animation creators.",
  alternates: {
    canonical: getCanonicalUrl("/assets"),
  },
};

export default async function AssetStorePage() {
  const [assets, customer] = await Promise.all([
    getPublishedAssets(),
    getCurrentCustomer(),
  ]);

  const ownedAssetIds = customer?.id ? await getUserOwnedAssetIds(customer.id) : [];

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-5 py-10 sm:py-14">
      <section className="rounded-3xl border border-line bg-card/90 p-6 sm:p-10 shadow-sm">
        <span className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-300">
          SceneCue Asset Store
        </span>
        <h1 className="mt-4 font-serif text-3xl sm:text-5xl font-bold tracking-tight text-ink leading-[1.1]">
          Bring Your Animation Ideas to Life.
        </h1>
        <p className="mt-3 text-sm sm:text-base text-mute max-w-2xl leading-relaxed">
          Discover high-quality characters, cinematic backgrounds and creative assets designed for AI animation creators.
        </p>
      </section>

      <AssetStoreClient assets={assets} ownedAssetIds={ownedAssetIds} />
    </main>
  );
}
