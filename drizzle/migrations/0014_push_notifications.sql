-- Push notifications for shop owners: new orders and a weekly "check your shop" reminder.
-- Devices and queued messages are never readable through the public API. The sender on
-- Netlify proves itself with PUSH_SERVER_SECRET; only its SHA-256 hash is stored here.

CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  lang text NOT NULL DEFAULT 'rw' CHECK (lang IN ('rw','en')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX push_subscriptions_user_idx ON public.push_subscriptions(user_id);

CREATE TABLE public.push_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('order','weekly','test')),
  order_id uuid UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  claimed_at timestamptz,
  attempts integer NOT NULL DEFAULT 0,
  sent_at timestamptz
);
CREATE INDEX push_outbox_waiting_idx ON public.push_outbox(created_at) WHERE sent_at IS NULL;
CREATE INDEX push_outbox_user_kind_idx ON public.push_outbox(user_id, kind, created_at);

CREATE TABLE public.push_sender (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  secret_hash text NOT NULL
);
INSERT INTO public.push_sender(secret_hash) VALUES ('4ae1166c9c6de6ee1797b72a6bfa84245b97452c044a4841653ee09a5222b11f');

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_sender ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_subscriptions, public.push_outbox, public.push_sender FROM PUBLIC, anon, authenticated;

