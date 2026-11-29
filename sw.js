const CACHE_NAME = "gestion-classe-v2";
const urlsToCache = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable.png"
];

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache).catch(() => {}))
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

// Force la prise en compte immediata d'un nouveau SW
self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  // Jamais de cache pour les appels API / OAuth / CDN
  if (url.hostname === "api.github.com" ||
      url.hostname === "gestion-classe-multi.kakesamudimba.workers.dev" ||
      url.hostname === "github.com" ||
      url.hostname === "kakesamudimba.us.auth0.com" ||
      url.hostname === "cdn.auth0.com") {
    event.respondWith(fetch(event.request));
    return;
  }
  // Network first : toujours prendre la version en ligne si disponible
  event.respondWith(
    fetch(event.request).then(response => {
      if (response && response.status === 200 && url.origin === self.location.origin) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => caches.match(event.request))
  );
});
