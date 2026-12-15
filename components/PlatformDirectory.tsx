"use client";

import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  AI_PLATFORMS,
  POPULAR_DIRECTORY_MODELS,
  MODEL_ALIAS_MAP,
  type AIPlatform,
  type ModelStatus,
  type AccessTier,
  type GenerationType,
} from "@/lib/platforms-data";
import type { AIToolRecord } from "@/lib/marketplace";

function PlatformLogo({
  src,
  alt,
  fallbackInitials,
}: {
  src: string;
  alt: string;
  fallbackInitials: string;
}) {
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className={`relative flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line/80 p-1.5 shadow-2xs transition-colors ${
        hasError ? "bg-subtle text-ink" : "bg-white"
      }`}
    >
      {!hasError && src ? (
        <img
          src={src}
          alt={alt}
          width={48}
          height={48}
          loading="lazy"
          onError={() => setHasError(true)}
          className="h-full w-full object-contain"
        />
      ) : (
        <span
          className="font-mono text-xs font-bold uppercase tracking-wider text-accent"
          aria-label={alt}
        >
          {fallbackInitials}
        </span>
      )}
    </div>
  );
}

export default function PlatformDirectory({ dynamicTools }: { dynamicTools?: AIToolRecord[] }) {
  const searchParams = useSearchParams();
  const initialModelParam = searchParams.get("model");

  const platformsList: AIPlatform[] = useMemo(() => {
    if (!dynamicTools || dynamicTools.length === 0) return AI_PLATFORMS;
    return dynamicTools.map((t) => ({
      id: t.slug,
      name: t.name,
      url: t.website_url,
      category: (t.where_to_use_category as AIPlatform["category"]) || "Multi-Model Aggregator",
      shortDescription: t.short_description,
      whatYouCanDo: t.what_you_can_do || undefined,
      logoSrc: t.logo_url || "",
      logoAlt: `${t.name} logo`,
      fallbackInitials: t.fallback_initials || t.name.slice(0, 2).toUpperCase(),
      accessTiers: t.pricing_tier === "free" ? ["free"] : t.pricing_tier === "paid" ? ["paid"] : ["free", "paid"],
      freeTierDetails: t.free_tier_details || "",
      paidTierDetails: t.paid_tier_details || undefined,
      generationTypes: (t.capabilities as GenerationType[])?.length
        ? (t.capabilities.filter((c) => ["Text-to-Video", "Image-to-Video", "Reference-to-Video"].includes(c)) as GenerationType[])
        : ["Text-to-Video"],
      models: (t.supported_models || []).map((m) => ({
        name: m.name,
        status: (m.status as ModelStatus) || "Confirmed on platform",
        notes: m.notes,
        aliases: m.aliases,
      })),
      modelAvailabilityNotes: t.limitations || "",
      verificationDate: t.last_verified_at,
      officialDocumentationUrl: t.website_url,
    }));
  }, [dynamicTools]);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedModel, setSelectedModel] = useState("All Models");
  const [selectedAccessTier, setSelectedAccessTier] = useState<"all" | AccessTier>("all");
  const [selectedGenType, setSelectedGenType] = useState<"all" | GenerationType>("all");

  // Sync initial query parameter if user clicked from a specific prompt page
  useEffect(() => {
    if (initialModelParam) {
      const match = POPULAR_DIRECTORY_MODELS.find(
        (m) => m.toLowerCase() === initialModelParam.toLowerCase()
      );
      if (match) {
        setSelectedModel(match);
      } else {
        setSearchQuery(initialModelParam);
      }
    }
  }, [initialModelParam]);

  // Main filtered dataset calculation
  const filteredPlatforms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return platformsList.filter((platform) => {
      // 1. Filter by Model Chip Selection
      if (selectedModel !== "All Models") {
        const targetModelLower = selectedModel.toLowerCase();
        const hasModel = platform.models.some((m) => {
          if (m.name.toLowerCase().includes(targetModelLower)) return true;
          if (m.aliases?.some((a) => a.toLowerCase().includes(targetModelLower))) return true;
          return false;
        });
        if (!hasModel) return false;
      }

      // 2. Filter by Access Tier (free, trial, paid)
      if (selectedAccessTier !== "all") {
        if (!platform.accessTiers.includes(selectedAccessTier)) {
          return false;
        }
      }

      // 3. Filter by Generation Type (Text-to-Video, Image-to-Video, etc.)
      if (selectedGenType !== "all") {
        if (!platform.generationTypes.includes(selectedGenType)) {
          return false;
        }
      }

      // 4. Filter by Search Query (Platform Name, Model Names, Aliases, Notes)
      if (q) {
        const nameMatch = platform.name.toLowerCase().includes(q);
        const descMatch = platform.shortDescription.toLowerCase().includes(q);
        const notesMatch = platform.modelAvailabilityNotes.toLowerCase().includes(q);

        const modelMatch = platform.models.some((m) => {
          if (m.name.toLowerCase().includes(q)) return true;
          if (m.notes?.toLowerCase().includes(q)) return true;
          if (m.aliases?.some((a) => a.toLowerCase().includes(q))) return true;
          return false;
        });

        // Search alias expansion matching
        let aliasMatch = false;
        for (const [key, aliases] of Object.entries(MODEL_ALIAS_MAP)) {
          if (q.includes(key) || key.includes(q)) {
            const matchedAliases = aliases;
            if (
              platform.models.some((m) =>
                matchedAliases.some(
                  (alias) =>
                    m.name.toLowerCase().includes(alias) ||
                    m.aliases?.some((a) => a.toLowerCase().includes(alias))
                )
              )
            ) {
              aliasMatch = true;
              break;
            }
          }
        }

        if (!nameMatch && !descMatch && !notesMatch && !modelMatch && !aliasMatch) {
          return false;
        }
      }

      return true;
    });
  }, [platformsList, searchQuery, selectedModel, selectedAccessTier, selectedGenType]);

  const resetAllFilters = () => {
    setSearchQuery("");
    setSelectedModel("All Models");
    setSelectedAccessTier("all");
    setSelectedGenType("all");
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedModel !== "All Models" ||
    selectedAccessTier !== "all" ||
    selectedGenType !== "all";

  // Helper: Visual styling for model association status
  const getStatusBadge = (status: ModelStatus) => {
    switch (status) {
      case "Confirmed on platform":
        return {
          label: "Confirmed ✓",
          className:
            "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
        };
      case "Advertised by platform":
        return {
          label: "Advertised",
          className:
            "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/60",
        };
      case "Available only in comparisons":
        return {
          label: "Battle Mode Only",
          className:
            "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60",
        };
      case "Requires paid plan":
        return {
          label: "Paid Plan Only",
          className:
            "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/60",
        };
      case "Unverified":
      default:
        return {
          label: "Unverified",
          className: "bg-subtle text-mute border-line",
        };
    }
  };

  return (
    <div className="space-y-8">
      {/* Search & Filter Toolbar */}
      <div className="rounded-2xl border border-line bg-card p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Main Search Input */}
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute pointer-events-none">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by platform, model (e.g. Seedance, Veo, Wan), or engine..."
              aria-label="Search video platforms and models"
              className="w-full rounded-xl border border-line bg-subtle pl-10 pr-9 py-2.5 text-base sm:text-xs text-ink outline-none transition focus:border-accent focus:ring-1 focus:ring-accent"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-xs text-mute hover:text-ink hover:bg-card transition"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {/* Access Tier & Gen Type Filters */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {/* Access Tier Filter */}
            <select
              value={selectedAccessTier}
              onChange={(e) => setSelectedAccessTier(e.target.value as any)}
              className="rounded-xl border border-line bg-subtle px-3 py-2 text-xs text-ink outline-none transition focus:border-accent"
              aria-label="Filter by access tier"
            >
              <option value="all">All Access Tiers</option>
              <option value="free">Free Access / Daily Credits</option>
              <option value="trial">Free Trial Available</option>
              <option value="paid">Paid Subscription</option>
            </select>

            {/* Generation Type Filter */}
            <select
              value={selectedGenType}
              onChange={(e) => setSelectedGenType(e.target.value as any)}
              className="rounded-xl border border-line bg-subtle px-3 py-2 text-xs text-ink outline-none transition focus:border-accent"
              aria-label="Filter by generation capability"
            >
              <option value="all">All Generation Types</option>
              <option value="Text-to-Video">Text-to-Video</option>
              <option value="Image-to-Video">Image-to-Video</option>
              <option value="Reference-to-Video">Reference-to-Video</option>
            </select>

            {/* Reset Button */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="rounded-xl border border-line bg-subtle px-3 py-2 text-xs font-medium text-mute hover:text-ink hover:border-accent transition shrink-0"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Quick Model Chips Filter */}
        <div>
          <div className="flex items-center justify-between text-xs text-mute mb-2">
            <span className="font-medium text-ink">Filter by Target Video Model:</span>
            <span>
              Showing <strong className="text-ink">{filteredPlatforms.length}</strong> of{" "}
              {AI_PLATFORMS.length} platforms
            </span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
            {POPULAR_DIRECTORY_MODELS.map((model) => {
              const active = selectedModel === model;
              return (
                <button
                  key={model}
                  type="button"
                  onClick={() => setSelectedModel(model)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition shrink-0 min-h-[30px] border ${
                    active
                      ? "border-accent bg-accent text-paper font-semibold shadow-2xs"
                      : "border-line bg-subtle text-mute hover:border-accent/50 hover:text-ink"
                  }`}
                >
                  {model}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Directory Grid */}
      {filteredPlatforms.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-12 text-center shadow-xs">
          <div className="text-3xl mb-3">🔍</div>
          <h3 className="font-serif text-lg font-semibold text-ink">No matching platforms found</h3>
          <p className="mt-1 text-xs text-mute max-w-md mx-auto">
            {searchQuery
              ? `No platform records matched "${searchQuery}". Try broadening your search or selecting a different model filter.`
              : "No platforms match the selected filters. Try resetting the filters to view the full directory."}
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-4 inline-flex items-center rounded-full bg-accent px-5 py-2 text-xs font-semibold text-paper shadow-2xs hover:bg-accent-hover transition"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filteredPlatforms.map((platform) => {
            const isDiscovery = platform.isDiscoveryDirectory;

            return (
              <div
                key={platform.id}
                className={`card-cinematic flex flex-col justify-between rounded-2xl border bg-card/95 backdrop-blur-xs p-5 sm:p-6 shadow-xs transition-all duration-300 ${
                  isDiscovery
                    ? "border-sky-500/40 bg-gradient-to-b from-sky-500/5 via-card to-card hover:border-sky-500 hover:shadow-xl"
                    : "border-line hover:border-emerald-500/40 hover:shadow-xl"
                }`}
              >
                <div>
                  {/* Platform Card Header */}
                  <div className="flex items-start justify-between gap-3 border-b border-line/60 pb-4">
                    <div className="flex items-center gap-3">
                      <PlatformLogo
                        src={platform.logoSrc}
                        alt={platform.logoAlt}
                        fallbackInitials={platform.fallbackInitials}
                      />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-serif text-lg font-semibold text-ink">
                            {platform.name}
                          </h3>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                              isDiscovery
                                ? "border-sky-500/30 bg-sky-50/80 text-sky-800 dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-sky-300"
                                : "border-line bg-subtle text-mute"
                            }`}
                          >
                            {platform.category}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-mute line-clamp-2">
                          {platform.shortDescription}
                        </p>
                      </div>
                    </div>

                    <a
                      href={platform.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition ${
                        isDiscovery
                          ? "border border-sky-500/40 bg-sky-500 text-white hover:bg-sky-600 hover:shadow-sm"
                          : "border border-line bg-subtle text-ink hover:border-accent hover:bg-accent hover:text-paper"
                      }`}
                      aria-label={`Visit ${platform.name}`}
                    >
                      <span>{platform.customCtaLabel || "Visit Website"}</span>
                      <span className="text-[11px]" aria-hidden="true">
                        ↗
                      </span>
                    </a>
                  </div>

                  {/* What Users Can Do Here */}
                  {platform.whatYouCanDo && (
                    <div className="mt-3.5 rounded-xl border border-line/60 bg-subtle/40 p-3 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-ink mb-1">
                        <span className="text-accent text-[11px]">✦</span>
                        <span className="text-[11px] uppercase tracking-wider">What you can do here</span>
                      </div>
                      <p className="text-mute leading-relaxed text-[11.5px]">
                        {platform.whatYouCanDo}
                      </p>
                    </div>
                  )}

                  {/* Free & Paid Tier Breakdown */}
                  <div className="mt-3.5 space-y-2 rounded-xl border border-line/70 bg-subtle/50 p-3.5 text-xs">
                    <div>
                      <div className="flex items-center gap-1.5 font-medium text-ink">
                        <span>🎁 Free Access / Credits:</span>
                      </div>
                      <p className="mt-0.5 text-mute leading-relaxed pl-5 text-[11.5px]">
                        {platform.freeTierDetails}
                      </p>
                    </div>

                    {platform.paidTierDetails && (
                      <div className="pt-2 border-t border-line/40">
                        <div className="flex items-center gap-1.5 font-medium text-ink">
                          <span>💳 Paid Tier Access:</span>
                        </div>
                        <p className="mt-0.5 text-mute leading-relaxed pl-5 text-[11.5px]">
                          {platform.paidTierDetails}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Supported Video Models & Statuses */}
                  <div className="mt-4">
                    <span className="text-xs font-semibold text-ink uppercase tracking-wider block mb-2">
                      {isDiscovery ? "Search Index Scope:" : "Supported / Advertised Video Models:"}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {platform.models.map((model) => {
                        const statusBadge = getStatusBadge(model.status);
                        return (
                          <div
                            key={model.name}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle/80 px-2.5 py-1 text-xs"
                            title={model.notes || model.status}
                          >
                            <span className="font-medium text-ink">{model.name}</span>
                            <span
                              className={`rounded px-1.5 py-0.2 text-[9px] font-semibold border ${statusBadge.className}`}
                            >
                              {statusBadge.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Special Notices (Third Party, Unverified, Battle mode) */}
                  {platform.isThirdPartyService && (
                    <div className="mt-4 rounded-xl border border-amber-300/80 bg-amber-50/70 dark:border-amber-800/60 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200">
                      <strong>Independent Service Notice:</strong> SeedanceHub is an independent
                      third-party service and is not affiliated with the core foundation model developers.
                    </div>
                  )}

                  {platform.unverifiedModelNotice && (
                    <div className="mt-4 rounded-xl border border-line bg-subtle p-3 text-xs text-mute">
                      <strong>Model Verification Policy:</strong> Video generation is confirmed on
                      dola.com, but exact underlying model names are not officially disclosed. Unverified
                      third-party lists from unofficial websites are omitted.
                    </div>
                  )}

                  {platform.id === "arena-ai" && (
                    <div className="mt-4 rounded-xl border border-amber-300/80 bg-amber-50/70 dark:border-amber-800/60 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200">
                      <strong>Battle Mode Note:</strong> Video Arena runs blind side-by-side model
                      comparisons. You cannot select or isolate a specific video model directly.
                    </div>
                  )}

                  {/* Availability Notes */}
                  <div className="mt-3.5 text-[11px] text-mute leading-relaxed border-t border-line/40 pt-3">
                    <strong className="text-ink font-medium">Availability Note: </strong>
                    {platform.modelAvailabilityNotes}
                  </div>
                </div>

                {/* Card Footer: Capabilities & Last Verified */}
                <div className="mt-5 border-t border-line/60 pt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-mute">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-medium text-ink">Capabilities:</span>
                    {platform.generationTypes.map((type) => (
                      <span
                        key={type}
                        className="rounded bg-subtle border border-line px-1.5 py-0.5 text-[10px]"
                      >
                        {type}
                      </span>
                    ))}
                  </div>

                  <span className="text-[10px] text-mute/80">
                    Verified: {platform.verificationDate}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
