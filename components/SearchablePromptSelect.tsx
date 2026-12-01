"use client";

import { useState, useRef, useEffect, useMemo, useId } from "react";
import { naira } from "@/lib/data";

export interface PromptOption {
  id: string;
  slug?: string;
  title: string;
  category?: string;
  model_name?: string;
  is_free?: boolean;
  price_kobo?: number;
  status?: string;
  tags?: string[];
}

interface SearchablePromptSelectProps {
  prompts: PromptOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  disabled?: boolean;
  className?: string;
}

export default function SearchablePromptSelect({
  prompts,
  selectedId,
  onSelect,
  disabled = false,
  className = "",
}: SearchablePromptSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();

  // Find currently selected prompt
  const selectedPrompt = useMemo(
    () => prompts.find((p) => p.id === selectedId),
    [prompts, selectedId]
  );

  // Filter prompts by title, slug, category, model_name, and tags
  const filteredPrompts = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) return prompts;

    return prompts.filter((p) => {
      const title = p.title || "";
      const slug = p.slug || "";
      const category = p.category || "";
      const model = p.model_name || "Seedance 2.5";
      const tags = Array.isArray(p.tags) ? p.tags.join(" ") : "";

      const haystack = `${title} ${slug} ${category} ${model} ${tags}`.toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [prompts, searchQuery]);

  // Keep highlighted index within bounds when filtered results change
  useEffect(() => {
    setHighlightedIndex(0);
  }, [searchQuery]);

  // Auto-focus search input when opening
  useEffect(() => {
    if (isOpen) {
      // Small timeout ensures element is mounted and visible
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 30);
      return () => clearTimeout(timer);
    } else {
      setSearchQuery("");
      setHighlightedIndex(0);
    }
  }, [isOpen]);

  // Close when clicking outside
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Scroll highlighted item into view
  useEffect(() => {
    if (!isOpen || !listboxRef.current) return;
    const items = listboxRef.current.querySelectorAll<HTMLLIElement>("[role='option']");
    const activeItem = items[highlightedIndex];
    if (activeItem) {
      activeItem.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex, isOpen]);

  const handleSelect = (id: string) => {
    onSelect(id);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          filteredPrompts.length > 0 ? (prev + 1) % filteredPrompts.length : 0
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          filteredPrompts.length > 0
            ? (prev - 1 + filteredPrompts.length) % filteredPrompts.length
            : 0
        );
        break;
      case "Enter":
        e.preventDefault();
        if (filteredPrompts[highlightedIndex]) {
          handleSelect(filteredPrompts[highlightedIndex].id);
        }
        break;
      case "Escape":
      case "Tab":
        setIsOpen(false);
        break;
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled || prompts.length === 0}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`group mt-1.5 flex w-full items-center justify-between rounded-xl border border-line bg-subtle px-3.5 py-2.5 text-left text-ink outline-none transition focus:border-accent focus:ring-1 focus:ring-accent ${
          disabled || prompts.length === 0 ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:border-accent/50"
        }`}
      >
        <div className="flex-1 min-w-0 pr-2">
          {selectedPrompt ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
              <span className="truncate text-sm font-medium text-ink">
                {selectedPrompt.title}
              </span>
              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                <span className="rounded-md border border-line bg-card px-1.5 py-0.5 text-[10px] font-medium text-mute">
                  {selectedPrompt.model_name || "Seedance 2.5"}
                </span>
                <span className="text-[11px] text-mute hidden sm:inline">•</span>
                <span className="text-[11px] text-mute truncate max-w-[120px]">
                  {selectedPrompt.category}
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                    selectedPrompt.is_free
                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                      : "bg-accent/10 text-accent"
                  }`}
                >
                  {selectedPrompt.is_free ? "Free" : naira(selectedPrompt.price_kobo || 0)}
                </span>
              </div>
            </div>
          ) : (
            <span className="text-sm text-mute">
              {prompts.length === 0 ? "No prompts available" : "Select a target prompt..."}
            </span>
          )}
        </div>

        {/* Chevron Icon */}
        <div className="flex items-center text-mute group-hover:text-ink transition shrink-0 pl-1">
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
            className={`transition-transform duration-200 ${isOpen ? "rotate-180 text-accent" : ""}`}
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </button>

      {/* Floating Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-line bg-card shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          {/* Search Header */}
          <div className="p-2 border-b border-line bg-subtle/30">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-mute pointer-events-none">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </span>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search prompt title, model, category, slug..."
                className="w-full rounded-lg border border-line bg-card pl-9 pr-8 py-2 text-base sm:text-xs text-ink outline-none transition focus:border-accent focus:ring-1 focus:ring-accent"
                aria-label="Search target prompt"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-xs text-mute hover:text-ink hover:bg-subtle transition"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="mt-1.5 px-1 flex items-center justify-between text-[11px] text-mute">
              <span>
                {filteredPrompts.length === prompts.length
                  ? `${prompts.length} prompts`
                  : `${filteredPrompts.length} of ${prompts.length} matching`}
              </span>
              <span className="hidden sm:inline text-[10px] text-mute/80">
                Use ↑↓ to navigate, Enter to select
              </span>
            </div>
          </div>

          {/* Listbox */}
          <ul
            id={listboxId}
            ref={listboxRef}
            role="listbox"
            tabIndex={-1}
            className="max-h-60 sm:max-h-72 overflow-y-auto divide-y divide-line/40 py-1"
          >
            {filteredPrompts.length === 0 ? (
              <li className="px-4 py-6 text-center text-xs text-mute">
                <p>No prompts match &ldquo;{searchQuery}&rdquo;</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="mt-2 text-xs font-semibold text-accent hover:underline"
                >
                  Reset search
                </button>
              </li>
            ) : (
              filteredPrompts.map((p, index) => {
                const isSelected = p.id === selectedId;
                const isHighlighted = index === highlightedIndex;

                return (
                  <li
                    key={p.id}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(p.id)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={`flex items-center justify-between px-3.5 py-2.5 text-xs transition cursor-pointer ${
                      isSelected
                        ? "bg-accent/10 text-accent font-medium"
                        : isHighlighted
                        ? "bg-subtle/80 text-ink"
                        : "text-ink hover:bg-subtle/50"
                    }`}
                  >
                    <div className="flex-1 min-w-0 pr-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium text-ink truncate">
                          {p.title}
                        </span>
                        {p.slug && (
                          <span className="text-[10px] text-mute font-mono">
                            /{p.slug}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-2 flex-wrap">
                        <span className="rounded border border-line bg-subtle px-1.5 py-0.2 text-[10px] text-mute">
                          {p.model_name || "Seedance 2.5"}
                        </span>
                        <span className="text-[11px] text-mute">
                          {p.category}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.2 text-[10px] font-semibold ${
                            p.is_free
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                              : "text-ink"
                          }`}
                        >
                          {p.is_free ? "Free" : naira(p.price_kobo || 0)}
                        </span>
                      </div>
                    </div>

                    {/* Selected Checkmark Indicator */}
                    {isSelected && (
                      <span className="shrink-0 text-accent pl-2" aria-hidden="true">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
