// Carregador central de todos os assets gerados com Nano Banana (PNGs transparentes e dioramas JPG em ./assets/).
window.Sprites = (() => {
  const NAMES = [
    'gem-blue', 'gem-gold', 'gem-green', 'gem-pink',
    'star-off', 'star-on', 'star-blaze', 'ball-chrome', 'ball-fire',
    'icon-coin', 'icon-fire', 'icon-safe', 'icon-lock', 'icon-pause',
    'nav-play', 'nav-trophy', 'nav-cards', 'nav-shop', 'nav-lab',
    'block-wood', 'block-bubble', 'block-stone', 'block-glass', 'block-piggy', 'block-steel',
    'power-bomb', 'power-bolt', 'power-key', 'power-respawn',
    'bumper-gold', 'bumper-big',
    'spinner-bar', 'cannon-gold', 'flipper-gold', 'vault-ring', 'socket-now', 'arrow-gold',
    'mover-tram', 'mover-boat', 'mover-cart', 'mover-limo', 'mover-gold',
    'table-island', 'table-vortex', 'table-slingshot', 'table-gate', 'table-target',
    'table-door', 'table-lane-on', 'table-lane-off',
    'bucket-purple', 'bucket-blue', 'bucket-gold',
    'badge-city', 'badge-yacht', 'badge-jewels', 'badge-night', 'badge-bank',
    'bulb-on', 'bulb-off', 'prize-q',
    'x-boss', 'x-goal', 'x-heart', 'x-lamp', 'x-magnet', 'x-pin',
    'x-plate', 'x-plate-on', 'x-portal', 'x-shot', 'x-slime', 'x-switch',
    'fx-bill', 'table-lift', 'fx-spark-star', 'fx-smoke', 'fx-confetti', 'table-peg',
    'table-mini-bumper', 'x-orb', 'fx-dot-off', 'fx-dot-on', 'x-ring', 'x-goal-frame'
  ];
  const map = {}, listeners = [];
  let timer = 0;
  function notify() {
    clearTimeout(timer);
    timer = setTimeout(() => listeners.forEach((f) => f()), 24);
  }
  function load(key, src) {
    const im = new Image();
    im.onload = notify;
    im.src = src;
    map[key] = im;
  }
  for (const name of NAMES) load(name, `./assets/${name}.png`);
  for (let st = 0; st < 5; st++) for (let lv = 0; lv < 4; lv++) load(`scene-${st}-${lv}`, `./assets/scene-${st}-${lv}.jpg`);
  function get(name) {
    const im = map[name];
    return im && im.complete && im.naturalWidth > 0 ? im : null;
  }
  function draw(g, name, x, y, w, h = w) {
    const im = get(name);
    if (!im) return false;
    g.drawImage(im, x - w / 2, y - h / 2, w, h);
    return true;
  }
  function onLoad(fn) { listeners.push(fn); }
  return { get, draw, onLoad, NAMES };
})();
