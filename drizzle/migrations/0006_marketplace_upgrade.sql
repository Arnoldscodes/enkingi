ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS area text,
  ADD COLUMN IF NOT EXISTS landmark text,
  ADD COLUMN IF NOT EXISTS delivery_fee numeric NOT NULL DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS payment_reference text,
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'not_required';
ALTER TABLE public.orders ADD CONSTRAINT orders_payment_status_check CHECK (payment_status IN ('not_required','pending_verification','verified','rejected'));
ALTER TABLE public.orders ADD CONSTRAINT orders_payment_reference_len CHECK (payment_reference IS NULL OR char_length(payment_reference) <= 64);

CREATE TABLE public.platform_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  momo_merchant_code text NOT NULL DEFAULT '',
  airtel_merchant_code text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.platform_settings TO anon, authenticated;
GRANT UPDATE ON public.platform_settings TO authenticated;
GRANT ALL ON public.platform_settings TO service_role;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY platform_settings_read ON public.platform_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY platform_settings_admin_update ON public.platform_settings FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.platform_settings (id) VALUES (1) ON CONFLICT DO NOTHING;

INSERT INTO public.categories (name, slug, icon, is_public) VALUES
  ('Household','household','Home',true),('Drinks','drinks','CupSoda',true),
  ('Personal care','personal-care','Sparkles',true),('Other','other','Package',true)
ON CONFLICT (slug) DO NOTHING;

DROP POLICY IF EXISTS reviews_own_write ON public.reviews;
CREATE POLICY reviews_insert_after_delivery ON public.reviews FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id AND EXISTS (
    SELECT 1 FROM public.orders o JOIN public.order_items oi ON oi.order_id = o.id
    WHERE o.customer_id = (select auth.uid()) AND o.status = 'delivered' AND oi.product_id = reviews.product_id));
CREATE POLICY reviews_own_update ON public.reviews FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY reviews_own_delete ON public.reviews FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);