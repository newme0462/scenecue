-- ==============================================================================
-- SCENECUE 2.0 — NON-DESTRUCTIVE ADDITIVE DATABASE MIGRATION
-- Preserves all existing tables, columns, customers, purchases, and RLS policies.
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. ADDITIVE COLUMNS ON EXISTING TABLES
-- ------------------------------------------------------------------------------
ALTER TABLE public.prompts
  ADD COLUMN IF NOT EXISTS credit_cost INTEGER,
  ADD COLUMN IF NOT EXISTS credit_override BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS early_access_pro BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS needs_credit_review BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS downloads_count INTEGER NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'prompts_credit_cost_nonneg'
  ) THEN
    ALTER TABLE public.prompts
      ADD CONSTRAINT prompts_credit_cost_nonneg CHECK (credit_cost IS NULL OR credit_cost >= 0);
  END IF;
END $$;

-- Flag any existing non-free prompt whose price is not an exact multiple of ₦100 (10000 kobo)
UPDATE public.prompts
SET needs_credit_review = true
WHERE is_free = false AND (price_kobo % 10000) <> 0;

ALTER TABLE public.customer_entitlements
  ADD COLUMN IF NOT EXISTS unlock_source TEXT NOT NULL DEFAULT 'purchase',
  ADD COLUMN IF NOT EXISTS credits_spent INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS collection_id UUID;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'customer_entitlements_unlock_source_chk'
  ) THEN
    ALTER TABLE public.customer_entitlements
      ADD CONSTRAINT customer_entitlements_unlock_source_chk
      CHECK (unlock_source IN ('purchase', 'credits', 'collection', 'promo', 'admin'));
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 2. PRICING SETTINGS (Admin-configurable credit pricing & volume tiers)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pricing_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  credit_price_kobo INTEGER NOT NULL DEFAULT 10000 CHECK (credit_price_kobo > 0),
  min_credit_purchase INTEGER NOT NULL DEFAULT 5 CHECK (min_credit_purchase >= 1),
  max_credit_purchase INTEGER NOT NULL DEFAULT 5000 CHECK (max_credit_purchase >= min_credit_purchase),
  volume_discounts JSONB NOT NULL DEFAULT '[
    {"min": 5, "max": 49, "unit_price_kobo": 10000, "discount_percent": 0},
    {"min": 50, "max": 99, "unit_price_kobo": 9000, "discount_percent": 10},
    {"min": 100, "max": 249, "unit_price_kobo": 8500, "discount_percent": 15},
    {"min": 250, "max": null, "unit_price_kobo": 8000, "discount_percent": 20}
  ]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.pricing_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------------------------
-- 3. MEMBERSHIP PLANS (Explorer, Pro Monthly, Future Pro Annual)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.membership_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  billing_interval TEXT NOT NULL CHECK (billing_interval IN ('free', 'monthly', 'annual')),
  price_kobo INTEGER NOT NULL DEFAULT 0 CHECK (price_kobo >= 0),
  monthly_credits INTEGER NOT NULL DEFAULT 0 CHECK (monthly_credits >= 0),
  paystack_plan_code TEXT,
  paystack_plan_code_test TEXT,
  benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.membership_plans (id, name, slug, billing_interval, price_kobo, monthly_credits, benefits, is_active, is_featured)
