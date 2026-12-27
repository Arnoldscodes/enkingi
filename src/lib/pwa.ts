/** Browser side of the installable app. The offline rules live in public/sw.js. */

export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISSED_KEY = "enkingi-install-dismissed";
const DISMISSED_FOR_MS = 30 * 24 * 60 * 60 * 1000;

function canUseServiceWorker(): boolean {
  // Skipped in development and inside the Lovable preview frame.
  return import.meta.env.PROD && "serviceWorker" in navigator && window.self === window.top;
}

export async function registerServiceWorker(): Promise<void> {
  if (!canUseServiceWorker()) return;
  try {
    await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch (error) {
    console.error("Offline support could not start", error);
  }
}

/** Saves the current public page so that it reopens without internet. */
export async function saveCurrentPage(): Promise<void> {
  if (!canUseServiceWorker() || !navigator.onLine) return;
  const url = window.location.origin + window.location.pathname + window.location.search;
  const registration = await navigator.serviceWorker.ready;
  const assets = performance
    .getEntriesByType("resource")
    .map((entry) => entry.name)
    .filter((name) => name.startsWith(`${window.location.origin}/assets/`));
  registration.active?.postMessage({ type: "SAVE_PAGE", url, assets: [...new Set(assets)] });
}

/** Removes saved catalogue data when someone signs out of a shared phone. */
export function clearSavedData(): void {
  if (typeof window === "undefined" || !canUseServiceWorker()) return;
  navigator.serviceWorker.controller?.postMessage({ type: "SIGNED_OUT" });
}

export function isInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIos(): boolean {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function wasInstallDismissed(): boolean {
  try {
    return Date.now() - Number(localStorage.getItem(DISMISSED_KEY) ?? 0) < DISMISSED_FOR_MS;
  } catch {
    return false;
  }
}

export function dismissInstall(): void {
  try {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()));
  } catch {
    /* storage unavailable */
  }
}
