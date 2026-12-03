/* RELEASE 與 SHELL 由 Vite 建置時自動注入（見 vite.config.js）。
 * 策略：
 *  - 安裝時預先快取整個 App Shell（HTML、JS、CSS、圖示、manifest）
 *  - 靜態資源：Cache First（檔名含 hash，可永久快取）
 *  - 首頁導覽：Cache First，確保 HTML 與同版本資源一致；離線也能秒開
 *  - 新版本安裝後等待使用者按「立即更新」才啟用（SKIP_WAITING）
 */
const scope = new URL(self.registration.scope);
const prefix = 'forest-trail:' + scope.pathname + ':';
const cacheName = prefix + RELEASE;
const home = new URL('index.html', scope).href;
const assets = new Set(SHELL.map(asset => new URL(asset, scope).href));
const cached = async url => (await caches.open(cacheName)).match(url, { ignoreSearch: true });

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...assets].map(url => new Request(url, { cache: 'reload' })));
    // 第一次安裝（尚無舊版控制頁面）時直接啟用
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

async function navigate(event) {
  const hit = await cached(home);
  if (hit) return hit;
  return fetch(event.request);
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;

  if (request.mode === 'navigate' &&
    (url.pathname === scope.pathname || url.pathname === new URL(home).pathname)) {
    event.respondWith(navigate(event));
  } else if (assets.has(url.origin + url.pathname)) {
    event.respondWith((async () => (await cached(url.href)) || fetch(request))());
  }
});
