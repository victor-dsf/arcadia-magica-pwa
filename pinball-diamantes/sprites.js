// Carregador central dos assets gerados com Nano Banana (PNGs transparentes em ./assets/).
window.Sprites = (() => {
  const NAMES = [
    'gem-blue', 'gem-gold', 'gem-green', 'gem-pink',
    'star-off', 'star-on', 'star-blaze', 'ball-chrome',
    'icon-coin', 'icon-fire', 'icon-safe', 'icon-lock',
    'vault-bronze', 'vault-silver', 'vault-gold',
    'nav-play', 'nav-trophy', 'nav-cards', 'nav-shop', 'nav-lab',
    'block-wood', 'block-bubble', 'block-stone', 'block-glass', 'block-piggy', 'block-steel',
    'power-bomb', 'power-bolt', 'power-key', 'power-respawn',
    'bumper-gold', 'bumper-big',
    'badge-bank', 'bulb-on', 'bulb-off', 'prize-q'
  ];
  const map = {}, listeners = [];
  let timer = 0;
  function notify() {
    clearTimeout(timer);
    timer = setTimeout(() => listeners.forEach((f) => f()), 24);
  }
  for (const name of NAMES) {
    const im = new Image();
    im.onload = notify;
    im.src = `./assets/${name}.png`;
    map[name] = im;
  }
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
