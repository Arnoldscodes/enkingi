import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMySeller } from "@/hooks/useMySeller";
import { useShopPlan } from "@/lib/sellerTools";
import { useT } from "@/lib/i18n";

/** Shows children only for shops with an active Pro plan; otherwise explains how to get Pro. */
export function ProGate({
  feature,
  children,
}: {
  feature: "sale" | "ideni" | "reports";
  children: (sellerId: string) => ReactNode;
}) {
  const { t } = useT();
  const seller = useMySeller();
  const plan = useShopPlan(seller.data?.id);

  if (seller.isLoading || plan.isLoading) {
    return <div className="container-page py-10 text-sm text-muted-foreground">{t("common.loading")}</div>;
  }
  if (!seller.data) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-xl font-semibold">{t("st.noStorefront")}</h1>
        <Button asChild className="mt-6">
          <Link to="/become-a-seller">{t("st.registerBusiness")}</Link>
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
        <h1 className="mt-4 text-xl font-semibold">{t("pg.locked", { feature: t(`pg.feature.${feature}`) })}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("pg.body")}
        </p>
        <Button asChild className="mt-6">
          <Link to="/seller/plan">{t("pg.see")}</Link>
        </Button>
      </div>
    );
  }
  return <>{children(seller.data.id)}</>;
}