VALUES
  (
    'explorer',
    'SceneCue Explorer',
    'explorer',
    'free',
    0,
    0,
    '[
      "Access to all free prompts",
      "Browse the entire prompt library",
      "Watch all video previews",
      "Save favourite prompts",
      "Access the Where to Use directory",
      "Purchase individual prompts or credits",
      "Permanent access to unlocked prompts & assets"
    ]'::jsonb,
    true,
    false
  ),
  (
    'pro_monthly',
    'SceneCue Pro',
    'pro-monthly',
    'monthly',
    499900,
    75,
    '[
      "75 credits every successful monthly billing cycle",
      "₦7,500 in nominal monthly prompt value (~33% savings)",
      "Access to Pro-included exclusive prompt collections",
      "Early access to selected new prompts",
      "All Explorer benefits included",
      "Buy additional non-expiring credits anytime",
      "Permanent access to all unlocked prompts"
    ]'::jsonb,
    true,
    true
  ),
  (
    'pro_annual',
    'SceneCue Pro Annual',
    'pro-annual',
    'annual',
    4999000,
    75,
    '[
      "75 credits every month for 12 months",
      "Exclusive Pro collections & early access",
      "Annual billing savings"
    ]'::jsonb,
    false,
    false
  )
ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------------------------
-- 4. CREDIT WALLETS, ALLOCATIONS & LEDGER
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.credit_wallets (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  purchased_balance INTEGER NOT NULL DEFAULT 0 CHECK (purchased_balance >= 0),
  subscription_balance INTEGER NOT NULL DEFAULT 0 CHECK (subscription_balance >= 0),
  promo_balance INTEGER NOT NULL DEFAULT 0 CHECK (promo_balance >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.credit_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('purchased', 'subscription', 'promo', 'admin')),
  initial_credits INTEGER NOT NULL CHECK (initial_credits > 0),
  remaining_credits INTEGER NOT NULL CHECK (remaining_credits >= 0 AND remaining_credits <= initial_credits),
  expires_at TIMESTAMPTZ,
  expired_processed BOOLEAN NOT NULL DEFAULT false,
  reference TEXT,
  subscription_id UUID,
  billing_period_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_credit_allocations_spend_order
  ON public.credit_allocations (user_id, expires_at ASC NULLS LAST, created_at ASC)
  WHERE remaining_credits > 0;

CREATE INDEX IF NOT EXISTS idx_credit_allocations_expiry
  ON public.credit_allocations (expires_at)
  WHERE remaining_credits > 0 AND expires_at IS NOT NULL AND expired_processed = false;

CREATE TABLE IF NOT EXISTS public.credit_purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  buyer_email TEXT NOT NULL,
  credits_quantity INTEGER NOT NULL CHECK (credits_quantity > 0),
  unit_price_kobo INTEGER NOT NULL CHECK (unit_price_kobo > 0),
  discount_percent INTEGER NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  amount_kobo INTEGER NOT NULL CHECK (amount_kobo > 0),
  currency TEXT NOT NULL DEFAULT 'NGN',
  paystack_reference TEXT UNIQUE NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  fulfilled_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_credit_purchase_orders_user
  ON public.credit_purchase_orders (user_id, created_at DESC);

-- ------------------------------------------------------------------------------
-- 5. SUBSCRIPTIONS & BILLING PERIODS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES public.membership_plans(id),
  buyer_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'non_renewing', 'attention', 'cancelled', 'expired')),
  paystack_customer_code TEXT,
  paystack_subscription_code TEXT UNIQUE,
  paystack_email_token TEXT,
  paystack_authorization_code TEXT,
  initial_reference TEXT UNIQUE,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT false,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_subscriptions_user
  ON public.customer_subscriptions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.subscription_billing_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.customer_subscriptions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  paystack_reference TEXT UNIQUE NOT NULL,
  paystack_invoice_code TEXT,
  amount_kobo INTEGER NOT NULL CHECK (amount_kobo >= 0),
  credits_allocated INTEGER NOT NULL DEFAULT 0 CHECK (credits_allocated >= 0),
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'failed', 'refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sub_billing_periods_sub
  ON public.subscription_billing_periods (subscription_id, period_start DESC);

