import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Minus, Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProGate } from "@/components/site/ProGate";
import { formatDate, formatRWF } from "@/lib/format";
import { SHOP_PAYMENT_METHODS } from "@/lib/sellerTools";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/seller/sale")({
  head: () => ({ meta: [
    { title: "New sale | eNkingi seller" },
    { name: "description", content: "Record an in-shop sale and update your eNkingi inventory." },
    { property: "og:title", content: "New sale | eNkingi seller" },
    { property: "og:description", content: "Record an in-shop sale and update your eNkingi inventory." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => (
    <ProGate feature="sale">{(id) => <NewSale sellerId={id} />}</ProGate>
  ),
});

type Item = { id: string; title: string; price: number; stock: number };

function NewSale({ sellerId }: { sellerId: string }) {
  const { t } = useT();
  const client = useQueryClient();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState("cash");
  const [customerId, setCustomerId] = useState("");
  const [saving, setSaving] = useState(false);

  const products = useQuery({
    queryKey: ["seller-stock", sellerId],
    queryFn: async (): Promise<Item[]> => {
      const { data, error } = await supabase
        .from("products")
        .select("id, title, price, stock, low_stock_threshold, is_active")
        .eq("seller_id", sellerId)
        .order("title");
      if (error) throw error;
      return (data ?? []) as Item[];
    },
  });
  const customers = useQuery({
    queryKey: ["credit-customers", sellerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("credit_customers")
        .select("id, name, phone")
        .eq("seller_id", sellerId)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
  const recent = useQuery({
    queryKey: ["shop-sales-recent", sellerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shop_sales")
        .select("id, total, payment_method, created_at, shop_sale_items(title, quantity)")
        .eq("seller_id", sellerId)
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data ?? [];
    },
  });

  const list = useMemo(() => products.data ?? [], [products.data]);
  const byId = useMemo(() => new Map(list.map((p) => [p.id, p])), [list]);
  const lines = Object.entries(cart)
    .filter(([, q]) => q > 0)
    .map(([id, q]) => ({ product: byId.get(id), quantity: q }))
    .filter((l) => l.product);
  const total = lines.reduce((s, l) => s + Number(l.product!.price) * l.quantity, 0);
  const shown = list.filter((p) => p.title.toLowerCase().includes(search.trim().toLowerCase()));

  const change = (p: Item, delta: number) =>
    setCart((c) => ({ ...c, [p.id]: Math.min(p.stock, Math.max(0, (c[p.id] ?? 0) + delta)) }));

  const submit = async () => {
    if (saving || lines.length === 0) return;
    if (method === "credit" && !customerId) {
      toast.error(t("ss.chooseCustomerError"));
      return;
    }
    setSaving(true);
    const { error } = await supabase.rpc("record_shop_sale", {
      _seller_id: sellerId,
      _items: lines.map((l) => ({ product_id: l.product!.id, quantity: l.quantity })),
      _payment_method: method,
      ...(method === "credit" ? { _credit_customer_id: customerId } : {}),
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("ss.saved", { amount: formatRWF(total) }));
    setCart({});
    setCustomerId("");
    for (const key of ["seller-stock", "shop-sales-recent", "credit-entries", "seller-reports"])
      void client.invalidateQueries({ queryKey: [key, sellerId] });
  };

  return (
    <div className="container-page max-w-3xl py-10">
      <Link to="/seller" className="text-sm text-primary">
        {t("st.backToDashboard")}
      </Link>
      <h1 className="mt-2 text-2xl font-bold">{t("ss.title")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("ss.intro")}
      </p>

      <div className="relative mt-6">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder={t("ss.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="mt-4 space-y-2">
        {shown.map((p) => (
          <div key={p.id} className="surface-card flex items-center justify-between gap-3 p-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{p.title}</p>
              <p className="text-xs text-muted-foreground">
                {formatRWF(Number(p.price))} · {t("ss.inStock", { n: p.stock })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="outline"
                aria-label={t("ss.less", { name: p.title })}
                disabled={!cart[p.id]}
                onClick={() => change(p, -1)}
              >
                <Minus />
              </Button>
              <span className="w-8 text-center font-semibold">{cart[p.id] ?? 0}</span>
              <Button
                size="icon"
                variant="outline"
                aria-label={t("ss.more", { name: p.title })}
                disabled={(cart[p.id] ?? 0) >= p.stock}
                onClick={() => change(p, 1)}
              >
                <Plus />
              </Button>
            </div>
          </div>
        ))}
        {!products.isLoading && list.length === 0 && (
          <p className="text-sm text-muted-foreground">{t("ss.addProductsFirst")}</p>
        )}
      </div>

      <div className="surface-card sticky bottom-20 mt-6 space-y-4 p-4 md:bottom-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            {t("st.items", { n: lines.reduce((s, l) => s + l.quantity, 0) })}
          </span>
          <span className="text-xl font-bold text-primary">{formatRWF(total)}</span>
        </div>
        <div className="space-y-2">
          <Label>{t("ss.payment")}</Label>
          <div className="flex flex-wrap gap-2">
            {SHOP_PAYMENT_METHODS.map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={method === value ? "default" : "outline"}
                onClick={() => setMethod(value)}
              >
                {t(`spay.${value}`)}
              </Button>
            ))}
          </div>
        </div>
        {method === "credit" && (
          <div className="space-y-2">
            <Label htmlFor="credit-customer">{t("ss.creditCustomer")}</Label>
            <select
              id="credit-customer"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
            >
              <option value="">{t("ss.chooseCustomer")}</option>
              {(customers.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.phone ? ` · ${c.phone}` : ""}
                </option>
              ))}
            </select>
            <Link to="/seller/ideni" className="text-xs text-primary">
              {t("ss.addCustomer")}
            </Link>
          </div>
        )}
        <Button
          className="w-full"
          disabled={saving || lines.length === 0}
          onClick={() => void submit()}
        >
          {saving ? t("common.saving") : t("ss.save")}
        </Button>
      </div>

      <h2 className="mt-10 text-lg font-semibold">{t("ss.recent")}</h2>
      <div className="mt-3 space-y-2">
        {(recent.data ?? []).map((s) => (
          <div
            key={s.id}
            className="surface-card flex items-start justify-between gap-3 p-3 text-sm"
          >
            <div className="min-w-0">
              <p className="truncate">
                {(s.shop_sale_items ?? []).map((i) => `${i.quantity} × ${i.title}`).join(", ")}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDate(s.created_at)} ·{" "}
                {t(`spay.${s.payment_method}`)}
              </p>
            </div>
            <span className="font-semibold">{formatRWF(Number(s.total))}</span>
          </div>
        ))}
        {!recent.isLoading && (recent.data ?? []).length === 0 && (
          <p className="text-sm text-muted-foreground">{t("ss.noSales")}</p>
        )}
      </div>
    </div>
  );
}