-- Saves this device for the signed-in person. A shared phone moves to whoever turned it on last.
CREATE FUNCTION public.save_push_subscription(_endpoint text, _p256dh text, _auth text, _lang text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid();
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF NOT EXISTS (SELECT 1 FROM sellers WHERE owner_id = me) THEN RAISE EXCEPTION 'Only shop owners can turn this on'; END IF;
  -- Only the browsers' own push services, so the sender can never be pointed at another server.
  IF length(_endpoint) > 1000 OR _endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/'
    THEN RAISE EXCEPTION 'This browser is not supported'; END IF;
  IF _p256dh !~ '^[A-Za-z0-9_-]{80,100}$' OR _auth !~ '^[A-Za-z0-9_-]{16,32}$' THEN RAISE EXCEPTION 'Invalid device'; END IF;
  INSERT INTO push_subscriptions(user_id, endpoint, p256dh, auth, lang)
  VALUES (me, _endpoint, _p256dh, _auth, CASE WHEN _lang = 'en' THEN 'en' ELSE 'rw' END)
  ON CONFLICT (endpoint) DO UPDATE SET user_id = me, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth, lang = EXCLUDED.lang;
  -- Keep the ten newest devices per person.
  DELETE FROM push_subscriptions WHERE user_id = me AND id NOT IN (
    SELECT id FROM push_subscriptions WHERE user_id = me ORDER BY (endpoint = _endpoint) DESC, created_at DESC LIMIT 10);
END $$;

CREATE FUNCTION public.remove_push_subscription(_endpoint text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM push_subscriptions WHERE endpoint = _endpoint AND user_id = auth.uid();
$$;

-- Called when someone switches the site's language, so their messages switch too.
CREATE FUNCTION public.set_push_language(_endpoint text, _lang text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE push_subscriptions SET lang = CASE WHEN _lang = 'en' THEN 'en' ELSE 'rw' END
  WHERE endpoint = _endpoint AND user_id = auth.uid();
$$;

CREATE FUNCTION public.has_push_subscription(_endpoint text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM push_subscriptions WHERE endpoint = _endpoint AND user_id = auth.uid());
$$;

CREATE FUNCTION public.queue_test_push()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid();
BEGIN
  IF me IS NULL OR NOT EXISTS (SELECT 1 FROM push_subscriptions WHERE user_id = me) THEN RAISE EXCEPTION 'Turn on notifications first'; END IF;
  IF EXISTS (SELECT 1 FROM push_outbox WHERE user_id = me AND kind = 'test' AND created_at > now() - interval '20 seconds') THEN RETURN; END IF;
  INSERT INTO push_outbox(user_id, kind) VALUES (me, 'test');
END $$;

-- A notification problem must never stop a customer from ordering.
CREATE FUNCTION public.queue_order_push()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO push_outbox(user_id, kind, order_id)
  SELECT owner_id, 'order', NEW.id FROM sellers WHERE id = NEW.seller_id AND owner_id IS NOT NULL;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'order notification not queued: %', SQLERRM;
  RETURN NULL;
END $$;
CREATE TRIGGER orders_queue_push AFTER INSERT ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.queue_order_push();

CREATE FUNCTION public.check_push_secret(_secret text)
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM push_sender WHERE secret_hash = encode(sha256(convert_to(coalesce(_secret,''),'UTF8')),'hex'))
    THEN RAISE EXCEPTION 'Not allowed'; END IF;
END $$;

-- Hands waiting messages to the sender. Each is claimed for five minutes, so two runs never send it twice.
CREATE FUNCTION public.claim_push_batch(_secret text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  kigali timestamp := now() AT TIME ZONE 'Africa/Kigali';
  result jsonb;
BEGIN
  PERFORM check_push_secret(_secret);
  DELETE FROM push_outbox WHERE created_at < now() - interval '30 days';
  -- Weekly reminder: Mondays from 08:00 to 20:00, Kigali time, once per shop owner.
  IF extract(isodow FROM kigali) = 1 AND extract(hour FROM kigali) BETWEEN 8 AND 19 AND pg_try_advisory_xact_lock(714014) THEN
    INSERT INTO push_outbox(user_id, kind)
    SELECT DISTINCT s.owner_id, 'weekly' FROM sellers s
    WHERE s.status = 'approved'
      AND EXISTS (SELECT 1 FROM push_subscriptions d WHERE d.user_id = s.owner_id)
      AND NOT EXISTS (SELECT 1 FROM push_outbox o WHERE o.user_id = s.owner_id AND o.kind = 'weekly' AND o.created_at > now() - interval '2 days');
  END IF;
  WITH picked AS (
    SELECT o.id FROM push_outbox o
    WHERE o.sent_at IS NULL AND o.attempts < 5 AND o.created_at > now() - interval '24 hours'
      AND (o.claimed_at IS NULL OR o.claimed_at < now() - interval '5 minutes')
      AND EXISTS (SELECT 1 FROM push_subscriptions d WHERE d.user_id = o.user_id)
    ORDER BY (o.kind = 'weekly'), o.created_at LIMIT 50 FOR UPDATE OF o SKIP LOCKED
  ), claimed AS (
    UPDATE push_outbox o SET claimed_at = now(), attempts = o.attempts + 1 FROM picked WHERE o.id = picked.id
    RETURNING o.id, o.user_id, o.kind, o.order_id
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'kind', c.kind, 'order_number', r.order_number, 'total', r.total,
    'devices', (SELECT jsonb_agg(jsonb_build_object('endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth, 'lang', d.lang))
                FROM push_subscriptions d WHERE d.user_id = c.user_id))), '[]'::jsonb)
  INTO result FROM claimed c LEFT JOIN orders r ON r.id = c.order_id;
  RETURN result;
END $$;

CREATE FUNCTION public.finish_push_batch(_secret text, _sent uuid[], _gone text[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM check_push_secret(_secret);
  UPDATE push_outbox SET sent_at = now() WHERE id = ANY(_sent);
  DELETE FROM push_subscriptions WHERE endpoint = ANY(_gone);
END $$;

REVOKE ALL ON FUNCTION public.save_push_subscription(text,text,text,text), public.remove_push_subscription(text),
  public.has_push_subscription(text), public.set_push_language(text,text), public.queue_test_push(), public.queue_order_push(), public.check_push_secret(text),
  public.claim_push_batch(text), public.finish_push_batch(text,uuid[],text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_push_subscription(text,text,text,text), public.remove_push_subscription(text),
  public.has_push_subscription(text), public.set_push_language(text,text), public.queue_test_push() TO authenticated;
-- The sender uses the public API key; these two refuse every call without the secret.
GRANT EXECUTE ON FUNCTION public.claim_push_batch(text), public.finish_push_batch(text,uuid[],text[]) TO anon;
