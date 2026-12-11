import { useQuery } from "@tanstack/react-query";
import { Phone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatRWF } from "@/lib/format";
import { daysAgo } from "@/lib/sellerTools";

type Health = "red" | "yellow" | "green";
const DOT: Record<Health, string> = {
  red: "bg-destructive",
  yellow: "bg-warning",
  green: "bg-primary",
};
const LABEL: Record<Health, string> = { red: "Needs a call", yellow: "Watch", green: "Healthy" };

const dayKey = (d: string) => d.slice(0, 10);

/**
 * Founder overview plus a green/yellow/red health score per approved shop.
 * Score (0–6): days active in last 7 (0–2), sales trend vs the week before (0–2),
 * repeat online customers in 30 days (0–1), ideni repayment rate in 30 days (0–1).
 */
export function ShopHealth() {
  const data = useQuery({
    queryKey: ["admin-shop-health"],
    queryFn: async () => {
      const since = daysAgo(30).toISOString();
      const [sellers, orders, sales, credit, payments] = await Promise.all([
        supabase
          .from("sellers")
          .select("id, business_name, owner_name, phone, status")
          .eq("status", "approved"),
        supabase
          .from("orders")
          .select("seller_id, customer_id, total, delivery_fee, status, created_at")
          .gte("created_at", since),
        supabase.from("shop_sales").select("seller_id, total, created_at").gte("created_at", since),
        supabase
          .from("credit_entries")
          .select("seller_id, kind, amount, created_at")
          .gte("created_at", since),
        supabase
          .from("plan_payments")
          .select("amount, status, reviewed_at")
          .eq("status", "verified")
          .gte("reviewed_at", since),
      ]);
      for (const r of [sellers, orders, sales, credit, payments]) if (r.error) throw r.error;
      return {
        sellers: sellers.data ?? [],
        orders: orders.data ?? [],
        sales: sales.data ?? [],
        credit: credit.data ?? [],
        payments: payments.data ?? [],
      };
    },
  });

  if (data.isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (data.isError || !data.data)
    return <p className="text-sm text-destructive">Could not load shop health. Please refresh.</p>;
  const { sellers, orders, sales, credit, payments } = data.data;

  const week = daysAgo(6);
  const prevWeek = daysAgo(13);
  const live = orders.filter((o) => o.status !== "rejected");
  const ordersWeek = live.filter((o) => new Date(o.created_at) >= week);
  const gmv = live.reduce((s, o) => s + Number(o.total), 0);
  const deliveryFees = orders
    .filter((o) => o.status === "delivered")
    .reduce((s, o) => s + Number(o.delivery_fee ?? 0), 0);
  const proRevenue = payments.reduce((s, p) => s + Number(p.amount), 0);
  const perBuyer = new Map<string, number>();
  for (const o of live) perBuyer.set(o.customer_id, (perBuyer.get(o.customer_id) ?? 0) + 1);
  const buyers = perBuyer.size;
  const repeatBuyers = [...perBuyer.values()].filter((n) => n > 1).length;

  const rows = sellers
    .map((s) => {
      const o = live.filter((x) => x.seller_id === s.id);
      const sh = sales.filter((x) => x.seller_id === s.id);
      const cr = credit.filter((x) => x.seller_id === s.id);
      const activeDays = new Set(
        [...o, ...sh, ...cr]
          .filter((x) => new Date(x.created_at) >= week)
          .map((x) => dayKey(x.created_at)),
      ).size;
      const value = (from: Date, to?: Date) =>
        [
          ...o.map((x) => ({ at: x.created_at, v: Number(x.total) })),
          ...sh.map((x) => ({ at: x.created_at, v: Number(x.total) })),
        ]
          .filter((x) => new Date(x.at) >= from && (!to || new Date(x.at) < to))
          .reduce((t, x) => t + x.v, 0);
      const thisWeek = value(week);
      const lastWeek = value(prevWeek, week);
      const trend =
        lastWeek === 0
          ? thisWeek > 0
            ? 100
            : 0
          : Math.round(((thisWeek - lastWeek) / lastWeek) * 100);
      const custCount = new Map<string, number>();
      for (const x of o) custCount.set(x.customer_id, (custCount.get(x.customer_id) ?? 0) + 1);
      const repeat = [...custCount.values()].filter((n) => n > 1).length;
      const given = cr.filter((x) => x.kind === "credit").reduce((t, x) => t + Number(x.amount), 0);
      const repaid = cr
        .filter((x) => x.kind === "repayment")
        .reduce((t, x) => t + Number(x.amount), 0);
      const repayRate = given > 0 ? repaid / given : null;

      let score = activeDays >= 5 ? 2 : activeDays >= 2 ? 1 : 0;
      score += thisWeek > 0 && trend >= 0 ? 2 : thisWeek > 0 ? 1 : 0;
      score += repeat > 0 ? 1 : 0;
      score += repayRate === null || repayRate >= 0.5 ? 1 : 0;
      const health: Health = score >= 5 ? "green" : score >= 3 ? "yellow" : "red";
      return { ...s, activeDays, thisWeek, trend, repeat, repayRate, score, health };
    })
    .sort((a, b) => a.score - b.score);

  const stats = [
    {
      label: "Active shops (7 days)",
      value: `${rows.filter((r) => r.activeDays > 0).length} / ${sellers.length}`,
    },
    { label: "Orders this week", value: String(ordersWeek.length) },
    { label: "Orders (30 days)", value: String(live.length) },
    { label: "Order value (30 days)", value: formatRWF(gmv) },
    { label: "Revenue (30 days)", value: formatRWF(deliveryFees + proRevenue) },
    {
      label: "Repeat buyers",
      value: buyers ? `${Math.round((repeatBuyers / buyers) * 100)}%` : "—",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="surface-card p-4">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="text-xl font-semibold">{s.value}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Revenue = delivery fees on delivered orders + confirmed Pro payments.
      </p>

      <h3 className="text-lg font-semibold">Shop health</h3>
      <div className="space-y-2">
        {rows.map((r) => (
          <div
            key={r.id}
            className="surface-card flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className={`h-3 w-3 shrink-0 rounded-full ${DOT[r.health]}`} aria-hidden />
              <div className="min-w-0">
                <p className="font-medium">
                  {r.business_name}{" "}
                  <span className="text-xs text-muted-foreground">· {LABEL[r.health]}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Active {r.activeDays}/7 days · This week {formatRWF(r.thisWeek)} (
                  {r.trend >= 0 ? "+" : ""}
                  {r.trend}%) · {r.repeat} repeat buyers · Ideni repaid{" "}
                  {r.repayRate === null ? "—" : `${Math.round(r.repayRate * 100)}%`}
                </p>
              </div>
            </div>
            <a
              href={`tel:${r.phone.replace(/\s/g, "")}`}
              className="flex items-center gap-1 text-sm text-primary"
            >
              <Phone className="h-4 w-4" />
              {r.owner_name} · {r.phone}
            </a>
          </div>
        ))}
        {rows.length === 0 && (
          <p className="text-sm text-muted-foreground">No approved shops yet.</p>
        )}
      </div>
    </div>
  );
}
