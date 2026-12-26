// Network first so updates arrive at once; falls back to the cache when offline or slow.
const SHELL = 'my-stuff-shell', FONTS = 'my-stuff-fonts';
const FILES = ['./', 'app.css', 'store.js', 'app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function shell(e) {
  const cache = await caches.open(SHELL), home = new URL('./', location).pathname;
  const key = [home, home + 'index.html'].includes(new URL(e.request.url).pathname) ? './' : e.request;
  const net = fetch(e.request.url, { cache: 'no-cache' }).then(async r => { if (r.ok) await cache.put(key, r.clone()); return r });
  e.waitUntil(net.catch(() => {}));
  const hit = await cache.match(key, { ignoreSearch: true });
  if (!hit) return net;
  return Promise.race([net.then(r => r.ok ? r : hit, () => hit), new Promise(r => setTimeout(r, 2500, hit))]);
}
async function fonts(req) {
  const cache = await caches.open(FONTS), hit = await cache.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) await cache.put(req, r.clone());
  return r;
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === location.origin) e.respondWith(shell(e));
  else if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') e.respondWith(fonts(e.request));
});
