"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { AIToolCategory, AIToolRecord } from "@/lib/marketplace";

interface AIToolsClientProps {
  tools: AIToolRecord[];
}

const TOOL_CATEGORIES: ("All" | AIToolCategory)[] = [
  "All",
  "AI Video Generators",
  "AI Image Generators",
  "AI Video Upscalers",
  "AI Voice Generators",
  "AI Sound and Music Tools",
  "AI Video Editors",
];

function PricingBadge({ tier }: { tier: AIToolRecord["pricing_tier"] }) {
  const styles =
    tier === "free"
      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
      : tier === "freemium"
      ? "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30"
      : "bg-subtle text-mute border-line";
  const label = tier === "free" ? "Free" : tier === "freemium" ? "Freemium" : "Paid";
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${styles}`}>
      {label}
    </span>
  );
}

export default function AIToolsClient({ tools }: AIToolsClientProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"All" | AIToolCategory>("All");
  const [selectedPricing, setSelectedPricing] = useState<"all" | "free" | "freemium" | "paid">("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tools.filter((t) => {
      if (selectedCategory !== "All" && t.category !== selectedCategory) return false;
      if (selectedPricing !== "all" && t.pricing_tier !== selectedPricing) return false;
      if (q) {
        const modelsStr = (t.supported_models || []).map((m) => m.name).join(" ");
        const hay = `${t.name} ${t.short_description} ${t.category} ${modelsStr} ${(t.capabilities || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tools, search, selectedCategory, selectedPricing]);

  const trackClick = (toolId: string) => {
    try {
      fetch("/api/ai-tools/click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toolId }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Non-blocking telemetry
    }
  };

  return (
    <div className="mt-8 space-y-6">
      {/* Category & Pricing Filters */}
      <div className="space-y-4 border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {TOOL_CATEGORIES.map((cat) => (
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
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-full border border-line bg-card p-1 self-start">
            {(["all", "free", "freemium", "paid"] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setSelectedPricing(tier)}
                className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition cursor-pointer ${
                  selectedPricing === tier ? "bg-ink text-paper font-semibold" : "text-mute hover:text-ink"
                }`}
              >
                {tier === "all" ? "All Pricing" : tier}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tools, models (e.g. HappyWan, Seedance, Veo)..."
              className="w-full sm:w-72 rounded-full border border-line bg-card px-4 py-2 text-xs text-ink outline-none focus:border-accent"
            />
            <Link
              href="/where-to-use"
              className="hidden md:inline-flex text-xs font-semibold text-accent hover:underline shrink-0"
            >
              Where to Use Guide →
            </Link>
          </div>
        </div>
      </div>

      {/* Tools Grid */}
      {filtered.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => (
            <article
              key={tool.id}
              className="flex flex-col justify-between rounded-2xl border border-line bg-card p-6 transition hover:border-accent/50 shadow-2xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-white p-1.5">
                      {tool.logo_url ? (
                        <img
                          src={tool.logo_url}
                          alt={`${tool.name} logo`}
                          className="h-full w-full object-contain"
                          loading="lazy"
                        />
                      ) : (
                        <span className="font-mono text-xs font-bold text-emerald-700">
                          {tool.fallback_initials || tool.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div>
                      <h2 className="font-serif text-lg font-semibold text-ink">{tool.name}</h2>
                      <p className="text-[11px] text-mute">{tool.category}</p>
                    </div>
                  </div>
                  <PricingBadge tier={tool.pricing_tier} />
                </div>

                <p className="mt-3 text-xs text-mute leading-relaxed">{tool.short_description}</p>

                {/* Supported Models */}
                {tool.supported_models?.length > 0 && (
                  <div className="mt-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-mute">Supported Models</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {tool.supported_models.slice(0, 5).map((m, idx) => (
                        <span
                          key={idx}
                          className="rounded-full border border-line bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink"
                        >
                          {m.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Capabilities & Max Duration */}
                {(tool.capabilities?.length > 0 || tool.max_duration_seconds) && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {tool.max_duration_seconds && (
                      <span className="rounded-full bg-accent/10 border border-accent/25 px-2.5 py-0.5 text-[10px] font-semibold text-accent">
                        Up to {tool.max_duration_seconds}s
                      </span>
                    )}
                    {tool.capabilities?.slice(0, 3).map((cap, idx) => (
                      <span key={idx} className="rounded-full bg-subtle px-2 py-0.5 text-[10px] text-mute">
                        {cap}
                      </span>
                    ))}
                  </div>
                )}

                {/* Limitations */}
                {tool.limitations && (
                  <p className="mt-3 text-[11px] text-mute/90 border-l-2 border-line pl-2.5 leading-relaxed">
                    {tool.limitations}
                  </p>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-line/60 flex items-center justify-between gap-2">
                <span className="text-[10px] text-mute">
                  Verified: {tool.last_verified_at}
                </span>
                <a
                  href={tool.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackClick(tool.id)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-accent hover:bg-accent-hover px-4 py-2 text-xs font-semibold text-white transition"
                >
                  <span>Visit Platform</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-line bg-card/70 p-10 text-center">
          <p className="font-serif text-xl font-semibold text-ink">No AI tools match your filter</p>
          <p className="mt-1.5 text-xs text-mute">
            Try clearing your search or selecting another category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSelectedCategory("All");
              setSelectedPricing("all");
            }}
            className="mt-4 rounded-full bg-accent px-5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