-- ------------------------------------------------------------------------------
-- 6. PREMIUM PROMPT COLLECTIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.prompt_collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) >= 2),
  description TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT,
  cash_price_kobo INTEGER NOT NULL DEFAULT 0 CHECK (cash_price_kobo >= 0),
  credit_price INTEGER NOT NULL DEFAULT 0 CHECK (credit_price >= 0),
  pro_included BOOLEAN NOT NULL DEFAULT false,
  pro_exclusive BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.collection_items (
  collection_id UUID NOT NULL REFERENCES public.prompt_collections(id) ON DELETE CASCADE,
  prompt_id UUID NOT NULL REFERENCES public.prompts(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (collection_id, prompt_id)
);

CREATE TABLE IF NOT EXISTS public.collection_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  collection_id UUID NOT NULL REFERENCES public.prompt_collections(id) ON DELETE CASCADE,
  buyer_email TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('paystack', 'credits', 'pro')),
  paystack_reference TEXT UNIQUE,
  amount_kobo INTEGER NOT NULL DEFAULT 0 CHECK (amount_kobo >= 0),
  credits_spent INTEGER NOT NULL DEFAULT 0 CHECK (credits_spent >= 0),
  payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_collection_purchases_user
  ON public.collection_purchases (user_id, collection_id);

-- ------------------------------------------------------------------------------
-- 7. CREDIT TRANSACTION LEDGER, WEBHOOK EVENTS & ADMIN AUDIT LOGS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.credit_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_type TEXT NOT NULL CHECK (entry_type IN (
    'credit_purchase',
    'subscription_allocation',
    'prompt_unlock',
    'collection_unlock',
    'credit_expiration',
    'admin_adjustment',
    'refund_adjustment',
    'promo_grant'
  )),
  source TEXT NOT NULL CHECK (source IN ('purchased', 'subscription', 'promo', 'admin', 'mixed')),
  amount INTEGER NOT NULL,
  balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
  purchased_balance_after INTEGER NOT NULL DEFAULT 0 CHECK (purchased_balance_after >= 0),
  subscription_balance_after INTEGER NOT NULL DEFAULT 0 CHECK (subscription_balance_after >= 0),
  promo_balance_after INTEGER NOT NULL DEFAULT 0 CHECK (promo_balance_after >= 0),
  prompt_id UUID REFERENCES public.prompts(id) ON DELETE SET NULL,
  collection_id UUID REFERENCES public.prompt_collections(id) ON DELETE SET NULL,
  reference TEXT,
  reason TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_credit_ledger_user
  ON public.credit_ledger (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL DEFAULT 'paystack',
  event_key TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL,
  reference TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  admin_email TEXT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created
  ON public.admin_audit_logs (created_at DESC);

-- ------------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE public.pricing_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_billing_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prompt_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read-only catalog tables
DROP POLICY IF EXISTS "Public can view pricing settings" ON public.pricing_settings;
CREATE POLICY "Public can view pricing settings"
  ON public.pricing_settings FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can view active membership plans" ON public.membership_plans;
CREATE POLICY "Public can view active membership plans"
  ON public.membership_plans FOR SELECT TO anon, authenticated
  USING (is_active = true OR EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Public can view published collections" ON public.prompt_collections;
CREATE POLICY "Public can view published collections"
  ON public.prompt_collections FOR SELECT TO anon, authenticated
  USING (status = 'published' OR EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Public can view published collection items" ON public.collection_items;
CREATE POLICY "Public can view published collection items"
  ON public.collection_items FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.prompt_collections c
      WHERE c.id = collection_items.collection_id
        AND (c.status = 'published' OR EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())))
    )
  );

-- Customer private read-only policies (no client writes)
DROP POLICY IF EXISTS "Customers view own wallet" ON public.credit_wallets;
CREATE POLICY "Customers view own wallet"
  ON public.credit_wallets FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Customers view own credit allocations" ON public.credit_allocations;
CREATE POLICY "Customers view own credit allocations"
  ON public.credit_allocations FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Customers view own credit ledger" ON public.credit_ledger;
CREATE POLICY "Customers view own credit ledger"
  ON public.credit_ledger FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Customers view own credit orders" ON public.credit_purchase_orders;
CREATE POLICY "Customers view own credit orders"
  ON public.credit_purchase_orders FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Customers view own subscriptions" ON public.customer_subscriptions;
