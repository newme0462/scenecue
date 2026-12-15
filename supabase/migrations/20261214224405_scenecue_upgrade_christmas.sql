-- ==============================================================================
-- SCENECUE MAJOR PLATFORM UPGRADE & CHRISTMAS EXPERIENCE
-- Additive, non-destructive migration for Staging & Production
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. ADDITIVE METADATA ON EXISTING PROMPTS TABLE
-- ------------------------------------------------------------------------------
ALTER TABLE public.prompts
  ADD COLUMN IF NOT EXISTS genre TEXT,
  ADD COLUMN IF NOT EXISTS duration_seconds INTEGER,
  ADD COLUMN IF NOT EXISTS aspect_ratio TEXT,
  ADD COLUMN IF NOT EXISTS is_seasonal_featured BOOLEAN NOT NULL DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'prompts_duration_seconds_pos'
  ) THEN
    ALTER TABLE public.prompts
      ADD CONSTRAINT prompts_duration_seconds_pos CHECK (duration_seconds IS NULL OR duration_seconds > 0);
  END IF;
END $$;

-- Allow 'asset_unlock' in credit_ledger.entry_type
ALTER TABLE public.credit_ledger DROP CONSTRAINT IF EXISTS credit_ledger_entry_type_check;
ALTER TABLE public.credit_ledger
  ADD CONSTRAINT credit_ledger_entry_type_check CHECK (
    entry_type IN (
      'credit_purchase',
      'subscription_allocation',
      'prompt_unlock',
      'collection_unlock',
      'asset_unlock',
      'credit_expiration',
      'admin_adjustment',
      'refund_adjustment',
      'promo_grant'
    )
  );

-- ------------------------------------------------------------------------------
-- 2. SEASONAL THEMES (Admin-managed, Africa/Lagos default scheduling)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seasonal_themes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) >= 2),
  is_active BOOLEAN NOT NULL DEFAULT false,
  eyebrow TEXT NOT NULL DEFAULT 'THE SEASON OF IMAGINATION',
  headline TEXT NOT NULL,
  subtext TEXT NOT NULL,
  primary_cta_label TEXT NOT NULL DEFAULT 'Explore Animations',
  primary_cta_href TEXT NOT NULL DEFAULT '/#browse',
  secondary_cta_label TEXT NOT NULL DEFAULT 'Explore Agent Skills',
  secondary_cta_href TEXT NOT NULL DEFAULT '/agent-skills',
  hero_image_url TEXT,
  logo_url TEXT,
  enable_snowfall BOOLEAN NOT NULL DEFAULT true,
  decoration_intensity TEXT NOT NULL DEFAULT 'subtle' CHECK (decoration_intensity IN ('minimal', 'subtle', 'festive')),
  show_santa_hat BOOLEAN NOT NULL DEFAULT true,
  featured_categories TEXT[] NOT NULL DEFAULT '{}',
  featured_tags TEXT[] NOT NULL DEFAULT '{}',
  timezone TEXT NOT NULL DEFAULT 'Africa/Lagos',
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_seasonal_themes_active
  ON public.seasonal_themes (is_active, starts_at, expires_at);

INSERT INTO public.seasonal_themes (
  slug,
  name,
  is_active,
  eyebrow,
  headline,
  subtext,
  primary_cta_label,
  primary_cta_href,
  secondary_cta_label,
  secondary_cta_href,
  enable_snowfall,
  decoration_intensity,
  show_santa_hat,
  featured_categories,
  featured_tags,
  timezone,
  starts_at,
  expires_at
)
VALUES (
  'christmas-2026',
  'Christmas Season 2026',
  true,
  'THE SEASON OF IMAGINATION',
  'Bring Christmas to Life.',
  'Discover magical animation ideas, professional prompts and premium creative assets to make this season unforgettable.',
  'Explore Christmas Animations',
  '/#browse',
  'Discover Agent Skills',
  '/agent-skills',
  true,
  'subtle',
  true,
  ARRAY['3D Animation', 'Fantasy Animation', 'Cinematic Animation'],
  ARRAY['christmas', 'santa', 'holiday', 'Christmas Comedy', 'Santa Claus'],
  'Africa/Lagos',
  '2026-12-01T00:00:00+01:00'::timestamptz,
  '2027-01-01T00:00:00+01:00'::timestamptz
)
ON CONFLICT (slug) DO NOTHING;

