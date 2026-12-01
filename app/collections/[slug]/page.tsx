import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getCollectionBySlug, naira } from "@/lib/data";
import PromptCard from "@/components/PromptCard";
import CollectionCheckout from "@/components/CollectionCheckout";

export const dynamic = "force-dynamic";

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);

  if (!collection) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-5 py-8 sm:py-12 space-y-10">
      <div className="text-xs text-mute">
        <Link href="/collections" className="hover:text-accent transition">
          ← All Collections
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          {collection.cover_image_url && (
            <div className="overflow-hidden rounded-2xl border border-line aspect-video bg-black">
              <img
                src={collection.cover_image_url}
                alt={collection.name}
                className="h-full w-full object-cover"
              />
            </div>
          )}
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
            {collection.name}
          </h1>
          <p className="text-sm text-mute leading-relaxed">{collection.description}</p>
          <div className="flex flex-wrap gap-3 text-xs text-mute">
            <span>{collection.prompts.length} prompts</span>
            {collection.combinedValueKobo > 0 && (
              <span>• Combined value: {naira(collection.combinedValueKobo)}</span>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <Suspense fallback={<div className="h-48 rounded-2xl border border-line bg-card animate-pulse" />}>
            <CollectionCheckout collection={collection} />
          </Suspense>
        </div>
      </div>

      <section className="border-t border-line pt-8 space-y-5">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          Prompts in This Collection
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {collection.prompts.map((p) => (
            <PromptCard key={p.id || p.slug} p={p} />
          ))}
        </div>
      </section>
    </main>
  );
}
