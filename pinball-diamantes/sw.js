// Jogo inteiro offline. Rede primeiro (o protótipo muda muito), cache quando não há internet ou ela demora.
const CACHE = 'pinball-diamantes-2';
const FILES = ['./', './index.html', './style.css', './font/fredoka.woff2', './sfx.js', './cards.js', './scene.js', './levels.js', './blocks.js', './table.js', './hunt.js', './final.js', './meta.js', './screens.js', './game.js', './manifest.json', './icon-192.png', './icon-512.png', '../shared/audio.js', '../assets/plink-mascot.jpg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
// Apaga só as versões antigas deste jogo; os outros da mesma origem têm o próprio cache.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('pinball-diamantes-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const cached = () => caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }));
  const net = fetch(e.request).then((r) => { if (r.status === 200) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request.url.split('?')[0], copy)); } return r; });
  const slow = new Promise((ok) => setTimeout(ok, 3000)).then(cached).then((r) => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => cached().then((r) => r || Response.error())));
});