CREATE POLICY "Customers view own subscriptions"
  ON public.customer_subscriptions FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Customers view own billing periods" ON public.subscription_billing_periods;
CREATE POLICY "Customers view own billing periods"
  ON public.subscription_billing_periods FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Customers view own collection purchases" ON public.collection_purchases;
CREATE POLICY "Customers view own collection purchases"
  ON public.collection_purchases FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- Admin read policies
DROP POLICY IF EXISTS "Admins view all wallets" ON public.credit_wallets;
CREATE POLICY "Admins view all wallets"
  ON public.credit_wallets FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Admins view all credit ledger" ON public.credit_ledger;
CREATE POLICY "Admins view all credit ledger"
  ON public.credit_ledger FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Admins view payment events" ON public.payment_events;
CREATE POLICY "Admins view payment events"
  ON public.payment_events FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Admins view audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admins view audit logs"
  ON public.admin_audit_logs FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

-- Revoke all write access from anon/authenticated on sensitive tables
REVOKE INSERT, UPDATE, DELETE ON public.credit_wallets FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.credit_allocations FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.credit_ledger FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.credit_purchase_orders FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.customer_subscriptions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.subscription_billing_periods FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.collection_purchases FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.payment_events FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.admin_audit_logs FROM anon, authenticated;

