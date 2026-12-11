import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatRWF } from "@/lib/format";

const METHOD: Record<string, string> = { mtn_momo: "MTN MoMo", airtel_money: "Airtel Money" };

/** Admin checks each Pro payment against the MoMo/Airtel statement, then confirms or rejects it. */
export function PlanPayments() {
  const client = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const payments = useQuery({
    queryKey: ["admin-plan-payments"],
    queryFn: async () => {
      const [pays, plans] = await Promise.all([
        supabase
          .from("plan_payments")
          .select("*, sellers(business_name, phone)")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("shop_plans").select("seller_id, pro_until, trial_used"),
      ]);
      if (pays.error) throw pays.error;
      if (plans.error) throw plans.error;
      return { pays: pays.data ?? [], plans: plans.data ?? [] };
    },
  });

  const review = async (id: string, approve: boolean) => {
    if (busy) return;
    setBusy(id);
    const { error } = await supabase.rpc("review_plan_payment", {
      _payment_id: id,
      _approve: approve,
    });
    setBusy(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(approve ? "Payment confirmed. Pro extended." : "Payment marked as not found.");
    void client.invalidateQueries({ queryKey: ["admin-plan-payments"] });
    void client.invalidateQueries({ queryKey: ["admin-shop-health"] });
  };

  if (payments.isError)
    return <p className="text-sm text-destructive">Could not load Pro payments.</p>;
  const pays = payments.data?.pays ?? [];
  const activePro = (payments.data?.plans ?? []).filter(
    (p) => p.pro_until && new Date(p.pro_until) > new Date(),
  ).length;
  const pending = pays.filter((p) => p.status === "pending_verification");

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {activePro} shops on Pro right now · {pending.length} payments to check. Set the monthly
        price in the Payments tab.
      </p>
      {pays.map((p) => (
        <div
          key={p.id}
          className="surface-card flex flex-wrap items-center justify-between gap-3 p-4"
        >
          <div>
            <p className="font-medium">
              {p.sellers?.business_name ?? "Shop"} · {formatRWF(Number(p.amount))} for {p.months}{" "}
              {p.months === 1 ? "month" : "months"}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatDate(p.created_at)} · {METHOD[p.payment_method] ?? p.payment_method} ·
              Transaction ID <span className="select-all font-mono">{p.payment_reference}</span>
            </p>
          </div>
          {p.status === "pending_verification" ? (
            <div className="flex gap-2">
              <Button size="sm" disabled={!!busy} onClick={() => void review(p.id, true)}>
                Confirm payment
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!!busy}
                onClick={() => void review(p.id, false)}
              >
                Not found
              </Button>
            </div>
          ) : (
            <Badge variant={p.status === "verified" ? "default" : "destructive"}>
              {p.status === "verified" ? "Confirmed" : "Not found"}
            </Badge>
          )}
        </div>
      ))}
      {!payments.isLoading && pays.length === 0 && (
        <p className="text-sm text-muted-foreground">No Pro payments yet.</p>
      )}
    </div>
  );
}
