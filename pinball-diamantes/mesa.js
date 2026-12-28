// Mesa personalizada: bola, rastro, flippers, luzes e festa do jackpot. Só aparência: nada aqui muda física, pontos ou colisão.
// Tudo tem preço fixo em moedas. Itens com `st` não se compram: vêm ao completar os quadros daquele estágio.
window.Mesa = (() => {
  const TAU = Math.PI * 2, { disc, spark } = Scene;
  const CATS = [
    { id: 'ball', name: 'Bola', L: [] },   // preenchida com meta.SKINS
    { id: 'trail', name: 'Rastro', L: [{ name: 'Da bola', price: 0 }, { name: 'Faíscas', price: 350 }, { name: 'Estrelas', price: 900 }, { name: 'Fita neon', price: 1800 }, { name: 'Arco-íris', price: 3200 }, { name: 'Espuma', st: 1 }] },
    { id: 'flip', name: 'Flippers', L: [{ name: 'Clássicos', price: 0, side: '#7a3c06' }, { name: 'Rubi', price: 500, tint: '#e0123c', side: '#6a0620' }, { name: 'Esmeralda', price: 900, tint: '#08a850', side: '#04502a' }, { name: 'Safira', price: 1400, tint: '#1670ea', side: '#08306e' }, { name: 'Ametista', price: 2200, tint: '#8e2ce8', side: '#3a0c6e' }, { name: 'Cristal', st: 2, tint: '#9ec8e0', light: 0.42, side: '#4a6e88' }] },
    { id: 'lamp', name: 'Luzes', L: [{ name: 'Clássicas', price: 0 }, { name: 'Duas cores', price: 300 }, { name: 'Onda', price: 800 }, { name: 'Festa', price: 1600 }, { name: 'Metrópole', st: 0 }] },
    { id: 'jack', name: 'Jackpot', L: [{ name: 'Moedas', price: 0 }, { name: 'Confete', price: 600 }, { name: 'Fogos', price: 1500 }, { name: 'Raios', price: 2800 }, { name: 'Refletores', st: 3 }] }
  ];
  const cat = (id) => CATS.find((c) => c.id === id);
  let m, meta, look = null;   // look: combinação provisória da vitrine da Loja
  function bind(q) {
    meta = q; m = q.m; cat('ball').L = q.SKINS; m.mesa = m.mesa || {}; m.look = m.look || {};
    for (const c of CATS) if (c.id !== 'ball') { m.mesa[c.id] = m.mesa[c.id] || [0]; m.look[c.id] = m.look[c.id] || 0; }
  }
  const owned = (id) => (id === 'ball' ? m.skins : m.mesa[id]), used = (id) => (id === 'ball' ? m.skin : m.look[id]), on = (id) => (look && look[id] != null ? look[id] : used(id));
  const has = (id, i) => owned(id).includes(i), free = (q) => q.st == null && q.ev == null;
  const wear = (id, i) => { if (id === 'ball') m.skin = i; else m.look[id] = i; };
  function get(id, i) { if (has(id, i)) { wear(id, i); meta.persist(); return true; } const q = cat(id).L[i]; if (!free(q) || !meta.spend(q.price)) return false; owned(id).push(i); wear(id, i); meta.log('mesa'); meta.persist(); return true; }
  const giftOf = (st) => { for (const c of CATS) { const i = c.L.findIndex((q) => q.st === st); if (i >= 0) return { cat: c, i, q: c.L[i] }; } return null; };
  function gift(st) { const g = giftOf(st); if (g && !has(g.cat.id, g.i)) owned(g.cat.id).push(g.i); return g; }
  function all() { for (const c of CATS) c.L.forEach((_, i) => { if (!has(c.id, i)) owned(c.id).push(i); }); meta.persist(); }
  function reset() { for (const c of CATS) if (c.id !== 'ball') { m.mesa[c.id] = [0]; m.look[c.id] = 0; } m.skins = m.skins.filter((i) => !meta.SKINS[i].st); if (!m.skins.includes(m.skin)) m.skin = 0; meta.persist(); }

  // ---------- Flippers ----------
  const tinted = {};
  function flip(im) {
    const i = on('flip'), q = cat('flip').L[i]; if (!q.tint || !im) return im; if (tinted[i]) return tinted[i];
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'color'; g.fillStyle = q.tint; g.fillRect(0, 0, c.width, c.height); if (q.light) { g.globalCompositeOperation = 'screen'; g.globalAlpha = q.light; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; }
    g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); return (tinted[i] = c);
  }
  const side = () => cat('flip').L[on('flip')].side;

  // ---------- Luzes ----------
  const glows = {};
  function lit(color) {
    if (glows[color]) return glows[color]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), h = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    h.addColorStop(0, '#ffffff'); h.addColorStop(0.26, color); h.addColorStop(1, 'rgba(0, 0, 0, 0)'); g.fillStyle = h; g.fillRect(0, 0, 64, 64); disc(g, 32, 32, 11, color); disc(g, 32, 32, 6, '#fff'); return (glows[color] = c);
  }
  // Cor da lâmpada i no instante t, ou nada se apagada. Devolve falso para as clássicas, que o jogo já desenha. No máximo 3 trocas por segundo.
  function lamps(g, B, t, hot) {
    const k = on('lamp'); if (!k) return false; const tick = Math.floor(t * (hot ? 3 : 1.5)), n = B.length;
    B.forEach(([x, y], i) => {
      let c = ''; if (k === 1) c = (i + tick) % 2 ? '#ff5ac8' : '#46dcff'; else if (k === 2) { const p = (i - t * (hot ? 22 : 12)) % 14; if ((p + 14) % 14 < 6) c = '#ffc83c'; } else if (k === 3) { if ((i + tick) % 2) c = ['#ff5a6e', '#ffc83c', '#4be08a', '#4ab8ff', '#c07aff'][(i + (tick >> 1)) % 5]; } else c = `hsl(${Math.round((200 + 120 * (0.5 + 0.5 * Math.sin(i / n * TAU * 2 - t * 1.6))) / 12) * 12} 100% 66%)`;
      if (c) g.drawImage(lit(c), x - 12, y - 12, 24, 24);
    });
    return true;
  }

  // ---------- Rastro ----------
  const seed = (x) => { const v = Math.sin(x * 127.1) * 43758.5; return v - Math.floor(v); };
  function trail(g, P, r, color, t) {
    const k = on('trail'), n = P.length;
    if (k === 3) {
      if (n < 3) return; g.lineCap = 'round'; for (const [w, c, a] of [[1.5, '#ff4ad0', 0.4], [0.8, '#5ae8ff', 0.7], [0.3, '#ffffff', 0.9]]) for (let i = 1; i < n; i++) { g.globalAlpha = a * i / n; g.lineWidth = r * w * i / n; g.strokeStyle = c; g.beginPath(); g.moveTo(...P[i - 1]); g.lineTo(...P[i]); g.stroke(); }
    } else P.forEach(([x, y], i) => {
      const q = i / n, h = seed(Math.round(x) + Math.round(y) * 7), j = (h - 0.5) * r * 1.7, l = (seed(h * 91) - 0.5) * r * 1.7;
      if (k === 1) { g.globalAlpha = q; spark(g, x + j, y + l, r * (0.6 + h * 0.9) * q, h > 0.5 ? '#ffe98a' : '#ffa03c'); }
      else if (k === 2) { g.globalAlpha = 0.25 + q * 0.6; g.save(); g.translate(x + j * 0.6, y + l * 0.6); g.rotate(h * 6 + t * 3); spark(g, 0, 0, r * 1.25 * q, '#ffd23c'); spark(g, 0, 0, r * 0.6 * q, '#ffffff'); g.restore(); }
      else if (k === 4) { g.globalAlpha = 0.2 + q * 0.5; disc(g, x, y, r * (0.35 + q * 0.65), ['#b06aff', '#4ab8ff', '#4be08a', '#ffe95a', '#ffb02e', '#ff5a6e'][Math.floor(q * 5.99)]); }
      else if (k === 5) { g.globalAlpha = q * 0.75; disc(g, x + j, y + l, r * (0.2 + h * 0.45) * q, '#d8f6ff'); g.lineWidth = 1.2; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(x - j * 0.7, y - l * 0.7, r * 0.55 * q, 0, TAU); g.stroke(); }
      else { g.globalAlpha = q * 0.4; disc(g, x, y, r * q * 0.95, color); }
    });
    g.globalAlpha = 1;
  }

  // ---------- Festa do jackpot ----------
  // t: segundos desde o jackpot. A bola está parada no cofre nesse momento, então o efeito nunca atrapalha uma jogada.
  function party(g, t, at = { x: 200, y: 238, h: 720 }) {
    const k = on('jack'), H = at.h, out = Math.min(1, Math.max(0, (2.1 - t) * 2.5)); if (!k || out <= 0) return; g.save();
    if (k === 1) for (let i = 0; i < 80; i++) {
      const a = seed(i + 1), b = seed(i * 3.7 + 2), y = -20 - b * H * 0.5 + t * (H * 0.55 + a * H * 0.3), x = a * 400 + Math.sin(t * 3 + i) * 14; if (y < 0 || y > H) continue;
      g.globalAlpha = out; g.save(); g.translate(x, y); g.rotate(t * (2 + b * 4) + i); g.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * 5 + i))); g.fillStyle = ['#ff5a8c', '#ffd23c', '#4be08a', '#4ab8ff', '#c07aff', '#ffffff'][i % 6]; g.fillRect(-5, -8, 10, 16); g.restore();
    }
    else if (k === 2) [[0.05, 0.25, 0.22, '#ffd23c'], [0.3, 0.76, 0.3, '#ff5a8c'], [0.6, 0.5, 0.14, '#5ae8ff'], [0.9, 0.18, 0.55, '#8cff9a'], [1.15, 0.82, 0.62, '#c88cff']].forEach(([t0, u, v, c], n) => {
      const q = (t - t0) / 0.95; if (q <= 0 || q >= 1) return; const R = (1 - (1 - q) ** 3) * Math.min(120, H * 0.24); g.lineCap = 'round';
      for (let i = 0; i < 26; i++) { const a = i * TAU / 26 + n, z = R * (i % 2 ? 1 : 0.62), x = u * 400 + Math.cos(a) * z, y = v * H + Math.sin(a) * z + q * q * 34; g.globalAlpha = (1 - q) * out; g.strokeStyle = i % 2 ? c : '#fff'; g.lineWidth = 3.4 * (1 - q * 0.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(a) * 13 * (1 - q), y - Math.sin(a) * 13 * (1 - q)); g.stroke(); }
    });
    else if (k === 3) { const beat = Math.floor(t * 3), q = t * 3 - beat; g.lineCap = g.lineJoin = 'round';   // três desenhos por segundo, sem piscar a tela
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + seed(beat * 9 + i) * 0.9, L = 90 + seed(beat + i * 5) * H * 0.35; g.beginPath(); for (let s = 0; s <= 6; s++) { const d = 52 + L * s / 6, w = s && s < 6 ? (seed(beat * 31 + i * 7 + s) - 0.5) * 34 : 0, x = at.x + Math.cos(a) * d - Math.sin(a) * w, y = at.y + Math.sin(a) * d + Math.cos(a) * w; if (s) g.lineTo(x, y); else g.moveTo(x, y); } for (const [w, c, o] of [[11, '#7a5aff', 0.3], [5, '#8ceaff', 0.8], [2, '#ffffff', 1]]) { g.globalAlpha = o * out * (1 - q * 0.5); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } } }
    else { g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) { const x = 50 + i * 100, a = -Math.PI / 2 + Math.sin(t * 2.2 + i * 1.7) * 0.5, L = H * 1.1, f = g.createLinearGradient(x, H, x + Math.cos(a) * L, H + Math.sin(a) * L); f.addColorStop(0, ['#ffe98a', '#ff8cd8', '#8cdcff', '#ffe98a'][i]); f.addColorStop(1, 'rgba(0, 0, 0, 0)'); g.globalAlpha = 0.5 * out; g.fillStyle = f; g.beginPath(); g.moveTo(x - 8, H); g.lineTo(x + Math.cos(a - 0.13) * L, H + Math.sin(a - 0.13) * L); g.lineTo(x + Math.cos(a + 0.13) * L, H + Math.sin(a + 0.13) * L); g.lineTo(x + 8, H); g.fill(); }
      g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 26; i++) { const a = seed(i + 5), b = seed(i * 2.3); g.globalAlpha = out * Math.abs(Math.sin(t * 3 + i)); spark(g, a * 400, b * H, 5 + a * 7, '#fff6c4'); } }
    g.restore();
  }

  // Miniatura de cada item para a Loja.
  const thumbs = {};
  function pic(id, i, ballPic) {
    if (id === 'ball') return ballPic(i); const key = `${id}${i}`; if (thumbs[key]) return thumbs[key];
    const c = document.createElement('canvas'); c.width = c.height = 120; const g = c.getContext('2d'), was = look; look = { ...was, [id]: i };
    g.save(); g.beginPath(); g.roundRect(2, 2, 116, 116, 24); g.clip(); g.fillStyle = '#3a1068'; g.fillRect(0, 0, 120, 120);
    if (id === 'trail') { const P = Array.from({ length: 9 }, (_, k) => [16 + k * 9, 98 - k * 7.5]); trail(g, P, 17, '#ffffff', 0); disc(g, 96, 32, 18, '#24073d'); disc(g, 96, 32, 16, '#dfe6f6'); disc(g, 90, 26, 5, '#fff'); }
    else if (id === 'flip') { const im = flip(Sprites.get('flipper-gold')); if (!im) { look = was; return ''; } g.translate(60, 60); g.rotate(-0.4); g.drawImage(im, -66, -18, 132, 34); }
    else if (id === 'lamp') { g.scale(2, 2); const B = [[12, 18], [30, 18], [48, 18], [12, 42], [30, 42], [48, 42]]; if (!lamps(g, B, 0.4)) B.forEach(([x, y], k) => { if (k % 2) g.drawImage(lit('#ffc83c'), x - 12, y - 12, 24, 24); else disc(g, x, y, 5, '#c67d12'); }); }
    else if (i) { if (i === 2) { g.scale(0.85, 0.85); g.translate(-30, -13); } else g.scale(0.3, 0.3); party(g, i === 2 ? 0.28 : 0.8, i === 2 ? { x: 200, y: 200, h: 380 } : { x: 200, y: 200, h: 400 }); } else Sprites.draw(g, 'icon-coin', 60, 60, 74, 74);
    g.restore(); look = was; return (thumbs[key] = c.toDataURL());
  }

  return { CATS, cat, bind, has, used, on, get, giftOf, gift, all, reset, flip, side, lamps, trail, party, pic, get look() { return look; }, set look(v) { look = v; } };
})();