-- ------------------------------------------------------------------------------
-- 3. AGENT SKILLS MARKETPLACE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.agent_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) >= 2),
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT,
  price_kobo INTEGER NOT NULL DEFAULT 1000000 CHECK (price_kobo >= 0),
  regular_price_kobo INTEGER CHECK (regular_price_kobo IS NULL OR regular_price_kobo >= 0),
  currency TEXT NOT NULL DEFAULT 'NGN',
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  supported_workflows JSONB NOT NULL DEFAULT '[]'::jsonb,
  compatibility JSONB NOT NULL DEFAULT '[]'::jsonb,
  preview_examples JSONB NOT NULL DEFAULT '[]'::jsonb,
  usage_instructions TEXT NOT NULL DEFAULT '',
  licensing_terms TEXT NOT NULL DEFAULT 'Single-creator commercial & personal use license. Redistribution or resale of the instruction file is prohibited.',
  file_format TEXT NOT NULL DEFAULT 'SKILL.md',
  current_version TEXT NOT NULL DEFAULT '1.0.0',
  storage_bucket TEXT NOT NULL DEFAULT 'protected-skills',
  storage_path TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  is_flagship BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  downloads_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agent_skills_status_sort
  ON public.agent_skills (status, sort_order ASC, created_at DESC);

CREATE TABLE IF NOT EXISTS public.agent_skill_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  skill_id UUID NOT NULL REFERENCES public.agent_skills(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  release_notes TEXT NOT NULL DEFAULT '',
  file_format TEXT NOT NULL DEFAULT 'SKILL.md',
  storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (skill_id, version)
);

CREATE INDEX IF NOT EXISTS idx_agent_skill_versions_skill
  ON public.agent_skill_versions (skill_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.agent_skill_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.agent_skills(id) ON DELETE RESTRICT,
  buyer_email TEXT NOT NULL,
  paystack_reference TEXT UNIQUE NOT NULL,
  amount_kobo INTEGER NOT NULL CHECK (amount_kobo >= 0),
  currency TEXT NOT NULL DEFAULT 'NGN',
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  granted_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agent_skill_purchases_user
  ON public.agent_skill_purchases (user_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS uq_agent_skill_purchases_paid
  ON public.agent_skill_purchases (user_id, skill_id)
  WHERE payment_status = 'paid';

-- Seed Flagship Skill as unpublished DRAFT (awaiting approved SKILL.md content)
INSERT INTO public.agent_skills (
  slug,
  name,
  tagline,
  description,
  price_kobo,
  regular_price_kobo,
  currency,
  features,
  supported_workflows,
  compatibility,
  usage_instructions,
  file_format,
  current_version,
  status,
  is_flagship,
  is_featured,
  sort_order
)
VALUES (
  'scenecue-animation-director-pro',
  'SceneCue Animation Director Pro',
  'Your Personal AI Animation Director.',
  'Transform simple ideas, stories and reference images into professionally directed AI animation prompts with advanced creative direction, cinematic storytelling, natural dialogue and technical precision.',
  1000000,
  1500000,
  'NGN',
  '[
    "Text-to-video & Image-to-video prompting",
    "Creative storytelling, comedy, action & emotional arcs",
    "Character consistency & facial expression direction",
    "Natural dialogue & realistic voice direction",
    "Cinematic camera movement, lighting & animation physics",
    "Multi-shot & continuous-shot storyboarding",
    "Model-specific prompt adaptation & quality-control rules",
    "Supports 3D, stylized film, anime, claymation, stop-motion & 2D"
  ]'::jsonb,
  '[
    "Text-to-Video",
    "Image-to-Video",
    "Multi-Shot Storyboarding",
    "Commercial & Ad Direction",
    "Character Consistency"
  ]'::jsonb,
  '[
    "Claude (Skills / Projects / System Instructions)",
    "ChatGPT (Custom GPTs / File Upload)",
    "Gemini (Gems / System Instructions)",
    "Cursor / Windsurf / Antigravity"
  ]'::jsonb,
  '1. Download your SKILL.md file from My Skills.\n2. Upload or paste the instruction file into your compatible AI assistant.\n3. Describe your animation idea or attach a reference image.\n4. Copy the generated director-grade prompt into your preferred AI video generator.',
  'SKILL.md',
  '1.0.0',
  'draft',
  true,
  true,
  1
)
ON CONFLICT (slug) DO NOTHING;

