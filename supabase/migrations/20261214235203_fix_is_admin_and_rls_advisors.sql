-- Fix public.is_admin() search_path & SECURITY INVOKER so anon/auth cannot invoke a SECURITY DEFINER helper
DROP POLICY IF EXISTS "Admins view admin_users" ON public.admin_users;
DROP POLICY IF EXISTS "Admins view admin list" ON public.admin_users;
CREATE POLICY "Users view own admin row"
  ON public.admin_users FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY INVOKER
STABLE
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = (select auth.uid())
  );
END;
$$;

-- Add explicit admin-only policies for promo_codes and recovery_requests
DROP POLICY IF EXISTS "Admins manage promo codes" ON public.promo_codes;
CREATE POLICY "Admins manage promo codes"
  ON public.promo_codes FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Admins view recovery requests" ON public.recovery_requests;
CREATE POLICY "Admins view recovery requests"
  ON public.recovery_requests FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = (select auth.uid())));
