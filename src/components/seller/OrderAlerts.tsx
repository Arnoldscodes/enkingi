import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellRing } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useT } from "@/lib/i18n";
import {
  disablePush,
  enablePush,
  getPushState,
  sendTestPush,
  syncPushLanguage,
  type PushState,
} from "@/lib/pushNotifications";

/** Lets a shop owner turn on order notifications for this phone or computer. */
export function OrderAlerts() {
  const { t, lang } = useT();
  const { user } = useAuth();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const key = ["push-state", user?.id];
  const state = useQuery({ queryKey: key, enabled: !!user, queryFn: getPushState, retry: false });

  // Covers a language switch made anywhere on the site, also one made while offline.
  const isOn = state.data === "on";
  useEffect(() => {
    if (isOn) void syncPushLanguage(lang).catch(() => undefined);
  }, [isOn, lang]);

  const run = async (action: () => Promise<PushState | void>, done?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const next = await action();
      if (next) client.setQueryData(key, next);
      if (done && (!next || next === "on" || next === "off")) toast.success(done);
    } catch (error) {
      console.error(error);
      toast.error(t("push.failed"));
    } finally {
      setBusy(false);
    }
  };

  // Stays hidden where it cannot work, for example before the database update is in place.
  if (!state.data || state.data === "unsupported") return null;

  if (state.data === "on") {
    return (
      <div className="surface-card mt-4 flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
        <span className="flex items-center gap-2">
          <BellRing className="h-4 w-4 text-primary" /> {t("push.on")}
        </span>
        <span className="flex gap-1">
          <Button
            variant="ghost"
            className="min-h-11"
            disabled={busy}
            onClick={() => run(sendTestPush, t("push.testSent"))}
          >
            {t("push.test")}
          </Button>
          <Button
            variant="ghost"
            className="min-h-11"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await disablePush();
                return "off";
              }, t("push.turnedOff"))
            }
          >
            {t("push.turnOff")}
          </Button>
        </span>
      </div>
    );
  }

  return (
    <div className="surface-card mt-4 flex flex-wrap items-center justify-between gap-3 border-primary/40 bg-primary/5 p-4">
      <div className="flex min-w-0 flex-1 basis-60 items-start gap-3">
        <Bell className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div>
          <p className="font-semibold">{t("push.title")}</p>
          <p className="text-sm text-muted-foreground">
            {state.data === "blocked"
              ? t("push.blocked")
              : state.data === "needs-install"
                ? t("push.iphone")
                : t("push.body")}
          </p>
        </div>
      </div>
      {state.data === "off" && (
        <Button
          className="min-h-11"
          disabled={busy}
          onClick={() =>
            run(async () => {
              const next = await enablePush(lang);
              if (next === "on") toast.success(t("push.on"));
              return next;
            })
          }
        >
          {t("push.turnOn")}
        </Button>
      )}
    </div>
  );
}
