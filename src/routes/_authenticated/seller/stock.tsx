import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Minus, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useMySeller } from "@/hooks/useMySeller";
import { formatRWF } from "@/lib/format";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/seller/stock")({
  head: () => ({ meta: [
    { title: "Stock book | eNkingi seller" },
    { name: "description", content: "Track product stock and low-stock alerts for your eNkingi shop." },
    { property: "og:title", content: "Stock book | eNkingi seller" },
    { property: "og:description", content: "Track product stock and low-stock alerts for your eNkingi shop." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: StockBook,
});

type StockRow = {
  id: string;
  title: string;
  price: number;
  stock: number;
  low_stock_threshold: number;
  is_active: boolean;
};

function StockBook() {
  const { t } = useT();
  const seller = useMySeller();
  const client = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "low" | "out">("all");

  const products = useQuery({
    queryKey: ["seller-stock", seller.data?.id],
    enabled: !!seller.data?.id,
    queryFn: async (): Promise<StockRow[]> => {
      const { data, error } = await supabase
        .from("products")
        .select("id, title, price, stock, low_stock_threshold, is_active")
        .eq("seller_id", seller.data!.id)
        .order("title");
      if (error) throw error;
      return (data ?? []) as StockRow[];
    },
  });

  const save = async (
    row: StockRow,
    patch: Partial<Pick<StockRow, "stock" | "low_stock_threshold">>,
  ) => {
    if (busy) return;
    setBusy(row.id);
    const { error } = await supabase
      .from("products")
      .update(patch)
      .eq("id", row.id)
      .select("id")
      .single();
    setBusy(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    void client.invalidateQueries({ queryKey: ["seller-stock", seller.data?.id] });
  };

  if (!seller.isLoading && !seller.data) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-xl font-semibold">{t("st.noStorefront")}</h1>
        <Button asChild className="mt-6">
          <Link to="/become-a-seller">{t("st.registerBusiness")}</Link>
        </Button>
      </div>
    );
  }

  const rows = products.data ?? [];
  const low = rows.filter((r) => r.stock > 0 && r.stock <= r.low_stock_threshold);
  const out = rows.filter((r) => r.stock <= 0);
  const shown = filter === "low" ? low : filter === "out" ? out : rows;

  return (
    <div className="container-page max-w-3xl py-10">
      <Link to="/seller" className="text-sm text-primary">
        {t("st.backToDashboard")}
      </Link>
      <h1 className="mt-2 text-2xl font-bold">{t("sd.stockBook")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("sk.intro")}
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={filter === "all" ? "default" : "outline"}
          onClick={() => setFilter("all")}
        >
          {t("sk.all", { n: rows.length })}
        </Button>
        <Button
          size="sm"
          variant={filter === "low" ? "default" : "outline"}
          onClick={() => setFilter("low")}
        >
          {t("sk.low", { n: low.length })}
        </Button>
        <Button
          size="sm"
          variant={filter === "out" ? "default" : "outline"}
          onClick={() => setFilter("out")}
        >
          {t("sk.out", { n: out.length })}
        </Button>
      </div>

      <div className="mt-6 space-y-3">
        {shown.map((row) => (
          <div
            key={row.id}
            className="surface-card flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">{row.title}</p>
              <p className="text-xs text-muted-foreground">{formatRWF(Number(row.price))}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {row.stock <= 0 ? (
                  <Badge variant="destructive">{t("sk.badgeOut")}</Badge>
                ) : row.stock <= row.low_stock_threshold ? (
                  <Badge variant="secondary">{t("sk.badgeLow")}</Badge>
                ) : null}
                {!row.is_active && <Badge variant="outline">{t("sp.hidden")}</Badge>}
                <label className="flex items-center gap-1 text-xs text-muted-foreground">
                  {t("sk.alertAt")}
                  <Input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    className="h-7 w-16 px-2 text-xs"
                    defaultValue={row.low_stock_threshold}
                    onBlur={(e) => {
                      const v = Math.max(0, Math.floor(Number(e.target.value)));
                      if (Number.isFinite(v) && v !== row.low_stock_threshold)
                        void save(row, { low_stock_threshold: v });
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="outline"
                aria-label={t("sk.removeOne", { name: row.title })}
                disabled={busy === row.id || row.stock <= 0}
                onClick={() => void save(row, { stock: row.stock - 1 })}
              >
                <Minus />
              </Button>
              <span className="w-10 text-center text-lg font-semibold">{row.stock}</span>
              <Button
                size="icon"
                variant="outline"
                aria-label={t("sk.addOne", { name: row.title })}
                disabled={busy === row.id}
                onClick={() => void save(row, { stock: row.stock + 1 })}
              >
                <Plus />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy === row.id || row.stock === 0}
                onClick={() => void save(row, { stock: 0 })}
              >
                {t("sk.markOut")}
              </Button>
            </div>
          </div>
        ))}
        {!products.isLoading && shown.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {rows.length === 0
              ? t("sk.noProducts")
              : t("sk.nothing")}
          </p>
        )}
        {products.isError && (
          <p className="text-sm text-destructive">{t("sk.loadError")}</p>
        )}
      </div>
    </div>
  );
}
