-- SceneCue: reviewed migration for Google-authenticated purchase ownership
-- Target: Supabase project upzaqxumyecuxcnbxzxu
-- IMPORTANT: Review before applying to production. Run only once approved.
-- Does NOT change Paystack credentials or deploy the website.

BEGIN;

-- 1. Connect verified purchases to authenticated accounts.
ALTER TABLE public.purchases
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_purchases_user_id
  ON public.purchases (user_id);
CREATE INDEX IF NOT EXISTS idx_purchases_duplicate_check
  ON public.purchases (user_id, prompt_id, payment_status);
CREATE INDEX IF NOT EXISTS idx_purchases_paid_email_normalized
  ON public.purchases ((lower(btrim(buyer_email))))
  WHERE payment_status = 'paid';

-- 2. Unique, durable prompt ownership independent of payment receipts.
CREATE TABLE IF NOT EXISTS public.customer_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  prompt_id uuid NOT NULL REFERENCES public.prompts(id) ON DELETE CASCADE,
  buyer_email text NOT NULL,
  origin_reference text,
  granted_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_customer_prompt_entitlement UNIQUE (user_id, prompt_id)
);
CREATE INDEX IF NOT EXISTS idx_entitlements_prompt_id
  ON public.customer_entitlements (prompt_id);

-- 3. Restrict access to newly created entitlement rows.
ALTER TABLE public.customer_entitlements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.customer_entitlements FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.customer_entitlements TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.customer_entitlements TO service_role;

DROP POLICY IF EXISTS "Customers can view their own entitlements" ON public.customer_entitlements;
CREATE POLICY "Customers can view their own entitlements"
ON public.customer_entitlements FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id);

-- 4. Only automatically claim PAID guest purchases for an email CONFIRMED
--    through a matching Google identity, not an arbitrary unverified account.
--    Never overwrite an existing user_id ownership assignment.
UPDATE public.purchases p
SET user_id = u.id
FROM auth.users u
WHERE p.user_id IS NULL
  AND p.payment_status = 'paid'
  AND lower(btrim(p.buyer_email)) = lower(btrim(u.email))
  AND u.email_confirmed_at IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM auth.identities i
    WHERE i.user_id = u.id
      AND i.provider = 'google'
      AND lower(btrim(i.identity_data->>'email')) = lower(btrim(u.email))
  );

-- 5. Backfill a SINGLE entitlement per owned prompt, retaining every receipt.
INSERT INTO public.customer_entitlements
  (user_id, prompt_id, buyer_email, origin_reference, granted_at)
SELECT DISTINCT ON (p.user_id, p.prompt_id)
  p.user_id,
  p.prompt_id,
  lower(btrim(p.buyer_email)),
  p.paystack_reference,
  coalesce(p.paid_at, p.created_at)
FROM public.purchases p
WHERE p.user_id IS NOT NULL
  AND p.prompt_id IS NOT NULL
  AND p.payment_status = 'paid'
ORDER BY p.user_id, p.prompt_id, coalesce(p.paid_at, p.created_at), p.id
ON CONFLICT (user_id, prompt_id) DO NOTHING;

-- 6. Users can read only purchase receipts assigned to their account.
--    Preserve existing admin_read_purchases policy. DO NOT allow lookup by
--    JWT email alone: it may authorize unverified email-based claims.
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can view their own purchases" ON public.purchases;
CREATE POLICY "Customers can view their own purchases"
ON public.purchases FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id);

-- 7. Keep existing "public_free_prompt_text" policy, which already requires
--    is_free = true AND status = 'published'. Do not replace it with a broader
--    free-content rule that would expose unpublished prompts.
--    Preserve existing admin_read_all_prompt_contents and edit policies.
ALTER TABLE public.prompt_contents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owners can view purchased prompt contents" ON public.prompt_contents;
CREATE POLICY "Owners can view purchased prompt contents"
ON public.prompt_contents FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.customer_entitlements e
    WHERE e.prompt_id = prompt_contents.prompt_id
      AND e.user_id = (select auth.uid())
  )
);

COMMIT;

-- After applying, test authenticated access from two separate accounts,
-- and confirm that attempts to see another user's purchases/content fail.
-- The Next.js code also MUST validate Google-verified identity before any
-- runtime purchase sync, and must check ownership before Paystack initialize.
