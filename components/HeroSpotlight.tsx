"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import type { Prompt } from "@/lib/data";

interface HeroSpotlightProps {
  prompts: Prompt[];
}

export default function HeroSpotlight({ prompts }: HeroSpotlightProps) {
  // Select top featured prompts for the interactive spotlight (prefer ones with videos)
  const featured = prompts.slice(0, 4);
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

  return (
    <section className="relative overflow-hidden pt-8 pb-12 sm:pt-14 sm:pb-16 md:pt-18 md:pb-20">
      {/* Ambient Radial Mesh Gradients (Cinematic Lighting) */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[480px] w-[900px] max-w-full rounded-full bg-gradient-to-b from-emerald-500/15 via-teal-500/8 to-transparent blur-3xl opacity-70 dark:opacity-60"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/3 -right-20 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl dark:bg-cyan-500/15"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/2 -left-20 h-72 w-72 rounded-full bg-purple-500/10 blur-3xl dark:bg-purple-500/10"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-5">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-8">
          
          {/* LEFT COLUMN: Headline, Positioning & CTAs */}
          <div className="lg:col-span-7 xl:col-span-7 text-left">
            {/* Brand Positioning Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shadow-2xs backdrop-blur-xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>Curated AI Animation Prompt Library</span>
            </div>

            {/* Main Headline */}
            <h1 className="mt-4 sm:mt-5 font-serif text-3.5xl sm:text-5xl md:text-6xl font-bold tracking-tight text-ink leading-[1.1] text-balance">
              Watch the Scene.{" "}
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 dark:from-emerald-400 dark:via-teal-300 dark:to-cyan-400">
                Get the Prompt.
              </span>
            </h1>

            {/* Supporting Text */}
            <p className="mt-4 sm:mt-5 text-sm sm:text-base leading-relaxed text-mute md:text-lg max-w-xl text-pretty">
              Discover premium AI animation prompts for cinematic, animated, and stylized scenes. Preview the
              result, unlock the prompt, and create your own.
            </p>

            {/* 3-Step Micro Workflow */}
            <div className="mt-6 flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs text-mute">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card/80 px-3 py-1 font-medium text-ink shadow-2xs">
                <span className="text-emerald-500">1.</span> Watch Scene Preview
              </span>
              <span className="text-line hidden sm:inline">→</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card/80 px-3 py-1 font-medium text-ink shadow-2xs">
                <span className="text-emerald-500">2.</span> Unlock Prompt Directives
              </span>
              <span className="text-line hidden sm:inline">→</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card/80 px-3 py-1 font-medium text-ink shadow-2xs">
                <span className="text-emerald-500">3.</span> Create Your Own
              </span>
            </div>

            {/* Call to Action Buttons */}
            <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-3.5">
              <a
                href="#browse"
                onClick={scrollToBrowse}
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-accent px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-accent/20 transition-all hover:bg-accent-hover hover:shadow-lg hover:shadow-accent/30 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none min-h-[46px]"
              >
                <span>Explore Prompts</span>
                <span className="transition-transform group-hover:translate-y-0.5">↓</span>
              </a>

              <a
                href="#browse"
                onClick={scrollToBrowse}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-card/90 px-6 py-3.5 text-sm font-semibold text-ink shadow-2xs transition hover:border-accent hover:text-accent hover:bg-subtle/60 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none min-h-[46px]"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-accent"
                >
                  <polygon points="6 3 20 12 6 21 6 3" />
                </svg>
                <span>Watch Previews</span>
              </a>

              <Link
                href="/my-purchases"
                className="inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-3.5 text-xs font-medium text-mute hover:text-ink transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
              >
                <span>My Purchases</span>
                <span>→</span>
              </Link>
            </div>

            {/* Key Statistics / Highlights */}
            <div className="mt-8 sm:mt-10 grid grid-cols-3 gap-3 border-t border-line/70 pt-6">
              <div>
                <p className="font-serif text-lg sm:text-xl font-bold text-ink">100% Verified</p>
                <p className="mt-0.5 text-[11px] text-mute">Real video demonstration</p>
              </div>
              <div>
                <p className="font-serif text-lg sm:text-xl font-bold text-ink">Multi-Model</p>
                <p className="mt-0.5 text-[11px] text-mute">Seedance, Kling, Veo & more</p>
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
