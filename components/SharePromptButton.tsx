"use client";

import { useState } from "react";
import { showToast } from "./Toast";
import { getPromptShareUrl } from "@/lib/urls";

interface SharePromptButtonProps {
  slug: string;
  title: string;
  category?: string;
  modelName?: string;
  className?: string;
}

export default function SharePromptButton({
  slug,
  title,
  category,
  modelName,
  className = "",
}: SharePromptButtonProps) {
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  // Authoritative official canonical URL for public sharing
  const shareUrl = getPromptShareUrl(slug);

  const handleShare = async () => {
    if (sharing) return;

    const shareData = {
      title: `${title} — SceneCue`,
      text: `Watch the video preview and explore the ${modelName ? modelName + " " : ""}AI animation prompt directives for "${title}" on SceneCue:`,
      url: shareUrl,
    };

    // 1. Try native Web Share API on supported devices (Android, iOS, modern macOS/Windows)
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        setSharing(true);
        await navigator.share(shareData);
        return;
      } catch (err: any) {
        // User cancellation (AbortError) is expected and MUST NOT be treated as an error
        if (err?.name === "AbortError") {
          return;
        }
        // If native share failed for reasons like browser restrictions, proceed to clipboard fallback
      } finally {
        setSharing(false);
      }
    }

    // 2. Clipboard API Fallback
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        showToast("Prompt link copied to clipboard!", "success");
        setTimeout(() => setCopied(false), 2500);
        return;
      }

      // Legacy execCommand fallback if clipboard API is blocked
      const textArea = document.createElement("textarea");
      textArea.value = shareUrl;
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const success = document.execCommand("copy");
      document.body.removeChild(textArea);

      if (success) {
        setCopied(true);
        showToast("Prompt link copied to clipboard!", "success");
        setTimeout(() => setCopied(false), 2500);
      } else {
        showToast("Could not copy link", "error");
      }
    } catch {
      showToast("Could not copy link", "error");
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label={`Share ${title} prompt`}
      className={`inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-semibold text-ink shadow-2xs transition hover:border-accent hover:bg-subtle hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none min-h-[32px] shrink-0 ${className}`}
    >
      {copied ? (
        <>
          <span className="text-emerald-600 dark:text-emerald-400 font-bold" aria-hidden="true">
            ✓
          </span>
          <span className="text-emerald-600 dark:text-emerald-400">Link Copied!</span>
        </>
      ) : (
        <>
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
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </svg>
          <span>Share Prompt</span>
        </>
      )}
    </button>
  );
}
