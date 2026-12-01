"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";

export default function WhereToUseIntroPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Never show inside admin or if user is already on the Where to Use page
    if (pathname?.startsWith("/admin") || pathname?.startsWith("/where-to-use")) {
      return;
    }

    try {
      const seen = localStorage.getItem("scenecue_where_to_use_popup_seen");
      if (!seen) {
        // Wait 1.8 seconds after mount to let the main interface load smoothly
        const timer = setTimeout(() => {
          setIsOpen(true);
        }, 1800);
        return () => clearTimeout(timer);
      }
    } catch (_) {}
  }, [pathname]);

  const dismiss = useCallback(() => {
    setIsOpen(false);
    try {
      localStorage.setItem("scenecue_where_to_use_popup_seen", "true");
    } catch (_) {}
  }, []);

  const handleExplore = useCallback(() => {
    dismiss();
    router.push("/where-to-use");
  }, [dismiss, router]);

  // Lock body scroll when popup is open
  useEffect(() => {
    if (isOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [isOpen]);

  // Handle ESC key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        dismiss();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, dismiss]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="where-to-use-popup-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop overlay */}
      <div
        onClick={dismiss}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 animate-in fade-in"
        aria-hidden="true"
      />

      {/* Modal Dialog Card */}
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-line bg-card/95 p-6 sm:p-8 md:p-9 shadow-2xl backdrop-blur-xl transition-all duration-300 animate-in zoom-in-95 fade-in">
        {/* Subtle decorative glow */}
        <div
          className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-accent/10 blur-3xl"
          aria-hidden="true"
        />

        {/* Close Button */}
        <button
          onClick={dismiss}
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full text-mute transition hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          aria-label="Close dialog"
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
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* Small Label */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent">
          <span>✦</span>
          <span>NEW ON SCENECUE</span>
        </div>

        {/* Main Heading */}
        <h2
          id="where-to-use-popup-title"
          className="mt-3.5 font-serif text-2xl sm:text-3xl font-semibold leading-snug text-ink"
        >
          Not sure where to bring your prompts to life?
        </h2>

        {/* Supporting Text */}
        <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-mute">
          We&apos;ve made it easier to discover AI platforms where you can use your SceneCue prompts.
          Explore available tools, find the right platform and start creating.
        </p>

        {/* 3 Visual Highlights */}
        <div className="mt-5 space-y-2.5 rounded-2xl border border-line/60 bg-subtle/50 p-4 text-xs">
          <div className="flex items-center gap-2.5 text-ink font-medium">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs">
              ✓
            </span>
            <span>Discover AI platforms</span>
          </div>

          <div className="flex items-center gap-2.5 text-ink font-medium">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs">
              ✓
            </span>
            <span>Find tools for your creative needs</span>
          </div>

          <div className="flex items-center gap-2.5 text-ink font-medium">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs">
              ✓
            </span>
            <span>Learn how to use your prompts</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-end gap-3 border-t border-line/60 pt-5">
          <button
            type="button"
            onClick={dismiss}
            className="w-full sm:w-auto text-center rounded-full border border-line bg-card px-5 py-2.5 text-xs font-semibold text-mute transition hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Maybe Later
          </button>

          <button
            type="button"
            onClick={handleExplore}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-accent px-6 py-2.5 text-xs font-semibold text-paper shadow-sm transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span>EXPLORE WHERE TO USE</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
