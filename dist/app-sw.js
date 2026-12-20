/* batch60: Service Worker 缓存策略修正（整文件替换 app-sw.js）
   旧版问题：document/script/style/image 全部 network-first + cache:'no-store'，
   每次切页都重新下载，预加载和浏览器缓存都被绕过 —— 这是切界面慢的主因之一。
   新策略：
   - 音频 / Range 请求：不拦截（与旧版一致，保证流式播放与拖进度）；
   - 带 ?v= 版本串的 script/style、/assets/ 与 /data/ 下的静态文件、图片：
     cache-first（版本串/内容命名即不可变；改文件必须 bump ?v=，现有批次习惯已如此）；
   - 无版本串的 data 文件：stale-while-revalidate（先给缓存、后台更新，下次生效）；
   - HTML 文档：network-first，失败回退缓存（部署后立刻看到新版，不吃旧首页）；
   - youtube-official/official-cover-cache：保持旧版 no-store 直连；
   - 缓存条目上限修剪，避免小卡/周边图片把缓存撑爆被浏览器整清。 */
const CACHE_NAME = "uaena-app-preview-v55";
const MAX_ENTRIES = 700;

self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("uaena-app-preview-") && key !== CACHE_NAME)
            .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function trimCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_ENTRIES) return;
  await Promise.all(keys.slice(0, keys.length - MAX_ENTRIES).map(key => cache.delete(key)));
}

async function putCopy(request, response) {
  if (!response.ok || new URL(request.url).origin !== location.origin) return;
  const cache = await caches.open(CACHE_NAME);
  await cache.put(request, response.clone());
  trimCache(cache).catch(() => {});
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  /* Let the browser stream media and perform byte-range seeks directly. */
  if (event.request.destination === "audio" || event.request.headers.has("range")) return;

  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;   // 跨域（R2 音频/封面等）不拦截

  if (/\/(?:youtube-official|official-cover-cache)\.js$/.test(url.pathname)) {
    event.respondWith(fetch(event.request, { cache: "no-store" }));
    return;
  }
  if (url.pathname.startsWith("/audio/")) {
    event.respondWith(fetch(event.request));
    return;
  }

  const isDocument = event.request.destination === "document" || /\.html$/i.test(url.pathname);
  if (isDocument) {
    event.respondWith(
      fetch(event.request)
        .then(response => { event.waitUntil(putCopy(event.request, response)); return response; })
        .catch(() => caches.open(CACHE_NAME).then(cache => cache.match(event.request, { ignoreSearch: true })))
    );
    return;
  }

  const versioned = url.searchParams.has("v");
  const isStatic = ["script", "style", "image", "font"].includes(event.request.destination)
    || /\.(?:png|jpe?g|webp|avif|svg|css|js|json|woff2?)$/i.test(url.pathname)
    || url.pathname.startsWith("/assets/")
    || url.pathname.startsWith("/data/");

  if (isStatic && versioned) {
    /* cache-first：预加载与切页直接命中，不再走网络 */
    event.respondWith(
      caches.open(CACHE_NAME).then(async cache => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const response = await fetch(event.request);
        event.waitUntil(putCopy(event.request, response));
        return response;
      })
    );
    return;
  }

  if (isStatic) {
    /* 无版本串：stale-while-revalidate */
    event.respondWith(
      caches.open(CACHE_NAME).then(async cache => {
        const cached = await cache.match(event.request);
        const network = fetch(event.request)
          .then(response => { event.waitUntil(putCopy(event.request, response)); return response; })
          .catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      const response = await fetch(event.request);
      event.waitUntil(putCopy(event.request, response));
      return response;
    })
  );
});