-- ------------------------------------------------------------------------------
-- 9. ATOMIC WALLET & CREDIT TRANSACTION FUNCTIONS (SERVICE ROLE ONLY)
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.expire_user_credits(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expired_total INTEGER := 0;
  v_alloc RECORD;
  v_wallet RECORD;
  v_new_total INTEGER;
BEGIN
  -- Ensure wallet row exists and lock it
  INSERT INTO public.credit_wallets (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.credit_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  FOR v_alloc IN
    SELECT *
    FROM public.credit_allocations
    WHERE user_id = p_user_id
      AND remaining_credits > 0
      AND expires_at IS NOT NULL
      AND expires_at <= now()
      AND expired_processed = false
    ORDER BY expires_at ASC
    FOR UPDATE
  LOOP
    v_expired_total := v_expired_total + v_alloc.remaining_credits;

    UPDATE public.credit_allocations
    SET remaining_credits = 0,
        expired_processed = true
    WHERE id = v_alloc.id;

    IF v_alloc.source = 'subscription' THEN
      v_wallet.subscription_balance := GREATEST(0, v_wallet.subscription_balance - v_alloc.remaining_credits);
    ELSIF v_alloc.source = 'promo' THEN
      v_wallet.promo_balance := GREATEST(0, v_wallet.promo_balance - v_alloc.remaining_credits);
    END IF;

    v_new_total := v_wallet.purchased_balance + v_wallet.subscription_balance + v_wallet.promo_balance;

    INSERT INTO public.credit_ledger (
      user_id, entry_type, source, amount, balance_after,
      purchased_balance_after, subscription_balance_after, promo_balance_after,
      reference, reason
    ) VALUES (
      p_user_id, 'credit_expiration', v_alloc.source, -v_alloc.remaining_credits, v_new_total,
      v_wallet.purchased_balance, v_wallet.subscription_balance, v_wallet.promo_balance,
      v_alloc.reference, 'Monthly subscription credits expired at end of billing period'
    );
  END LOOP;

  IF v_expired_total > 0 THEN
    UPDATE public.credit_wallets
    SET subscription_balance = v_wallet.subscription_balance,
        promo_balance = v_wallet.promo_balance,
        updated_at = now()
    WHERE user_id = p_user_id;
  END IF;

  RETURN v_expired_total;
END;
$$;

CREATE OR REPLACE FUNCTION public.grant_credit_allocation(
  p_user_id UUID,
  p_source TEXT,
  p_credits INTEGER,
  p_expires_at TIMESTAMPTZ,
  p_entry_type TEXT,
  p_reference TEXT,
  p_reason TEXT,
  p_subscription_id UUID DEFAULT NULL,
  p_billing_period_id UUID DEFAULT NULL,
  p_created_by UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet RECORD;
  v_alloc_id UUID;
  v_new_total INTEGER;
BEGIN
  IF p_credits <= 0 THEN
    RAISE EXCEPTION 'Credit grant amount must be positive';
  END IF;

  PERFORM public.expire_user_credits(p_user_id);

  SELECT * INTO v_wallet
  FROM public.credit_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  INSERT INTO public.credit_allocations (
    user_id, source, initial_credits, remaining_credits, expires_at,
    reference, subscription_id, billing_period_id
  ) VALUES (
    p_user_id, p_source, p_credits, p_credits, p_expires_at,
    p_reference, p_subscription_id, p_billing_period_id
  )
  RETURNING id INTO v_alloc_id;

  IF p_source = 'purchased' OR p_source = 'admin' THEN
    v_wallet.purchased_balance := v_wallet.purchased_balance + p_credits;
  ELSIF p_source = 'subscription' THEN
    v_wallet.subscription_balance := v_wallet.subscription_balance + p_credits;
  ELSIF p_source = 'promo' THEN
    v_wallet.promo_balance := v_wallet.promo_balance + p_credits;
  ELSE
    RAISE EXCEPTION 'Invalid credit source: %', p_source;
  END IF;

  UPDATE public.credit_wallets
  SET purchased_balance = v_wallet.purchased_balance,
      subscription_balance = v_wallet.subscription_balance,
      promo_balance = v_wallet.promo_balance,
      updated_at = now()
  WHERE user_id = p_user_id;

  v_new_total := v_wallet.purchased_balance + v_wallet.subscription_balance + v_wallet.promo_balance;

  INSERT INTO public.credit_ledger (
    user_id, entry_type, source, amount, balance_after,
    purchased_balance_after, subscription_balance_after, promo_balance_after,
    reference, reason, metadata, created_by
  ) VALUES (
    p_user_id, p_entry_type, p_source, p_credits, v_new_total,
    v_wallet.purchased_balance, v_wallet.subscription_balance, v_wallet.promo_balance,
    p_reference, p_reason, COALESCE(p_metadata, '{}'::jsonb), p_created_by
  );

  RETURN jsonb_build_object(
    'allocation_id', v_alloc_id,
    'total_balance', v_new_total,
    'purchased_balance', v_wallet.purchased_balance,
    'subscription_balance', v_wallet.subscription_balance,
    'promo_balance', v_wallet.promo_balance
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.spend_credits_for_prompt(
  p_user_id UUID,
  p_user_email TEXT,
  p_prompt_id UUID,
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

  -- Lock wallet & expire any stale subscription credits first
  PERFORM public.expire_user_credits(p_user_id);

  SELECT * INTO v_wallet
  FROM public.credit_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  -- Prevent duplicate unlock
  SELECT id INTO v_existing_id
  FROM public.customer_entitlements
  WHERE user_id = p_user_id AND prompt_id = p_prompt_id
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'already_owned', 'error', 'Prompt is already owned');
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

  -- Consume allocations with nearest expiration first, then non-expiring purchased credits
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
    RAISE EXCEPTION 'Allocation balance mismatch while spending credits';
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
  v_ref := 'CRD_' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

  IF (CASE WHEN v_spent_sub > 0 THEN 1 ELSE 0 END + CASE WHEN v_spent_promo > 0 THEN 1 ELSE 0 END + CASE WHEN v_spent_purchased > 0 THEN 1 ELSE 0 END) > 1 THEN
    v_source_label := 'mixed';
  ELSIF v_spent_sub > 0 THEN
    v_source_label := 'subscription';
  ELSIF v_spent_promo > 0 THEN
    v_source_label := 'promo';
  ELSE
    v_source_label := 'purchased';
  END IF;

  INSERT INTO public.customer_entitlements (
    user_id, prompt_id, buyer_email, origin_reference, unlock_source, credits_spent, granted_at
  ) VALUES (
    p_user_id, p_prompt_id, lower(btrim(p_user_email)), v_ref, 'credits', p_credit_cost, now()
  );

  INSERT INTO public.credit_ledger (
    user_id, entry_type, source, amount, balance_after,
    purchased_balance_after, subscription_balance_after, promo_balance_after,
    prompt_id, reference, reason, metadata
  ) VALUES (
    p_user_id, 'prompt_unlock', v_source_label, -p_credit_cost, v_new_total,
    v_wallet.purchased_balance, v_wallet.subscription_balance, v_wallet.promo_balance,
    p_prompt_id, v_ref, 'Unlocked prompt using SceneCue credits',
    jsonb_build_object(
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

CREATE OR REPLACE FUNCTION public.spend_credits_for_collection(
  p_user_id UUID,
  p_user_email TEXT,
  p_collection_id UUID,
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
  FROM public.collection_purchases
  WHERE user_id = p_user_id AND collection_id = p_collection_id AND payment_status = 'paid'
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'already_owned', 'error', 'Collection is already owned');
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
    RAISE EXCEPTION 'Allocation balance mismatch while unlocking collection';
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
  v_ref := 'COL_CRD_' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));

  IF (CASE WHEN v_spent_sub > 0 THEN 1 ELSE 0 END + CASE WHEN v_spent_promo > 0 THEN 1 ELSE 0 END + CASE WHEN v_spent_purchased > 0 THEN 1 ELSE 0 END) > 1 THEN
    v_source_label := 'mixed';
  ELSIF v_spent_sub > 0 THEN
    v_source_label := 'subscription';
  ELSIF v_spent_promo > 0 THEN
    v_source_label := 'promo';
  ELSE
    v_source_label := 'purchased';
  END IF;

  INSERT INTO public.collection_purchases (
    user_id, collection_id, buyer_email, payment_method, paystack_reference,
    amount_kobo, credits_spent, payment_status, paid_at
  ) VALUES (
    p_user_id, p_collection_id, lower(btrim(p_user_email)), 'credits', v_ref,
    0, p_credit_cost, 'paid', now()
  );

  INSERT INTO public.customer_entitlements (
    user_id, prompt_id, buyer_email, origin_reference, unlock_source, credits_spent, collection_id, granted_at
  )
  SELECT p_user_id, ci.prompt_id, lower(btrim(p_user_email)), v_ref, 'collection', 0, p_collection_id, now()
  FROM public.collection_items ci
  WHERE ci.collection_id = p_collection_id
  ON CONFLICT (user_id, prompt_id) DO NOTHING;

  INSERT INTO public.credit_ledger (
    user_id, entry_type, source, amount, balance_after,
    purchased_balance_after, subscription_balance_after, promo_balance_after,
    collection_id, reference, reason
  ) VALUES (
    p_user_id, 'collection_unlock', v_source_label, -p_credit_cost, v_new_total,
    v_wallet.purchased_balance, v_wallet.subscription_balance, v_wallet.promo_balance,
    p_collection_id, v_ref, 'Unlocked prompt collection using SceneCue credits'
  );

  RETURN jsonb_build_object(
    'ok', true,
    'reference', v_ref,
    'credits_spent', p_credit_cost,
    'total_balance', v_new_total
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.adjust_wallet_credits(
  p_user_id UUID,
  p_delta INTEGER,
  p_source TEXT,
  p_reason TEXT,
  p_admin_id UUID,
  p_reference TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet RECORD;
  v_remaining INTEGER;
  v_alloc RECORD;
  v_take INTEGER;
  v_new_total INTEGER;
  v_ref TEXT;
BEGIN
  IF p_delta = 0 THEN
    RAISE EXCEPTION 'Adjustment delta cannot be zero';
  END IF;

  v_ref := COALESCE(p_reference, 'ADM_' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)));

  IF p_delta > 0 THEN
    RETURN public.grant_credit_allocation(
      p_user_id,
      CASE WHEN p_source IN ('purchased', 'subscription', 'promo') THEN p_source ELSE 'purchased' END,
      p_delta,
      NULL,
      'admin_adjustment',
      v_ref,
      p_reason,
      NULL,
      NULL,
      p_admin_id
    );
  END IF;

  -- Negative adjustment: lock wallet and prevent negative balance
  PERFORM public.expire_user_credits(p_user_id);

  SELECT * INTO v_wallet
  FROM public.credit_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF (v_wallet.purchased_balance + v_wallet.subscription_balance + v_wallet.promo_balance) < ABS(p_delta) THEN
    RAISE EXCEPTION 'Insufficient balance for negative adjustment';
  END IF;

  v_remaining := ABS(p_delta);
  FOR v_alloc IN
    SELECT *
    FROM public.credit_allocations
    WHERE user_id = p_user_id
      AND remaining_credits > 0
    ORDER BY expires_at ASC NULLS LAST, created_at ASC
    FOR UPDATE
  LOOP
    EXIT WHEN v_remaining <= 0;
    v_take := LEAST(v_alloc.remaining_credits, v_remaining);

    UPDATE public.credit_allocations
    SET remaining_credits = remaining_credits - v_take
    WHERE id = v_alloc.id;

    IF v_alloc.source = 'subscription' THEN
      v_wallet.subscription_balance := GREATEST(0, v_wallet.subscription_balance - v_take);
    ELSIF v_alloc.source = 'promo' THEN
      v_wallet.promo_balance := GREATEST(0, v_wallet.promo_balance - v_take);
    ELSE
      v_wallet.purchased_balance := GREATEST(0, v_wallet.purchased_balance - v_take);
    END IF;

    v_remaining := v_remaining - v_take;
  END LOOP;

  UPDATE public.credit_wallets
  SET purchased_balance = v_wallet.purchased_balance,
      subscription_balance = v_wallet.subscription_balance,
      promo_balance = v_wallet.promo_balance,
      updated_at = now()
  WHERE user_id = p_user_id;

  v_new_total := v_wallet.purchased_balance + v_wallet.subscription_balance + v_wallet.promo_balance;

  INSERT INTO public.credit_ledger (
    user_id, entry_type, source, amount, balance_after,
    purchased_balance_after, subscription_balance_after, promo_balance_after,
    reference, reason, created_by
  ) VALUES (
    p_user_id, 'admin_adjustment', 'admin', p_delta, v_new_total,
    v_wallet.purchased_balance, v_wallet.subscription_balance, v_wallet.promo_balance,
    v_ref, p_reason, p_admin_id
  );

  RETURN jsonb_build_object(
    'ok', true,
    'total_balance', v_new_total,
    'purchased_balance', v_wallet.purchased_balance,
    'subscription_balance', v_wallet.subscription_balance,
    'promo_balance', v_wallet.promo_balance
  );
END;
$$;

-- Restrict RPC execution strictly to service_role
REVOKE ALL ON FUNCTION public.expire_user_credits(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_user_credits(UUID) TO service_role;

REVOKE ALL ON FUNCTION public.grant_credit_allocation(UUID, TEXT, INTEGER, TIMESTAMPTZ, TEXT, TEXT, TEXT, UUID, UUID, UUID, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_credit_allocation(UUID, TEXT, INTEGER, TIMESTAMPTZ, TEXT, TEXT, TEXT, UUID, UUID, UUID, JSONB) TO service_role;

REVOKE ALL ON FUNCTION public.spend_credits_for_prompt(UUID, TEXT, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.spend_credits_for_prompt(UUID, TEXT, UUID, INTEGER) TO service_role;

REVOKE ALL ON FUNCTION public.spend_credits_for_collection(UUID, TEXT, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.spend_credits_for_collection(UUID, TEXT, UUID, INTEGER) TO service_role;

REVOKE ALL ON FUNCTION public.adjust_wallet_credits(UUID, INTEGER, TEXT, TEXT, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.adjust_wallet_credits(UUID, INTEGER, TEXT, TEXT, UUID, TEXT) TO service_role;

COMMIT;
