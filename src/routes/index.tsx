import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Search,
  Smartphone,
  Shirt,
  Sparkles,
  ShoppingBasket,
  Sofa,
  GraduationCap,
  Hammer,
  Wrench,
  Scale,
  ShieldCheck,
  Truck,
  ArrowRight,
  CupSoda,
  Package,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductCard } from "@/components/site/ProductCard";
import { SellerCard } from "@/components/site/SellerCard";
import { Skeleton } from "@/components/ui/skeleton";
import type { Product, Seller } from "@/lib/types";
import type { HomepageSettings } from "@/components/admin/HomepageManager";
import { resolveImageUrl } from "@/lib/upload";
import { HeroCarousel } from "@/components/site/HeroCarousel";
import type { HeroSlide } from "@/lib/heroSlides";
import heroImage from "@/assets/hero-ruyenzi.jpg";
import { useT, categoryName } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "eNkingi — Fair prices from your neighborhood in Ruyenzi" },
      {
        name: "description",
        content:
          "Discover trusted businesses in Ruyenzi, Kigali and shop with confidence. Verified sellers, fair RWF prices, fast local delivery.",
      },
      { property: "og:title", content: "eNkingi — Fair prices from your neighborhood" },
      {
        property: "og:description",
        content: "Shop verified Ruyenzi businesses with fair prices and fast local delivery.",
      },
    ],
  }),
  component: Home,
});

const CATEGORY_ICONS: Record<string, typeof Smartphone> = {
  electronics: Smartphone,
  fashion: Shirt,
  beauty: Sparkles,
  groceries: ShoppingBasket,
  home: Sofa,
  school: GraduationCap,
  "construction-hardware": Hammer,
  "garage-auto-parts": Wrench,
  household: Sofa,
  drinks: CupSoda,
  "personal-care": Sparkles,
  other: Package,
};
const MAIN_CATEGORIES = ["groceries", "household", "drinks", "personal-care", "electronics", "other"];