-- ------------------------------------------------------------------------------
-- 4. SCENECUE ASSET STORE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.creative_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title TEXT NOT NULL CHECK (char_length(btrim(title)) >= 2),
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('characters', 'backgrounds', 'props', 'expressions', 'storyboards', 'objects')),
  animation_style TEXT NOT NULL DEFAULT '3D Animation',
  asset_type TEXT NOT NULL DEFAULT 'individual' CHECK (asset_type IN ('individual', 'pack')),
  cover_image_url TEXT,
  preview_gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
  included_files JSONB NOT NULL DEFAULT '[]'::jsonb,
  file_formats TEXT[] NOT NULL DEFAULT ARRAY['PNG'],
  resolution TEXT,
  asset_count INTEGER NOT NULL DEFAULT 1 CHECK (asset_count >= 1),
  recommended_use_cases TEXT[] NOT NULL DEFAULT '{}',
  identity_prompt TEXT,
  licensing_terms TEXT NOT NULL DEFAULT 'Commercial & personal AI animation production license. Redistribution or resale of raw asset files is prohibited.',
  credit_cost INTEGER NOT NULL DEFAULT 5 CHECK (credit_cost >= 0),
  is_free BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_christmas BOOLEAN NOT NULL DEFAULT false,
  storage_bucket TEXT NOT NULL DEFAULT 'protected-assets',
  storage_path TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  downloads_count INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_creative_assets_status_cat
  ON public.creative_assets (status, category, sort_order ASC, created_at DESC);

CREATE TABLE IF NOT EXISTS public.asset_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES public.creative_assets(id) ON DELETE RESTRICT,
  buyer_email TEXT NOT NULL,
  origin_reference TEXT UNIQUE NOT NULL,
  credits_spent INTEGER NOT NULL DEFAULT 0 CHECK (credits_spent >= 0),
  unlock_source TEXT NOT NULL DEFAULT 'credits' CHECK (unlock_source IN ('credits', 'free', 'admin', 'promo')),
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, asset_id)
);

CREATE INDEX IF NOT EXISTS idx_asset_purchases_user
  ON public.asset_purchases (user_id, granted_at DESC);

-- ------------------------------------------------------------------------------
-- 5. CURATED AI TOOLS DIRECTORY & PROMPT ASSOCIATIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_tools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) >= 2),
  website_url TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'AI Video Generators',
    'AI Image Generators',
    'AI Video Upscalers',
    'AI Voice Generators',
    'AI Sound and Music Tools',
    'AI Video Editors'
  )),
  where_to_use_category TEXT,
  short_description TEXT NOT NULL DEFAULT '',
  what_you_can_do TEXT,
  logo_url TEXT,
  fallback_initials TEXT NOT NULL DEFAULT 'AI',
  pricing_tier TEXT NOT NULL DEFAULT 'freemium' CHECK (pricing_tier IN ('free', 'freemium', 'paid')),
  free_tier_details TEXT NOT NULL DEFAULT '',
  paid_tier_details TEXT,
  supported_models JSONB NOT NULL DEFAULT '[]'::jsonb,
  capabilities TEXT[] NOT NULL DEFAULT '{}',
  max_duration_seconds INTEGER CHECK (max_duration_seconds IS NULL OR max_duration_seconds > 0),
  limitations TEXT,
  last_verified_at DATE NOT NULL DEFAULT CURRENT_DATE,
  show_in_where_to_use BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  click_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_tools_active_cat
  ON public.ai_tools (is_active, category, sort_order ASC);

CREATE TABLE IF NOT EXISTS public.prompt_tool_associations (
  prompt_id UUID NOT NULL REFERENCES public.prompts(id) ON DELETE CASCADE,
  tool_id UUID NOT NULL REFERENCES public.ai_tools(id) ON DELETE CASCADE,
  recommended_model TEXT,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (prompt_id, tool_id)
);

CREATE INDEX IF NOT EXISTS idx_prompt_tool_assoc_tool
  ON public.prompt_tool_associations (tool_id);

-- ------------------------------------------------------------------------------
-- 6. PRODUCT DOWNLOAD & TOOL CLICK TELEMETRY
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_downloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  product_type TEXT NOT NULL CHECK (product_type IN ('prompt', 'skill', 'asset', 'tool_click')),
  product_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_downloads_type_id
  ON public.product_downloads (product_type, product_id, created_at DESC);

