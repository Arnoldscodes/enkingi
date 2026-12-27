import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConsent } from "@/lib/analytics";
import { useT } from "@/lib/i18n";
import {
  dismissInstall,
  isInstalled,
  isIos,
  registerServiceWorker,
  saveCurrentPage,
  wasInstallDismissed,
  type InstallPromptEvent,
} from "@/lib/pwa";

/** Shown at the top of every page while the phone has no internet. */
export function OfflineBanner() {
  const { t } = useT();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-foreground px-4 py-2 text-center text-sm text-background"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      {t("pwa.offline")}
    </div>
  );
}

/** Starts offline support and invites people to install eNkingi on their phone. */
export function PwaManager() {
  const { t } = useT();
  const consent = useConsent();
  const href = useRouterState({ select: (s) => s.location.href });
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [showIosSteps, setShowIosSteps] = useState(false);

  useEffect(() => {
    void registerServiceWorker();
    if (isInstalled() || wasInstallDismissed()) return;
    if (isIos()) setShowIosSteps(true);
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => setPromptEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    // Wait until the page has settled so saving never competes with loading it.
    const timer = window.setTimeout(() => void saveCurrentPage(), 2500);
    return () => window.clearTimeout(timer);
  }, [href]);

  const close = () => {
    dismissInstall();
    setPromptEvent(null);
    setShowIosSteps(false);
  };

  const install = async () => {
    if (!promptEvent) return;
    await promptEvent.prompt();
    await promptEvent.userChoice;
    close();
  };

  // Home page only, and after the cookie choice, so it never covers a purchase.
  if (pathname !== "/" || !consent || (!promptEvent && !showIosSteps)) return null;

  return (
    <div
      role="dialog"
      aria-label={t("pwa.installTitle")}
      className="mobile-cookie-banner fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-lg"
    >
      <div className="flex items-start gap-3">
        <img
          src="/icons/icon-192.png"
          alt=""
          className="h-12 w-12 shrink-0 rounded-xl ring-1 ring-primary/15"
        />
        <div className="min-w-0">
          <h2 className="font-semibold">{t("pwa.installTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {promptEvent ? t("pwa.installBody") : t("pwa.iosSteps")}
          </p>
        </div>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" onClick={close}>
          {promptEvent ? t("pwa.later") : t("pwa.gotIt")}
        </Button>
        {promptEvent && <Button onClick={() => void install()}>{t("pwa.install")}</Button>}
      </div>
    </div>
  );
}
