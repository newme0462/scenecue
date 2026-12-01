"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";

export default function CreditsInfoTooltip() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-flex flex-wrap items-center gap-1.5 text-xs text-mute">
      <span>Unlock premium prompts with SceneCue Credits.</span>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 font-semibold text-accent hover:underline cursor-pointer focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none rounded"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
        <span>How credits work</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="How SceneCue Credits work"
          className="absolute left-0 top-full mt-2 z-30 w-72 sm:w-80 rounded-2xl border border-line bg-card p-4 shadow-xl text-xs text-ink space-y-2.5"
        >
          <div className="flex items-center justify-between border-b border-line/60 pb-2">
            <span className="font-semibold text-ink">How SceneCue Credits Work</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close credits info"
              className="text-mute hover:text-ink px-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
          <ul className="space-y-1.5 text-[11px] text-mute leading-relaxed">
            <li className="flex gap-1.5"><span className="text-accent">•</span> One credit has a standard prompt value of ₦100.</li>
            <li className="flex gap-1.5"><span className="text-accent">•</span> Credits can be purchased whenever needed.</li>
            <li className="flex gap-1.5"><span className="text-accent">•</span> Purchased credits never expire.</li>
            <li className="flex gap-1.5"><span className="text-accent">•</span> Unlocked prompts remain permanently accessible.</li>
          </ul>
          <div className="pt-2 border-t border-line/60">
            <Link
              href="/pricing"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
            >
              <span>View Pricing, Discounts &amp; Pro</span>
              <span>→</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
