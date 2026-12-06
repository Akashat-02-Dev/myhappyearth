-- My Happy Earth B2C + Commercial Commerce Schema (PostgreSQL / Supabase)
-- Includes RLS policies, ACCC-compliant eco disclosures, multi-warehouse stock,
-- GST tax invoice fields, subscriptions, verified reviews, and blog posts.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. CATEGORIES, PRODUCTS & VARIANTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  subtitle TEXT,
  industry TEXT,
  description TEXT,
  contents TEXT,
  channel TEXT NOT NULL CHECK (channel IN ('personal', 'commercial', 'both')),
  hero_image_url TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  legacy_firebase_id TEXT UNIQUE,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  category_slugs TEXT[] DEFAULT '{}',
  name TEXT NOT NULL,
  subtitle TEXT,
  description_md TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('personal', 'commercial', 'both')),
  base_price_aud_cents INT NOT NULL CHECK (base_price_aud_cents >= 0),
  compare_at_price_cents INT,
  sub_discount_pct INT DEFAULT 15 CHECK (sub_discount_pct BETWEEN 0 AND 80),
  is_subscribable BOOLEAN DEFAULT TRUE,
  is_bestseller BOOLEAN DEFAULT FALSE,
  badge TEXT,
  lifestyle_image_url TEXT,
  image_urls TEXT[] DEFAULT '{}',
  materials TEXT[] DEFAULT '{}',
  sizes TEXT[] DEFAULT '{}',
  room_tags TEXT[] DEFAULT '{}',
  -- ACCC-Compliant Substantiated Eco-Proof (Oct 2026 Guidance)
  plastic_items_replaced_est INT DEFAULT 0,
  eco_certifications JSONB DEFAULT '[]'::jsonb,
  material_breakdown TEXT,
  avg_rating NUMERIC(2,1) DEFAULT 0.0,
  review_count INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  price_aud_cents INT NOT NULL CHECK (price_aud_cents >= 0),
  weight_grams INT NOT NULL DEFAULT 250 CHECK (weight_grams > 0),
  stock_sydney INT DEFAULT 0 CHECK (stock_sydney >= 0),
  stock_brisbane INT DEFAULT 0 CHECK (stock_brisbane >= 0),
  low_stock_threshold INT DEFAULT 10,
  image_url TEXT,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_channel_active ON products (channel, is_active);
CREATE INDEX IF NOT EXISTS idx_products_bestseller ON products (is_bestseller) WHERE is_bestseller = TRUE;
CREATE INDEX IF NOT EXISTS idx_variants_product_id ON product_variants (product_id);

-- ============================================================================
-- 2. CARTS & ABANDONED CART RECOVERY
-- ============================================================================
CREATE TABLE IF NOT EXISTS carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  session_token TEXT UNIQUE,
  email TEXT,
  recovery_email_stage INT DEFAULT 0 CHECK (recovery_email_stage BETWEEN 0 AND 3),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity INT NOT NULL CHECK (quantity > 0),
  purchase_type TEXT NOT NULL CHECK (purchase_type IN ('one_time', 'subscription')),
  interval_weeks INT CHECK (interval_weeks IS NULL OR interval_weeks IN (4, 8, 12)),
  bundle_group_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 3. ORDERS & GST TAX INVOICES
-- ============================================================================
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'packed', 'shipped', 'delivered', 'refunded')),
  subtotal_cents INT NOT NULL CHECK (subtotal_cents >= 0),
  discount_cents INT DEFAULT 0 CHECK (discount_cents >= 0),
  shipping_cents INT NOT NULL CHECK (shipping_cents >= 0),
  gst_cents INT NOT NULL CHECK (gst_cents >= 0),
  total_cents INT NOT NULL CHECK (total_cents >= 0),
  stripe_payment_intent_id TEXT UNIQUE,
  dispatch_warehouse TEXT CHECK (dispatch_warehouse IN ('SYD_NSW_2120', 'BNE_QLD_4207')),
  shipping_address JSONB NOT NULL,
  auspost_tracking_number TEXT,
  abn_invoice_issued BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name_snapshot TEXT NOT NULL,
  variant_title_snapshot TEXT,
  unit_price_cents INT NOT NULL CHECK (unit_price_cents >= 0),
  quantity INT NOT NULL CHECK (quantity > 0)
);

