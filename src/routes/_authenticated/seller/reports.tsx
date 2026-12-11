import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ProGate } from "@/components/site/ProGate";
import { formatRWF } from "@/lib/format";
import { daysAgo, startOfDay } from "@/lib/sellerTools";

export const Route = createFileRoute("/_authenticated/seller/reports")({
  head: () => ({ meta: [
    { title: "Sales reports | eNkingi seller" },
    { name: "description", content: "Review sales, top products and credit repayments for your eNkingi shop." },
    { property: "og:title", content: "Sales reports | eNkingi seller" },
    { property: "og:description", content: "Review sales, top products and credit repayments for your eNkingi shop." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <ProGate title="Sales reports">{(id) => <Reports sellerId={id} />}</ProGate>,
});

const PERIODS = { today: "Today", week: "Last 7 days", month: "Last 30 days" } as const;
type Period = keyof typeof PERIODS;

function Reports({ sellerId }: { sellerId: string }) {
  const [period, setPeriod] = useState<Period>("week");

  const data = useQuery({
    queryKey: ["seller-reports", sellerId],
    queryFn: async () => {
      const since = daysAgo(30).toISOString();
      const [orders, sales, credit] = await Promise.all([
        supabase
          .from("orders")
          .select(
            "total, delivery_fee, status, created_at, order_items(title, quantity, unit_price)",
          )
          .eq("seller_id", sellerId)
          .eq("status", "delivered")
          .gte("created_at", since),
        supabase
          .from("shop_sales")
          .select("total, created_at, shop_sale_items(title, quantity, unit_price)")
          .eq("seller_id", sellerId)
          .gte("created_at", since),
        supabase
          .from("credit_entries")
          .select("kind, amount, created_at")
          .eq("seller_id", sellerId),
      ]);
      if (orders.error) throw orders.error;
      if (sales.error) throw sales.error;
      if (credit.error) throw credit.error;
      return { orders: orders.data ?? [], sales: sales.data ?? [], credit: credit.data ?? [] };
    },
  });

  const from = period === "today" ? startOfDay() : daysAgo(period === "week" ? 6 : 29);
  const inPeriod = (d: string) => new Date(d) >= from;
  const orders = (data.data?.orders ?? []).filter((o) => inPeriod(o.created_at));
  const sales = (data.data?.sales ?? []).filter((s) => inPeriod(s.created_at));
  const onlineTotal = orders.reduce((s, o) => s + Number(o.total) - Number(o.delivery_fee ?? 0), 0);
  const shopTotal = sales.reduce((s, x) => s + Number(x.total), 0);

  const top = new Map<string, { qty: number; value: number }>();
  for (const item of [
    ...orders.flatMap((o) => o.order_items ?? []),
    ...sales.flatMap((s) => s.shop_sale_items ?? []),
  ]) {
    const row = top.get(item.title) ?? { qty: 0, value: 0 };
    row.qty += item.quantity;
    row.value += item.quantity * Number(item.unit_price);
    top.set(item.title, row);
  }
  const topList = [...top.entries()].sort((a, b) => b[1].value - a[1].value).slice(0, 5);

  const allCredit = data.data?.credit ?? [];
  const given = allCredit
    .filter((c) => c.kind === "credit")
    .reduce((s, c) => s + Number(c.amount), 0);
  const repaid = allCredit
    .filter((c) => c.kind === "repayment")
    .reduce((s, c) => s + Number(c.amount), 0);
  const outstanding = Math.max(0, given - repaid);
  const repaymentRate = given > 0 ? Math.min(100, Math.round((repaid / given) * 100)) : null;

  const stats = [
    { label: "Total sales", value: formatRWF(onlineTotal + shopTotal) },
    { label: "Online (delivered)", value: `${formatRWF(onlineTotal)} · ${orders.length}` },
    { label: "In the shop", value: `${formatRWF(shopTotal)} · ${sales.length}` },
    { label: "Ideni still owed", value: formatRWF(outstanding) },
    { label: "Ideni repaid", value: repaymentRate === null ? "—" : `${repaymentRate}%` },
  ];

  return (
    <div className="container-page max-w-3xl py-10">
      <Link to="/seller" className="text-sm text-primary">
        ← Dashboard
      </Link>
      <h1 className="mt-2 text-2xl font-bold">Sales reports</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {(Object.keys(PERIODS) as Period[]).map((p) => (
          <Button
            key={p}
            size="sm"
            variant={period === p ? "default" : "outline"}
            onClick={() => setPeriod(p)}
          >
            {PERIODS[p]}
          </Button>
        ))}
      </div>
      {data.isError && (
        <p className="mt-4 text-sm text-destructive">Could not load reports. Please refresh.</p>
      )}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {stats.map((s) => (
          <div key={s.label} className="surface-card p-4">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="text-xl font-semibold">{data.isLoading ? "…" : s.value}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Online sales count once the order is delivered, without the delivery fee.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Top products · {PERIODS[period]}</h2>
      <ol className="mt-3 space-y-2">
        {topList.map(([title, row], i) => (
          <li
            key={title}
            className="surface-card flex items-center justify-between gap-3 p-3 text-sm"
          >
            <span className="min-w-0 truncate">
              {i + 1}. {title}
            </span>
            <span className="shrink-0 text-muted-foreground">
              {row.qty} sold ·{" "}
              <span className="font-semibold text-foreground">{formatRWF(row.value)}</span>
            </span>
          </li>
        ))}
        {!data.isLoading && topList.length === 0 && (
          <p className="text-sm text-muted-foreground">No sales in this period yet.</p>
        )}
      </ol>
    </div>
  );
}
