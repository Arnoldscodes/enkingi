import { supabase } from "@/integrations/supabase/client";
import { isInstalled, isIos } from "@/lib/pwa";
import { PUSH_PUBLIC_KEY } from "@/lib/pushKey";

export type PushState = "unsupported" | "needs-install" | "blocked" | "off" | "on";

// The generated database types do not list these functions until Lovable refreshes them.
type Rpc = (
  name: string,
  args?: Record<string, unknown>,
) => PromiseLike<{ data: unknown; error: Error | null }>;
const rpc: Rpc = (name, args) => (supabase.rpc as unknown as Rpc).call(supabase, name, args);

async function call(name: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await rpc(name, args);
  if (error) throw error;
  return data;
}

const currentSubscription = async () =>
  (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription() ?? null;

export async function getPushState(): Promise<PushState> {
  // iPhones only allow notifications once the site is on the Home Screen.
  if (isIos() && !isInstalled()) return "needs-install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window))
    return "unsupported";
  if (!(await navigator.serviceWorker.getRegistration("/"))) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const subscription = await currentSubscription();
  // Asked even without a subscription: an error here means the database is not ready yet.
  const saved = await call("has_push_subscription", { _endpoint: subscription?.endpoint ?? "" });
  return saved && Notification.permission === "granted" ? "on" : "off";
}

function keyBytes(): Uint8Array<ArrayBuffer> {
  const raw = atob(PUSH_PUBLIC_KEY.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

/** Must run from a tap: browsers only show the permission question then. */
export async function enablePush(lang: string): Promise<PushState> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "blocked" : "off";
  const registration = await navigator.serviceWorker.ready;
  const options = { userVisibleOnly: true, applicationServerKey: keyBytes() };
  let subscription: PushSubscription;
  try {
    subscription = await registration.pushManager.subscribe(options);
  } catch {
    // An older subscription made with another key blocks the new one.
    await (await registration.pushManager.getSubscription())?.unsubscribe();
    subscription = await registration.pushManager.subscribe(options);
  }
  const { endpoint, keys } = subscription.toJSON();
  await call("save_push_subscription", {
    _endpoint: endpoint,
    _p256dh: keys?.["p256dh"],
    _auth: keys?.["auth"],
    _lang: lang,
  });
  await sendTestPush().catch(() => undefined);
  return "on";
}

/** Messages follow the site's language. Does nothing when this device has no notifications. */
export async function syncPushLanguage(lang: string): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const subscription = await currentSubscription();
  if (subscription)
    await call("set_push_language", { _endpoint: subscription.endpoint, _lang: lang });
}

export async function disablePush(): Promise<void> {
  const subscription = await currentSubscription();
  if (!subscription) return;
  // The phone first, so it goes quiet even without internet. Dead devices are also cleaned up by the sender.
  await subscription.unsubscribe();
  await call("remove_push_subscription", { _endpoint: subscription.endpoint });
}

export async function sendTestPush(): Promise<void> {
  await call("queue_test_push");
  sendWaitingPushes();
}

/** Asks Netlify to send what is queued. Never waits and never fails: the hourly run is the backup. */
export function sendWaitingPushes(): void {
  if (!import.meta.env.PROD) return;
  void fetch("/.netlify/functions/push-send", { method: "POST", keepalive: true }).catch(
    () => undefined,
  );
}
