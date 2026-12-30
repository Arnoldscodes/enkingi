REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.user_roles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.user_roles IS 'Roles are assigned through trusted administration and signup/shop triggers only; app users cannot create or change role rows.';