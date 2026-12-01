-- ==============================================================================
-- SCENECUE — MIGRATION: OPTIONAL CHARACTER SHEET FOR PREMIUM PROMPTS
-- Safe, idempotent migration that preserves all existing records and policies.
-- ==============================================================================

-- 1. Add optional character_sheet_url to prompt_contents table
-- Secured by existing Row Level Security (RLS) on prompt_contents:
-- Public visitors CANNOT select from prompt_contents for premium prompts.
ALTER TABLE public.prompt_contents
ADD COLUMN IF NOT EXISTS character_sheet_url TEXT;

-- 2. Add public metadata flag has_character_sheet to prompts table
-- Allows catalog and prompt pages to display the "Includes Character Sheet" badge
-- without exposing the underlying image URL prior to purchase/redemption.
ALTER TABLE public.prompts
ADD COLUMN IF NOT EXISTS has_character_sheet BOOLEAN NOT NULL DEFAULT false;

-- 3. Performance index on has_character_sheet
CREATE INDEX IF NOT EXISTS idx_prompts_has_character_sheet ON public.prompts (has_character_sheet);

-- 4. Automatically sync has_character_sheet based on prompt_contents.character_sheet_url
-- (Optional helper to backfill existing records if any)
UPDATE public.prompts p
SET has_character_sheet = true
FROM public.prompt_contents pc
WHERE pc.prompt_id = p.id
  AND pc.character_sheet_url IS NOT NULL
  AND btrim(pc.character_sheet_url) != ''
  AND p.is_free = false;
