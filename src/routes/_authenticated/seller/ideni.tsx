import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProGate } from "@/components/site/ProGate";
import { useMySeller } from "@/hooks/useMySeller";
import { formatDate, formatRWF } from "@/lib/format";
import { whatsappNumber } from "@/lib/sellerTools";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/seller/ideni")({
  head: () => ({ meta: [
    { title: "Ideni book | eNkingi seller" },
    { name: "description", content: "Manage customer credit and repayments for your eNkingi shop." },
    { property: "og:title", content: "Ideni book | eNkingi seller" },
    { property: "og:description", content: "Manage customer credit and repayments for your eNkingi shop." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <ProGate feature="ideni">{(id) => <IdeniBook sellerId={id} />}</ProGate>,
});

type Entry = {
  id: string;
  customer_id: string;
  kind: "credit" | "repayment";
  amount: number;
  note: string | null;
  created_at: string;
};

function IdeniBook({ sellerId }: { sellerId: string }) {
  const { t } = useT();
  const client = useQueryClient();
  const shop = useMySeller();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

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
  const entries = useQuery({
    queryKey: ["credit-entries", sellerId],
    queryFn: async (): Promise<Entry[]> => {
      const { data, error } = await supabase
        .from("credit_entries")
        .select("id, customer_id, kind, amount, note, created_at")
        .eq("seller_id", sellerId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Entry[];
    },
  });

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["credit-customers", sellerId] });
    void client.invalidateQueries({ queryKey: ["credit-entries", sellerId] });
    void client.invalidateQueries({ queryKey: ["seller-reports", sellerId] });
  };

  const balance = (id: string) =>
    (entries.data ?? [])
      .filter((e) => e.customer_id === id)
      .reduce((s, e) => s + (e.kind === "credit" ? 1 : -1) * Number(e.amount), 0);
  const list = (customers.data ?? [])
    .map((c) => ({ ...c, balance: balance(c.id) }))
    .sort((a, b) => b.balance - a.balance);
  const totalOwed = list.reduce((s, c) => s + Math.max(0, c.balance), 0);
  const current = list.find((c) => c.id === selected);

  const addCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !name.trim()) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("credit_customers")
      .insert({ seller_id: sellerId, name: name.trim(), phone: phone.trim() || null })
      .select("id")
      .single();
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setName("");
    setPhone("");
    setSelected(data.id);
    refresh();
  };

  const addEntry = async (kind: "credit" | "repayment") => {
    const value = Math.round(Number(amount));
    if (busy || !selected || !(value > 0)) {
      toast.error(t("id.enterAmount"));
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("credit_entries").insert({
      seller_id: sellerId,
      customer_id: selected,
      kind,
      amount: value,
      note: note.trim() || null,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(kind === "credit" ? t("id.creditSaved") : t("id.repaymentSaved"));
    setAmount("");
    setNote("");
    refresh();
  };

  const reminderLink = (c: { name: string; phone: string | null; balance: number }) => {
    const number = whatsappNumber(c.phone);
    if (!number || c.balance <= 0) return null;
    const shopName = shop.data?.business_name ?? "iduka ryacu";
    const text = `Muraho ${c.name}, ni ${shopName}. Turabibutsa mu kinyabupfura ko mufite ideni rya ${formatRWF(c.balance)}. Murakoze cyane!`;
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="container-page max-w-3xl py-10">
      <Link to="/seller" className="text-sm text-primary">
        {t("st.backToDashboard")}
      </Link>
      <h1 className="mt-2 text-2xl font-bold">{t("id.title")}</h1>
      <div className="surface-card mt-4 p-4">
        <p className="text-sm text-muted-foreground">{t("id.totalOwed")}</p>
        <p className="text-2xl font-bold text-primary">{formatRWF(totalOwed)}</p>
      </div>

      <form
        onSubmit={(e) => void addCustomer(e)}
        className="surface-card mt-6 grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <div className="space-y-1">
          <Label htmlFor="cust-name">{t("id.customerName")}</Label>
          <Input
            id="cust-name"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="cust-phone">{t("id.phone")}</Label>
          <Input
            id="cust-phone"
            inputMode="tel"
            maxLength={30}
            placeholder="078…"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <Button disabled={busy || !name.trim()}>{t("id.addCustomer")}</Button>
      </form>

      <div className="mt-6 space-y-2">
        {list.map((c) => {
          const link = reminderLink(c);
          return (
            <div
              key={c.id}
              className={`surface-card p-3 ${selected === c.id ? "ring-2 ring-primary" : ""}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  className="min-w-0 text-left"
                  onClick={() => setSelected(selected === c.id ? null : c.id)}
                >
                  <p className="font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.phone ?? t("id.noPhone")}</p>
                </button>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-semibold ${c.balance > 0 ? "text-destructive" : "text-muted-foreground"}`}
                  >
                    {formatRWF(c.balance)}
                  </span>
                  {link && (
                    <Button asChild size="sm" variant="outline">
                      <a href={link} target="_blank" rel="noopener noreferrer">
                        <MessageCircle />
                        {t("id.remind")}
                      </a>
                    </Button>
                  )}
                </div>
              </div>
              {selected === c.id && current && (
                <div className="mt-4 space-y-3 border-t border-border pt-4">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="entry-amount">{t("id.amount")}</Label>
                      <Input
                        id="entry-amount"
                        type="number"
                        min={1}
                        inputMode="numeric"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="entry-note">{t("id.note")}</Label>
                      <Input
                        id="entry-note"
                        maxLength={300}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" disabled={busy} onClick={() => void addEntry("credit")}>
                      {t("id.gaveCredit")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void addEntry("repayment")}
                    >
                      {t("id.gotRepayment")}
                    </Button>
                  </div>
                  <ul className="space-y-1 text-sm">
                    {(entries.data ?? [])
                      .filter((e) => e.customer_id === c.id)
                      .map((e) => (
                        <li key={e.id} className="flex justify-between gap-2">
                          <span className="text-muted-foreground">
                            {formatDate(e.created_at)} · {e.kind === "credit" ? t("id.credit") : t("id.repaid")}
                            {e.note ? ` · ${e.note}` : ""}
                          </span>
                          <span
                            className={e.kind === "credit" ? "text-destructive" : "text-primary"}
                          >
                            {e.kind === "credit" ? "+" : "−"}
                            {formatRWF(Number(e.amount))}
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
        {!customers.isLoading && list.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {t("id.empty")}
          </p>
        )}
        {(customers.isError || entries.isError) && (
          <p className="text-sm text-destructive">{t("id.loadError")}</p>
        )}
      </div>
    </div>
  );
}
