"use client";

import { useMemo, useState } from "react";
import PromptCard from "./PromptCard";
import CreditsInfoTooltip from "./CreditsInfoTooltip";
import type { Prompt } from "@/lib/data";

interface CatalogueProps {
  prompts: Prompt[];
}

export default function Catalogue({ prompts }: CatalogueProps) {
  const [q, setQ] = useState("");
  const [selectedModel, setSelectedModel] = useState("All");
  const [selectedCat, setSelectedCat] = useState("All");
  const [selectedAccess, setSelectedAccess] = useState<"All" | "Free" | "Premium">("All");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [selectedAspectRatio, setSelectedAspectRatio] = useState("All");
  const [selectedDuration, setSelectedDuration] = useState("All");
  const [discoveryMode, setDiscoveryMode] = useState<"recent" | "popular">("recent");
  const [visibleCount, setVisibleCount] = useState(24);

  // Extract distinct AI models dynamically from available prompts
  const models = useMemo(() => {
    const list = prompts
      .map((p) => p.model_name || "Seedance 2.5")
      .filter(Boolean);
    return ["All", ...Array.from(new Set(list))];
  }, [prompts]);

  // Extract distinct categories dynamically from available prompts
  const categories = useMemo(() => {
    const unique = Array.from(new Set(prompts.map((p) => p.category))).filter(Boolean);
    return ["All", ...unique];
  }, [prompts]);

  // Extract optional metadata only if populated in dataset (never fabricate)
  const genres = useMemo(() => {
    const unique = Array.from(new Set(prompts.map((p) => p.genre).filter((g): g is string => Boolean(g && g.trim()))));
    return unique.length > 0 ? ["All", ...unique] : [];
  }, [prompts]);

  const aspectRatios = useMemo(() => {
    const unique = Array.from(new Set(prompts.map((p) => p.aspect_ratio).filter((a): a is string => Boolean(a && a.trim()))));
    return unique.length > 0 ? ["All", ...unique] : [];
  }, [prompts]);

  const hasDurations = useMemo(() => prompts.some((p) => typeof p.duration_seconds === "number" && p.duration_seconds > 0), [prompts]);

  const filtered = useMemo(() => {
    // 1. Filter by model, category, access, and search query
    let list = prompts.filter((p) => {
      const pModel = p.model_name || "Seedance 2.5";
      const matchModel = selectedModel === "All" || pModel.toLowerCase() === selectedModel.toLowerCase();
      const matchCat = selectedCat === "All" || p.category.toLowerCase() === selectedCat.toLowerCase();
      const matchAccess =
        selectedAccess === "All" || (selectedAccess === "Free" ? p.is_free : !p.is_free);
      const matchGenre =
        selectedGenre === "All" || (p.genre || "").toLowerCase() === selectedGenre.toLowerCase();
      const matchAspect =
        selectedAspectRatio === "All" || (p.aspect_ratio || "").toLowerCase() === selectedAspectRatio.toLowerCase();
      const matchDuration =
        selectedDuration === "All" ||
        (selectedDuration === "Short (≤10s)" && (p.duration_seconds || 0) > 0 && (p.duration_seconds || 0) <= 10) ||
        (selectedDuration === "Medium (11–25s)" && (p.duration_seconds || 0) > 10 && (p.duration_seconds || 0) <= 25) ||
        (selectedDuration === "Long (>25s)" && (p.duration_seconds || 0) > 25);

      const searchHaystack = (
        p.title +
        " " +
        p.description +
        " " +
        p.category +
        " " +
        pModel +
        " " +
        (p.tags || []).join(" ")
      ).toLowerCase();

      const matchQuery = !q.trim() || searchHaystack.includes(q.trim().toLowerCase());
      return matchModel && matchCat && matchAccess && matchGenre && matchAspect && matchDuration && matchQuery;
    });

    // 2. Apply discovery mode: Recently Added vs Popular
    if (discoveryMode === "recent") {
      // Sort newest published prompts first using actual publication date
      list.sort((a, b) => {
        const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return timeB - timeA;
      });
    } else if (discoveryMode === "popular") {
      // Rank all filtered published prompts (free & premium) dynamically by real downloads_count descending,
      // using publication date (created_at) descending as secondary tie-breaker.
      list.sort((a, b) => {
        const dlA = Number(a.downloads_count) || 0;
        const dlB = Number(b.downloads_count) || 0;
        if (dlB !== dlA) {
          return dlB - dlA;
        }
        const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return timeB - timeA;
      });
    }

    return list;
  }, [prompts, q, selectedModel, selectedCat, selectedAccess, selectedGenre, selectedAspectRatio, selectedDuration, discoveryMode]);

  const chipClass = (active: boolean) =>
    `rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer shrink-0 min-h-[32px] inline-flex items-center gap-1 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
      active
        ? "bg-accent text-white font-semibold shadow-xs shadow-accent/25"
        : "border border-line bg-card/80 text-mute hover:border-accent/40 hover:text-ink hover:bg-subtle/60"
    }`;

  const resetAllFilters = () => {
    setQ("");
    setSelectedModel("All");
    setSelectedCat("All");
    setSelectedAccess("All");
    setSelectedGenre("All");
    setSelectedAspectRatio("All");
    setSelectedDuration("All");
    setDiscoveryMode("recent");
    setVisibleCount(24);
  };

  const hasActiveFilters =
    q.trim() !== "" ||
    selectedModel !== "All" ||
    selectedCat !== "All" ||
    selectedAccess !== "All" ||
    selectedGenre !== "All" ||
    selectedAspectRatio !== "All" ||
    selectedDuration !== "All" ||
    discoveryMode !== "recent";

  return (
    <section id="browse" className="mx-auto max-w-6xl px-4 sm:px-5 py-10 sm:py-12 scroll-mt-20">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-5 border-b border-line pb-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-accent">
            AI Animation & Storytelling
          </span>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-ink md:text-4xl">
            Explore Animation Prompts
          </h2>
          <p className="mt-1.5 text-xs text-mute">
            Showing <strong className="text-ink">{filtered.length}</strong> of {prompts.length} animated prompt
            {prompts.length === 1 ? "" : "s"}.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-80">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search animation style, character, scene, model..."
            aria-label="Search animation prompts"
            className="w-full rounded-full border border-line bg-card pl-10 pr-10 py-2.5 text-base sm:text-xs text-ink outline-none transition focus:border-accent focus:ring-1 focus:ring-accent"
          />
          <span className="absolute left-3.5 top-3.5 sm:top-3 text-mute pointer-events-none">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </span>
          {q && (
            <button
              onClick={() => setQ("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-xs text-mute hover:text-ink hover:bg-subtle cursor-pointer focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Filter Rows */}
      <div className="mt-6 space-y-4">
        {/* Row 1: Filter by AI Model */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-mute shrink-0">
            AI Model:
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
            {models.map((m) => (
              <button
                key={m}
                onClick={() => setSelectedModel(m)}
                className={chipClass(selectedModel === m)}
              >
                {m}
              </button>
            ))}
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-line bg-subtle/60 px-3 py-1.5 text-[11px] font-medium text-mute cursor-default select-none shrink-0"
              title="Prompts for additional generation models are continuously introduced."
            >
              <span className="h-1.5 w-1.5 rounded-full bg-accent/70" />
              More Models Added Regularly
            </span>
          </div>
        </div>

        {/* Row 2: Filter by Category & Pricing */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-line/40">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
            <span className="text-xs font-semibold uppercase tracking-wider text-mute shrink-0">
              Category:
            </span>
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCat(c)}
                className={chipClass(selectedCat === c)}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Pricing Access Filter */}
          <div className="flex items-center gap-1 rounded-full border border-line bg-card p-1 shrink-0 self-start sm:self-auto">
            {(["All", "Free", "Premium"] as const).map((a) => (
              <button
                key={a}
                onClick={() => setSelectedAccess(a)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer min-h-[30px] inline-flex items-center focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                  selectedAccess === a
                    ? "bg-ink text-paper font-semibold"
                    : "text-mute hover:text-ink"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* PROMPT DISCOVERY CONTROLS & SUBTLE WEEKLY NOTICE */}
      <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-line/60 pt-6">
        {/* Exactly TWO Discovery Options: Recently Added | Popular */}
        <div className="inline-flex items-center gap-1 rounded-full border border-line bg-card p-1 shadow-2xs w-fit">
          <button
            type="button"
            onClick={() => setDiscoveryMode("recent")}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition cursor-pointer min-h-[36px] focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
              discoveryMode === "recent"
                ? "bg-accent text-paper font-semibold shadow-xs"
                : "text-mute hover:text-ink hover:bg-subtle/60"
            }`}
            aria-pressed={discoveryMode === "recent"}
          >
            {/* Clock Icon */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>Recently Added</span>
          </button>

          <button
            type="button"
            onClick={() => setDiscoveryMode("popular")}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition cursor-pointer min-h-[36px] focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
              discoveryMode === "popular"
                ? "bg-accent text-paper font-semibold shadow-xs"
                : "text-mute hover:text-ink hover:bg-subtle/60"
            }`}
            aria-pressed={discoveryMode === "popular"}
          >
            {/* Flame Icon */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
              aria-hidden="true"
            >
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 3z" />
            </svg>
            <span>Popular</span>
          </button>
        </div>

        {/* Optional Metadata Filters (Rendered only when real metadata exists) */}
        {(genres.length > 0 || aspectRatios.length > 0 || hasDurations) && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-line/40">
            {genres.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-mute">Genre:</span>
                {genres.map((g) => (
                  <button key={g} onClick={() => setSelectedGenre(g)} className={chipClass(selectedGenre === g)}>
                    {g}
                  </button>
                ))}
              </div>
            )}
            {aspectRatios.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-mute">Aspect:</span>
                {aspectRatios.map((ar) => (
                  <button key={ar} onClick={() => setSelectedAspectRatio(ar)} className={chipClass(selectedAspectRatio === ar)}>
                    {ar}
                  </button>
                ))}
              </div>
            )}
            {hasDurations && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-mute">Duration:</span>
                {["All", "Short (≤10s)", "Medium (11–25s)", "Long (>25s)"].map((d) => (
                  <button key={d} onClick={() => setSelectedDuration(d)} className={chipClass(selectedDuration === d)}>
                    {d}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Unobtrusive Credits Info & Weekly Notice */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs text-mute">
          <CreditsInfoTooltip />
          <span className="hidden sm:inline text-line">•</span>
          <span className="font-medium">✨ Fresh creative prompts added weekly.</span>
        </div>
      </div>

      {/* Prompts Grid */}
      {filtered.length > 0 ? (
        <>
          <div className="mt-8 grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.slice(0, visibleCount).map((p) => (
              <PromptCard key={p.slug} p={p} />
            ))}
          </div>
          {filtered.length > visibleCount && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 24)}
                className="rounded-full border border-line bg-card px-6 py-2.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition cursor-pointer"
              >
                Load More Animations ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      ) : discoveryMode === "popular" ? (
        /* Clean, honest empty state for Popular option */
        <div className="mt-10 rounded-2xl border border-line bg-card p-10 text-center shadow-2xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent mb-3">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 3z" />
            </svg>
          </div>
          <p className="font-serif text-xl font-semibold text-ink">No prompts match your popular selection yet</p>
          <p className="mt-2 text-xs text-mute max-w-md mx-auto leading-relaxed">
            Popularity rankings are determined dynamically from verified customer purchases and downloads. Explore our newest releases under Recently Added or try a different filter.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => setDiscoveryMode("recent")}
              className="rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-paper hover:bg-accent-hover transition shadow-xs cursor-pointer"
            >
              View Recently Added Prompts
            </button>
            {hasActiveFilters && (
              <button
                onClick={resetAllFilters}
                className="rounded-full border border-line bg-card px-4 py-2.5 text-xs font-medium text-mute hover:text-ink transition cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Empty state for search/filter */
        <div className="mt-10 rounded-2xl border border-line bg-card p-10 text-center shadow-2xs">
          <p className="font-serif text-xl font-semibold text-ink">No prompts match your selection</p>
          <p className="mt-2 text-xs text-mute max-w-sm mx-auto leading-relaxed">
            Try choosing a different AI model, clearing your search query, or resetting filters.
          </p>
          {hasActiveFilters && (
            <button
              onClick={resetAllFilters}
              className="mt-5 rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-paper hover:bg-accent-hover transition shadow-xs cursor-pointer"
            >
              Reset All Filters
            </button>
          )}
        </div>
      )}
    </section>
  );
}
