import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n";
export function ReturnTermsManager() {
  const { t } = useT();
  const client = useQueryClient();
  const [en, setEn] = useState("");
  const [rw, setRw] = useState("");
  const [saving, setSaving] = useState(false);
  const settings = useQuery({queryKey: ["return-terms"], queryFn: async () => {
    const { data, error } = await supabase.from("platform_settings").select("return_terms_en,return_terms_rw").eq("id", 1).single();
    if (error) throw error;
    return data;
  }});
  useEffect(() => { if (settings.data) { setEn(settings.data.return_terms_en); setRw(settings.data.return_terms_rw); } }, [settings.data]);
  if (settings.isError) return <Button onClick={() => void settings.refetch()}>{t("error.retry")}</Button>;
  return <form className="max-w-3xl space-y-6" onSubmit={async e => {
    e.preventDefault(); if (saving || !settings.data) return; setSaving(true);
    const { error } = await supabase.from("platform_settings").update({return_terms_en: en.trim(), return_terms_rw: rw.trim(), updated_at: new Date().toISOString()}).eq("id", 1).select("id").single();
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(t("common.saved")); void client.invalidateQueries({queryKey: ["return-terms"]});
  }}>
    <h2 className="text-lg font-semibold">{t("returns.title")}</h2>
    <div className="space-y-2"><Label htmlFor="returns-rw">Ikinyarwanda</Label><Textarea id="returns-rw" className="min-h-64" maxLength={20000} value={rw} onChange={e => setRw(e.target.value)} disabled={saving || settings.isLoading} /></div>
    <div className="space-y-2"><Label htmlFor="returns-en">English</Label><Textarea id="returns-en" className="min-h-64" maxLength={20000} value={en} onChange={e => setEn(e.target.value)} disabled={saving || settings.isLoading} /></div>
    <Button disabled={saving || settings.isLoading}>{saving ? t("common.saving") : t("common.save")}</Button>
  </form>;
}
