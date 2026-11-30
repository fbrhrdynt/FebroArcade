// Kota Sibuk offline cache (scoped to /kota-sibuk/). Network first, cache fallback.
const CACHE = 'kota-sibuk-v2';
const FILES = ['./', './index.html', './style.css?v=1', './manifest.json', './js/main.js?v=1', './js/core.js', './js/audio.js', './js/art.js', './js/ui.js',
  './js/scenes/title.js', './js/scenes/map.js', './js/scenes/build.js', './js/scenes/fire.js', './js/scenes/police.js',
  './js/scenes/ambulance.js', './js/scenes/garage.js', './js/scenes/reward.js', './icons/icon-192.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('kota-sibuk-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const font = u.origin === 'https://fonts.googleapis.com' || u.origin === 'https://fonts.gstatic.com';
  if (u.origin !== self.location.origin && !font) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: !font }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./') : new Response('', { status: 503 })))));
});
