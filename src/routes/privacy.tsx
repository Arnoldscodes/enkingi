import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/site/LegalPage";
import { CONTACT_EMAIL, CONTACT_PHONE } from "./contact";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | eNkingi" },
      { name: "description", content: "How eNkingi collects, uses and protects your personal information." },
      { property: "og:title", content: "Privacy Policy | eNkingi" },
      { property: "og:description", content: "How eNkingi collects, uses and protects your personal information." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        eNkingi ("we", "us") runs the online marketplace at enkingi.shop, which connects buyers with
        small neighbourhood shops in Rwanda. This policy explains what personal information we
        collect, why we collect it, and the choices you have. We handle personal data in line with
        Rwanda's Law N° 058/2021 on the protection of personal data and privacy.
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li><strong>Account details:</strong> your name, email address and profile picture when you create an account or sign in with Google, and your phone number if you add it.</li>
        <li><strong>Order details:</strong> the products you order, your delivery address, phone number and order history.</li>
        <li><strong>Payment details:</strong> payments are made by mobile money directly to the shop or to eNkingi. We record the payment status and any reference you give us. We do not store your mobile money PIN or card numbers.</li>
        <li><strong>Seller details:</strong> if you open a shop, your shop name, location, contact details and the products you list.</li>
        <li><strong>Job applications:</strong> if you apply for a role, the CV and information you submit.</li>
        <li><strong>Messages and reviews:</strong> what you send through the contact form and the reviews you post.</li>
        <li><strong>Usage information:</strong> only if you accept analytics cookies, which pages you visit on eNkingi. We do not record form contents or sell this data.</li>
        <li><strong>Notifications:</strong> if you allow push notifications, a device token so we can send you order updates.</li>
      </ul>

      <h2>How we use your information</h2>
      <ul>
        <li>To create and secure your account and let you sign in.</li>
        <li>To process orders, share the details a shop needs to prepare and deliver your order, and send you updates.</li>
        <li>To run shops on the platform and review seller and job applications.</li>
        <li>To answer your questions, handle returns and resolve problems.</li>
        <li>To improve eNkingi and keep it safe from fraud and misuse.</li>
      </ul>

      <h2>Google sign-in</h2>
      <p>
        If you sign in with Google, we receive only your name, email address and profile picture
        from Google. We use them only to create and identify your eNkingi account. We do not access
        your Gmail, contacts, Drive or any other Google data, and we do not sell or share Google
        user data with advertisers.
      </p>

      <h2>Who we share it with</h2>
      <ul>
        <li><strong>Shops:</strong> the shop you buy from sees your name, phone number, delivery address and order so it can fulfil it.</li>
        <li><strong>Service providers:</strong> companies that host our website, database, sign-in and notifications for us. They may only use your data to provide that service.</li>
        <li><strong>The law:</strong> when Rwandan law or a lawful request requires it.</li>
      </ul>
      <p>We never sell your personal information.</p>

      <h2>How long we keep it</h2>
      <p>
        We keep your account information while your account is open. Order records are kept as long
        as needed for accounting, returns and legal requirements. CVs are kept only as long as needed
        to review the application. You can ask us to delete your data at any time.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct or delete your personal information, withdraw consent (for
        example to analytics cookies, through "Cookie settings" at the bottom of every page), or
        object to how we use it. To make a request, contact us using the details below.
      </p>

      <h2>Security</h2>
      <p>
        We use access controls and encrypted connections to protect your information. No online
        service is perfectly secure, so please keep your password private and tell us if you suspect
        misuse of your account.
      </p>

      <h2>Children</h2>
      <p>eNkingi is not intended for children under 16, and we do not knowingly collect their data.</p>

      <h2>Changes</h2>
      <p>If we change this policy, we will update the date at the top of this page.</p>

      <h2>Contact us</h2>
      <p>
        eNkingi, Ruyenzi, Kigali, Rwanda.<br />
        Email: <a className="text-primary" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a><br />
        Phone / WhatsApp: {CONTACT_PHONE}
      </p>
    </LegalPage>
  );
}
