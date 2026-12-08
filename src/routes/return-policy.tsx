import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
export const Route = createFileRoute("/return-policy")({
  head: () => ({meta: [
    {title: "Returns and refunds | eNkingi Ruyenzi"},
    {name: "description", content: "Return and refund guidance for purchases from neighbourhood shops on eNkingi in Ruyenzi."},
    {property: "og:title", content: "Returns and refunds | eNkingi"},
    {property: "og:description", content: "Contact the eNkingi team about a wrong, damaged or missing item from your Ruyenzi order."},
    {property: "og:type", content: "website"}, {name: "twitter:card", content: "summary_large_image"},
  ]}),
  component: ReturnPolicy,
});
function ReturnPolicy() {
  const { t } = useT();
  return <div className="container-page max-w-3xl py-10">
    <h1 className="text-2xl font-bold">{t("returns.title")}</h1>
    <p className="mt-4 text-muted-foreground">{t("returns.intro")}</p>
    <div className="mt-8 space-y-6 text-sm leading-relaxed">
      <p>{t("returns.p1")}</p><p>{t("returns.p2")}</p><p>{t("returns.p3")}</p><p>{t("returns.contact")}</p>
    </div>
    <div className="mt-8 flex flex-wrap gap-3"><Button asChild><a href="https://wa.me/250791861439" target="_blank" rel="noopener noreferrer"><MessageCircle />{t("contact.whatsapp")}</a></Button><Button asChild variant="outline"><a href="tel:+250791861439"><Phone />+250 791 861 439</a></Button></div>
    <Link to="/contact" className="mt-6 block text-sm text-primary">{t("nav.contact")}</Link>
  </div>;
}
