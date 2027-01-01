/* eNkingi offline support.
 * Only public shopping pages and public catalogue data are saved on the device.
 * Accounts, orders, checkout, seller tools, admin and sign-in always use the network.
 * Change VERSION to throw away everything saved by older versions. */
const VERSION = "v1";
const CORE = `enkingi-core-${VERSION}`;
const PAGES = `enkingi-pages-${VERSION}`;
const ASSETS = `enkingi-assets-${VERSION}`;
const IMAGES = `enkingi-images-${VERSION}`;
const DATA = `enkingi-data-${VERSION}`;
const ALL = [CORE, PAGES, ASSETS, IMAGES, DATA];
const LIMITS = { [PAGES]: 40, [ASSETS]: 200, [IMAGES]: 120, [DATA]: 80 };

const CORE_FILES = ["/offline.html", "/manifest.webmanifest", "/icons/icon-192.png", "/enkingi-logo.png"];
const PUBLIC_PAGE =
  /^\/(?:$|(?:products|stores)(?:\/[^/]+)?\/?$|(?:cart|careers|contact|privacy|terms|return-policy)\/?$)/;
const PUBLIC_DATA =
  /^\/rest\/v1\/(?:products|sellers|categories|hero_slides|homepage_settings|reviews)$/;
const PUBLIC_IMAGE = /^\/storage\/v1\/object\/(?:sign|public)\/(?:product-images|seller-assets)\//;
const BACKEND_HOST = /\.(?:lovable\.cloud|supabase\.co)$/;
const PAGE_TIMEOUT_MS = 6000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CORE)
      .then((cache) => cache.addAll(CORE_FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("enkingi-") && !ALL.includes(name)) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

// Saving is best effort: a full disk must never break a page that loaded.
async function save(cacheName, key, response) {
  try {
    const cache = await caches.open(cacheName);
    await cache.delete(key);
    await cache.put(key, response);
    const keys = await cache.keys();
    for (const old of keys.slice(0, Math.max(0, keys.length - LIMITS[cacheName]))) {
      await cache.delete(old);
    }
  } catch {
    /* storage unavailable or full */
  }
}

const find = async (cacheName, key) =>
  (await caches.open(cacheName)).match(key, { ignoreVary: true });

function isSavablePage(url) {
  // Links carrying sign-in codes or tokens are never saved.
  const onlyShoppingParams = [...url.searchParams.keys()].every((k) => k === "q" || k === "category");
  return url.origin === self.location.origin && PUBLIC_PAGE.test(url.pathname) && onlyShoppingParams;
}
const pageKey = (url) => url.origin + url.pathname + url.search;
const isHtml = (r) => (r.headers.get("content-type") || "").includes("text/html");
const isGoodPage = (r) => r.status === 200 && !r.redirected && isHtml(r);
const isGoodAsset = (r) => r.status === 200 && !isHtml(r);

async function handlePage(event, url) {
  const savable = isSavablePage(url);
  const network = fetch(event.request).then((response) => {
    if (savable && isGoodPage(response)) {
      event.waitUntil(save(PAGES, pageKey(url), response.clone()));
    }
    return response;
  });
  const saved = savable ? await find(PAGES, pageKey(url)) : undefined;
  try {
    if (!saved) return await network;
    // On a very slow connection show the saved page instead of a blank screen.
    let timer;
    const slow = new Promise((resolve) => {
      timer = setTimeout(() => resolve(saved), PAGE_TIMEOUT_MS);
    });
    event.waitUntil(network.catch(() => undefined));
    return await Promise.race([network, slow]).finally(() => clearTimeout(timer));
  } catch {
    return saved || (await find(CORE, "/offline.html")) || Response.error();
  }
}

async function handleAsset(event) {
  const saved = await find(ASSETS, event.request.url);
  if (saved) return saved;
  const response = await fetch(event.request);
  if (isGoodAsset(response)) event.waitUntil(save(ASSETS, event.request.url, response.clone()));
  return response;
}

async function handleImage(event, url) {
  // Signed links change every few minutes, so the token is not part of the key.
  const key = url.origin + url.pathname;
  const saved = await find(IMAGES, key);
  if (saved) return saved;
  let response;
  try {
    response = await fetch(url.href, { mode: "cors", credentials: "omit" });
  } catch {
    return fetch(event.request);
  }
  if (isGoodAsset(response)) event.waitUntil(save(IMAGES, key, response.clone()));
  return response;
}

async function handleData(event, url) {
  // Always fresh when online, so sellers never see old stock or prices.
  const keyUrl = new URL(url.href);
  keyUrl.searchParams.set("__accept", event.request.headers.get("accept") || "");
  try {
    const response = await fetch(event.request);
    if (response.status === 200) event.waitUntil(save(DATA, keyUrl.href, response.clone()));
    return response;
  } catch (error) {
    const saved = await find(DATA, keyUrl.href);
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (request.mode === "navigate") {
    if (url.origin === self.location.origin) event.respondWith(handlePage(event, url));
    return;
  }
  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith("/assets/")) event.respondWith(handleAsset(event));
    else if (url.pathname.startsWith("/images/")) event.respondWith(handleImage(event, url));
    else if (CORE_FILES.includes(url.pathname)) {
      event.respondWith(fetch(request).catch(async () => (await find(CORE, url.pathname)) || Response.error()));
    }
    return;
  }
  if (!BACKEND_HOST.test(url.hostname)) return;
  if (PUBLIC_DATA.test(url.pathname)) event.respondWith(handleData(event, url));
  else if (request.destination === "image" && PUBLIC_IMAGE.test(url.pathname)) {
    event.respondWith(handleImage(event, url));
  }
});

// Pages opened by tapping links inside the app never reach handlePage, and the
// first visit loads before this worker is active. The app reports both here.
async function savePage(href, assets) {
  const url = new URL(href);
  if (isSavablePage(url) && !(await find(PAGES, pageKey(url)))) {
    const response = await fetch(pageKey(url), { headers: { accept: "text/html" } });
    if (isGoodPage(response)) await save(PAGES, pageKey(url), response);
  }
  for (const asset of assets) {
    const assetUrl = new URL(asset);
    if (assetUrl.origin !== self.location.origin || !assetUrl.pathname.startsWith("/assets/")) continue;
    if (await find(ASSETS, assetUrl.href)) continue;
    const response = await fetch(assetUrl.href);
    if (isGoodAsset(response)) await save(ASSETS, assetUrl.href, response);
  }
}

self.addEventListener("message", (event) => {
  const message = event.data || {};
  if (message.type === "SAVE_PAGE") {
    event.waitUntil(savePage(message.url, message.assets || []).catch(() => undefined));
  } else if (message.type === "SIGNED_OUT") {
    event.waitUntil(caches.delete(DATA));
  }
});

// Order notifications and the weekly reminder for shop owners.
self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    /* an unreadable message still shows a notification, as browsers require */
  }
  event.waitUntil(
    self.registration.showNotification(message.title || "eNkingi", {
      body: message.body || "",
      icon: "/icons/icon-192.png",
      tag: message.tag,
      lang: message.lang || "rw",
      data: { url: message.url || "/seller" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/seller", self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of open) {
        try {
          await client.focus();
          if (await client.navigate(target.href)) return;
        } catch {
          /* this window cannot be reused */
        }
      }
      await self.clients.openWindow(target.href);
    })(),
  );
});
