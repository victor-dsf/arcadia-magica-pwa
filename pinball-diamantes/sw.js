// Jogo inteiro offline. Rede primeiro (o protótipo muda muito), cache quando não há internet ou ela demora.
const CACHE = 'pinball-diamantes-6';
const FILES = ['./', './index.html', './style.css', './font/fredoka.woff2', './sfx.js', './cards.js', './scene.js', './levels.js', './blocks.js', './table.js', './final.js', './meta.js', './screens.js', './game.js', './manifest.json', './icon-192.png', './icon-512.png', './assets/coelho.jpg', './assets/cofrinho.jpg', './assets/cofre.jpg', '../shared/audio.js'];
const SONG = './musica.mp3';   // pesada: baixa à parte, sem segurar a instalação, e depois vem sempre do cache
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => { c.add(SONG).catch(() => {}); return c.addAll(FILES); }).then(() => self.skipWaiting())));
// Apaga só as versões antigas deste jogo; os outros da mesma origem têm o próprio cache.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('pinball-diamantes-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const cached = () => caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }));
  const net = () => fetch(e.request).then((r) => { if (r.status === 200) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request.url.split('?')[0], copy)); } return r; });
  if (e.request.url.includes('musica.mp3')) { e.respondWith(cached().then((r) => r || net())); return; }
  const live = net(), slow = new Promise((ok) => setTimeout(ok, 3000)).then(cached).then((r) => r || live);
  e.respondWith(Promise.race([live, slow]).catch(() => cached().then((r) => r || Response.error())));
});
