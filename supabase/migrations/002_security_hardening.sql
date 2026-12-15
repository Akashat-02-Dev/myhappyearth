-- My Happy Earth Database Security Hardening Migration
-- Fixes:
-- 1. Lock down SECURITY DEFINER stock RPC search_path and revoke anon/authenticated EXECUTE.
-- 2. Lock down is_admin_user() search_path and trust only server-managed app_metadata.role / service_role.
-- 3. Prevent public enumeration of variants belonging to inactive products.
-- 4. Prevent self-approval / verified-buyer spoofing on direct review inserts.
-- 5. Restrict subscription mutations to server/admin roles and revoke anon privileges on private tables.

-- 1. Harden decrement_variant_stock RPC (service_role only, fixed search_path, strict warehouse check)
CREATE OR REPLACE FUNCTION public.decrement_variant_stock(
  p_variant_id UUID,
  p_warehouse TEXT,
  p_qty INT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  updated_rows INT := 0;
BEGIN
  IF p_qty IS NULL OR p_qty <= 0 THEN
    RETURN FALSE;
  END IF;

  IF p_warehouse = 'BNE_QLD_4207' THEN
    UPDATE public.product_variants
    SET stock_brisbane = stock_brisbane - p_qty
    WHERE id = p_variant_id AND stock_brisbane >= p_qty;
    GET DIAGNOSTICS updated_rows = ROW_COUNT;
  ELSIF p_warehouse = 'SYD_NSW_2120' THEN
    UPDATE public.product_variants
    SET stock_sydney = stock_sydney - p_qty
    WHERE id = p_variant_id AND stock_sydney >= p_qty;
    GET DIAGNOSTICS updated_rows = ROW_COUNT;
  ELSE
    RETURN FALSE;
  END IF;

  RETURN updated_rows > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.decrement_variant_stock(UUID, TEXT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.decrement_variant_stock(UUID, TEXT, INT) TO service_role;

-- 2. Harden is_admin_user() search_path and JWT claim trust boundary
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public, pg_catalog
AS $$
  SELECT COALESCE(
    (auth.jwt() ->> 'role') = 'service_role'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    FALSE
  );
$$;

-- 3. Restrict product_variants SELECT to variants of active products (or admin)
DROP POLICY IF EXISTS "Public read product variants" ON public.product_variants;
CREATE POLICY "Public read product variants" ON public.product_variants
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_variants.product_id
        AND (p.is_active = TRUE OR public.is_admin_user())
    )
  );

-- 4. Prevent authenticated users from self-approving or faking verified-buyer status on review INSERT
DROP POLICY IF EXISTS "Authenticated users insert reviews" ON public.reviews;
CREATE POLICY "Authenticated users insert reviews" ON public.reviews
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND is_approved = FALSE
    AND is_verified_buyer = FALSE
  );

-- 5. Restrict subscription mutations to admin/service_role (prevents tampering with stripe_subscription_id / billing date)
DROP POLICY IF EXISTS "Users update own subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Admin manage subscriptions" ON public.subscriptions;
CREATE POLICY "Admin manage subscriptions" ON public.subscriptions
  FOR ALL
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 6. Explicit least-privilege SQL GRANTs & defense-in-depth revocations
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

GRANT SELECT ON TABLE
  public.categories,
  public.products,
  public.product_variants,
  public.reviews,
  public.blog_posts
TO anon;

GRANT SELECT ON TABLE
  public.categories,
  public.products,
  public.product_variants,
  public.orders,
  public.order_items,
  public.subscriptions,
  public.blog_posts
TO authenticated;

GRANT SELECT, INSERT ON TABLE public.reviews TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.carts, public.cart_items TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_admin_user() TO anon, authenticated, service_role;

REVOKE ALL ON TABLE
  public.carts,
  public.cart_items,
  public.orders,
  public.order_items,
  public.subscriptions
FROM anon;
