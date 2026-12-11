-- Seller tools (stock alerts, in-shop sales, ideni credit book), Pro plan with MoMo/Airtel payment checks.

-- Pro plan ---------------------------------------------------------------
-- Kept in its own table (not on sellers) because shop owners can update their own sellers row.
CREATE TABLE public.shop_plans (
  seller_id uuid PRIMARY KEY REFERENCES public.sellers(id) ON DELETE CASCADE,
  pro_until timestamptz,
  trial_used boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.shop_plans TO authenticated;
GRANT ALL ON public.shop_plans TO service_role;
ALTER TABLE public.shop_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY shop_plans_read ON public.shop_plans FOR SELECT TO authenticated
  USING (public.owns_seller(seller_id) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.seller_has_pro(_seller_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.shop_plans WHERE seller_id = _seller_id AND pro_until > now())
$$;
REVOKE ALL ON FUNCTION public.seller_has_pro(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seller_has_pro(uuid) TO authenticated, service_role;

ALTER TABLE public.platform_settings ADD COLUMN pro_monthly_price numeric NOT NULL DEFAULT 0 CHECK (pro_monthly_price >= 0);
COMMENT ON COLUMN public.platform_settings.pro_monthly_price IS 'Monthly Pro price in RWF set by the admin; 0 means paid Pro is not offered yet.';

-- One free 30-day trial per shop.
CREATE OR REPLACE FUNCTION public.start_pro_trial(_seller_id uuid)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE until timestamptz;
BEGIN
  IF NOT public.owns_seller(_seller_id) THEN RAISE EXCEPTION 'Not your shop'; END IF;
  IF EXISTS (SELECT 1 FROM public.shop_plans WHERE seller_id = _seller_id AND trial_used) THEN RAISE EXCEPTION 'The free trial has already been used'; END IF;
  INSERT INTO public.shop_plans(seller_id, pro_until, trial_used, updated_at) VALUES (_seller_id, now() + interval '30 days', true, now())
  ON CONFLICT (seller_id) DO UPDATE SET pro_until = greatest(coalesce(shop_plans.pro_until, now()), now()) + interval '30 days', trial_used = true, updated_at = now()
  RETURNING pro_until INTO until;
  RETURN until;
END $$;
REVOKE ALL ON FUNCTION public.start_pro_trial(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_pro_trial(uuid) TO authenticated;

CREATE TABLE public.plan_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.sellers(id) ON DELETE CASCADE,
  months integer NOT NULL CHECK (months BETWEEN 1 AND 12),
  amount numeric NOT NULL CHECK (amount >= 0),
  payment_method text NOT NULL CHECK (payment_method IN ('mtn_momo','airtel_money')),
  payment_reference text NOT NULL CHECK (char_length(trim(payment_reference)) BETWEEN 3 AND 64),
  status text NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('pending_verification','verified','rejected')),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX plan_payments_seller_idx ON public.plan_payments(seller_id, created_at DESC);
GRANT SELECT, INSERT ON public.plan_payments TO authenticated;
GRANT ALL ON public.plan_payments TO service_role;
ALTER TABLE public.plan_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY plan_payments_read ON public.plan_payments FOR SELECT TO authenticated
  USING (public.owns_seller(seller_id) OR (select public.has_role((select auth.uid()), 'admin')));

-- Shops submit a payment through this function so the amount always comes from the admin's price.
CREATE OR REPLACE FUNCTION public.submit_plan_payment(_seller_id uuid, _months integer, _payment_method text, _payment_reference text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE settings public.platform_settings%ROWTYPE; new_id uuid;
BEGIN
  IF NOT public.owns_seller(_seller_id) THEN RAISE EXCEPTION 'Not your shop'; END IF;
  IF _months NOT BETWEEN 1 AND 12 THEN RAISE EXCEPTION 'Choose between 1 and 12 months'; END IF;
  IF _payment_method NOT IN ('mtn_momo','airtel_money') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;
  SELECT * INTO settings FROM public.platform_settings WHERE id = 1;
  IF coalesce(settings.pro_monthly_price, 0) <= 0 THEN RAISE EXCEPTION 'Paid Pro is not available yet'; END IF;
  IF (_payment_method = 'mtn_momo' AND coalesce(settings.momo_merchant_code,'') = '') OR (_payment_method = 'airtel_money' AND coalesce(settings.airtel_merchant_code,'') = '') THEN RAISE EXCEPTION 'This payment method is not available yet'; END IF;
  IF length(trim(coalesce(_payment_reference,''))) NOT BETWEEN 3 AND 64 THEN RAISE EXCEPTION 'Enter the transaction ID from your payment message'; END IF;
  IF EXISTS (SELECT 1 FROM public.plan_payments WHERE seller_id = _seller_id AND status = 'pending_verification') THEN RAISE EXCEPTION 'You already have a payment waiting for verification'; END IF;
  INSERT INTO public.plan_payments(seller_id, months, amount, payment_method, payment_reference)
  VALUES (_seller_id, _months, settings.pro_monthly_price * _months, _payment_method, trim(_payment_reference)) RETURNING id INTO new_id;
  RETURN new_id;
END $$;
REVOKE ALL ON FUNCTION public.submit_plan_payment(uuid,integer,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_plan_payment(uuid,integer,text,text) TO authenticated;

-- Admin confirms (or rejects) a payment after checking the MoMo/Airtel statement; confirming extends Pro.
CREATE OR REPLACE FUNCTION public.review_plan_payment(_payment_id uuid, _approve boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pay public.plan_payments%ROWTYPE;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  SELECT * INTO pay FROM public.plan_payments WHERE id = _payment_id FOR UPDATE;
  IF NOT FOUND OR pay.status <> 'pending_verification' THEN RAISE EXCEPTION 'This payment was already reviewed'; END IF;
  UPDATE public.plan_payments SET status = CASE WHEN _approve THEN 'verified' ELSE 'rejected' END, reviewed_at = now() WHERE id = _payment_id;
  IF _approve THEN
    INSERT INTO public.shop_plans(seller_id, pro_until, updated_at) VALUES (pay.seller_id, now() + make_interval(days => 30 * pay.months), now())
    ON CONFLICT (seller_id) DO UPDATE SET pro_until = greatest(coalesce(shop_plans.pro_until, now()), now()) + make_interval(days => 30 * pay.months), updated_at = now();
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.review_plan_payment(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_plan_payment(uuid,boolean) TO authenticated;

-- Stock alerts -------------------------------------------------------------
ALTER TABLE public.products ADD COLUMN low_stock_threshold integer NOT NULL DEFAULT 3 CHECK (low_stock_threshold BETWEEN 0 AND 100000);

-- Ideni (credit) book ------------------------------------------------------
CREATE TABLE public.credit_customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.sellers(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  phone text CHECK (phone IS NULL OR char_length(phone) <= 30),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX credit_customers_seller_idx ON public.credit_customers(seller_id);

-- In-shop sales ------------------------------------------------------------
CREATE TABLE public.shop_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.sellers(id) ON DELETE CASCADE,
  payment_method text NOT NULL CHECK (payment_method IN ('cash','mtn_momo','airtel_money','credit')),
  credit_customer_id uuid REFERENCES public.credit_customers(id) ON DELETE SET NULL,
  total numeric NOT NULL CHECK (total >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX shop_sales_seller_idx ON public.shop_sales(seller_id, created_at DESC);
CREATE TABLE public.shop_sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES public.shop_sales(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  title text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price numeric NOT NULL CHECK (unit_price >= 0)
);
CREATE INDEX shop_sale_items_sale_idx ON public.shop_sale_items(sale_id);

CREATE TABLE public.credit_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.sellers(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.credit_customers(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('credit','repayment')),
  amount numeric NOT NULL CHECK (amount > 0),
  note text CHECK (note IS NULL OR char_length(note) <= 300),
  sale_id uuid REFERENCES public.shop_sales(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX credit_entries_seller_idx ON public.credit_entries(seller_id, created_at DESC);
CREATE INDEX credit_entries_customer_idx ON public.credit_entries(customer_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.credit_customers, public.credit_entries TO authenticated;
GRANT SELECT ON public.shop_sales, public.shop_sale_items TO authenticated;
GRANT ALL ON public.credit_customers, public.credit_entries, public.shop_sales, public.shop_sale_items TO service_role;
ALTER TABLE public.credit_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_sale_items ENABLE ROW LEVEL SECURITY;

-- Owners and admins can always read, so nothing is lost if Pro expires; writing needs an active Pro plan.
CREATE POLICY credit_customers_read ON public.credit_customers FOR SELECT TO authenticated
  USING (public.owns_seller(seller_id) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY credit_customers_write ON public.credit_customers FOR INSERT TO authenticated
  WITH CHECK (public.owns_seller(seller_id) AND public.seller_has_pro(seller_id));
CREATE POLICY credit_customers_update ON public.credit_customers FOR UPDATE TO authenticated
  USING (public.owns_seller(seller_id)) WITH CHECK (public.owns_seller(seller_id) AND public.seller_has_pro(seller_id));
CREATE POLICY credit_customers_delete ON public.credit_customers FOR DELETE TO authenticated
  USING (public.owns_seller(seller_id) AND public.seller_has_pro(seller_id));

CREATE POLICY credit_entries_read ON public.credit_entries FOR SELECT TO authenticated
  USING (public.owns_seller(seller_id) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY credit_entries_write ON public.credit_entries FOR INSERT TO authenticated
  WITH CHECK (public.owns_seller(seller_id) AND public.seller_has_pro(seller_id)
    AND EXISTS (SELECT 1 FROM public.credit_customers c WHERE c.id = customer_id AND c.seller_id = credit_entries.seller_id));
CREATE POLICY credit_entries_delete ON public.credit_entries FOR DELETE TO authenticated
  USING (public.owns_seller(seller_id) AND public.seller_has_pro(seller_id));

CREATE POLICY shop_sales_read ON public.shop_sales FOR SELECT TO authenticated
  USING (public.owns_seller(seller_id) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY shop_sale_items_read ON public.shop_sale_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.shop_sales s WHERE s.id = sale_id
    AND (public.owns_seller(s.seller_id) OR (select public.has_role((select auth.uid()), 'admin')))));

-- Records an in-shop sale in one step: sale + items, stock reduced, and an ideni entry for credit sales.
-- _items: [{"product_id": "...", "quantity": 2}, ...]
CREATE OR REPLACE FUNCTION public.record_shop_sale(_seller_id uuid, _items jsonb, _payment_method text, _credit_customer_id uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE new_sale uuid; sale_total numeric := 0; item record;
BEGIN
  IF NOT public.owns_seller(_seller_id) THEN RAISE EXCEPTION 'Not your shop'; END IF;
  IF NOT public.seller_has_pro(_seller_id) THEN RAISE EXCEPTION 'Recording shop sales needs eNkingi Pro'; END IF;
  IF _payment_method NOT IN ('cash','mtn_momo','airtel_money','credit') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;
  IF jsonb_typeof(_items) <> 'array' OR jsonb_array_length(_items) = 0 OR jsonb_array_length(_items) > 50 THEN RAISE EXCEPTION 'Add at least one product'; END IF;
  IF _payment_method = 'credit' AND NOT EXISTS (SELECT 1 FROM public.credit_customers WHERE id = _credit_customer_id AND seller_id = _seller_id) THEN
    RAISE EXCEPTION 'Choose the customer who is taking credit';
  END IF;
  DROP TABLE IF EXISTS pg_temp._sale_lines;
  CREATE TEMP TABLE _sale_lines ON COMMIT DROP AS
    SELECT p.id AS product_id, p.title, p.price AS unit_price, sum((x->>'quantity')::int) AS quantity
    FROM jsonb_array_elements(_items) x JOIN public.products p ON p.id = (x->>'product_id')::uuid AND p.seller_id = _seller_id
    GROUP BY p.id, p.title, p.price;
  IF (SELECT count(*) FROM _sale_lines) <> (SELECT count(DISTINCT x->>'product_id') FROM jsonb_array_elements(_items) x) THEN RAISE EXCEPTION 'A product was not found in your shop'; END IF;
  IF EXISTS (SELECT 1 FROM _sale_lines WHERE quantity IS NULL OR quantity < 1 OR quantity > 10000) THEN RAISE EXCEPTION 'Check the quantities'; END IF;
  PERFORM 1 FROM public.products WHERE id IN (SELECT product_id FROM _sale_lines) FOR UPDATE;
  IF EXISTS (SELECT 1 FROM _sale_lines l JOIN public.products p ON p.id = l.product_id WHERE l.quantity > p.stock) THEN RAISE EXCEPTION 'Not enough stock for one of the products'; END IF;
  SELECT coalesce(sum(quantity * unit_price), 0) INTO sale_total FROM _sale_lines;
  INSERT INTO public.shop_sales(seller_id, payment_method, credit_customer_id, total)
  VALUES (_seller_id, _payment_method, CASE WHEN _payment_method = 'credit' THEN _credit_customer_id END, sale_total) RETURNING id INTO new_sale;
  INSERT INTO public.shop_sale_items(sale_id, product_id, title, quantity, unit_price) SELECT new_sale, product_id, title, quantity, unit_price FROM _sale_lines;
  UPDATE public.products p SET stock = p.stock - l.quantity, updated_at = now() FROM _sale_lines l WHERE p.id = l.product_id;
  IF _payment_method = 'credit' AND sale_total > 0 THEN
    INSERT INTO public.credit_entries(seller_id, customer_id, kind, amount, note, sale_id) VALUES (_seller_id, _credit_customer_id, 'credit', sale_total, 'Shop sale', new_sale);
  END IF;
  DROP TABLE IF EXISTS pg_temp._sale_lines;
  RETURN new_sale;
END $$;
REVOKE ALL ON FUNCTION public.record_shop_sale(uuid,jsonb,text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_shop_sale(uuid,jsonb,text,uuid) TO authenticated;
