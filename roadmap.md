# Mobile shopping upgrade
- [x] Mobile-only Home, Categories, Search, Cart and Account navigation.
- [x] Shared persistent guest/customer cart and sign-in synchronization.
- [x] Sticky purchase bar, mobile browsing, cart and checkout improvements.
- [x] Verify guest and signed-in shopping, persistence, navigation and desktop layout (320–1280px); checkout access checked without placing a live order.
- [x] Marketplace upgrade: home shops/categories, WhatsApp order, checkout fee + MoMo (code 2321130) / Airtel, simple order steps, reviews, return policy, contact WhatsApp
- [x] Airtel Money merchant code supplied: 2321130

- [x] Add admin-editable English/Kinyarwanda return terms; leave empty until owner writes them

# Seller tools, admin health and Pro plan
- [x] Stock book with +/− and low-stock alerts
- [x] In-shop sales (cash, MoMo, Airtel, ideni) that reduce stock
- [x] Ideni book with balances and WhatsApp reminders
- [x] Seller reports (today / 7 / 30 days, top products, ideni outstanding and repayment rate)
- [x] Admin overview + shop health score
- [x] eNkingi Pro: 30-day trial, MoMo/Airtel payment with admin confirmation
- [ ] Kinyarwanda translations for the new seller screens
- [ ] Featured placement for Pro shops

# Migration 0010 verification
- [x] Inspect migration history and confirm the seller tools schema was missing.
- [x] Apply the pending schema with atomic trial and pending-payment safeguards; refresh generated database types to repair preview errors.
- [x] Verify seller tools access restrictions (17 tests passed), signed-in admin Pro payments/settings/shop health and seller stock; preview reports build OK with no browser runtime errors.

# Dashboard authentication and roles
- [x] Keep dashboard routes behind sign-in; verify seller ownership policies and public product/category reads.
- [x] Require the admin role before the admin dashboard loads and remove automatic admin sign-up grants.
- [x] Assign the requested admin account (enkingientreprise@gmail.com) the admin role.

# Dashboard route access audit
- [x] Gate every seller page by role before its content or queries mount; preserve the public shopping flow.
- [x] Clear private cached data on sign-out and recheck route access after session changes.
- [x] Verify database ownership and blocked admin self-assignment with direct access checks; remove all temporary test records.
- [x] Test all ten admin/seller routes as visitor, customer, seller and admin; verify sign-out/history, public catalogue/details/cart and signed-in checkout without placing an order. All 24 regression tests passed.
