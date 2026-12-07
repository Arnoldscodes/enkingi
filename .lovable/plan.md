# eNkingi upgrade plan (no rebuild)

Everything existing stays: accounts, shops, products, orders, admin, logo, themes, mobile bottom bar, Kinyarwanda default with English switch.

## 1. Look and cleanup
- Warmer local feel using existing green: earthy accent tones, softer cards, lighter pages for slow phones (smaller images, lazy loading, fewer animations).
- Remove the "Pilot_Ruyenzi_Kigali" label and other test/staging wording.
- Any homepage section with no content is hidden.
- All prices shown as "RWF 6,000".

## 2. Home
- Six main categories: Groceries, Household, Drinks, Personal care, Electronics, Other (existing extra categories like Hardware and Garage stay under Other, or stay visible - your choice).
- "Shops near you": verified shop cards with a verified badge.
- Featured products (admin already controls these).

## 3. Product page
- Photo, price, shop, stock, Add to cart (already there).
- New green "Order on WhatsApp" button opening WhatsApp to the shop's phone with product name, price and quantity filled in.

## 4. Checkout
- Fields: area, landmark, phone.
- Delivery fee RWF 1,000 (Ruyenzi only), added to the total.
- Payment: Cash on delivery, MTN MoMo, Airtel Money. For MoMo/Airtel, show the merchant code; buyer enters the transaction ID; order shows "Pending verification" until the shop confirms payment.

## 5. Order status
- Simplified steps: Received, Preparing, On the way, Delivered (existing orders mapped onto these).
- Shops see and update orders and payment verification in their dashboard.

## 6. Reviews, policy, contact
- Star rating + comment, only for products in the buyer's delivered orders, one per product.
- New Return policy page (draft text you can edit).
- Contact page gets a WhatsApp button next to phone and email.

## Database changes
- orders: add area, landmark, delivery_fee (default 1000), payment_reference (transaction ID), payment_status (not_required / pending_verification / verified / rejected).
- Platform settings: MTN MoMo and Airtel merchant codes (one place, admin editable).
- reviews: allow writing only after delivery, one review per buyer per product.
- categories: add Household, Drinks, Personal care, Other if missing.
- No data is deleted.

## Technical details
- Existing statuses map: placed->Received, accepted/preparing/ready->Preparing, out_for_delivery->On the way.
- Delivery-check for reviews enforced by database rule, not only the screen.
- New public route /return-policy with its own page metadata.
- All new text added to the existing English/Kinyarwanda translation file.
