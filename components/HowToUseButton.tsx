"use client";

import { openOnboardingGuide } from "./OnboardingGuide";

interface HowToUseButtonProps {
  className?: string;
  variant?: "nav" | "hero" | "footer";
}

export default function HowToUseButton({
  className = "",
  variant = "nav",
}: HowToUseButtonProps) {
  if (variant === "hero") {
    return (
      <button
        onClick={() => openOnboardingGuide()}
        className={`inline-flex items-center gap-1.5 rounded-full border border-line bg-card/80 px-4 py-3 text-xs font-medium text-mute hover:text-ink hover:border-accent transition min-h-[44px] focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${className}`}
      >
        <span>💡</span>
        <span>How to Use SceneCue</span>
      </button>
    );
  }

  if (variant === "footer") {
    return (
      <button
        onClick={() => openOnboardingGuide()}
        className={`text-xs text-mute hover:text-ink transition cursor-pointer text-left py-1 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${className}`}
      >
        How to Use SceneCue (Guide)
      </button>
    );
  }

  return (
    <button
      onClick={() => openOnboardingGuide()}
      className={`text-xs text-mute hover:text-ink transition flex items-center gap-1 cursor-pointer py-1.5 px-1 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${className}`}
      title="Open first-time guide"
    >
      <span>Guide</span>
      <span className="text-[10px] text-accent">✦</span>
    </button>
  );
}
