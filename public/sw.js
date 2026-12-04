/* Snus Village service worker.
   Static assets: cache-first.
   HTML navigations: network-first, then cached page, then offline fallback.
   Cart, checkout, auth, API, Didit and other sensitive routes are never cached. */

const CACHE = "sv-pwa-v2";
const NETWORK_TIMEOUT_MS = 12000;
const PRECACHE_URLS = [
  "/offline.html",
  "/css/app-shell.css?v=pwa1",
  "/js/pwa.js?v=pwa1",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/images/logo/snus-village-logo.webp",
];

const NEVER_CACHE_PREFIXES = [
  "/cart",
  "/checkout",
  "/auth",
  "/api",
  "/didit",
  "/admin",
  "/newsletter",
  "/health",
  "/uploads",
];

function isNeverCache(pathname) {
  return NEVER_CACHE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  );
}

function isStaticAsset(pathname) {
  if (pathname === "/sw.js" || pathname === "/manifest.webmanifest") return false;
  return (
    pathname.startsWith("/css/") ||
    pathname.startsWith("/js/") ||
    pathname.startsWith("/images/") ||
    pathname.startsWith("/icons/") ||
    /\.(?:css|js|mjs|png|jpe?g|webp|gif|svg|ico|avif|woff2?|ttf|otf)$/i.test(pathname)
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const fresh = await fetchFresh(request);
  if (fresh && fresh.ok && fresh.type === "basic" && !fresh.redirected) {
    cache.put(request, fresh.clone());
  }
  return fresh;
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetchFresh(request);
    if (fresh && fresh.ok && fresh.type === "basic" && !fresh.redirected) {
      cache.put(request, fresh.clone());
    }
    return fresh;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    const offline = await cache.match("/offline.html");
    if (offline) return offline;
    return new Response("You are offline. Reconnect to continue shopping.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

function fetchFresh(request) {
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
    return fetch(request, { signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS) });
  }
  return fetch(request);
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isNeverCache(url.pathname)) {
    if (request.mode === "navigate") {
      event.respondWith(
        fetchFresh(request).catch(async () => {
          const offline = await caches.match("/offline.html");
          return (
            offline ||
            new Response("You are offline.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        })
      );
    }
    return;
  }

  const acceptsHtml = (request.headers.get("accept") || "").includes("text/html");
  if (request.mode === "navigate" || acceptsHtml) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (isStaticAsset(url.pathname)) {
    event.respondWith(cacheFirst(request));
  }
});
