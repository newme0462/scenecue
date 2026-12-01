"use client";

import { useCustomer } from "./CustomerContext";

interface SavePromptButtonProps {
  promptId?: string;
  title: string;
  className?: string;
}

export default function SavePromptButton({
  promptId,
  title,
  className = "",
}: SavePromptButtonProps) {
  const { isFavorite, toggleFavorite } = useCustomer();
  const saved = promptId ? isFavorite(promptId) : false;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (promptId) {
      toggleFavorite(promptId, title);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={saved ? `Remove "${title}" from saved prompts` : `Save "${title}" to favorites`}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition-all duration-200 min-h-[32px] shrink-0 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
        saved
          ? "border-accent bg-accent/10 text-accent dark:bg-accent/20 hover:border-accent/80"
          : "border-line bg-card text-ink hover:border-accent hover:bg-subtle hover:text-accent"
      } ${className}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="13"
        height="13"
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
      <span>{saved ? "Saved to Collection" : "Save Prompt"}</span>
    </button>
  );
}
