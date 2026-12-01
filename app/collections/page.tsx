import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedCollections, naira } from "@/lib/data";
import { getCanonicalUrl } from "@/lib/urls";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Curated Prompt Collections — SceneCue",
  description:
    "Explore curated AI video prompt collections for 3D Animation, Cinematic Storytelling, Product Commercials, and Anime.",
  alternates: { canonical: getCanonicalUrl("/collections") },
};

export default async function CollectionsPage() {
  const collections = await getPublishedCollections();

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-5 py-10 sm:py-16 space-y-10">
      <div className="max-w-2xl space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-accent">
          Curated Bundles
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
          Prompt Collections
        </h1>
        <p className="text-sm text-mute leading-relaxed">
          Multi-scene prompt packs curated by discipline. Unlock with SceneCue credits, direct Paystack checkout, or included with SceneCue Pro.
        </p>
      </div>

      {collections.length === 0 ? (
        <div className="rounded-3xl border border-line bg-card p-12 text-center space-y-3">
          <h2 className="font-serif text-xl font-semibold text-ink">
            Collections Launching Soon
          </h2>
          <p className="text-xs text-mute max-w-md mx-auto">
            New curated prompt bundles are being finalized in our studio. Browse individual prompts in the meantime.
          </p>
          <Link
            href="/#browse"
            className="inline-block rounded-full bg-accent px-6 py-2.5 text-xs font-semibold text-white"
          >
            Explore Individual Prompts
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {collections.map((c) => (
            <Link
              key={c.id}
              href={`/collections/${c.slug}`}
              className="card-cinematic group rounded-2xl border border-line bg-card overflow-hidden flex flex-col justify-between shadow-xs hover:border-accent/50"
            >
              <div>
                <div className="aspect-video w-full bg-subtle overflow-hidden relative">
                  {c.cover_image_url ? (
                    <img
                      src={c.cover_image_url}
                      alt={c.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-mute">
                      {c.prompts.length} Prompts
                    </div>
                  )}
                  <div className="absolute top-3 right-3 flex gap-1.5">
                    {c.pro_included && (
                      <span className="rounded-full bg-emerald-600/90 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        Included in Pro
                      </span>
                    )}
                    {c.pro_exclusive && !c.pro_included && (
                      <span className="rounded-full bg-purple-600/90 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        Pro Exclusive
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                    {c.prompts.length} Prompts Included
                  </span>
                  <h2 className="mt-1 font-serif text-xl font-semibold text-ink group-hover:text-accent transition">
                    {c.name}
                  </h2>
                  <p className="mt-1.5 text-xs text-mute line-clamp-2">{c.description}</p>
                </div>
              </div>
              <div className="border-t border-line/60 px-5 py-3.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-ink">
                    {c.pro_included
                      ? "Free with Pro"
                      : c.cash_price_kobo > 0
                      ? naira(c.cash_price_kobo)
                      : `${c.credit_price} Credits`}
                  </span>
                  {c.combinedValueKobo > 0 && (
                    <span className="ml-2 text-[11px] text-mute line-through">
                      {naira(c.combinedValueKobo)}
                    </span>
                  )}
                </div>
                <span className="font-semibold text-accent">View Bundle →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
