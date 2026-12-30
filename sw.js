// Keeps the app's files on the phone so it opens without internet.
const CACHE = 'cec-app-1.2.0';
const FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// With internet: always load the newest app (waits up to 4 seconds). Without internet: open the saved copy.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const nav = e.request.mode === 'navigate' || /index\.html$|\/$/.test(u.pathname);
    const key = nav ? 'index.html' : e.request;
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-store' }).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
    if (!nav) return hit || net.catch(() => hit);
    const timeout = new Promise(res => setTimeout(() => res(null), 4000));
    const fresh = await Promise.race([net.catch(() => null), timeout]);
    return fresh || hit || net;
  }));
});
