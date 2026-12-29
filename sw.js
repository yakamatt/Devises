// App shell only; the rates live in localStorage.
const CACHE = 'devises-v6';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'logic.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('devises-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

// Serve from cache at once, refresh the copy in the background for next launch.
self.addEventListener('fetch', e => {
  if (new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(async res => {
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    });
    if (!hit) return net;
    e.waitUntil(net.catch(() => {}));
    return hit;
  }));
});
