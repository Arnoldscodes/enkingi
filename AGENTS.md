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
