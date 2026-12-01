-- ==============================================================================
-- PROMPT LIBRARY BY DICKSONGRAFIKS
-- SUPABASE SCHEMA & SECURITY POLICIES
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. PROMPTS TABLE (Metadata)
CREATE TABLE IF NOT EXISTS public.prompts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    tags TEXT[] NOT NULL DEFAULT '{}',
    preview_video_url TEXT NOT NULL,
    thumbnail_url TEXT,
    is_free BOOLEAN NOT NULL DEFAULT false,
    price_kobo BIGINT NOT NULL DEFAULT 0,
    has_character_sheet BOOLEAN NOT NULL DEFAULT false,
    downloads_count INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. PROMPT_CONTENTS TABLE (Sensitive full prompt text)
CREATE TABLE IF NOT EXISTS public.prompt_contents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prompt_id UUID NOT NULL REFERENCES public.prompts(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    character_sheet_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT prompt_contents_prompt_id_key UNIQUE (prompt_id)
);

-- 4. PURCHASES TABLE (Guest purchases & promo redemptions)
CREATE TABLE IF NOT EXISTS public.purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prompt_id UUID REFERENCES public.prompts(id) ON DELETE SET NULL,
    prompt_slug TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    reference TEXT UNIQUE NOT NULL,
    amount_kobo BIGINT NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'NGN',
    payment_method TEXT NOT NULL DEFAULT 'paystack' CHECK (payment_method IN ('paystack', 'promo_code', 'free')),
    status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('pending', 'paid', 'failed')),
    access_token TEXT UNIQUE NOT NULL,
    access_token_expires_at TIMESTAMPTZ NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. PROMO_CODES TABLE (Admin-managed promotional access codes)
CREATE TABLE IF NOT EXISTS public.promo_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    prompt_id UUID REFERENCES public.prompts(id) ON DELETE CASCADE,
    max_uses INTEGER NOT NULL DEFAULT 1,
    uses_count INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. ADMIN_USERS TABLE (Authorized dashboard administrators)
CREATE TABLE IF NOT EXISTS public.admin_users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_prompts_slug ON public.prompts (slug);
CREATE INDEX IF NOT EXISTS idx_prompts_status ON public.prompts (status);
CREATE INDEX IF NOT EXISTS idx_prompts_created_at ON public.prompts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prompt_contents_prompt_id ON public.prompt_contents (prompt_id);
CREATE INDEX IF NOT EXISTS idx_purchases_reference ON public.purchases (reference);
CREATE INDEX IF NOT EXISTS idx_purchases_customer_email ON public.purchases (customer_email);
CREATE INDEX IF NOT EXISTS idx_purchases_access_token ON public.purchases (access_token);
CREATE INDEX IF NOT EXISTS idx_promo_codes_code ON public.promo_codes (upper(code));

-- 8. AUTOMATIC UPDATED_AT TIMESTAMP TRIGGER
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_prompts_updated_at ON public.prompts;
CREATE TRIGGER set_prompts_updated_at
    BEFORE UPDATE ON public.prompts
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_prompt_contents_updated_at ON public.prompt_contents;
CREATE TRIGGER set_prompt_contents_updated_at
    BEFORE UPDATE ON public.prompt_contents
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- 9. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prompt_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Helper function: Check if current user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (
        auth.role() = 'service_role' OR
        EXISTS (
            SELECT 1 FROM public.admin_users
            WHERE id = auth.uid()
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Prompts Policies
DROP POLICY IF EXISTS "Public can view published prompts" ON public.prompts;
CREATE POLICY "Public can view published prompts"
    ON public.prompts FOR SELECT
    USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Admins have full access to prompts" ON public.prompts;
CREATE POLICY "Admins have full access to prompts"
    ON public.prompts FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Prompt Contents Policies
-- IMPORTANT: Public can ONLY view content for free published prompts!
DROP POLICY IF EXISTS "Public can view free published prompt contents" ON public.prompt_contents;
CREATE POLICY "Public can view free published prompt contents"
    ON public.prompt_contents FOR SELECT
    USING (
        public.is_admin() OR
        EXISTS (
            SELECT 1 FROM public.prompts p
            WHERE p.id = prompt_contents.prompt_id
              AND p.is_free = true
              AND p.status = 'published'
        )
    );

DROP POLICY IF EXISTS "Admins have full access to prompt contents" ON public.prompt_contents;
CREATE POLICY "Admins have full access to prompt contents"
    ON public.prompt_contents FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Purchases Policies (Server-managed or Admin view only)
DROP POLICY IF EXISTS "Admins can view purchases" ON public.purchases;
CREATE POLICY "Admins can view purchases"
    ON public.purchases FOR SELECT
    USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can manage purchases" ON public.purchases;
CREATE POLICY "Admins can manage purchases"
    ON public.purchases FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Promo Codes Policies
DROP POLICY IF EXISTS "Admins can manage promo codes" ON public.promo_codes;
CREATE POLICY "Admins can manage promo codes"
    ON public.promo_codes FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Admin Users Policies
DROP POLICY IF EXISTS "Admins can view admin list" ON public.admin_users;
CREATE POLICY "Admins can view admin list"
    ON public.admin_users FOR SELECT
    USING (public.is_admin());
