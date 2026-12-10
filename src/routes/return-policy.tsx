import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle, Phone } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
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
  const { t, lang } = useT();
  const settings = useQuery({queryKey: ["return-terms"], queryFn: async () => {
    const { data, error } = await supabase.from("platform_settings").select("return_terms_en,return_terms_rw").eq("id", 1).single();
    if (error) throw error;
    return data;
  }});
  const terms = lang === "rw" ? settings.data?.return_terms_rw : settings.data?.return_terms_en;
  return <div className="container-page max-w-3xl py-10">
    <h1 className="text-2xl font-bold">{t("returns.title")}</h1>
    <p className="mt-4 text-muted-foreground">{t("returns.intro")}</p>
    <div className="mt-8 space-y-6 text-sm leading-relaxed">
      {!!terms && <p className="whitespace-pre-wrap break-words">{terms}</p>}
      <p>{t("returns.contact")}</p>
      {settings.isError && <Button variant="outline" onClick={() => void settings.refetch()}>{t("error.retry")}</Button>}
    </div>
    <div className="mt-8 flex flex-wrap gap-3"><Button asChild><a href="https://wa.me/250791861439" target="_blank" rel="noopener noreferrer"><MessageCircle />{t("contact.whatsapp")}</a></Button><Button asChild variant="outline"><a href="tel:+250791861439"><Phone />+250 791 861 439</a></Button></div>
    <Link to="/contact" className="mt-6 block text-sm text-primary">{t("nav.contact")}</Link>
  </div>;
}
