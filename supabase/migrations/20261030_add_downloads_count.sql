-- ==============================================================================
-- SCENECUE — MIGRATION: DOWNLOADS COUNT FOR POPULARITY TRACKING
-- Safe, idempotent migration to record download metrics per prompt.
-- Fully backwards-compatible; application falls back safely if unapplied.
-- ==============================================================================

-- 1. Add optional downloads_count to prompts table
ALTER TABLE public.prompts
ADD COLUMN IF NOT EXISTS downloads_count INTEGER NOT NULL DEFAULT 0;

-- 2. Performance index on downloads_count
CREATE INDEX IF NOT EXISTS idx_prompts_downloads_count ON public.prompts (downloads_count DESC);
