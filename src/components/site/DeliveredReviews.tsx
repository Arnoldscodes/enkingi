import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useT } from "@/lib/i18n";
import type { OrderItem } from "@/lib/types";

function ReviewForm({ item }: { item: OrderItem }) {
  const { t } = useT();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const existing = useQuery({
    queryKey: ["own-review", user?.id, item.product_id],
    enabled: !!user && !!item.product_id,
    queryFn: async () => {
      if (!user || !item.product_id) return null;
      const { data, error } = await supabase.from("reviews").select("id,rating").eq("user_id", user.id).eq("product_id", item.product_id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  if (!item.product_id) return null;
  if (existing.isLoading) return null;
  if (existing.data || submitted) return <p className="py-3 text-sm text-primary">{item.title} · {t("review.done")}</p>;
  return <form className="space-y-3 py-4" onSubmit={async event => {
    event.preventDefault();
    if (!user || !item.product_id || !rating || saving) return;
    setSaving(true);
    const { error } = await supabase.from("reviews").insert({ product_id: item.product_id, user_id: user.id, rating, comment: comment.trim() || null });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    setSubmitted(true);
    toast.success(t("review.thanks"));
    void queryClient.invalidateQueries({queryKey: ["product-reviews", item.product_id]});
    void existing.refetch();
  }}>
    <p className="text-sm font-medium">{item.title}</p>
    <div className="flex gap-1" role="group" aria-label={`${item.title} — ${t("review.title")}`}>{[1,2,3,4,5].map(value => <Button type="button" variant="ghost" size="icon" key={value} aria-label={`${value}/5`} aria-pressed={rating === value} disabled={saving} onClick={() => setRating(value)}><Star className={`h-6 w-6 ${value <= rating ? "fill-current text-primary" : "text-muted-foreground"}`} /></Button>)}</div>
    <Textarea aria-label={t("review.comment")} placeholder={t("review.comment")} value={comment} onChange={e => setComment(e.target.value)} maxLength={1000} disabled={saving} />
    <Button size="sm" disabled={!rating || saving || existing.isError}>{saving ? t("common.saving") : t("review.submit")}</Button>
  </form>;
}
export function DeliveredReviews({ items }: { items: OrderItem[] }) {
  const { t } = useT();
  const unique = items.filter((item, index) => item.product_id && items.findIndex(i => i.product_id === item.product_id) === index);
  if (!unique.length) return null;
  return <section className="mt-8 border-t border-border pt-6"><h2 className="font-semibold">{t("review.title")}</h2><div className="divide-y divide-border">{unique.map(item => <ReviewForm key={item.id} item={item} />)}</div></section>;
}
