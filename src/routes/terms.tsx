import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage } from "@/components/site/LegalPage";
import { CONTACT_EMAIL, CONTACT_PHONE } from "./contact";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service | eNkingi" },
      { name: "description", content: "The rules for buying and selling on eNkingi." },
      { property: "og:title", content: "Terms of Service | eNkingi" },
      { property: "og:description", content: "The rules for buying and selling on eNkingi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Terms,
});

function Terms() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        These terms apply when you use enkingi.shop, run by eNkingi in Kigali, Rwanda. By creating an
        account or placing an order, you agree to them. If you do not agree, please do not use eNkingi.
      </p>

      <h2>What eNkingi does</h2>
      <p>
        eNkingi is a marketplace. Independent neighbourhood shops list and sell their own products,
        and we help buyers find them, place orders and arrange delivery. Each shop is responsible for
        the products it sells, their descriptions and their prices.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Give accurate information and keep it up to date.</li>
        <li>Keep your sign-in details private. You are responsible for activity on your account.</li>
        <li>You must be at least 16 years old, or have a parent's or guardian's permission, to use eNkingi.</li>
      </ul>

      <h2>Orders and payment</h2>
      <ul>
        <li>Prices are shown in Rwandan francs (RWF). The price, delivery charge and total are shown before you confirm an order.</li>
        <li>An order is confirmed once the shop accepts it and, where required, payment is confirmed.</li>
        <li>A shop may cancel an order if an item is out of stock or a price was clearly wrong. If you already paid, you will be refunded.</li>
        <li>Delivery times are estimates and may vary.</li>
      </ul>

      <h2>Returns and refunds</h2>
      <p>
        Returns follow our <Link to="/return-policy" className="text-primary">return policy</Link>.
        Contact us quickly if an item is wrong, damaged or missing.
      </p>

      <h2>Sellers</h2>
      <ul>
        <li>Sellers must be approved by eNkingi before their shop goes live.</li>
        <li>Sellers must list only genuine, legal products they can supply, with honest descriptions, photos and prices.</li>
        <li>Sellers must prepare orders on time and treat buyers fairly.</li>
        <li>We may pause or remove a shop or listing that breaks these terms or the law.</li>
      </ul>

      <h2>Acceptable use</h2>
      <p>
        Do not use eNkingi to break the law, sell prohibited or counterfeit goods, post false
        reviews, harass others, or interfere with the website. We may suspend accounts that do.
      </p>

      <h2>Reviews and content</h2>
      <p>
        You keep ownership of the reviews, photos and text you post, and you allow eNkingi to show them
        on the platform. We may remove content that is false, offensive or unlawful.
      </p>

      <h2>Liability</h2>
      <p>
        We work hard to keep eNkingi running well, but the service is provided as it is. As far as the
        law allows, eNkingi is not responsible for indirect losses, or for problems caused by a shop's
        products beyond what Rwandan consumer law requires. Nothing in these terms removes rights you
        have under Rwandan law.
      </p>

      <h2>Privacy</h2>
      <p>
        Our <Link to="/privacy" className="text-primary">privacy policy</Link> explains how we handle
        your personal information.
      </p>

      <h2>Changes and law</h2>
      <p>
        We may update these terms and will change the date at the top when we do. These terms are
        governed by the laws of the Republic of Rwanda.
      </p>

      <h2>Contact us</h2>
      <p>
        Email: <a className="text-primary" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a><br />
        Phone / WhatsApp: {CONTACT_PHONE}
      </p>
    </LegalPage>
  );
}