function Home() {
  const { t } = useT();
  const navigate = useNavigate();
  const [term, setTerm] = useState("");
  const [slideIndex, setSlideIndex] = useState(0);

  const homepage = useQuery({
    queryKey: ["homepage-settings"],
    queryFn: async (): Promise<HomepageSettings | null> => {
      const { data, error } = await supabase
        .from("homepage_settings")
        .select("*")
        .eq("status", "published")
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const settings = data as unknown as HomepageSettings;
      return { ...settings, hero_image: await resolveImageUrl(settings.hero_image) };
    },
  });
  const hero = homepage.data;

  const slides = useQuery({
    queryKey: ["hero-slides"],
    queryFn: async (): Promise<HeroSlide[]> => {
      const { data, error } = await supabase
        .from("hero_slides")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });
      if (error) throw error;
      const rows = (data ?? []) as unknown as HeroSlide[];
      return Promise.all(
        rows.map(async (row) => ({
          ...row,
          image_url: row.image_url ? await resolveImageUrl(row.image_url).catch(() => null) : null,
        })),
      );
    },
  });
  const activeSlide = (slides.data ?? [])[slideIndex] ?? null;

  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const featured = useQuery({
    queryKey: ["featured-products"],
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase
        .from("products")
        .select("*, sellers(business_name, slug, status, location)")
        .eq("is_active", true)
        .eq("is_featured", true)
        .limit(8);
      if (error) throw error;
      return (data ?? []) as unknown as Product[];
    },
  });

  const sellers = useQuery({
    queryKey: ["featured-sellers"],
    queryFn: async (): Promise<Seller[]> => {
      const { data, error } = await supabase
        .from("sellers")
        .select("*")
        .eq("status", "approved")
        .ilike("location", "%Ruyenzi%")
        .limit(6);
      if (error) throw error;
      return (data ?? []) as unknown as Seller[];
    },
  });

  return (
    <div>
      <section className="hero-surface border-b border-border">
        <div className="container-page grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
          <div>
            <div key={activeSlide?.id ?? "static"} className="transition-opacity duration-700">
              <h1 className="text-3xl font-bold leading-tight md:text-5xl">
                {activeSlide?.headline || hero?.headline || t("home.headline")}
              </h1>
              <p className="mt-4 max-w-md text-base text-muted-foreground">
                {activeSlide?.subtitle ||
                  hero?.subtitle ||
                  t("home.subtitle")}
              </p>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg">
                {activeSlide ? (
                  <a href={activeSlide.button_link || "/products"}>
                    {activeSlide.button_text || t("home.shopNow")}
                  </a>
                ) : (
                  <Link to="/products">{hero?.primary_button_text || t("home.shopNow")}</Link>
                )}
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/become-a-seller">
                  {hero?.secondary_button_text || t("home.becomeSeller")}
                </Link>
              </Button>
            </div>
            <form
              className="mt-8 max-w-md"
              onSubmit={(e) => {
                e.preventDefault();
                void navigate({
                  to: "/products",
                  search: { q: term || undefined, category: undefined },
                });
              }}
            >
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder={t("search.placeholderHome")}
                  className="h-12 rounded-xl bg-background pl-10 pr-28"
                  aria-label={t("search.products")}
                />
                <Button type="submit" className="absolute right-1.5 top-1.5 h-9">
                  {t("search.button")}
                </Button>
              </div>
            </form>
          </div>
          <HeroCarousel
            slides={slides.data ?? []}
            index={slideIndex}
            onIndexChange={setSlideIndex}
            loading={homepage.isLoading || slides.isLoading}
            fallbackImage={hero?.hero_image || heroImage}
          />
        </div>
      </section>


      {(categories.data ?? []).some(category => MAIN_CATEGORIES.includes(category.slug)) && (
      <section className="container-page py-8 md:py-14">
        <h2 className="text-xl font-semibold">{t("home.categories")}</h2>
        <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {MAIN_CATEGORIES.map((slug) => (categories.data ?? []).find((c) => c.slug === slug)).filter((c) => !!c).map((category) => {
            const Icon = CATEGORY_ICONS[category.slug] ?? ShoppingBasket;
            return (
              <Link
                key={category.id}
                to="/products"
                search={{ category: category.slug, q: undefined }}
                className="surface-card flex flex-col items-center gap-2 p-3 text-center sm:p-5 transition-shadow hover:shadow-[var(--shadow-lift)]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-sm font-medium">{categoryName(t, category.slug, category.name)}</span>
              </Link>
            );
          })}
        </div>
      </section>
      )}

      {(featured.isLoading || (featured.data ?? []).length > 0) && (
      <section className="container-page pb-14">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-semibold">{t("home.featured")}</h2>
          <Link
            to="/products"
            search={{ q: undefined, category: undefined }}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary"
          >
            {t("common.seeAll")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
          {featured.isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-xl" />)
            : (featured.data ?? []).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
        </div>
      </section>
      )}

      {(sellers.data ?? []).length > 0 && (
      <section className="container-page pb-14">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-semibold">{t("home.shopsNear")}</h2>
          <Link to="/stores" className="inline-flex items-center gap-1 text-sm font-medium text-primary">
            {t("common.seeAll")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(sellers.data ?? []).map((seller) => (
            <SellerCard key={seller.id} seller={seller} />
          ))}
        </div>
      </section>
      )}

      <section className="border-y border-border bg-secondary/40 py-14">
        <div className="container-page">
          <h2 className="text-xl font-semibold">{t("home.why")}</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Scale,
                title: t("home.fairTitle"),
                body: t("home.fairBody"),
              },
              {
                icon: ShieldCheck,
                title: t("home.trustTitle"),
                body: t("home.trustBody"),
              },
              {
                icon: Truck,
                title: t("home.fastTitle"),
                body: t("home.fastBody"),
              },
            ].map((item) => (
              <div key={item.title} className="surface-card p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <item.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
