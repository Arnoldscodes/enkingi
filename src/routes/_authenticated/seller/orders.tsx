import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMySeller } from "@/hooks/useMySeller";
import { formatDate, formatRWF } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { ORDER_STATUS_LABEL, type Order, type OrderStatus } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/seller/orders")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Storefront orders | eNkingi seller" },
      { name: "description", content: "Accept, prepare and deliver customer orders from your storefront." },
      { property: "og:title", content: "eNkingi storefront orders" },
      { property: "og:description", content: "Manage incoming Ruyenzi orders." },
    ],
  }),
  component: SellerOrders,
});

const NEXT_ACTIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  placed: ["preparing", "rejected"],
  accepted: ["preparing"],
  preparing: ["out_for_delivery"],
  ready: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
};

function SellerOrders() {
  const { t } = useT();
  const [busyId, setBusyId] = useState<string | null>(null);
  const seller = useMySeller();
  const queryClient = useQueryClient();

  const orders = useQuery({
    queryKey: ["seller-orders-full", seller.data?.id],
    enabled: !!seller.data?.id,
    queryFn: async (): Promise<Order[]> => {
      const id = seller.data?.id;
      if (!id) return [];
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("seller_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Order[];
    },
  });

  const sellerId = seller.data?.id;
  useEffect(() => {
    if (!sellerId) return;
    const channel = supabase
      .channel(`seller-orders-${sellerId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `seller_id=eq.${sellerId}` },
        (payload) => {
          if (payload.eventType === "INSERT") toast.success(t("seller.newOrder"));
          void queryClient.invalidateQueries({ queryKey: ["seller-orders-full", sellerId] });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [sellerId, queryClient, t]);

  const updateOrder = async (orderId: string, patch: { status?: OrderStatus; payment_status?: string }) => {
    if (busyId) return;
    setBusyId(orderId);
    const { error } = await supabase.from("orders").update(patch).eq("id", orderId).select("id").single();
    setBusyId(null);
    if (error) { toast.error(error.message); return; }
    toast.success(t("common.saved"));
    void queryClient.invalidateQueries({ queryKey: ["seller-orders-full", seller.data?.id] });
    void queryClient.invalidateQueries({ queryKey: ["order", orderId] });
  };

  if (!seller.isLoading && !seller.data) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-xl font-semibold">{t("seller.registerFirst")}</h1>
        <Button asChild className="mt-6">
          <Link to="/become-a-seller">{t("nav.sell")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <h1 className="text-2xl font-bold">{t("orders.title")}</h1>
      <div className="mt-8 space-y-4">
        {(orders.data ?? []).map((order) => (
          <div key={order.id} className="surface-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium">{order.order_number}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(order.created_at)} • {order.delivery_address} • {order.phone}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-primary">{formatRWF(Number(order.total))}</span>
                <Badge variant="secondary">{t(`status.${order.status}`)}</Badge>
              </div>
            </div>

            <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
              {(order.order_items ?? []).map((item) => (
                <li key={item.id}>
                  {item.quantity} × {item.title}
                </li>
              ))}
            </ul>

            <p className="mt-3 text-sm">{t("order.payment")}: {order.payment_method === "mtn_momo" ? "MTN MoMo" : order.payment_method === "airtel_money" ? "Airtel Money" : order.payment_method === "mobile_money" ? t("order.momo") : t("order.cod")}</p>
            <p className="mt-1 text-sm font-medium text-primary">{t(`pay.${order.payment_status ?? "not_required"}`)}</p>
            {order.payment_reference && <p className="mt-1 break-all text-sm text-muted-foreground">{t("order.txid")}: {order.payment_reference}</p>}
            {order.payment_status === "pending_verification" && <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" disabled={!!busyId} onClick={() => void updateOrder(order.id, {payment_status: "verified"})}>{t("seller.verifyPayment")}</Button>
              <Button size="sm" variant="outline" disabled={!!busyId} onClick={() => void updateOrder(order.id, {payment_status: "rejected"})}>{t("seller.rejectPayment")}</Button>
            </div>}
            <div className="mt-4 flex flex-wrap gap-2">
              {(NEXT_ACTIONS[order.status] ?? []).map((action) => (
                <Button
                  key={action}
                  size="sm"
                  variant={action === "rejected" ? "outline" : "default"}
                  disabled={!!busyId}
                  onClick={() => void updateOrder(order.id, {status: action})}
                >
                  {t(`status.${action}`)}
                </Button>
              ))}
            </div>
          </div>
        ))}
        {(orders.data ?? []).length === 0 && (
          <p className="text-sm text-muted-foreground">{t("orders.empty")}</p>
        )}
      </div>
    </div>
  );
}
