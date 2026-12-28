// Carregador central de todos os assets gerados com Nano Banana (PNGs transparentes e dioramas JPG em ./assets/).
window.Sprites = (() => {
  const NAMES = [
    'gem-blue', 'gem-gold', 'gem-green', 'gem-pink',
    'star-off', 'star-on', 'star-blaze', 'ball-chrome', 'ball-fire',
    'icon-coin', 'icon-fire', 'icon-safe', 'icon-lock', 'icon-pause',
    'vault-bronze', 'vault-silver', 'vault-gold',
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
    'bulb-on', 'bulb-off', 'prize-q'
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
  // Peças das mecânicas em teste: SVG passado uma vez para bitmap, para não pesar a cada quadro.
  const VECTOR = ['ice', 'slime', 'portal', 'magnet', 'switch', 'lift', 'cage', 'plate', 'plate-on', 'boss', 'lamp'];
  function vector(name) { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 160; c.getContext('2d').drawImage(im, 0, 0, 160, 160); c.complete = true; c.naturalWidth = 160; map[`x-${name}`] = c; }; im.src = `./assets/x-${name}.svg`; }
  VECTOR.forEach(vector);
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
