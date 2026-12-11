import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMySeller } from "@/hooks/useMySeller";
import { formatDate, formatRWF } from "@/lib/format";
import { useShopPlan } from "@/lib/sellerTools";

export const Route = createFileRoute("/_authenticated/seller/plan")({
  head: () => ({ meta: [
    { title: "eNkingi Pro | eNkingi seller" },
    { name: "description", content: "Manage your shop's eNkingi Pro trial, plan and payment verification." },
    { property: "og:title", content: "eNkingi Pro | eNkingi seller" },
    { property: "og:description", content: "Manage your shop's eNkingi Pro trial, plan and payment verification." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PlanPage,
});

const FREE = ["Your shop page on eNkingi", "Online orders and delivery", "Products and stock book"];
const PRO = [
  "Everything in Free",
  "Record shop sales (cash, MoMo, Airtel, ideni)",
  "Ideni book with WhatsApp reminders",
  "Sales reports and top products",
];
const STATUS_LABEL: Record<string, string> = {
  pending_verification: "Waiting for check",
  verified: "Confirmed",
  rejected: "Not found",
};

function PlanPage() {
  const seller = useMySeller();
  const sellerId = seller.data?.id;
  const plan = useShopPlan(sellerId);
  const client = useQueryClient();
  const [months, setMonths] = useState(1);
  const [method, setMethod] = useState<"mtn_momo" | "airtel_money">("mtn_momo");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);

  const settings = useQuery({
    queryKey: ["pro-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platform_settings")
        .select("momo_merchant_code, airtel_merchant_code, pro_monthly_price")
        .eq("id", 1)
        .single();
      if (error) throw error;
      return data;
    },
  });
  const payments = useQuery({
    queryKey: ["plan-payments", sellerId],
    enabled: !!sellerId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("plan_payments")
        .select("*")
        .eq("seller_id", sellerId!)
        .order("created_at", { ascending: false })
        .limit(12);
      if (error) throw error;
      return data ?? [];
    },
  });

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["shop-plan", sellerId] });
    void client.invalidateQueries({ queryKey: ["plan-payments", sellerId] });
  };

  if (!seller.isLoading && !seller.data) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-xl font-semibold">You don't have a storefront yet</h1>
        <Button asChild className="mt-6">
          <Link to="/become-a-seller">Register your business</Link>
        </Button>
      </div>
    );
  }

  const price = Number(settings.data?.pro_monthly_price ?? 0);
  const code =
    method === "mtn_momo" ? settings.data?.momo_merchant_code : settings.data?.airtel_merchant_code;
  const pending = (payments.data ?? []).some((p) => p.status === "pending_verification");

  const startTrial = async () => {
    if (busy || !sellerId) return;
    setBusy(true);
    const { error } = await supabase.rpc("start_pro_trial", { _seller_id: sellerId });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Your 30-day free trial has started");
    refresh();
  };

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !sellerId) return;
    setBusy(true);
    const { error } = await supabase.rpc("submit_plan_payment", {
      _seller_id: sellerId,
      _months: months,
      _payment_method: method,
      _payment_reference: reference.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Payment sent. The eNkingi team will confirm it soon.");
    setReference("");
    refresh();
  };

  return (
    <div className="container-page max-w-3xl py-10">
      <Link to="/seller" className="text-sm text-primary">
        ← Dashboard
      </Link>
      <h1 className="mt-2 text-2xl font-bold">eNkingi Pro</h1>

      <div className="surface-card mt-4 p-4">
        {plan.data?.isPro ? (
          <p>
            <Badge>Pro</Badge>{" "}
            <span className="ml-2 text-sm">
              Active until {formatDate(plan.data.until!.toISOString())} ({plan.data.daysLeft} days
              left)
            </span>
          </p>
        ) : (
          <p>
            <Badge variant="secondary">Free</Badge>{" "}
            <span className="ml-2 text-sm text-muted-foreground">
              {plan.data?.until
                ? `Pro ended on ${formatDate(plan.data.until.toISOString())}. Your records are kept.`
                : "You are on the free plan."}
            </span>
          </p>
        )}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {[
          { name: "Free", items: FREE, price: "RWF 0" },
          {
            name: "Pro",
            items: PRO,
            price: price > 0 ? `${formatRWF(price)} / month` : "Price coming soon",
          },
        ].map((tier) => (
          <div key={tier.name} className="surface-card p-5">
            <h2 className="text-lg font-semibold">{tier.name}</h2>
            <p className="text-sm text-muted-foreground">{tier.price}</p>
            <ul className="mt-4 space-y-2 text-sm">
              {tier.items.map((i) => (
                <li key={i} className="flex gap-2">
                  <Check className="h-4 w-4 shrink-0 text-primary" />
                  {i}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {!plan.data?.trialUsed && (
        <div className="surface-card mt-6 flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm">Try Pro free for 30 days. No payment needed.</p>
          <Button disabled={busy || plan.isLoading} onClick={() => void startTrial()}>
            Start free trial
          </Button>
        </div>
      )}

      <h2 className="mt-8 text-lg font-semibold">Pay for Pro</h2>
      {price <= 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Paid Pro is not open yet. The eNkingi team will announce the price soon.
        </p>
      ) : (
        <form onSubmit={(e) => void submitPayment(e)} className="surface-card mt-3 space-y-4 p-4">
          <div className="space-y-2">
            <Label>How many months?</Label>
            <div className="flex flex-wrap gap-2">
              {[1, 3, 6, 12].map((m) => (
                <Button
                  key={m}
                  type="button"
                  size="sm"
                  variant={months === m ? "default" : "outline"}
                  onClick={() => setMonths(m)}
                >
                  {m} {m === 1 ? "month" : "months"}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Pay with</Label>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={method === "mtn_momo" ? "default" : "outline"}
                onClick={() => setMethod("mtn_momo")}
              >
                MTN MoMo
              </Button>
              <Button
                type="button"
                size="sm"
                variant={method === "airtel_money" ? "default" : "outline"}
                onClick={() => setMethod("airtel_money")}
              >
                Airtel Money
              </Button>
            </div>
          </div>
          {code ? (
            <p className="rounded-md bg-muted p-3 text-sm">
              Pay <strong>{formatRWF(price * months)}</strong> to merchant code{" "}
              <strong className="select-all">{code}</strong>, then enter the transaction ID from
              your payment SMS.
            </p>
          ) : (
            <p className="text-sm text-destructive">
              This payment method is not available yet. Choose the other one.
            </p>
          )}
          <div className="space-y-1">
            <Label htmlFor="plan-ref">Transaction ID</Label>
            <Input
              id="plan-ref"
              maxLength={64}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>
          <Button disabled={busy || !code || reference.trim().length < 3 || pending}>
            {pending ? "A payment is already waiting for a check" : "Send payment for checking"}
          </Button>
        </form>
      )}

      {(payments.data ?? []).length > 0 && (
        <>
          <h2 className="mt-8 text-lg font-semibold">Your payments</h2>
          <div className="mt-3 space-y-2">
            {(payments.data ?? []).map((p) => (
              <div
                key={p.id}
                className="surface-card flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
              >
                <span>
                  {formatDate(p.created_at)} · {p.months} {p.months === 1 ? "month" : "months"} ·{" "}
                  {formatRWF(Number(p.amount))}
                </span>
                <Badge
                  variant={
                    p.status === "verified"
                      ? "default"
                      : p.status === "rejected"
                        ? "destructive"
                        : "secondary"
                  }
                >
                  {STATUS_LABEL[p.status] ?? p.status}
                </Badge>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
