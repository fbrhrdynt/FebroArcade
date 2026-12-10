// GhaffiLand offline cache. Scope: /GhaffiLand/ only (the arcade worker at / skips this folder).
// Page: network first, cached copy when offline. Files: cached copy first, refreshed in the background.
// YouTube and other sites are never cached.
const CACHE = 'ghaffiland-v0.9.1';
const VOICE = 'ghaffiland-voice-v1';  // kept across releases: clips never change
const SONGS = ['roda-bis', 'wheels-bus', 'kelip-bintang', 'twinkle', 'pak-tani', 'old-macdonald', 'dayung-perahu', 'row-boat', 'domba-kecil', 'mary-lamb'];
const CORE = ['./', './assets/ghaffi/body.webp', './assets/ghaffi/arm.webp', './assets/ghaffi/blink.webp', './assets/ghaffi/mouth.webp',
  './assets/ghaffi/run-body.webp', './assets/ghaffi/fore.webp', './assets/classic-songs-v04.js', './assets/classic-songs-v04.css', './assets/ghaffi-mascot.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(CORE.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => {})));
    // also take the current bundles named in the page (hashed file names change every release)
    try {
      const html = await (await fetch('./', {cache: 'no-store'})).text();
      const files = [...html.matchAll(/(?:src|href)="(\.?\/?assets\/[^"?#]+)/g)].map(m => m[1].startsWith('.') ? m[1] : './' + m[1].replace(/^\//, ''));
      await Promise.all(files.map(u => c.add(u).catch(() => {})));
    } catch { /* offline during install: runtime caching fills in */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('ghaffiland-') && k !== CACHE && k !== VOICE) await caches.delete(k);
    await self.clients.claim();
    // sung vocals (about 4 MB) are fetched quietly so every song can sing offline
    const c = await caches.open(VOICE);
    for (const id of SONGS) { const u = `./assets/sing/${id}.mp3`; if (!(await c.match(u))) await c.add(u).catch(() => {}); }
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  const base = new URL(self.registration.scope).pathname;
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(base)) return;
  if (req.headers.has('range')) return;  // video seeking: let the network answer
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, {cache: 'no-store'}).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./', copy)); } return r; })
      .catch(async () => (await caches.match(req, {ignoreSearch: true})) || (await caches.match(new URL('./', self.registration.scope).href)) || new Response('GhaffiLand belum tersimpan. Sambungkan internet sekali dulu, ya.', {status: 503, headers: {'content-type': 'text/plain; charset=utf-8'}})));
    return;
  }
  // Ghaffi's voice clips and sung vocals never change: cache first, keyed by the full URL (text is in the query)
  if (url.pathname.startsWith(base + 'voice/') || url.pathname.startsWith(base + 'assets/sing/')) {
    e.respondWith((async () => {
      const c = await caches.open(VOICE); const hit = await c.match(req);
      if (hit) return hit;
      const r = await fetch(req); if (r.ok && r.status === 200) c.put(req, r.clone()); return r;
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, {ignoreSearch: true});
    const net = fetch(req).then(r => { if (r.ok && r.status === 200) c.put(req, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net.catch(() => new Response('', {status: 504}));
  })());
});
