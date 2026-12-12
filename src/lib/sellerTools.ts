import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** In-shop payment methods; labels live in i18n under spay.<method>. */
export const SHOP_PAYMENT_METHODS = ["cash", "mtn_momo", "airtel_money", "credit"] as const;

/** The shop's Pro plan. Pro unlocks the sales book, ideni book and reports. */
export function useShopPlan(sellerId: string | undefined) {
  return useQuery({
    queryKey: ["shop-plan", sellerId],
    enabled: !!sellerId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shop_plans")
        .select("*")
        .eq("seller_id", sellerId!)
        .maybeSingle();
      if (error) throw error;
      const until = data?.pro_until ? new Date(data.pro_until) : null;
      const isPro = !!until && until.getTime() > Date.now();
      const daysLeft = until
        ? Math.max(0, Math.ceil((until.getTime() - Date.now()) / 86_400_000))
        : 0;
      return { isPro, until, daysLeft, trialUsed: !!data?.trial_used };
    },
  });
}

/** Rwandan phone number → wa.me format (2507XXXXXXXX), or null if it doesn't look valid. */
export function whatsappNumber(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (/^2507\d{8}$/.test(digits)) return digits;
  if (/^07\d{8}$/.test(digits)) return `250${digits.slice(1)}`;
  if (/^7\d{8}$/.test(digits)) return `250${digits}`;
  return null;
}

export function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function daysAgo(days: number) {
  const d = startOfDay();
  d.setDate(d.getDate() - days);
  return d;
}
