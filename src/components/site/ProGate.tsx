import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMySeller } from "@/hooks/useMySeller";
import { useShopPlan } from "@/lib/sellerTools";

/** Shows children only for shops with an active Pro plan; otherwise explains how to get Pro. */
export function ProGate({
  title,
  children,
}: {
  title: string;
  children: (sellerId: string) => ReactNode;
}) {
  const seller = useMySeller();
  const plan = useShopPlan(seller.data?.id);

  if (seller.isLoading || plan.isLoading) {
    return <div className="container-page py-10 text-sm text-muted-foreground">Loading…</div>;
  }
  if (!seller.data) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-xl font-semibold">You don't have a storefront yet</h1>
        <Button asChild className="mt-6">
          <Link to="/become-a-seller">Register your business</Link>
        </Button>
      </div>
    );
  }
  if (!plan.data?.isPro) {
    return (
      <div className="container-page max-w-xl py-16 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Sparkles className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-xl font-semibold">{title} is part of eNkingi Pro</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Pro gives your shop a sales book, an ideni (credit) book with WhatsApp reminders, and
          sales reports. Try it free for 30 days.
        </p>
        <Button asChild className="mt-6">
          <Link to="/seller/plan">See eNkingi Pro</Link>
        </Button>
      </div>
    );
  }
  return <>{children(seller.data.id)}</>;
}