-- ============================================================================
-- 4. SUBSCRIPTIONS & VERIFIED AUSSIE REVIEWS
-- ============================================================================
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT UNIQUE NOT NULL,
  variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  interval_weeks INT NOT NULL CHECK (interval_weeks IN (4, 8, 12)),
  status TEXT NOT NULL CHECK (status IN ('active', 'paused', 'cancelled')),
  next_billing_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  suburb_state TEXT NOT NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT NOT NULL,
  photo_urls TEXT[] DEFAULT '{}',
  is_verified_buyer BOOLEAN DEFAULT FALSE,
  is_approved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_product_approved ON reviews (product_id, is_approved);

-- ============================================================================
-- 5. BLOG / JOURNAL ARTICLES (Migrated from data/blogData.ts)
-- ============================================================================
CREATE TABLE IF NOT EXISTS blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  legacy_firebase_id TEXT UNIQUE,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  hero_image TEXT,
  author_name TEXT NOT NULL,
  author_image TEXT,
  linkedin_link TEXT,
  published_date DATE NOT NULL DEFAULT CURRENT_DATE,
  read_time TEXT NOT NULL DEFAULT '4 min read',
  sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 6. ATOMIC WAREHOUSE STOCK DECREMENT RPC (Called by Stripe Webhook)
-- ============================================================================
CREATE OR REPLACE FUNCTION decrement_variant_stock(
  p_variant_id UUID,
  p_warehouse TEXT,
  p_qty INT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  updated_rows INT := 0;
BEGIN
  IF p_qty <= 0 THEN
    RETURN FALSE;
  END IF;

  IF p_warehouse = 'BNE_QLD_4207' THEN
    UPDATE product_variants
    SET stock_brisbane = stock_brisbane - p_qty
    WHERE id = p_variant_id AND stock_brisbane >= p_qty;
    GET DIAGNOSTICS updated_rows = ROW_COUNT;
  ELSE
    UPDATE product_variants
    SET stock_sydney = stock_sydney - p_qty
    WHERE id = p_variant_id AND stock_sydney >= p_qty;
    GET DIAGNOSTICS updated_rows = ROW_COUNT;
  END IF;

  RETURN updated_rows > 0;
END;
$$;

-- ============================================================================
-- 7. ROW-LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;

-- Helper expression for admin JWT role checks
-- Supports either top-level role='admin' or app_metadata.role='admin'
CREATE OR REPLACE FUNCTION is_admin_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(
    (auth.jwt() ->> 'role') = 'admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    FALSE
  );
$$;

-- Public catalog & content reads
CREATE POLICY "Public read categories" ON categories FOR SELECT USING (TRUE);
CREATE POLICY "Public read active products" ON products FOR SELECT USING (is_active = TRUE OR is_admin_user());
CREATE POLICY "Public read product variants" ON product_variants FOR SELECT USING (TRUE);
CREATE POLICY "Public read approved reviews" ON reviews FOR SELECT USING (is_approved = TRUE OR auth.uid() = user_id OR is_admin_user());
CREATE POLICY "Public read published blog posts" ON blog_posts FOR SELECT USING (is_published = TRUE OR is_admin_user());

-- Authenticated user cart, order & subscription access
CREATE POLICY "Users manage own carts" ON carts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own cart items" ON cart_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM carts c WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM carts c WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid())
  );

CREATE POLICY "Users read own orders" ON orders
  FOR SELECT USING (auth.uid() = user_id OR is_admin_user());

CREATE POLICY "Users read own order items" ON order_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM orders o WHERE o.id = order_items.order_id AND (o.user_id = auth.uid() OR is_admin_user()))
  );

CREATE POLICY "Users read own subscriptions" ON subscriptions
  FOR SELECT USING (auth.uid() = user_id OR is_admin_user());

CREATE POLICY "Users update own subscriptions" ON subscriptions
  FOR UPDATE USING (auth.uid() = user_id OR is_admin_user())
  WITH CHECK (auth.uid() = user_id OR is_admin_user());

-- Verified buyer review creation
CREATE POLICY "Authenticated users insert reviews" ON reviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admin full mutations
CREATE POLICY "Admin manage categories" ON categories FOR ALL USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY "Admin manage products" ON products FOR ALL USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY "Admin manage variants" ON product_variants FOR ALL USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY "Admin manage orders" ON orders FOR ALL USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY "Admin manage order items" ON order_items FOR ALL USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY "Admin manage reviews" ON reviews FOR ALL USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY "Admin manage blog posts" ON blog_posts FOR ALL USING (is_admin_user()) WITH CHECK (is_admin_user());
