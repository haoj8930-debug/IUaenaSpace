const CACHE_NAME = "uaena-app-preview-v54";
const ASSETS = [];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('uaena-app-preview-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  // Let the browser stream media and perform byte-range seeks directly.
  if (event.request.destination === 'audio' || event.request.headers.has('range')) return;
  const url = new URL(event.request.url);
  // These merchandise files are named by content and can use the browser cache directly.
  if (url.origin === location.origin && /^\/(?:assets\/merch-thumbs|data\/merch-details)\//.test(url.pathname)) return;
  if (url.origin === location.origin && /\/(?:youtube-official|official-cover-cache)\.js$/.test(url.pathname)) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }
  if (url.origin === location.origin && url.pathname.startsWith("/audio/")) {
    event.respondWith(fetch(event.request));
    return;
  }
  if (url.origin === location.origin && (['document', 'script', 'style', 'image'].includes(event.request.destination) || /\.(?:png|jpe?g|webp|avif|svg)$/i.test(url.pathname))) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }).then(response => {
      if (response.ok && new URL(event.request.url).origin === location.origin) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)));
      }
      return response;
    }).catch(() => caches.open(CACHE_NAME).then(cache => cache.match(event.request))));
    return;
  }
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        const copy = response.clone();
        if (response.ok && new URL(event.request.url).origin === location.origin) {
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      });
    })
  );
});