-- ------------------------------------------------------------------------------
-- 7. UPDATED_AT TRIGGERS
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_seasonal_themes_updated_at ON public.seasonal_themes;
CREATE TRIGGER set_seasonal_themes_updated_at
  BEFORE UPDATE ON public.seasonal_themes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_agent_skills_updated_at ON public.agent_skills;
CREATE TRIGGER set_agent_skills_updated_at
  BEFORE UPDATE ON public.agent_skills
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_agent_skill_purchases_updated_at ON public.agent_skill_purchases;
CREATE TRIGGER set_agent_skill_purchases_updated_at
  BEFORE UPDATE ON public.agent_skill_purchases
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_creative_assets_updated_at ON public.creative_assets;
CREATE TRIGGER set_creative_assets_updated_at
  BEFORE UPDATE ON public.creative_assets
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_ai_tools_updated_at ON public.ai_tools;
CREATE TRIGGER set_ai_tools_updated_at
  BEFORE UPDATE ON public.ai_tools
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY & GRANTS
-- ------------------------------------------------------------------------------
ALTER TABLE public.seasonal_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_skill_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_skill_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creative_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_tools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prompt_tool_associations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_downloads ENABLE ROW LEVEL SECURITY;

-- Public read policies
DROP POLICY IF EXISTS "Public can view active seasonal themes" ON public.seasonal_themes;
CREATE POLICY "Public can view active seasonal themes"
  ON public.seasonal_themes FOR SELECT TO anon, authenticated
  USING (is_active = true OR EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Public can view published agent skills" ON public.agent_skills;
CREATE POLICY "Public can view published agent skills"
  ON public.agent_skills FOR SELECT TO anon, authenticated
  USING (status = 'published' OR EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Public can view published skill versions" ON public.agent_skill_versions;
CREATE POLICY "Public can view published skill versions"
  ON public.agent_skill_versions FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.agent_skills s
      WHERE s.id = agent_skill_versions.skill_id
        AND (s.status = 'published' OR EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())))
    )
  );

DROP POLICY IF EXISTS "Customers view own skill purchases" ON public.agent_skill_purchases;
CREATE POLICY "Customers view own skill purchases"
  ON public.agent_skill_purchases FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Public can view published assets" ON public.creative_assets;
