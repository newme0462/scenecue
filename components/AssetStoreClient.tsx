"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { CreativeAsset } from "@/lib/marketplace";

interface AssetStoreClientProps {
  assets: CreativeAsset[];
  ownedAssetIds: string[];
}

const CATEGORY_LABELS: Record<string, string> = {
  all: "All Assets",
  characters: "Characters",
  backgrounds: "Backgrounds & Environments",
  props: "Props",
  expressions: "Expression Packs",
  storyboards: "Storyboard Packs",
  objects: "Objects",
};

export default function AssetStoreClient({ assets, ownedAssetIds }: AssetStoreClientProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedType, setSelectedType] = useState<"all" | "individual" | "pack">("all");
  const [selectedStyle, setSelectedStyle] = useState("All");

  const ownedSet = useMemo(() => new Set(ownedAssetIds), [ownedAssetIds]);

  const categories = useMemo(() => {
    const present = new Set(assets.map((a) => a.category));
    const list = ["all", "characters", "backgrounds"];
    for (const extra of ["props", "expressions", "storyboards", "objects"]) {
      if (present.has(extra as any)) list.push(extra);
    }
    return list;
  }, [assets]);

  const styles = useMemo(() => {
    const unique = Array.from(new Set(assets.map((a) => a.animation_style).filter(Boolean)));
    return ["All", ...unique];
  }, [assets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (selectedCategory !== "all" && a.category !== selectedCategory) return false;
      if (selectedType !== "all" && a.asset_type !== selectedType) return false;
      if (selectedStyle !== "All" && a.animation_style !== selectedStyle) return false;
      if (q) {
        const hay = `${a.title} ${a.description} ${a.category} ${a.animation_style}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [assets, search, selectedCategory, selectedType, selectedStyle]);

  return (
    <div className="mt-8 space-y-6">
      {/* Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                selectedCategory === cat
                  ? "bg-accent text-white font-semibold"
                  : "border border-line bg-card text-mute hover:text-ink hover:border-accent/40"
              }`}
            >
              {CATEGORY_LABELS[cat] || cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-line bg-card p-1">
            {(["all", "individual", "pack"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedType(t)}
                className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition cursor-pointer ${
                  selectedType === t ? "bg-ink text-paper font-semibold" : "text-mute hover:text-ink"
                }`}
              >
                {t === "all" ? "All Types" : t === "pack" ? "Packs" : "Individual"}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search characters, backgrounds..."
            className="w-full sm:w-56 rounded-full border border-line bg-card px-4 py-1.5 text-xs text-ink outline-none focus:border-accent"
          />
        </div>
      </div>

      {styles.length > 2 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-mute mr-1">Style:</span>
          {styles.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSelectedStyle(s)}
              className={`rounded-full px-3 py-1 text-xs transition cursor-pointer ${
                selectedStyle === s
                  ? "bg-accent/15 text-accent font-semibold border border-accent/30"
                  : "border border-line bg-card text-mute hover:text-ink"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Grid or Honest Empty State */}
      {filtered.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((asset) => {
            const isOwned = ownedSet.has(asset.id);
            return (
              <Link
                key={asset.id}
                href={`/assets/${asset.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-line bg-card overflow-hidden transition hover:border-accent/60 hover:-translate-y-0.5 shadow-2xs"
              >
                <div>
                  <div className="relative aspect-[16/10] bg-subtle overflow-hidden">
                    {asset.cover_image_url ? (
                      <img
                        src={asset.cover_image_url}
                        alt={asset.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-mute">
                        Preview Image
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="rounded-full bg-canvas/85 backdrop-blur-md border border-line px-2.5 py-0.5 text-[10px] font-semibold text-ink">
                        {CATEGORY_LABELS[asset.category] || asset.category}
                      </span>
                      <span className="rounded-full bg-canvas/85 backdrop-blur-md border border-line px-2.5 py-0.5 text-[10px] font-medium text-mute">
                        {asset.asset_type === "pack" ? `Pack • ${asset.asset_count} files` : "Individual"}
                      </span>
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-mute">
                      <span>{asset.animation_style}</span>
                      {asset.resolution && <span>{asset.resolution}</span>}
                    </div>
                    <h3 className="mt-1.5 font-serif text-lg font-semibold text-ink group-hover:text-accent transition">
                      {asset.title}
                    </h3>
                    <p className="mt-1 text-xs text-mute line-clamp-2">{asset.description}</p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-line/60 flex items-center justify-between">
                  {isOwned ? (
                    <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Owned ✓
                    </span>
                  ) : asset.is_free || asset.credit_cost === 0 ? (
                    <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Free
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-ink">
                      <span className="text-accent">{asset.credit_cost}</span>{" "}
                      {asset.credit_cost === 1 ? "Credit" : "Credits"}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-accent">Preview →</span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-line bg-card/70 p-10 text-center">
          <p className="font-serif text-xl font-semibold text-ink">
            {assets.length === 0 ? "Asset Store Curating Launch Collection" : "No assets match your filters"}
          </p>
          <p className="mt-2 text-xs text-mute max-w-md mx-auto leading-relaxed">
            {assets.length === 0
              ? "Our studio is preparing verified character reference sheets and cinematic backgrounds for AI animation creators. Check back soon or explore our animation prompts."
              : "Try clearing your search or switching category filters."}
          </p>
          {assets.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedCategory("all");
                setSelectedType("all");
                setSelectedStyle("All");
              }}
              className="mt-4 rounded-full bg-accent px-5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
