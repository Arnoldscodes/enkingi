import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/lib/i18n";
export function PaymentSettings() {
  const { t } = useT();
  const client = useQueryClient();
  const [momo, setMomo] = useState("");
  const [airtel, setAirtel] = useState("");
  const [proPrice, setProPrice] = useState("0");
  const [saving, setSaving] = useState(false);
  const settings = useQuery({queryKey: ["payment-settings"], queryFn: async () => {
    const { data, error } = await supabase.from("platform_settings").select("*").eq("id", 1).single();
    if (error) throw error;
    return data;
  }});
  useEffect(() => { if (settings.data) { setMomo(settings.data.momo_merchant_code); setAirtel(settings.data.airtel_merchant_code); setProPrice(String(settings.data.pro_monthly_price ?? 0)); } }, [settings.data]);
  return <form className="max-w-lg space-y-5" onSubmit={async e => {
    e.preventDefault(); if (saving) return; setSaving(true);
    const { error } = await supabase.from("platform_settings").update({momo_merchant_code: momo.trim(), airtel_merchant_code: airtel.trim(), pro_monthly_price: Math.max(0, Math.round(Number(proPrice) || 0)), updated_at: new Date().toISOString()}).eq("id", 1).select("id").single();
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(t("common.saved")); void client.invalidateQueries({queryKey: ["payment-settings"]});
  }}>
    <h2 className="text-lg font-semibold">{t("checkout.payment")}</h2>
    <div className="space-y-2"><Label htmlFor="momo-code">MTN MoMo · {t("checkout.merchant")}</Label><Input id="momo-code" inputMode="numeric" pattern="[0-9]*" maxLength={30} value={momo} onChange={e => setMomo(e.target.value)} /></div>
    <div className="space-y-2"><Label htmlFor="airtel-code">Airtel Money · {t("checkout.merchant")}</Label><Input id="airtel-code" inputMode="numeric" pattern="[0-9]*" maxLength={30} value={airtel} onChange={e => setAirtel(e.target.value)} /></div>
    <div className="space-y-2"><Label htmlFor="pro-price">eNkingi Pro · monthly price (RWF, 0 = not on sale yet)</Label><Input id="pro-price" type="number" min={0} inputMode="numeric" value={proPrice} onChange={e => setProPrice(e.target.value)} /></div>
    {settings.isError && <p className="text-sm text-destructive">{t("error.retry")}</p>}
    <Button disabled={saving || settings.isLoading || settings.isError}>{saving ? t("common.saving") : t("common.save")}</Button>
  </form>;
}
