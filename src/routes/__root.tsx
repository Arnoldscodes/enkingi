import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider } from "@/hooks/useAuth";
import { LanguageProvider } from "@/lib/i18n";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/hooks/useTheme";
import { CookieConsent, PageViewTracker } from "@/components/site/CookieConsent";
import { CartProvider } from "@/hooks/useCart";
import { MobileNavigation } from "@/components/site/MobileNavigation";
import { OfflineBanner, PwaManager } from "@/components/site/PwaManager";
import { isFestive } from "@/lib/festive";
import { FestiveSplash, festiveStartupLinks } from "@/components/site/FestiveSplash";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#ffffff" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "eNkingi" },
      { title: "eNkingi — Trusted local marketplace in Ruyenzi" },
      {
        name: "description",
        content:
          "Shop from verified small businesses in Ruyenzi, Kigali. Fair prices, trusted sellers, fast local delivery.",
      },
      { name: "author", content: "eNkingi" },
      { name: "business-profile-verification", content: "h7FkdNBczRicuRm6A9R0dBPieB0Rjpiarb37YEaE8Vo" },
      { property: "og:title", content: "eNkingi — Trusted local marketplace in Ruyenzi" },
      {
        property: "og:description",
        content: "Fair prices from your neighborhood. Shop verified Ruyenzi businesses in RWF.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: isFestive() ? "/favicon-festive.png" : "/favicon.png?v=3" },
      { rel: "shortcut icon", type: "image/png", href: isFestive() ? "/favicon-festive.png" : "/favicon.png?v=3" },
      {
        rel: "apple-touch-icon",
        sizes: "180x180",
        href: isFestive() ? "/icons/apple-touch-icon-festive-2.png" : "/icons/apple-touch-icon.png",
      },
      ...festiveStartupLinks(),
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          "name": "eNkingi",
          "alternateName": "eNkingi Trading Platform",
          "url": "https://enkingi.shop",
          "description": "An online trading and e-commerce platform connecting buyers and local sellers in Ruyenzi, Rwanda.",
          "founder": {
            "@type": "Person",
            "name": "MUGISHA Rugwiro Alnaud",
            "jobTitle": "Founder & Owner"
          },
          "address": {
            "@type": "PostalAddress",
            "addressLocality": "Ruyenzi",
            "addressCountry": "RW"
          },
          "areaServed": ["Ruyenzi", "Kigali", "Kamonyi"],
          "priceRange": "$$"
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <FestiveSplash />
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
      <LanguageProvider>
      <AuthProvider>
      <CartProvider>
        <div className="mobile-app-shell flex min-h-screen flex-col">
          <OfflineBanner />
          <Header />
          <main className="flex-1">
            {/* Required: nested routes render here. */}
            <Outlet />
          </main>
          <Footer />
        </div>
        <MobileNavigation />
        <Toaster position="top-center" />
        <CookieConsent />
        <PageViewTracker />
        <PwaManager />
      </CartProvider>
      </AuthProvider>
      </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
