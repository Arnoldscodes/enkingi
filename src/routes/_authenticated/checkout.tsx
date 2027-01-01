import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { formatRWF } from "@/lib/format";
import { useT, categoryName } from "@/lib/i18n";
import { sendWaitingPushes } from "@/lib/pushNotifications";
import { DELIVERY_FEE, needsTransactionId } from "@/lib/marketplace";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/checkout")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Checkout | eNkingi Ruyenzi delivery" },
      {
        name: "description",
        content: "Confirm your Ruyenzi delivery address, phone number and payment method.",
      },
      { property: "og:title", content: "Checkout on eNkingi" },
      { property: "og:description", content: "Pay with Mobile Money or cash on delivery in Ruyenzi." },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { t } = useT();
  const { user } = useAuth();
  const { items, subtotal, invalidate, isLoading, isBusy, error: cartError, retry } = useCart();
  const navigate = useNavigate();
  const [address, setAddress] = useState("Ruyenzi");
  const [landmark, setLandmark] = useState("");
  const [reference, setReference] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [payment, setPayment] = useState("cash_on_delivery");
  const [placing, setPlacing] = useState(false);

  const profile = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (profile.data) {
      setLandmark((prev) => prev || profile.data?.address || "");
      setPhone((prev) => prev || profile.data?.phone || "");
    }
  }, [profile.data]);

  const settings = useQuery({queryKey: ["payment-settings"], queryFn: async () => {
    const { data, error } = await supabase.from("platform_settings").select("*").eq("id", 1).single();
    if (error) throw error;
    return data;
  }});
  const shopCount = new Set(items.map(row => row.products?.seller_id).filter(Boolean)).size;
  const deliveryFee = shopCount * DELIVERY_FEE;
  const orderTotal = subtotal + deliveryFee;
  const merchantCode = payment === "mtn_momo" ? settings.data?.momo_merchant_code : settings.data?.airtel_merchant_code;
  const submitting = useRef(false);

  const startedRef = useRef(false);
  useEffect(() => {
    if (!startedRef.current && items.length > 0) {
      startedRef.current = true;
      track("checkout_started", { quantity: items.length, value: subtotal });
    }
  }, [items.length, subtotal]);

  const placeOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || items.length === 0 || submitting.current || isLoading || isBusy) return;
    submitting.current = true;
    setPlacing(true);
    try {
      const { data: orderIds, error } = await supabase.rpc("place_marketplace_order", {
        _area: address,
        _landmark: landmark,
        _phone: phone,
        _payment_method: payment,
        _payment_reference: needsTransactionId(payment) ? reference : "",
        _notes: notes,
      });
      if (error) throw error;
      const firstOrderId = orderIds?.[0];
      if (!firstOrderId) throw new Error(t("checkout.failed"));
      sendWaitingPushes();
      track("purchase", { quantity: items.length, value: orderTotal });
      await invalidate();
      toast.success(t("checkout.success"));
      if (orderIds.length > 1) void navigate({ to: "/orders" });
      else void navigate({ to: "/orders/$orderId", params: { orderId: firstOrderId } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("checkout.failed"));
    } finally {
      submitting.current = false;
      setPlacing(false);
    }
  };

  if (cartError) return <div className="container-page py-10"><p>{t("mobile.cartError")}</p><Button className="mt-4" onClick={retry}>{t("error.retry")}</Button></div>;
  if (isLoading) return <div className="container-page py-10"><Skeleton className="h-96 w-full" /></div>;
  if (items.length === 0) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-xl font-semibold">{t("checkout.nothing")}</h1>
        <Button asChild className="mt-6">
          <Link to="/products" search={{ q: undefined, category: undefined }}>
            {t("common.browseProducts")}
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <h1 className="text-2xl font-bold">{t("checkout.title")}</h1>
      <form onSubmit={placeOrder} className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="surface-card space-y-5 p-6">
          <div className="space-y-2">
            <Label htmlFor="address">{t("checkout.area")}</Label>
            <select id="address" value={address} onChange={e => setAddress(e.target.value)} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm" required disabled={placing || isBusy}>
              <option value="Ruyenzi">Ruyenzi</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="landmark">{t("checkout.landmark")}</Label>
            <Input id="landmark" required minLength={2} maxLength={300} value={landmark} onChange={e => setLandmark(e.target.value)} placeholder={t("checkout.landmarkPh")} disabled={placing} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">{t("common.phone")}</Label>
            <Input
              id="phone"
              type="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+250 78..."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">{t("checkout.notes")}</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="space-y-3">
            <Label>{t("checkout.payment")}</Label>
            <RadioGroup value={payment} onValueChange={setPayment} className="gap-3">
              <label className="flex items-center gap-3 rounded-md border border-border p-4 text-sm"><RadioGroupItem value="cash_on_delivery" />{t("checkout.cod")}</label>
              {!!settings.data?.momo_merchant_code && <label className="flex items-center gap-3 rounded-md border border-border p-4 text-sm"><RadioGroupItem value="mtn_momo" />{t("checkout.mtn")}</label>}
              {!!settings.data?.airtel_merchant_code && <label className="flex items-center gap-3 rounded-md border border-border p-4 text-sm"><RadioGroupItem value="airtel_money" />{t("checkout.airtel")}</label>}
            </RadioGroup>
            {needsTransactionId(payment) && <div className="space-y-3 border-l-2 border-primary pl-4">
              <p className="text-sm">{t("checkout.merchant")}: <strong className="text-lg text-primary">{merchantCode}</strong></p>
              <Label htmlFor="transaction-id">{t("checkout.txid")}</Label>
              <Input id="transaction-id" required minLength={3} maxLength={64} value={reference} onChange={e => setReference(e.target.value)} placeholder={t("checkout.txidPh")} disabled={placing} />
              <p className="text-xs text-muted-foreground">{t("checkout.txidNote")}</p>
            </div>}
            <p className="text-xs text-muted-foreground">
              {t("checkout.paymentNote")}
            </p>
          </div>
        </div>

        <aside className="surface-card h-fit p-6">
          <h2 className="font-semibold">{t("checkout.yourOrder")}</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {items.map((row) => (
              <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <span className="min-w-0 break-words text-muted-foreground">
                  {row.quantity} × {row.products?.title}
                </span>
                <span>{formatRWF(row.quantity * Number(row.products?.price ?? 0))}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between text-sm"><span className="text-muted-foreground">{t("checkout.subtotal")}</span><span>{formatRWF(subtotal)}</span></div>
          <p className="mt-3 text-xs text-muted-foreground">{t("checkout.perShop")}</p>
          <div className="mt-3 flex justify-between gap-3 text-sm"><span className="text-muted-foreground">{t("checkout.deliveryFee")}{shopCount > 1 ? ` × ${shopCount}` : ""}</span><span className="shrink-0">{formatRWF(deliveryFee)}</span></div>
          <div className="mt-4 flex justify-between border-t border-border pt-4 font-semibold">
            <span>{t("common.total")}</span>
            <span className="text-primary">{formatRWF(orderTotal)}</span>
          </div>
          <Button type="submit" size="lg" className="mt-6 w-full" disabled={placing || isBusy}>
            {placing ? t("checkout.placing") : t("checkout.place")}
          </Button>
        </aside>
      </form>
    </div>
  );
}
