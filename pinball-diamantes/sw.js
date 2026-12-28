// Jogo inteiro offline. Rede primeiro (o protótipo muda muito), cache quando não há internet ou ela demora.
const CACHE = 'pinball-diamantes-19';
const FILES = [
  './', './index.html', './style.css', './font/fredoka.woff2',
  './sprites.js', './sfx.js', './cards.js', './scene.js', './levels.js', './mecanicas.js', './casa.js', './casa-telas.js',
  './blocks.js', './table.js', './final.js', './meta.js', './screens.js', './game.js',
  './manifest.json', './icon-192.png', './icon-512.png', '../shared/audio.js',
  './assets/coelho.jpg', './assets/cofrinho.jpg', './assets/cofre.jpg',
  './assets/gem-blue.png', './assets/gem-gold.png', './assets/gem-green.png', './assets/gem-pink.png',
  './assets/star-off.png', './assets/star-on.png', './assets/star-blaze.png', './assets/ball-chrome.png', './assets/ball-fire.png',
  './assets/icon-coin.png', './assets/icon-fire.png', './assets/icon-safe.png', './assets/icon-lock.png', './assets/icon-pause.png',
  './assets/vault-bronze.png', './assets/vault-silver.png', './assets/vault-gold.png',
  './assets/nav-play.png', './assets/nav-trophy.png', './assets/nav-cards.png', './assets/nav-shop.png', './assets/nav-lab.png', './assets/nav-casa.svg', './assets/nav-sair.svg',
  './assets/block-wood.png', './assets/block-bubble.png', './assets/block-stone.png', './assets/block-glass.png', './assets/block-piggy.png', './assets/block-steel.png',
  './assets/power-bomb.png', './assets/power-bolt.png', './assets/power-key.png', './assets/power-respawn.png',
  './assets/bumper-gold.png', './assets/bumper-big.png',
  './assets/spinner-bar.png', './assets/cannon-gold.png', './assets/flipper-gold.png', './assets/vault-ring.png', './assets/socket-now.png', './assets/arrow-gold.png',
  './assets/mover-tram.png', './assets/mover-boat.png', './assets/mover-cart.png', './assets/mover-limo.png', './assets/mover-gold.png',
  './assets/table-island.png', './assets/table-vortex.png', './assets/table-slingshot.png', './assets/table-gate.png', './assets/table-target.png',
  './assets/table-door.png', './assets/table-lane-on.png', './assets/table-lane-off.png',
  './assets/bucket-purple.png', './assets/bucket-blue.png', './assets/bucket-gold.png',
  './assets/badge-city.png', './assets/badge-yacht.png', './assets/badge-jewels.png', './assets/badge-night.png', './assets/badge-bank.png',
  './assets/bulb-on.png', './assets/bulb-off.png', './assets/prize-q.png',
  './assets/x-boss.svg', './assets/x-heart.svg', './assets/x-goal.svg', './assets/x-lamp.svg', './assets/x-magnet.svg', './assets/x-pin.svg', './assets/x-plate-on.svg', './assets/x-plate.svg', './assets/x-portal.svg', './assets/x-shot.svg', './assets/x-slime.svg', './assets/x-switch.svg',
  './assets/scene-0-0.jpg', './assets/scene-0-1.jpg', './assets/scene-0-2.jpg', './assets/scene-0-3.jpg',
  './assets/scene-1-0.jpg', './assets/scene-1-1.jpg', './assets/scene-1-2.jpg', './assets/scene-1-3.jpg',
  './assets/scene-2-0.jpg', './assets/scene-2-1.jpg', './assets/scene-2-2.jpg', './assets/scene-2-3.jpg',
  './assets/scene-3-0.jpg', './assets/scene-3-1.jpg', './assets/scene-3-2.jpg', './assets/scene-3-3.jpg',
  './assets/scene-4-0.jpg', './assets/scene-4-1.jpg', './assets/scene-4-2.jpg', './assets/scene-4-3.jpg'
];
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
