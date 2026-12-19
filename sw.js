/* Build replaces the shell list and content version. Auth/API data is never cached. */
const CACHE = 'seyit-shell-4ded5525d8bece9a8fbb4ee739cc36a75ef26e80b61d0c8aeb682b0098aada2f';
const SHELL = ["index.html","mobile.html","manifest.webmanifest","icon-192.png","icon-512.png","assets/Adhan-C9iP0Iqw.js","assets/ayetler-DGIdVbxE.js","assets/hadisler-DmC2pLtx.js","assets/mobile-BLdWsjXk.css","assets/mobile-CmdsL8Zm.js","assets/preload-helper-DUTjbZNf.js","assets/web-CGEgeMA0.js"];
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
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { /* düz metin */ }
  const title = typeof data.title === 'string' && data.title ? data.title : 'Seyit · Son teslim';
  event.waitUntil(self.registration.showNotification(title, {
    body: typeof data.body === 'string' ? data.body : '',
    icon: new URL('icon-192.png', base).href,
    tag: typeof data.tag === 'string' ? data.tag : 'seyit-deadline',
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL('./', base).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(target));
    return open ? open.focus() : self.clients.openWindow(target);
  }));
});
