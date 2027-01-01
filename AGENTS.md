<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep theme state in the shared ThemeProvider and apply the root dark class; all pages reuse semantic CSS tokens and the preference survives navigation and refresh.
- Analytics are first-party and consent-gated via src/lib/analytics.ts track(); never send PII or form contents, and never call it before consent. Why: privacy requirements.
- Keep one CartProvider for all cart consumers; guests persist locally and merge into existing authenticated cart rows on sign-in, so badges and pages share mutation state.
- Keep /cart public and checkout protected; guest customers can review items before signing in to place an order.
- Below the existing md breakpoint, reserve safe-area-aware space for bottom navigation and position purchase controls above it; desktop navigation stays unchanged.
- Public categories use an explicit is_public flag; public reviews require an active product from an approved seller, so private catalog content stays restricted.
- Guest contact and consent-gated analytics inserts remain available with database-enforced identity, format, size, and timestamp validation, rather than unconditional policies.
- Storage reads allow owners, admins, references in published marketplace content, and the applicant or owning seller for CVs; resolved file links expire after ten minutes to limit private-document sharing.

- Checkout uses the database-invoker place_marketplace_order transaction, with live product prices, one delivery charge per shop and atomic cart clearing; this prevents partial or duplicate orders.
- Payment merchant codes live in admin-editable platform_settings; an unconfigured payment method is unavailable rather than using a made-up code.
- Reviews require a delivered order item and remain unique per buyer/product; UI eligibility is backed by database policies.
- Customer tracking maps legacy order statuses onto four display steps; stored historical statuses remain unchanged.
- Household and personal-care browse filters include legacy home and beauty categories; Other includes non-main categories without moving existing products.

- Return terms are bilingual columns on platform_settings, editable in Admin and rendered as plain text on the public policy page; this keeps the same admin access rules and avoids unsafe HTML.
- Public platform settings reads are scoped to the designated singleton record; edits remain admin-only so checkout and return terms stay public without blanket read policies.

- Seller tools: products.low_stock_threshold drives low-stock alerts; in-shop sales go through record_shop_sale (atomic sale + items + stock decrement + ideni entry for credit sales).
- Ideni book: credit_customers + credit_entries (credit/repayment); balance = credits − repayments; reminders are pre-filled wa.me links in Kinyarwanda.
- eNkingi Pro lives in shop_plans (not sellers, because owners can update their sellers row). Writes to sales/ideni require seller_has_pro; reads stay open to owner/admin so records survive expiry. One 30-day trial via start_pro_trial.
- Pro payments: shops call submit_plan_payment (amount comes from platform_settings.pro_monthly_price; 0 = not on sale); admins confirm with review_plan_payment, which extends pro_until by 30 days per month.
- Enforce the one-time trial through a conditional upsert and one pending Pro payment through a partial unique index; database-level atomicity prevents concurrent requests bypassing those limits.
- Admin "Shop health" scores approved shops 0–6 (active days, weekly trend, repeat buyers, ideni repayment) → green/yellow/red, red first.

- Offline support lives in public/sw.js: only allowlisted public pages, catalogue reads and shop images are saved; never add account, order, checkout, seller, admin or sign-in routes. Bump VERSION to discard old saved copies.
- Dashboard access uses Supabase Auth and public.user_roles; new sign-ups receive customer access (or seller after registering a shop), never automatic admin, while public catalogue reads stay open. Why: privileges must not be self-assigned.
- Gate all seller routes in their shared layout before rendering or fetching dashboard data; sign-out cancels and clears shared queries before ending the session. Why: role changes and logout must not expose cached private content.
- Shop notifications: orders insert → push_outbox (trigger) → Netlify functions (push-send after checkout, push-tick hourly) → Web Push. Device and queue tables have no public access; the sender needs PUSH_SERVER_SECRET, whose hash is in push_sender. Messages follow each device's site language (rw/en) and never contain customer details.
