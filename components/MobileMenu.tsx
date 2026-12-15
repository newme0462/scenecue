"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { openOnboardingGuide } from "./OnboardingGuide";
import WhatsAppIcon from "./WhatsAppIcon";
import YouTubeIcon from "./YouTubeIcon";
import TikTokIcon from "./TikTokIcon";

export default function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(57);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  // Set mounted on client to enable React portal safely
  useEffect(() => {
    setMounted(true);
  }, []);

  // Measure exact header height dynamically
  const updateHeaderHeight = useCallback(() => {
    const header = document.getElementById("site-header");
    if (header) {
      setHeaderHeight(Math.round(header.getBoundingClientRect().height));
    }
  }, []);

  useEffect(() => {
    updateHeaderHeight();
    window.addEventListener("resize", updateHeaderHeight);
    window.addEventListener("orientationchange", updateHeaderHeight);
    return () => {
      window.removeEventListener("resize", updateHeaderHeight);
      window.removeEventListener("orientationchange", updateHeaderHeight);
    };
  }, [updateHeaderHeight, isOpen]);

  // Auto-close menu on route changes
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Auto-close menu if viewport expands to desktop (>= 1024px)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024 && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isOpen]);

  // Close menu on ESC key press & return focus
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        toggleButtonRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Prevent background body scroll when mobile menu is active
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  const closeMenu = () => {
    setIsOpen(false);
    toggleButtonRef.current?.focus();
  };

  const menuContent = (
    <div
      id="mobile-navigation"
      ref={menuRef}
      role="dialog"
      aria-modal="true"
      aria-label="Mobile Navigation Menu"
      style={{
        top: `${headerHeight}px`,
        height: `calc(100dvh - ${headerHeight}px)`,
      }}
      className="fixed inset-x-0 bottom-0 z-40 flex flex-col justify-between bg-canvas/98 dark:bg-[#09090b]/98 backdrop-blur-xl border-t border-line px-5 py-6 overflow-y-auto overscroll-contain mobile-menu-enter"
    >
      {/* Main Navigation Links */}
      <nav className="flex flex-col space-y-1">
        <Link
          href="/#browse"
          onClick={closeMenu}
          className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-ink hover:bg-card hover:text-accent border border-transparent hover:border-line transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span>Explore Animations</span>
          <span className="text-xs text-mute">→</span>
        </Link>

        <Link
          href="/agent-skills"
          onClick={closeMenu}
          className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-ink hover:bg-card hover:text-accent border border-transparent hover:border-line transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span className="flex items-center gap-2">
            <span>Agent Skills</span>
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">Pro</span>
          </span>
          <span className="text-xs text-mute">→</span>
        </Link>

        <Link
          href="/assets"
          onClick={closeMenu}
          className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-ink hover:bg-card hover:text-accent border border-transparent hover:border-line transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span>Asset Store</span>
          <span className="text-xs text-mute">→</span>
        </Link>

        <Link
          href="/ai-tools"
          onClick={closeMenu}
          className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-ink hover:bg-card hover:text-accent border border-transparent hover:border-line transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span>AI Tools</span>
          <span className="text-xs text-mute">→</span>
        </Link>

        <Link
          href="/pricing"
          onClick={closeMenu}
          className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-ink hover:bg-card hover:text-accent border border-transparent hover:border-line transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span className="flex items-center gap-2">
            <span>Pricing</span>
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">
              Pro
            </span>
          </span>
          <span className="text-xs text-mute">→</span>
        </Link>

        <Link
          href="/where-to-use"
          onClick={closeMenu}
          className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-ink hover:bg-card hover:text-accent border border-transparent hover:border-line transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span className="flex items-center gap-2">
            <span>Where to Use Prompts</span>
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">
              Directory
            </span>
          </span>
          <span className="text-xs text-mute">→</span>
        </Link>

        <Link
          href="/#categories"
          onClick={closeMenu}
          className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-ink hover:bg-card hover:text-accent border border-transparent hover:border-line transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span>Categories</span>
          <span className="text-xs text-mute">3D, Anime, Film</span>
        </Link>

        <Link
          href="/#how-it-works"
          onClick={closeMenu}
          className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-ink hover:bg-card hover:text-accent border border-transparent hover:border-line transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span>How It Works</span>
          <span className="text-xs text-mute">4 Steps</span>
        </Link>

        <Link
          href="/#faq"
          onClick={closeMenu}
          className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-ink hover:bg-card hover:text-accent border border-transparent hover:border-line transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span>FAQ</span>
          <span className="text-xs text-mute">Common questions</span>
        </Link>

        <Link
          href="/my-purchases"
          onClick={closeMenu}
          className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-ink hover:bg-card hover:text-accent border border-transparent hover:border-line transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span className="flex items-center gap-2">
            <span>My Purchases</span>
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">
              Library
            </span>
          </span>
          <span className="text-xs text-mute">→</span>
        </Link>

        <Link
          href="/dashboard/favorites"
          onClick={closeMenu}
          className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-ink hover:bg-card hover:text-accent border border-transparent hover:border-line transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span className="flex items-center gap-2">
            <span>Saved Prompts</span>
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">
              Wishlist
            </span>
          </span>
          <span className="text-xs text-mute">→</span>
        </Link>

        {/* Interactive Onboarding Guide Button */}
        <button
          type="button"
          onClick={() => {
            closeMenu();
            openOnboardingGuide();
          }}
          className="mt-2 flex w-full items-center justify-between rounded-xl border border-line bg-card/80 px-4 py-3 text-left text-sm font-medium text-ink transition hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span className="flex items-center gap-2">
            <span>💡</span>
            <span>How to Use SceneCue (Guide)</span>
          </span>
          <span className="text-[11px] font-semibold text-accent">Open ✦</span>
        </button>
      </nav>

      {/* Bottom Section: WhatsApp & YouTube Channels, Legal Links */}
      <div className="mt-8 border-t border-line/60 pt-6 space-y-3">
        <a
          href="https://whatsapp.com/channel/0029VbDpgRLAjPXDYj9DmP04"
          target="_blank"
          rel="noopener noreferrer"
          onClick={closeMenu}
          className="flex items-center justify-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-950/40 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300 transition hover:bg-emerald-100 dark:hover:bg-emerald-900/60 focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:outline-none"
        >
          <WhatsAppIcon className="h-4 w-4 fill-current text-[#25D366]" />
          <span>Join Official WhatsApp Channel</span>
          <span className="text-[10px] opacity-80">↗</span>
        </a>

        <a
          href="https://youtube.com/@scenecuechannel?si=2Y_oxt6tpQUnpJtd"
          target="_blank"
          rel="noopener noreferrer"
          onClick={closeMenu}
          className="flex items-center justify-center gap-2 rounded-full border border-red-500/30 bg-red-50/80 dark:bg-red-950/40 px-4 py-3 text-xs font-semibold text-red-800 dark:text-red-300 transition hover:bg-red-100 dark:hover:bg-red-900/60 focus-visible:ring-2 focus-visible:ring-red-500/50 focus-visible:outline-none"
        >
          <YouTubeIcon className="h-4 w-4 fill-current text-[#FF0000]" />
          <span>YouTube Channel</span>
          <span className="text-[10px] opacity-80">↗</span>
        </a>

        <a
          href="https://www.tiktok.com/@scenecue"
          target="_blank"
          rel="noopener noreferrer"
          onClick={closeMenu}
          className="flex items-center justify-center gap-2 rounded-full border border-line bg-card px-4 py-3 text-xs font-semibold text-ink transition hover:bg-subtle focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <TikTokIcon className="h-4 w-4 fill-current text-ink" />
          <span>Follow on TikTok (@scenecue)</span>
          <span className="text-[10px] opacity-80">↗</span>
        </a>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-mute pt-2">
          <Link href="/privacy" onClick={closeMenu} className="hover:text-ink hover:underline">
            Privacy Policy
          </Link>
          <span>•</span>
          <Link href="/terms" onClick={closeMenu} className="hover:text-ink hover:underline">
            Terms of Service
          </Link>
        </div>

        <p className="text-center text-[11px] text-mute">
          SceneCue • A Product of <strong className="text-ink">DicksonGrafiks Academy</strong>
        </p>
      </div>
    </div>
  );

  return (
    <div className="lg:hidden">
      {/* Hamburger / Close Button */}
      <button
        ref={toggleButtonRef}
        type="button"
        onClick={() => {
          updateHeaderHeight();
          setIsOpen((prev) => !prev);
        }}
        aria-expanded={isOpen}
        aria-controls="mobile-navigation"
        aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
        className="flex h-9 w-9 min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-line bg-card text-ink transition hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
      >
        {isOpen ? (
          // Close X Icon
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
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
        ) : (
          // Hamburger Menu Icon
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="4" y1="6" x2="20" y2="6" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="18" x2="20" y2="18" />
          </svg>
        )}
      </button>

      {/* Portal mobile menu into document.body to break free from header stacking contexts */}
      {mounted && isOpen && createPortal(menuContent, document.body)}
    </div>
  );
}
