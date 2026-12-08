import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";

export function ProductReviews({ productId }: { productId: string }) {
  const { t } = useT();
  const reviews = useQuery({
    queryKey: ["product-reviews", productId],
    queryFn: async () => {
      const { data, error } = await supabase.from("reviews").select("id,rating,comment,author_name,created_at").eq("product_id", productId).order("created_at", { ascending: false }).limit(30);
      if (error) throw error;
      return data ?? [];
    },
  });
  if (!reviews.data?.length) return null;
  const average = reviews.data.reduce((sum, r) => sum + r.rating, 0) / reviews.data.length;
  return <section className="mt-10 border-t border-border pt-6">
    <div className="flex items-center gap-3"><h2 className="text-xl font-semibold">{t("product.reviews")}</h2><span className="inline-flex items-center gap-1 text-sm text-primary"><Star className="h-4 w-4 fill-current" />{average.toFixed(1)} ({reviews.data.length})</span></div>
    <ul className="mt-4 divide-y divide-border">{reviews.data.map(review => <li key={review.id} className="py-4">
      <div className="flex gap-1 text-primary" aria-label={`${review.rating}/5`}>{Array.from({length: 5}, (_, i) => <Star key={i} className={`h-4 w-4 ${i < review.rating ? "fill-current" : "text-muted-foreground"}`} />)}</div>
      {review.author_name && <p className="mt-2 text-sm font-medium">{review.author_name}</p>}
      {review.comment && <p className="mt-1 break-words text-sm text-muted-foreground">{review.comment}</p>}
    </li>)}</ul>
  </section>;
}
