CREATE UNIQUE INDEX plan_payments_one_pending_per_shop ON public.plan_payments (seller_id) WHERE status = 'pending_verification';

CREATE OR REPLACE FUNCTION public.start_pro_trial(_seller_id uuid)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE until timestamptz;
BEGIN
  IF NOT public.owns_seller(_seller_id) THEN RAISE EXCEPTION 'Not your shop'; END IF;
  INSERT INTO public.shop_plans(seller_id, pro_until, trial_used, updated_at)
  VALUES (_seller_id, now() + interval '30 days', true, now())
  ON CONFLICT (seller_id) DO UPDATE
  SET pro_until = greatest(coalesce(shop_plans.pro_until, now()), now()) + interval '30 days',
      trial_used = true, updated_at = now()
  WHERE NOT shop_plans.trial_used
  RETURNING pro_until INTO until;
  IF NOT FOUND THEN RAISE EXCEPTION 'The free trial has already been used'; END IF;
  RETURN until;
END $$;
REVOKE ALL ON FUNCTION public.start_pro_trial(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_pro_trial(uuid) TO authenticated;