"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import type { Prompt } from "@/lib/data";
import { DEFAULT_BRAND_HERO, type SeasonalTheme } from "@/lib/seasonal";

interface HeroSpotlightProps {
  prompts: Prompt[];
  seasonalTheme?: SeasonalTheme | null;
}

export default function HeroSpotlight({ prompts, seasonalTheme = null }: HeroSpotlightProps) {
  const isSeasonal = Boolean(seasonalTheme);

  // Select top featured prompts for the interactive spotlight (prioritize seasonal picks when active)
  const featured = useMemo(() => {
    if (seasonalTheme && (seasonalTheme.featured_tags?.length || seasonalTheme.featured_categories?.length)) {
      const tagSet = new Set((seasonalTheme.featured_tags || []).map((t) => t.toLowerCase()));
      const seasonalMatches = prompts.filter(
        (p) =>
          p.is_seasonal_featured ||
          (p.tags || []).some((t) => tagSet.has(t.toLowerCase())) ||
          p.title.toLowerCase().includes("santa") ||
          p.title.toLowerCase().includes("christmas")
      );
      if (seasonalMatches.length > 0) {
        const rest = prompts.filter((p) => !seasonalMatches.includes(p));
        return [...seasonalMatches, ...rest].slice(0, 4);
      }
    }
    return prompts.slice(0, 4);
  }, [prompts, seasonalTheme]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  const activePrompt = featured[activeIndex] || prompts[0];

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  }, [activeIndex]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  const scrollToBrowse = (e: React.MouseEvent) => {
    e.preventDefault();
    const el = document.getElementById("browse");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const eyebrow = seasonalTheme?.eyebrow || DEFAULT_BRAND_HERO.eyebrow;
  const headline = seasonalTheme?.headline || DEFAULT_BRAND_HERO.headline;
  const subtext = seasonalTheme?.subtext || DEFAULT_BRAND_HERO.subtext;
  const primaryLabel = seasonalTheme?.primary_cta_label || DEFAULT_BRAND_HERO.primaryCtaLabel;
  const primaryHref = seasonalTheme?.primary_cta_href || DEFAULT_BRAND_HERO.primaryCtaHref;
  const secondaryLabel = seasonalTheme?.secondary_cta_label || DEFAULT_BRAND_HERO.secondaryCtaLabel;
  const secondaryHref = seasonalTheme?.secondary_cta_href || DEFAULT_BRAND_HERO.secondaryCtaHref;

  return (
    <section className="relative overflow-hidden pt-8 pb-12 sm:pt-14 sm:pb-16 md:pt-18 md:pb-20">
      {/* Optional Admin-Uploaded Seasonal Hero Backdrop */}
      {seasonalTheme?.hero_image_url && (
        <div
          className="pointer-events-none absolute inset-0 opacity-15 dark:opacity-20"
          aria-hidden="true"
        >
          <img
            src={seasonalTheme.hero_image_url}
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-canvas/60 via-canvas/85 to-canvas" />
        </div>
      )}

      {/* Ambient Radial Mesh Gradients (Cinematic Lighting + Warm Golden Seasonal Highlights) */}
      <div
        className={`pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[480px] w-[900px] max-w-full rounded-full blur-3xl opacity-70 dark:opacity-60 ${
          isSeasonal
            ? "bg-gradient-to-b from-amber-400/20 via-emerald-500/12 to-transparent"
            : "bg-gradient-to-b from-emerald-500/15 via-teal-500/8 to-transparent"
        }`}
        aria-hidden="true"
      />
      <div
        className={`pointer-events-none absolute top-1/3 -right-20 h-72 w-72 rounded-full blur-3xl ${
          isSeasonal ? "bg-amber-400/15 dark:bg-amber-400/15" : "bg-cyan-500/10 dark:bg-cyan-500/15"
        }`}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/2 -left-20 h-72 w-72 rounded-full bg-purple-500/10 blur-3xl dark:bg-purple-500/10"
        aria-hidden="true"
      />

      {/* Subtle Seasonal Glowing Stars (Non-intrusive, pointer-events-none) */}
      {isSeasonal && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <span className="absolute top-12 left-[12%] h-1.5 w-1.5 rounded-full bg-amber-300/80 shadow-[0_0_12px_rgba(251,191,36,0.9)]" />
          <span className="absolute top-24 right-[18%] h-2 w-2 rounded-full bg-amber-200/70 shadow-[0_0_14px_rgba(251,191,36,0.85)]" />
          <span className="absolute bottom-20 left-[44%] h-1 w-1 rounded-full bg-amber-300/75 shadow-[0_0_10px_rgba(251,191,36,0.8)]" />
        </div>
      )}

      <div className="relative mx-auto max-w-6xl px-4 sm:px-5">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-8">
          
          {/* LEFT COLUMN: Headline, Positioning & CTAs */}
          <div className="lg:col-span-7 xl:col-span-7 text-left">
            {/* Brand Positioning / Seasonal Eyebrow Badge */}
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold uppercase tracking-wider shadow-2xs backdrop-blur-xs ${
                isSeasonal
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              <span className="relative flex h-2 w-2">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    isSeasonal ? "bg-amber-400" : "bg-emerald-400"
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    isSeasonal ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                />
              </span>
              <span>{eyebrow}</span>
            </div>

            {/* Main Headline */}
            <h1 className="mt-4 sm:mt-5 font-serif text-3.5xl sm:text-5xl md:text-6xl font-bold tracking-tight text-ink leading-[1.08] text-balance">
              {headline}
            </h1>

            {/* Supporting Text */}
            <p className="mt-4 sm:mt-5 text-sm sm:text-base leading-relaxed text-mute md:text-lg max-w-xl text-pretty">
              {subtext}
            </p>

            {/* Brand Tagline & Creative Hub Pillars */}
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-mute">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card/80 px-3 py-1 font-semibold text-accent shadow-2xs">
                {DEFAULT_BRAND_HERO.tagline}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card/80 px-3 py-1 font-medium text-ink shadow-2xs">
                Prompts &amp; Scenes
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card/80 px-3 py-1 font-medium text-ink shadow-2xs">
                Agent Skills
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card/80 px-3 py-1 font-medium text-ink shadow-2xs">
                Characters &amp; Assets
              </span>
            </div>

            {/* Call to Action Buttons */}
            <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-3.5">
              {primaryHref.startsWith("/#") || primaryHref.startsWith("#") ? (
                <a
                  href={primaryHref}
                  onClick={scrollToBrowse}
                  className={`group inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none min-h-[46px] ${
                    isSeasonal
                      ? "bg-gradient-to-r from-emerald-600 to-amber-600 hover:from-emerald-500 hover:to-amber-500 shadow-amber-500/20"
                      : "bg-accent hover:bg-accent-hover shadow-accent/20 hover:shadow-lg hover:shadow-accent/30"
                  }`}
                >
                  <span>{primaryLabel}</span>
                  <span className="transition-transform group-hover:translate-y-0.5">↓</span>
                </a>
              ) : (
                <Link
                  href={primaryHref}
                  className="group inline-flex items-center justify-center gap-2 rounded-full bg-accent px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-accent/20 transition-all hover:bg-accent-hover hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none min-h-[46px]"
                >
                  <span>{primaryLabel}</span>
                  <span>→</span>
                </Link>
              )}

              <Link
                href={secondaryHref}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-card/90 px-6 py-3.5 text-sm font-semibold text-ink shadow-2xs transition hover:border-accent hover:text-accent hover:bg-subtle/60 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none min-h-[46px]"
              >
                <span>{secondaryLabel}</span>
                <span>→</span>
              </Link>
            </div>

            {/* Key Statistics / Highlights */}
            <div className="mt-8 sm:mt-10 grid grid-cols-3 gap-3 border-t border-line/70 pt-6">
              <div>
                <p className="font-serif text-lg sm:text-xl font-bold text-ink">100% Verified</p>
                <p className="mt-0.5 text-[11px] text-mute">Real video demonstrations</p>
              </div>
              <div>
                <p className="font-serif text-lg sm:text-xl font-bold text-ink">4 Creative Pillars</p>
                <p className="mt-0.5 text-[11px] text-mute">Prompts, Skills, Assets &amp; Tools</p>
              </div>
              <div>
                <p className="font-serif text-lg sm:text-xl font-bold text-ink">Permanent</p>
                <p className="mt-0.5 text-[11px] text-mute">Lifetime account ownership</p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Interactive Cinema Video Showcase */}
          <div className="lg:col-span-5 xl:col-span-5">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              
              {/* Ambilight glow frame */}
              <div
                className="pointer-events-none absolute -inset-2 rounded-3xl bg-gradient-to-tr from-emerald-500/20 via-teal-500/10 to-cyan-500/20 blur-xl opacity-75 dark:opacity-60 transition duration-500"
                aria-hidden="true"
              />

              {/* Main Cinema Box */}
              <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-line bg-card shadow-xl backdrop-blur-md">
                
                {/* Video Playback Container */}
                <div
                  onClick={togglePlay}
                  className="relative aspect-video w-full overflow-hidden bg-black cursor-pointer group"
                >
                  {activePrompt ? (
                    <video
                      ref={videoRef}
                      src={activePrompt.preview_video_url}
                      poster={activePrompt.thumbnail_url ?? undefined}
                      autoPlay
                      muted={isMuted}
                      loop
                      playsInline
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.01]"
                    />
                  ) : null}

                  {/* Gradient overlays for readability */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />

                  {/* Top Overlay: Model Tag & Sound Control */}
                  <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                    <span className="rounded-full bg-black/70 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[10px] font-mono font-semibold tracking-wider uppercase text-white shadow-sm">
                      {activePrompt?.model_name || "Seedance 2.5"}
                    </span>

                    <button
                      type="button"
                      onClick={toggleMute}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-white/90 transition hover:bg-black hover:text-white"
                      aria-label={isMuted ? "Unmute video" : "Mute video"}
                    >
                      {isMuted ? (
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                          <line x1="23" y1="9" x2="17" y2="15" />
                          <line x1="17" y1="9" x2="23" y2="15" />
                        </svg>
                      ) : (
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                          <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
                        </svg>
                      )}
                    </button>
                  </div>

                  {/* Bottom Overlay: Title, Category & Direct CTA */}
                  <div className="absolute bottom-3 inset-x-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block rounded-md bg-emerald-500/20 backdrop-blur-md border border-emerald-400/30 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                        {activePrompt?.category}
                      </span>
                      <h3 className="mt-1 font-serif text-sm sm:text-base font-semibold text-white truncate drop-shadow-sm">
                        {activePrompt?.title}
                      </h3>
                    </div>

                    {activePrompt && (
                      <Link
                        href={`/prompts/${activePrompt.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white font-semibold text-xs px-3.5 py-1.5 shadow-md transition shrink-0 hover:scale-105"
                      >
                        <span>Get Prompt</span>
                        <span className="text-[11px]">→</span>
                      </Link>
                    )}
                  </div>

                  {/* Centered Pause indicator when paused */}
                  {!isPlaying && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-black/60 backdrop-blur-md text-white border border-white/20">
                        <svg className="h-5 w-5 fill-current ml-0.5" viewBox="0 0 24 24">
                          <polygon points="6 4 20 12 6 20 6 4" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>

                {/* Interactive Scene Selector Tabs */}
                <div className="p-3 sm:p-4 bg-card border-t border-line/60">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-mute uppercase tracking-wider mb-2">
                    <span>Featured Scene Demos</span>
                    <span className="text-accent text-[10px]">Click to switch preview</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {featured.slice(0, 3).map((item, idx) => {
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          className={`relative flex flex-col text-left rounded-xl p-2 transition cursor-pointer border ${
                            isActive
                              ? "bg-accent/10 border-accent text-ink shadow-xs"
                              : "bg-subtle/50 border-line hover:border-accent/40 text-mute hover:text-ink"
                          }`}
                        >
                          <span className="text-[10px] font-mono font-semibold uppercase tracking-wider truncate block">
                            {item.category.split(" ")[0]}
                          </span>
                          <span className="text-xs font-medium truncate mt-0.5 block">
                            {item.title}
                          </span>
                          {isActive && (
                            <span className="absolute bottom-1 right-1.5 h-1.5 w-1.5 rounded-full bg-accent" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
