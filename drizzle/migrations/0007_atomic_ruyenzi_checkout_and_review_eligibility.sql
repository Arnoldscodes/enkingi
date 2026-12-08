CREATE POLICY reviews_own_read ON public.reviews FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
ALTER POLICY reviews_own_update ON public.reviews WITH CHECK ((select auth.uid()) = user_id AND EXISTS (SELECT 1 FROM public.orders o JOIN public.order_items oi ON oi.order_id = o.id WHERE o.customer_id = (select auth.uid()) AND o.status = 'delivered' AND oi.product_id = reviews.product_id));

CREATE OR REPLACE FUNCTION public.place_marketplace_order(_area text, _landmark text, _phone text, _payment_method text, _payment_reference text, _notes text DEFAULT NULL)
RETURNS uuid[] LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  buyer uuid := auth.uid();
  shop record;
  new_order uuid;
  result uuid[] := ARRAY[]::uuid[];
  settings public.platform_settings%ROWTYPE;
BEGIN
  IF buyer IS NULL THEN RAISE EXCEPTION 'Sign in to place an order'; END IF;
  IF _area IS DISTINCT FROM 'Ruyenzi' THEN RAISE EXCEPTION 'Delivery is available in Ruyenzi only'; END IF;
  IF length(trim(coalesce(_landmark,''))) NOT BETWEEN 2 AND 300 THEN RAISE EXCEPTION 'Enter a landmark'; END IF;
  IF _phone !~ '^\+?250[ ]?7[0-9 ]{8,12}$' AND _phone !~ '^07[0-9 ]{8,12}$' THEN RAISE EXCEPTION 'Enter a valid Rwandan phone number'; END IF;
  IF _payment_method NOT IN ('cash_on_delivery','mtn_momo','airtel_money') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;
  SELECT * INTO settings FROM public.platform_settings WHERE id = 1;
  IF (_payment_method = 'mtn_momo' AND coalesce(settings.momo_merchant_code,'') = '') OR (_payment_method = 'airtel_money' AND coalesce(settings.airtel_merchant_code,'') = '') THEN RAISE EXCEPTION 'This payment method is not available yet'; END IF;
  IF _payment_method <> 'cash_on_delivery' AND length(trim(coalesce(_payment_reference,''))) NOT BETWEEN 3 AND 64 THEN RAISE EXCEPTION 'Enter the transaction ID from your payment message'; END IF;
  IF length(coalesce(_notes,'')) > 1000 THEN RAISE EXCEPTION 'Delivery notes are too long'; END IF;
  PERFORM id FROM public.cart_items WHERE user_id = buyer FOR UPDATE;
  IF NOT EXISTS (SELECT 1 FROM public.cart_items WHERE user_id = buyer) THEN RAISE EXCEPTION 'Your cart is empty'; END IF;
  IF EXISTS (SELECT 1 FROM public.cart_items c LEFT JOIN public.products p ON p.id = c.product_id LEFT JOIN public.sellers s ON s.id = p.seller_id WHERE c.user_id = buyer AND (p.id IS NULL OR NOT p.is_active OR s.status IS DISTINCT FROM 'approved' OR c.quantity < 1 OR c.quantity > p.stock)) THEN RAISE EXCEPTION 'An item is unavailable or exceeds stock. Please review your cart'; END IF;
  FOR shop IN SELECT p.seller_id, sum(c.quantity * p.price) AS subtotal FROM public.cart_items c JOIN public.products p ON p.id = c.product_id WHERE c.user_id = buyer GROUP BY p.seller_id LOOP
    INSERT INTO public.orders(order_number, customer_id, seller_id, delivery_address, area, landmark, phone, payment_method, payment_reference, payment_status, notes, total, delivery_fee, status)
    VALUES ('INK-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)), buyer, shop.seller_id, 'Ruyenzi — ' || trim(_landmark), 'Ruyenzi', trim(_landmark), trim(_phone), _payment_method, CASE WHEN _payment_method = 'cash_on_delivery' THEN NULL ELSE trim(_payment_reference) END, CASE WHEN _payment_method = 'cash_on_delivery' THEN 'not_required' ELSE 'pending_verification' END, nullif(trim(_notes),''), shop.subtotal + 1000, 1000, 'placed') RETURNING id INTO new_order;
    INSERT INTO public.order_items(order_id, product_id, title, unit_price, quantity, image_url)
    SELECT new_order, p.id, p.title, p.price, c.quantity, p.images[1] FROM public.cart_items c JOIN public.products p ON p.id = c.product_id WHERE c.user_id = buyer AND p.seller_id = shop.seller_id;
    result := array_append(result,new_order);
  END LOOP;
  DELETE FROM public.cart_items WHERE user_id = buyer;
  RETURN result;
END $$;
REVOKE EXECUTE ON FUNCTION public.place_marketplace_order(text,text,text,text,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.place_marketplace_order(text,text,text,text,text,text) TO authenticated;