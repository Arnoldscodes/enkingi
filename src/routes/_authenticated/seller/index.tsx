import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Package, ShoppingBag, Wallet, Clock, Boxes, ReceiptText, NotebookPen, BarChart3, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMySeller } from "@/hooks/useMySeller";
import { formatRWF } from "@/lib/format";
import type { Order } from "@/lib/types";
import { useShopPlan } from "@/lib/sellerTools";
import { useT } from "@/lib/i18n";
import { OrderAlerts } from "@/components/seller/OrderAlerts";

export const Route = createFileRoute("/_authenticated/seller/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Seller dashboard | eNkingi" },
      { name: "description", content: "Track your eNkingi storefront orders, revenue and products." },
      { property: "og:title", content: "eNkingi seller dashboard" },
      { property: "og:description", content: "Manage your Ruyenzi storefront." },
    ],
  }),
  component: SellerDashboard,
});


function SellerDashboard() {
  const { t } = useT();
  const seller = useMySeller();

  const orders = useQuery({
    queryKey: ["seller-orders", seller.data?.id],
    enabled: !!seller.data?.id,
    queryFn: async (): Promise<Order[]> => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("seller_id", seller.data!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Order[];
    },
  });

  const products = useQuery({
    queryKey: ["seller-product-count", seller.data?.id],
    enabled: !!seller.data?.id,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("seller_id", seller.data!.id);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const plan = useShopPlan(seller.data?.id);
  const lowStock = useQuery({
    queryKey: ["seller-stock", seller.data?.id],
    enabled: !!seller.data?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, title, price, stock, low_stock_threshold, is_active")
        .eq("seller_id", seller.data!.id)
        .order("title");
      if (error) throw error;
      return data ?? [];
    },
  });
  const low = (lowStock.data ?? []).filter((p) => p.stock <= p.low_stock_threshold);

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

  const list = orders.data ?? [];
  const revenue = list
    .filter((order) => order.status !== "rejected")
    .reduce((sum, order) => sum + Number(order.total), 0);
  const pending = list.filter((order) => order.status === "placed").length;

  const stats = [
    { label: t("sd.totalOrders"), value: String(list.length), icon: ShoppingBag },
    { label: t("sd.revenue"), value: formatRWF(revenue), icon: Wallet },
    { label: t("sd.products"), value: String(products.data ?? 0), icon: Package },
    { label: t("sd.pendingOrders"), value: String(pending), icon: Clock },
  ];

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{seller.data?.business_name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("sd.status")}{" "}
            <Badge variant={seller.data?.status === "approved" ? "default" : "secondary"}>
              {seller.data?.status ? t(`sd.status.${seller.data.status}`) : ""}
            </Badge>
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to="/seller/products">{t("sd.products")}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/seller/careers">{t("sd.careers")}</Link>
          </Button>
          <Button asChild>
            <Link to="/seller/orders">{t("sd.orders")}</Link>
          </Button>
        </div>
      </div>

      <OrderAlerts />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { to: "/seller/stock", label: t("sd.stockBook"), icon: Boxes },
          { to: "/seller/sale", label: t("sd.newSale"), icon: ReceiptText },
          { to: "/seller/ideni", label: t("sd.ideniBook"), icon: NotebookPen },
          { to: "/seller/reports", label: t("sd.reports"), icon: BarChart3 },
          { to: "/seller/plan", label: plan.data?.isPro ? t("sd.proDays", { n: plan.data.daysLeft }) : t("sd.getPro"), icon: Sparkles },
        ].map((tool) => (
          <Link key={tool.to} to={tool.to} className="surface-card flex flex-col items-center gap-2 p-4 text-center text-sm font-medium hover:border-primary">
            <tool.icon className="h-5 w-5 text-primary" />
            {tool.label}
          </Link>
        ))}
      </div>

      {low.length > 0 && (
        <Link to="/seller/stock" className="surface-card mt-4 block border-warning/40 bg-warning/10 p-4 text-sm">
          <strong>{t("sd.lowStock")}</strong> {low.slice(0, 4).map((p) => `${p.title} (${p.stock})`).join(", ")}
          {low.length > 4 ? t("sd.andMore", { n: low.length - 4 }) : ""}
        </Link>
      )}

      {seller.data?.status !== "approved" && (
        <div className="surface-card mt-6 border-warning/40 bg-warning/10 p-4 text-sm">
          {t("sd.awaitingApproval")}
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="surface-card p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <stat.icon className="h-5 w-5" />
            </span>
            <p className="mt-4 text-sm text-muted-foreground">{stat.label}</p>
            <p className="text-xl font-semibold">{stat.value}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-lg font-semibold">{t("sd.latestOrders")}</h2>
      <div className="mt-4 space-y-3">
        {list.slice(0, 5).map((order) => (
          <div key={order.id} className="surface-card flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-medium">{order.order_number}</p>
              <p className="text-xs text-muted-foreground">{order.delivery_address}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-primary">{formatRWF(Number(order.total))}</span>
              <Badge variant="secondary">{t(`status.${order.status}`)}</Badge>
            </div>
          </div>
        ))}
        {list.length === 0 && <p className="text-sm text-muted-foreground">{t("sd.noOrders")}</p>}
      </div>
    </div>
  );
}
