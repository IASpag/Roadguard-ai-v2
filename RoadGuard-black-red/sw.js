const CACHE_NAME = "roadguard-black-red-v5";
const ASSETS = [
  "./",
  "./index.html",
  "./admin.html",
  "./js/ui-fx.js",
  "./js/report.js",
  "./js/admin.js",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./report.html",
  "./map.html",
  "./manifest.json",
  "./styles/tokens.css",
  "./styles/layout.css",
  "./js/nav.js",
  "./js/storage.js",
  "./js/map.js",
  "./js/proximity-alerts.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(ASSETS.map((url) => new Request(url, { cache: "reload" })))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
