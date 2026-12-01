"use client";

import { useEffect, useState, useCallback } from "react";
import { showToast } from "./Toast";

export function openOnboardingGuide() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("scenecue-open-guide"));
  }
}

interface Step {
  stepNumber: number;
  tag: string;
  title: string;
  description: string;
  targetId?: string;
  icon: string;
}

const STEPS: Step[] = [
  {
    stepNumber: 1,
    tag: "Step 1 of 4",
    title: "Step 1 — Discover",
    description: "Explore AI animation prompts and find scenes you love. Browse 3D Animation, Anime, Cartoon, or search for specific animated scenes.",
    targetId: "categories",
    icon: "🔍",
  },
  {
    stepNumber: 2,
    tag: "Step 2 of 4",
    title: "Step 2 — Preview",
    description: "Watch the video preview to see what each prompt can create. Hover or tap on any scene to evaluate character motion, camera angles, and styling before using it.",
    targetId: "browse",
    icon: "🎬",
  },
  {
    stepNumber: 3,
    tag: "Step 3 of 4",
    title: "Step 3 — Get Your Prompt",
    description: "Choose a free prompt or sign in with Google to purchase a premium scene. Enjoy instant downloads and permanent access across all your devices.",
    targetId: "browse",
    icon: "⚡",
  },
  {
    stepNumber: 4,
    tag: "Step 4 of 4",
    title: "Step 4 — Copy or Download",
    description: "Copy your prompt instantly or download it as a TXT file. Use one-click copy to paste straight into your AI generator, or save the formatted text file with all notes.",
    icon: "📋",
  },
];

export default function OnboardingGuide() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  // Check on mount if first-time visitor
  useEffect(() => {
    try {
      const seen = localStorage.getItem("scenecue_guide_completed");
      if (!seen) {
        // Gentle delay so user sees the page first
        const timer = setTimeout(() => {
          setIsOpen(true);
        }, 1200);
        return () => clearTimeout(timer);
      }
    } catch (_) {}
  }, []);

  // Listen for manual trigger to reopen guide
  useEffect(() => {
    const handleOpen = () => {
      setCurrentStep(0);
      setIsOpen(true);
    };

    window.addEventListener("scenecue-open-guide", handleOpen);
    return () => window.removeEventListener("scenecue-open-guide", handleOpen);
  }, []);

  const closeGuide = useCallback((completed = false) => {
    setIsOpen(false);
    try {
      localStorage.setItem("scenecue_guide_completed", "true");
    } catch (_) {}
    if (completed) {
      showToast("Welcome to SceneCue! Ready to explore.", "success");
    }
  }, []);

  const goToStep = useCallback(
    (index: number) => {
      if (index >= 0 && index < STEPS.length) {
        setCurrentStep(index);
        const target = STEPS[index].targetId;
        if (target && typeof document !== "undefined") {
          const el = document.getElementById(target);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
      }
    },
    []
  );

  const nextStep = useCallback(() => {
    if (currentStep < STEPS.length - 1) {
      goToStep(currentStep + 1);
    } else {
      closeGuide(true);
    }
  }, [currentStep, goToStep, closeGuide]);

  const prevStep = useCallback(() => {
    if (currentStep > 0) {
      goToStep(currentStep - 1);
    }
  }, [currentStep, goToStep]);

  // Keyboard navigation (Escape to skip, Left/Right arrows or Enter)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeGuide(false);
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        nextStep();
      } else if (e.key === "ArrowLeft") {
        prevStep();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, nextStep, prevStep, closeGuide]);

  if (!isOpen) return null;

  const step = STEPS[currentStep];
  const isLast = currentStep === STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="guide-title"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-sm z-50 rounded-2xl sm:rounded-3xl border border-line bg-card/95 p-5 sm:p-6 shadow-2xl backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-4"
    >
      {/* Top row: Icon, Step badge, Close/Skip button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-base">
            {step.icon}
          </span>
          <span className="rounded-full border border-line bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-accent">
            {step.tag}
          </span>
        </div>

        <button
          onClick={() => closeGuide(false)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-xs text-mute hover:text-ink hover:bg-subtle transition opacity-70 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          title="Skip guide (Esc)"
          aria-label="Skip guide"
        >
          ✕
        </button>
      </div>

      {/* Title & Description */}
      <div className="mt-3.5">
        <h3 id="guide-title" className="font-serif text-lg font-semibold text-ink">
          {step.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-mute">{step.description}</p>
      </div>

      {/* Progress Dots */}
      <div className="mt-4 flex items-center gap-1.5">
        {STEPS.map((s, idx) => (
          <button
            key={s.stepNumber}
            onClick={() => goToStep(idx)}
            className={`h-1.5 rounded-full transition-all ${
              idx === currentStep
                ? "w-6 bg-accent"
                : "w-1.5 bg-line hover:bg-mute"
            }`}
            aria-label={`Go to step ${s.stepNumber}`}
          />
        ))}
      </div>

      {/* Navigation Buttons */}
      <div className="mt-5 flex items-center justify-between border-t border-line/50 pt-3">
        <button
          onClick={() => closeGuide(false)}
          className="text-xs font-medium text-mute hover:text-ink transition py-1.5 px-2 rounded-lg focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          Skip
        </button>

        <div className="flex items-center gap-2">
          {currentStep > 0 && (
            <button
              onClick={prevStep}
              className="rounded-full border border-line px-3.5 py-2 text-xs font-medium text-ink hover:bg-subtle transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              Back
            </button>
          )}

          <button
            onClick={nextStep}
            className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-paper hover:bg-accent-hover transition shadow-xs focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            {isLast ? "Get Started" : "Next →"}
          </button>
        </div>
      </div>
    </div>
  );
}
