/* Snus Village stage-1 service worker.
   Caches static assets and the offline page only.
   Never intercepts cart, checkout, account, auth, API, Didit, SumUp, or any other origin. */

const CACHE_NAME = "snusvillage-static-v2";
const OFFLINE_URL = "/offline.html";

const PRECACHE_URLS = [
  OFFLINE_URL,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-192.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/images/logo/snus-village-logo.webp",
];

const SENSITIVE_PREFIXES = [
  "/cart",
  "/checkout",
  "/auth",
  "/account",
  "/login",
  "/logout",
  "/session",
  "/api",
  "/admin",
  "/dashboard",
  "/didit",
  "/verification",
  "/webhooks",
];

const SENSITIVE_PATHS = ["/wholesale/login", "/wholesale/register", "/wholesale/logout"];

const BLOCKED_HOST_SUFFIXES = ["didit.me", "didit.com", "sumup.com", "sumup.io"];

function matchesPrefix(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(prefix + "/");
}

function isSensitivePath(pathname) {
  if (SENSITIVE_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))) return true;
  if (SENSITIVE_PATHS.some((prefix) => matchesPrefix(pathname, prefix))) return true;
  return /sumup|didit/i.test(pathname);
}

function isBlockedHost(hostname) {
  const host = String(hostname || "").toLowerCase();
  return BLOCKED_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith("." + suffix));
}

function isStaticAsset(pathname) {
  if (pathname.startsWith("/css/") && /\.css$/i.test(pathname)) return true;
  if (pathname.startsWith("/js/") && /\.m?js$/i.test(pathname)) return true;
  if (pathname.startsWith("/fonts/") && /\.(?:woff2?|ttf|otf|eot)$/i.test(pathname)) return true;
  if (pathname.startsWith("/icons/") && /\.(?:png|svg|webp|ico)$/i.test(pathname)) return true;
  if (pathname.startsWith("/images/logo/") && /\.(?:png|svg|webp|ico|jpe?g)$/i.test(pathname)) {
    return true;
  }
  return false;
}

function classifyFetch(urlString, method, workerOrigin) {
  if (String(method || "GET").toUpperCase() !== "GET") return "bypass";

  let url;
  try {
    url = new URL(urlString, workerOrigin);
  } catch (err) {
    return "bypass";
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return "bypass";
  if (url.origin !== workerOrigin) return "bypass";
  if (isBlockedHost(url.hostname)) return "bypass";
  if (isSensitivePath(url.pathname)) return "bypass";
  if (isStaticAsset(url.pathname)) return "static";
  return "passthrough";
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok && response.type === "basic") {
    await cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstNavigation(request) {
  try {
    return await fetch(request);
  } catch (err) {
    const cache = await caches.open(CACHE_NAME);
    const offline = await cache.match(OFFLINE_URL);
    if (offline) return offline;
    return new Response("You are offline.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

const isServiceWorker =
  typeof ServiceWorkerGlobalScope !== "undefined" &&
  typeof self !== "undefined" &&
  self instanceof ServiceWorkerGlobalScope;

if (isServiceWorker) {
  self.addEventListener("install", (event) => {
    event.waitUntil(
      caches
        .open(CACHE_NAME)
        .then((cache) => cache.addAll(PRECACHE_URLS))
        .then(() => self.skipWaiting())
    );
  });

  self.addEventListener("activate", (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
        )
        .then(() => self.clients.claim())
    );
  });

  self.addEventListener("fetch", (event) => {
    const request = event.request;
    if (request.headers.has("range")) return;

    const decision = classifyFetch(request.url, request.method, self.location.origin);
    if (decision === "bypass") return;

    if (request.mode === "navigate") {
      event.respondWith(networkFirstNavigation(request));
      return;
    }

    if (decision === "static") {
      event.respondWith(cacheFirst(request));
    }
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { classifyFetch, isSensitivePath, isStaticAsset, isBlockedHost };
}
