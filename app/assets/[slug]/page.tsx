import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAssetBySlug, getUserOwnedAssetIds } from "@/lib/marketplace";
import { getCurrentCustomer } from "@/lib/auth";
import { getCanonicalUrl } from "@/lib/urls";
import AssetUnlockButton from "@/components/AssetUnlockButton";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { asset } = await getAssetBySlug(slug);
  if (!asset) return { title: "Asset Not Found" };
  return {
    title: `${asset.title} — Asset Store`,
    description: asset.description,
    alternates: {
      canonical: getCanonicalUrl(`/assets/${asset.slug}`),
    },
  };
}

export default async function AssetDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ asset, related }, customer] = await Promise.all([
    getAssetBySlug(slug),
    getCurrentCustomer(),
  ]);

  if (!asset) notFound();

  const ownedIds = customer?.id ? await getUserOwnedAssetIds(customer.id) : [];
  const isOwned = ownedIds.includes(asset.id);
  const canViewIdentityPrompt = isOwned || asset.is_free || asset.credit_cost === 0;

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-5 py-8 sm:py-12">
      <nav className="mb-6 flex items-center gap-2 text-xs text-mute">
        <Link href="/" className="hover:text-ink transition">Home</Link>
        <span>/</span>
        <Link href="/assets" className="hover:text-ink transition">Asset Store</Link>
        <span>/</span>
        <span className="font-medium text-ink truncate">{asset.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Previews & Details */}
        <div className="lg:col-span-8 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-line bg-subtle aspect-[16/10]">
            {asset.cover_image_url ? (
              <img src={asset.cover_image_url} alt={asset.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-mute">
                Preview Unavailable
              </div>
            )}
          </div>

          {asset.preview_gallery?.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {asset.preview_gallery.map((imgUrl, idx) => (
                <div key={idx} className="overflow-hidden rounded-xl border border-line bg-subtle aspect-[4/3]">
                  <img src={imgUrl} alt={`${asset.title} preview ${idx + 1}`} className="h-full w-full object-cover" loading="lazy" />
                </div>
              ))}
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-accent/10 border border-accent/25 px-3 py-0.5 text-[11px] font-semibold capitalize text-accent">
                {asset.category}
              </span>
              <span className="rounded-full bg-subtle border border-line px-3 py-0.5 text-[11px] font-medium text-ink">
                {asset.animation_style}
              </span>
              <span className="rounded-full bg-subtle border border-line px-3 py-0.5 text-[11px] font-medium text-mute">
                {asset.asset_type === "pack" ? `Pack (${asset.asset_count} files)` : "Single Asset"}
              </span>
            </div>
            <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-bold text-ink">{asset.title}</h1>
            <p className="mt-3 text-sm sm:text-base text-mute leading-relaxed">{asset.description}</p>
          </div>

          {asset.included_files?.length > 0 && (
            <section className="rounded-2xl border border-line bg-card p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">Included Files</h2>
              <ul className="mt-3 space-y-2 text-xs text-mute">
                {asset.included_files.map((f, idx) => (
                  <li key={idx} className="flex items-center justify-between border-b border-line/50 pb-2 last:border-0 last:pb-0">
                    <span className="font-medium text-ink">{f.name}</span>
                    <span>{[f.format, f.size].filter(Boolean).join(" • ")}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {asset.recommended_use_cases?.length > 0 && (
            <section className="rounded-2xl border border-line bg-card p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">Recommended Use Cases</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {asset.recommended_use_cases.map((u, idx) => (
                  <span key={idx} className="rounded-full border border-line bg-subtle px-3 py-1 text-xs text-ink">
                    {u}
                  </span>
                ))}
              </div>
            </section>
          )}

          {asset.identity_prompt && canViewIdentityPrompt && (
            <section className="rounded-2xl border border-accent/30 bg-accent/5 p-6">
              <h2 className="font-serif text-lg font-semibold text-ink">Character / Scene Identity Prompt</h2>
              <pre className="mt-2 whitespace-pre-wrap font-mono text-xs text-ink/90 leading-relaxed">
                {asset.identity_prompt}
              </pre>
            </section>
          )}
        </div>

        {/* Right: Purchase & Metadata Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-line bg-card p-6 shadow-sm space-y-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-mute">Asset Price</span>
              <div className="mt-1.5 font-serif text-3xl font-bold text-ink">
                {asset.is_free || asset.credit_cost === 0
                  ? "Free"
                  : `${asset.credit_cost} ${asset.credit_cost === 1 ? "Credit" : "Credits"}`}
              </div>
            </div>

            <AssetUnlockButton
              assetId={asset.id}
              assetTitle={asset.title}
              creditCost={asset.credit_cost}
              isFree={asset.is_free}
              isOwnedInitially={isOwned}
            />

            <dl className="space-y-2.5 border-t border-line pt-4 text-xs">
              <div className="flex justify-between">
                <dt className="text-mute">File Formats</dt>
                <dd className="font-medium text-ink">{(asset.file_formats || ["PNG"]).join(", ")}</dd>
              </div>
              {asset.resolution && (
                <div className="flex justify-between">
                  <dt className="text-mute">Resolution</dt>
                  <dd className="font-medium text-ink">{asset.resolution}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-mute">Assets Included</dt>
                <dd className="font-medium text-ink">{asset.asset_count}</dd>
              </div>
            </dl>

            <div className="border-t border-line pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-mute">Licensing Terms</p>
              <p className="mt-1 text-[11px] text-mute leading-relaxed">{asset.licensing_terms}</p>
            </div>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-14 border-t border-line pt-10">
          <h2 className="font-serif text-2xl font-semibold text-ink mb-5">Related Assets</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <Link key={r.id} href={`/assets/${r.slug}`} className="rounded-2xl border border-line bg-card p-5 hover:border-accent/50 transition">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-accent capitalize">{r.category}</span>
                <h3 className="mt-1.5 font-serif text-lg font-semibold text-ink">{r.title}</h3>
                <p className="mt-2 text-xs font-bold text-ink">
                  {r.is_free || r.credit_cost === 0 ? "Free" : `${r.credit_cost} Credits`}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
