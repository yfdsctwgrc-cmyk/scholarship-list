// Newest copy first, saved copy when offline or slow.
const CACHE = 'dibs-1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'logic.js', 'lamp.js', 'icons.js', 'manifest.webmanifest', 'RethinkSans.ttf', 'icons/icon-180.png', 'icons/icon-192.png', 'listings.json'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dibs-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = u.origin + u.pathname;
  const fresh = fetch(e.request, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.match(key);
    if (!saved) return fresh;
    const slow = new Promise(ok => setTimeout(ok, 2500, saved.clone()));
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});
