"use client";

import Link from "next/link";
import { isPromptNew, type Prompt } from "@/lib/data";
import { getPromptCreditCost } from "@/lib/credits";
import { useCustomer } from "./CustomerContext";

export default function PromptCard({ p }: { p: Prompt }) {
  const model = p.model_name || "Seedance 2.5";
  const isNew = isPromptNew(p.created_at);
  const { isPurchased, isFavorite, toggleFavorite } = useCustomer();
  const owned = !p.is_free && isPurchased(p.slug);
  const saved = p.id ? isFavorite(p.id) : false;
  const creditCost = getPromptCreditCost(p);

  return (
    <Link
      href={`/prompts/${p.slug}`}
      className="card-cinematic group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-card/95 backdrop-blur-xs shadow-xs hover:border-emerald-500/40 hover:shadow-xl focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none transition-all duration-300"
    >
      {/* 16:9 Cinematic Video Preview Container */}
      <div className="relative aspect-video w-full overflow-hidden bg-black/10 dark:bg-black/60">
        <video
          src={p.preview_video_url}
          poster={p.thumbnail_url ?? undefined}
          muted
          loop
          playsInline
          preload="metadata"
          onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
          onMouseLeave={(e) => e.currentTarget.pause()}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transform-none"
        />

        {/* Subtle Dark Gradient Overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 opacity-70 group-hover:opacity-40 transition-opacity duration-300" />

        {/* Model Pill over video (Top Left) */}
        <div className="absolute top-2.5 left-2.5 rounded-full bg-black/75 backdrop-blur-md border border-white/10 px-2.5 py-0.5 text-[10px] font-mono font-semibold tracking-wider uppercase text-white shadow-sm">
          {model}
        </div>

        {/* Badges (Top Right): New, Pro Early Access, Owned, Free/Premium */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          {isNew && (
            <span className="rounded-full bg-accent/90 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-white shadow-sm">
              New
            </span>
          )}
          {p.early_access_pro && !owned && (
            <span className="rounded-full bg-purple-600/90 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-white shadow-sm">
              Pro Early Access
            </span>
          )}

          {owned ? (
            <span className="rounded-full bg-emerald-500/90 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase text-white shadow-sm flex items-center gap-1">
              <span>✓</span> Owned
            </span>
          ) : (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase backdrop-blur-md shadow-sm ${
                p.is_free
                  ? "bg-emerald-500/90 text-white"
                  : "bg-black/75 border border-white/15 text-white"
              }`}
            >
              {p.is_free ? "FREE" : "PREMIUM"}
            </span>
          )}
        </div>

        {/* Play/Preview Hint (Bottom Right) */}
        <div className="pointer-events-none absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-medium text-white/95 backdrop-blur-md border border-white/10 transition group-hover:bg-emerald-500 group-hover:text-white">
          <svg className="h-2.5 w-2.5 fill-current" viewBox="0 0 24 24">
            <polygon points="6 4 20 12 6 20 6 4" />
          </svg>
          <span className="hidden sm:inline">Hover to play</span>
          <span className="inline sm:hidden">Preview</span>
        </div>

        {/* Save / Bookmark Button (Bottom Left) */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (p.id) {
              toggleFavorite(p.id, p.title);
            }
          }}
          aria-label={saved ? `Remove ${p.title} from saved prompts` : `Save ${p.title} to favorites`}
          title={saved ? "Saved in your collection" : "Save Prompt"}
          className={`absolute bottom-2.5 left-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md transition-all duration-200 border shadow-xs ${
            saved
              ? "bg-accent border-accent text-white"
              : "bg-black/60 border-white/20 text-white/90 hover:bg-black/85 hover:border-accent hover:text-white"
          }`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill={saved ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
          </svg>
        </button>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold uppercase tracking-wider text-accent text-[11px]">
              {p.category}
            </span>

            {p.has_character_sheet && !p.is_free && (
              <span className="rounded-full bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 text-[9px] font-semibold text-purple-700 dark:text-purple-300">
                + Sheet
              </span>
            )}
          </div>

          <h3 className="mt-2 font-serif text-base sm:text-lg font-semibold leading-snug text-ink transition duration-200 group-hover:text-accent line-clamp-1 sm:line-clamp-2">
            {p.title}
          </h3>

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-mute">{p.description}</p>
        </div>

        {/* Card Footer: Credit Cost / Free / Owned */}
        <div className="mt-4 sm:mt-5 flex items-center justify-between border-t border-line/60 pt-3 sm:pt-4 gap-2">
          <div className="min-w-0">
            {owned ? (
              <span className="font-serif text-base font-semibold block truncate text-emerald-600 dark:text-emerald-400">
                Owned
              </span>
            ) : p.is_free ? (
              <span className="font-serif text-base font-semibold block truncate text-ink">
                Free
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-serif text-base font-semibold text-ink">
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
                  className="text-accent shrink-0"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v10" />
                  <path d="M9 10.5c0-1 1.2-1.5 3-1.5s3 .5 3 1.5-1.2 1.5-3 1.5-3 .5-3 1.5 1.2 1.5 3 1.5 3-.5 3-1.5" />
                </svg>
                <span>
                  {creditCost} {creditCost === 1 ? "Credit" : "Credits"}
                </span>
              </span>
            )}
            <span className="block text-[10px] text-mute truncate mt-0.5">
              {owned
                ? "Permanent access"
                : p.is_free
                ? "Instant .txt download"
                : p.has_character_sheet
                ? "Includes PNG Character Sheet"
                : "Permanent unlock"}
            </span>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 sm:px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition-all duration-200 ${
              owned
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 group-hover:bg-emerald-500 group-hover:text-white"
                : "border-line bg-subtle text-ink group-hover:border-accent group-hover:bg-accent group-hover:text-white group-hover:shadow-sm"
            }`}
          >
            <span>{owned ? "Open" : "View Scene"}</span>
            <span className="text-[11px] transition-transform group-hover:translate-x-0.5">→</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
