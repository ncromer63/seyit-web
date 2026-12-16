/* Build replaces the shell list and content version. Auth/API data is never cached. */
const CACHE = 'seyit-shell-a5559900c9062e97b32137a6c3d7299a2a58efc7fed209b01316c19ac7d82148';
const SHELL = ["index.html","mobile.html","manifest.webmanifest","icon-192.png","icon-512.png","assets/Adhan-C9iP0Iqw.js","assets/ayetler-DGIdVbxE.js","assets/hadisler-DmC2pLtx.js","assets/mobile-Cfo3I4Lw.css","assets/mobile-DLIDWfHf.js","assets/preload-helper-DUTjbZNf.js","assets/web-CGEgeMA0.js"];
const base = new URL('./', self.location.href);
const urls = new Set(SHELL.map(path => new URL(path, base).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...urls])));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('seyit-shell-') && k !== CACHE).map(k => caches.delete(k)))));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Network first for data; offline data and its queue are persisted by the adapter.
  if (url.origin !== base.origin || (!urls.has(url.href) && req.mode !== 'navigate')) {
    event.respondWith(fetch(req));
    return;
  }
  if (req.mode === 'navigate' && !url.pathname.startsWith(base.pathname)) return;
  const key = req.mode === 'navigate' ? new URL('index.html', base).href : url.href;
  event.respondWith(caches.open(CACHE).then(async cache => {
    if (req.mode === 'navigate') {
      try {
        const response = await fetch(req);
        if (!response.ok) throw new Error('navigation');
        return response;
      } catch (error) {
        const fallback = await cache.match(key);
        if (fallback) return fallback;
        throw error;
      }
    }
    return (await cache.match(key)) ?? fetch(req);
  }));
});