CREATE POLICY "Public can view published assets"
  ON public.creative_assets FOR SELECT TO anon, authenticated
  USING (status = 'published' OR EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Customers view own asset purchases" ON public.asset_purchases;
CREATE POLICY "Customers view own asset purchases"
  ON public.asset_purchases FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Public can view active ai tools" ON public.ai_tools;
CREATE POLICY "Public can view active ai tools"
  ON public.ai_tools FOR SELECT TO anon, authenticated
  USING (is_active = true OR EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Public can view prompt tool associations" ON public.prompt_tool_associations;
CREATE POLICY "Public can view prompt tool associations"
  ON public.prompt_tool_associations FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins view product downloads" ON public.product_downloads;
CREATE POLICY "Admins view product downloads"
  ON public.product_downloads FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

-- Revoke client writes on all new tables (managed via server/service_role API routes)
REVOKE INSERT, UPDATE, DELETE ON public.seasonal_themes FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.agent_skills FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.agent_skill_versions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.agent_skill_purchases FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.creative_assets FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.asset_purchases FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.ai_tools FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.prompt_tool_associations FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.product_downloads FROM anon, authenticated;

-- ------------------------------------------------------------------------------
-- 9. ATOMIC CREDIT PURCHASE RPC FOR ASSETS (SERVICE ROLE ONLY)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.spend_credits_for_asset(
  p_user_id UUID,
  p_user_email TEXT,
  p_asset_id UUID,
  p_credit_cost INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet RECORD;
  v_existing_id UUID;
  v_total_available INTEGER;
  v_remaining_to_spend INTEGER;
  v_alloc RECORD;
  v_take INTEGER;
  v_spent_sub INTEGER := 0;
  v_spent_promo INTEGER := 0;
  v_spent_purchased INTEGER := 0;
  v_source_label TEXT;
  v_new_total INTEGER;
  v_ref TEXT;
BEGIN
  IF p_credit_cost <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'invalid_cost', 'error', 'Credit cost must be positive');
  END IF;

  PERFORM public.expire_user_credits(p_user_id);

  SELECT * INTO v_wallet
  FROM public.credit_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  SELECT id INTO v_existing_id
  FROM public.asset_purchases
  WHERE user_id = p_user_id AND asset_id = p_asset_id
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'already_owned', 'error', 'Asset is already owned');
  END IF;

  v_total_available := v_wallet.purchased_balance + v_wallet.subscription_balance + v_wallet.promo_balance;

  IF v_total_available < p_credit_cost THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'insufficient_credits',
      'available', v_total_available,
      'required', p_credit_cost,
      'shortage', p_credit_cost - v_total_available
    );
  END IF;

  v_remaining_to_spend := p_credit_cost;

  FOR v_alloc IN
    SELECT *
    FROM public.credit_allocations
    WHERE user_id = p_user_id
      AND remaining_credits > 0
      AND (expires_at IS NULL OR expires_at > now())
    ORDER BY expires_at ASC NULLS LAST, created_at ASC
    FOR UPDATE
  LOOP
    EXIT WHEN v_remaining_to_spend <= 0;
    v_take := LEAST(v_alloc.remaining_credits, v_remaining_to_spend);

    UPDATE public.credit_allocations
    SET remaining_credits = remaining_credits - v_take
    WHERE id = v_alloc.id;

    IF v_alloc.source = 'subscription' THEN
      v_spent_sub := v_spent_sub + v_take;
    ELSIF v_alloc.source = 'promo' THEN
      v_spent_promo := v_spent_promo + v_take;
    ELSE
      v_spent_purchased := v_spent_purchased + v_take;
    END IF;

    v_remaining_to_spend := v_remaining_to_spend - v_take;
  END LOOP;

  IF v_remaining_to_spend > 0 THEN
    RAISE EXCEPTION 'Allocation balance mismatch while unlocking asset';
  END IF;

  v_wallet.subscription_balance := GREATEST(0, v_wallet.subscription_balance - v_spent_sub);
  v_wallet.promo_balance := GREATEST(0, v_wallet.promo_balance - v_spent_promo);
  v_wallet.purchased_balance := GREATEST(0, v_wallet.purchased_balance - v_spent_purchased);

  UPDATE public.credit_wallets
  SET subscription_balance = v_wallet.subscription_balance,
      promo_balance = v_wallet.promo_balance,
      purchased_balance = v_wallet.purchased_balance,
      updated_at = now()
  WHERE user_id = p_user_id;

  v_new_total := v_wallet.purchased_balance + v_wallet.subscription_balance + v_wallet.promo_balance;
  v_ref := 'AST_CRD_' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));

  IF (CASE WHEN v_spent_sub > 0 THEN 1 ELSE 0 END + CASE WHEN v_spent_promo > 0 THEN 1 ELSE 0 END + CASE WHEN v_spent_purchased > 0 THEN 1 ELSE 0 END) > 1 THEN
    v_source_label := 'mixed';
  ELSIF v_spent_sub > 0 THEN
    v_source_label := 'subscription';
  ELSIF v_spent_promo > 0 THEN
    v_source_label := 'promo';
  ELSE
    v_source_label := 'purchased';
  END IF;

  INSERT INTO public.asset_purchases (
    user_id, asset_id, buyer_email, origin_reference, credits_spent, unlock_source, granted_at
  ) VALUES (
    p_user_id, p_asset_id, lower(btrim(p_user_email)), v_ref, p_credit_cost, 'credits', now()
  );

  INSERT INTO public.credit_ledger (
    user_id, entry_type, source, amount, balance_after,
    purchased_balance_after, subscription_balance_after, promo_balance_after,
    reference, reason, metadata
  ) VALUES (
    p_user_id, 'asset_unlock', v_source_label, -p_credit_cost, v_new_total,
    v_wallet.purchased_balance, v_wallet.subscription_balance, v_wallet.promo_balance,
    v_ref, 'Unlocked creative asset using SceneCue credits',
    jsonb_build_object(
      'asset_id', p_asset_id,
      'spent_subscription', v_spent_sub,
      'spent_promo', v_spent_promo,
      'spent_purchased', v_spent_purchased
    )
  );

  RETURN jsonb_build_object(
    'ok', true,
    'reference', v_ref,
    'credits_spent', p_credit_cost,
    'total_balance', v_new_total,
    'purchased_balance', v_wallet.purchased_balance,
    'subscription_balance', v_wallet.subscription_balance,
    'promo_balance', v_wallet.promo_balance
  );
END;
$$;

REVOKE ALL ON FUNCTION public.spend_credits_for_asset(UUID, TEXT, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.spend_credits_for_asset(UUID, TEXT, UUID, INTEGER) TO service_role;

COMMIT;
