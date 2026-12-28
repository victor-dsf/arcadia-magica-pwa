// Cenário: gabinete em veludo real e ouro esculpido 3D, feltro com textura sutil, luzes quentes e cantos iluminados.
window.Scene = (() => {
  const W = 400, H = 720, LOW = 74, TAU = Math.PI * 2, INK = '#24073d', GOLD = '#ffd44d', GOLD_D = '#9c5206', GOLD_L = '#fff8c8';
  // O que o Coelho tem em cada nível.
  const BUILD = [['Terreno', 'Bairro', 'Centro', 'Metrópole'], ['Canoa', 'Veleiro', 'Lancha', 'Iate'], ['Banquinha', 'Lojinha', 'Joalheria', 'Tesouro real'], ['Carrinho', 'Carrão', 'Limusine', 'Jatinho'], ['Cofrinho', 'Agência', 'Banco', 'Banco Real']];
  const levelOf = (act, rounds) => Math.min(3, Math.round(act / rounds * 3));

  // ---------- Traços comuns ----------
  const disc = (g, x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = f; g.fill(); };
  const poly = (g, pts, f) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = f; g.fill(); };
  const metal = (g, r, c = ['#fff9d2', '#ffdc56', '#ea9a14', '#a85906']) => { const q = g.createLinearGradient(0, -r, 0, r); c.forEach((k, i) => q.addColorStop([0, 0.32, 0.68, 1][i], k)); return q; };
  const fall = (g, y0, y1, c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
  // Cifrão desenhado, para não depender da fonte.
  const cash = (g, x, y, s, c, flip = 1) => { g.save(); g.translate(x, y); g.scale(s * flip, s); g.lineCap = 'round'; g.lineWidth = 2.6; g.strokeStyle = c; g.beginPath(); g.moveTo(4, -3.4); g.bezierCurveTo(3.4, -7, -4.4, -7, -4.2, -3); g.bezierCurveTo(-4, 0.4, 4.2, -0.4, 4.2, 3); g.bezierCurveTo(4.2, 7, -3.6, 7, -4.2, 3.4); g.moveTo(0, -8.6); g.lineTo(0, 8.6); g.stroke(); g.restore(); };
  const note = (g, w, h) => { g.fillStyle = '#094e26'; g.fillRect(-w, -h, w * 2, h * 2); g.fillStyle = '#4ad17c'; g.fillRect(-w * 0.9, -h * 0.82, w * 1.8, h * 1.64); g.fillStyle = '#d4fad8'; g.beginPath(); g.ellipse(0, 0, w * 0.36, h * 0.66, 0, 0, TAU); g.fill(); };
  const noise = (seed) => (i) => { const v = Math.sin(i * 91.7 + seed) * 4375.5; return v - Math.floor(v); };
  const P = (g, pts, f, w = 2.5) => { g.lineJoin = 'round'; g.lineWidth = w * 2; g.strokeStyle = INK; g.beginPath(); pts.forEach((p) => g.lineTo(...p)); g.closePath(); g.stroke(); g.fillStyle = f; g.fill(); };
  const B = (g, x, y, w, h, r, f, o = 2.5) => { if (o) { g.fillStyle = INK; g.beginPath(); g.roundRect(x - o, y - o, w + o * 2, h + o * 2, r + o * (r ? 1 : 0.6)); g.fill(); } g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const O = (g, x, y, r, f, o = 2.5) => { disc(g, x, y, r + o, INK); disc(g, x, y, r, f); };
  const spark = (g, x, y, k, c = '#fff') => poly(g, [[x, y - k], [x + k * 0.22, y - k * 0.22], [x + k, y], [x + k * 0.22, y + k * 0.22], [x, y + k], [x - k * 0.22, y + k * 0.22], [x - k, y], [x - k * 0.22, y - k * 0.22]], c);
  const JEWEL = { r: ['#ff426a', '#ffb0c4', '#9c0c2e'], g: ['#2cd676', '#b8ffd0', '#0a7a3c'], b: ['#2ea8ff', '#b8e4ff', '#0a52ac'], w: ['#e0f6ff', '#ffffff', '#88bedf'], y: ['#ffc832', '#fff4b4', '#b56c08'] };
  const jewel = (g, x, y, s, k = 'r') => { const [m, l, d] = JEWEL[k], q = (a) => a.map(([i, j]) => [x + i * s, y + j * s]); P(g, q([[-8, -10], [8, -10], [14, -3], [0, 13], [-14, -3]]), m, 1.9); poly(g, q([[-8, -10], [8, -10], [5, -3], [-5, -3]]), l); poly(g, q([[5, -3], [14, -3], [0, 13]]), d); spark(g, x - 3 * s, y - 5 * s, 3.2 * s, '#fff'); };
  const bar = (g, x, y, w = 26) => { P(g, [[x, y], [x + 5, y - 13], [x + w - 5, y - 13], [x + w, y]], fall(g, y - 13, y, ['#ffdf64', '#e89614', '#b56208']), 2); poly(g, [[x + 5, y - 13], [x + w - 5, y - 13], [x + w - 7, y - 9], [x + 7, y - 9]], '#fff6c4'); };
  const coin = (g, x, y, r) => { O(g, x, y, r, metalAt(g, y, r), 1.5); g.strokeStyle = '#a86008'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r * 0.7, 0, TAU); g.stroke(); disc(g, x - r * 0.28, y - r * 0.3, r * 0.18, '#fff'); };
  const metalAt = (g, y, r) => fall(g, y - r, y + r, ['#fff8c8', '#ffd44d', '#d1800c']);
  const crown = (g, x, y, s) => { const q = (a) => a.map(([i, j]) => [x + i * s, y + j * s]); P(g, q([[-20, -10], [-10, 1], [0, -17], [10, 1], [20, -10], [16, 12], [-16, 12]]), fall(g, y - 17 * s, y + 12 * s, ['#fff6c4', '#ffd44d', '#c9750c'])); for (const [i, j, c] of [[-20, -11, 'r'], [0, -18, 'b'], [20, -11, 'r']]) O(g, x + i * s, y + j * s, 2.8 * s, JEWEL[c][0], 1.5); poly(g, q([[-16, 6], [16, 6], [16, 12], [-16, 12]]), '#b86a0a'); for (const i of [-9, 0, 9]) disc(g, x + i * s, y + 9 * s, 2.2 * s, i ? '#2fcf73' : '#ff4a6a'); };
  const sack = (g, x, y, s, flip) => { g.save(); g.translate(x, y); g.scale(s, s); P(g, [[-7, -14], [-12, -24], [-4, -21], [0, -25], [4, -21], [12, -24], [7, -14]], '#e8c482', 2); g.beginPath(); g.moveTo(-7, -14); g.bezierCurveTo(-22, -4, -23, 14, -14, 16); g.lineTo(14, 16); g.bezierCurveTo(23, 14, 22, -4, 7, -14); g.closePath(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.fillStyle = fall(g, -16, 16, ['#f5d89e', '#d9ae6a', '#a87c3c']); g.fill(); B(g, -9, -17, 18, 4, 2, GOLD, 1.5); cash(g, 0, 2, 0.95, '#0c7c3a', flip); g.restore(); };

  // Textura sutil de feltro de mesa de pinball (gerada uma vez)
  let feltPat = null;
  function felt(g) {
    if (!feltPat) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), R = noise(17);
      for (let i = 0; i < 420; i++) { q.fillStyle = i % 2 ? 'rgba(255,255,255,.028)' : 'rgba(0,0,0,.04)'; q.fillRect(R(i * 3) * 64, R(i * 5 + 1) * 64, 1.5, 1.5); }
      feltPat = g.createPattern(c, 'repeat');
    }
    return feltPat;
  }

  // ---------- Cantos: vitrines iluminadas com o cenário de cada estágio ----------
  const CORNERS = [
    (g, lv, m, flip) => {   // Cidade e trilhos: do terreno à metrópole
      g.fillStyle = fall(g, 495, 626, ['#112842', '#1d5466', '#d89b52']); g.fillRect(0, 480, 120, 160);
      // Lustre/luz quente no topo da vitrine
      const glow = g.createRadialGradient(54, 524, 4, 54, 535, 68); glow.addColorStop(0, 'rgba(255, 226, 130, .42)'); glow.addColorStop(1, 'rgba(255, 226, 130, 0)'); g.fillStyle = glow; g.fillRect(0, 480, 120, 160);
      const R = noise(3 + m * 5), bld = (x, w, h, c, top) => {
        B(g, x, 612 - h, w, h + 6, 2, c); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, 612 - h, 4, h);
        const n = Math.max(2, Math.floor(w / 9)), d = (w - 4) / n; for (let i = 0; i < n; i++) for (let k = 0; k < Math.floor((h - 5) / 10); k++) { g.fillStyle = R(x + i * 17 + k * 3) > 0.58 - lv * 0.16 ? '#ffe682' : 'rgba(18,8,48,.5)'; g.fillRect(x + 3 + i * d, 617 - h + k * 10, d - 3, 6); }
        if (top) { P(g, [[x + 3, 611 - h], [x + w / 2, 597 - h], [x + w - 3, 611 - h]], GOLD, 2); B(g, x + w / 2 - 1, 588 - h, 2, 9, 1, '#fff6c8', 1.2); }
      }, house = (x, c, r) => { B(g, x, 594, 22, 22, 1, c); P(g, [[x - 4, 595], [x + 11, 581], [x + 26, 595]], r); B(g, x + 8, 603, 7, 13, 1, '#7a4408', 1.2); };
      if (lv === 0) {
        for (const [x, y, w, h] of [[24, 532, 6, 84], [14, 532, 52, 5]]) B(g, x, y, w, h, 1, '#ffbe38', 2); g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(58, 537); g.lineTo(58, 566); g.stroke(); B(g, 51, 566, 14, 8, 1, '#e0553a', 2);
        for (let i = 0; i < 6; i++) B(g, 42 + i * 12, 604 - (i % 2), 8, 14, 1, i % 2 ? '#ffbe38' : '#fff8e8', 1.6); B(g, 82, 590, 26, 13, 3, '#1cb85c', 2); cash(g, 95, 596.5, 0.52, '#fff8c8', flip);
      }
      if (lv === 1) { bld(15, 24, 52, m ? '#487fd6' : '#dc543c'); house(46, '#ffe0a0', '#c83448'); house(78, '#b8e8ff', '#2b78c6'); }
      if (lv === 2) { bld(14, 24, 80, '#5c4bc8'); bld(41, 24, 56, m ? '#dc543c' : '#2a8ad6'); bld(68, 20, 38, '#dc983a'); house(92, '#ffe0a0', '#c83448'); }
      if (lv === 3) { bld(14, 25, 86, '#6e4be6', 1); bld(42, 23, 62, '#1f9ad8', 1); bld(68, 20, 44, '#e4546e', 0); bld(91, 22, 26, '#ffbe38', 0); B(g, 66, 556, 24, 13, 3, '#109446', 2); cash(g, 78, 562.5, 0.58, '#fff0a4', flip); }
      g.fillStyle = '#2c2046'; g.fillRect(0, 614, 120, 26); for (let x = 8; x < 120; x += 9) { g.fillStyle = '#7a5230'; g.fillRect(x, 623, 5, 7); } g.fillStyle = '#e8e0fa'; g.fillRect(0, 623, 120, 2.2);
      if (lv) {
        for (let i = 0; i < lv; i++) { const x = 84 - i * 33; B(g, x, 604, 29, 17, 3, i ? '#ffd44d' : '#ea2650', 2); for (let k = 0; k < 3; k++) B(g, x + 3.5 + k * 8, 607.5, 5.5, 6, 1, '#daf5ff', 0); disc(g, x + 7, 622, 3.4, INK); disc(g, x + 22, 622, 3.4, INK); } disc(g, 112, 615, 2.8, '#fff6c8');
      }
    },
    (g, lv, m, flip) => {   // Iate e pérolas: da canoa ao iate
      g.fillStyle = fall(g, 500, 606, ['#2a8be2', '#9be2ff', '#e0f8ff']); g.fillRect(0, 480, 120, 160); disc(g, 74, 580, 15, 'rgba(255,244,184,.55)'); disc(g, 74, 580, 9.5, '#ffe05a');
      const wave = (y, c, s) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= 120; x += 4) g.lineTo(x, y + Math.sin(x / 8 + s) * 2.4); g.lineTo(120, H); g.fill(); };
      wave(600, '#167ad0', 0);
      if (lv < 3) {
        g.fillStyle = INK; g.beginPath(); g.ellipse(26, 610, 28, 13, 0, 0, TAU); g.fill(); g.fillStyle = '#ffe098'; g.beginPath(); g.ellipse(26, 610, 25.5, 10.5, 0, 0, TAU); g.fill();
        g.lineCap = 'round'; for (const [w, c] of [[9, INK], [5, '#a8683a']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(22, 606); g.quadraticCurveTo(22, 576, 32, 556); g.stroke(); }
        for (const [a, b] of [[-20, 4], [-13, -12], [6, -13], [20, -3], [18, 11]]) P(g, [[32, 556], [32 + a * 0.6 - b * 0.25, 556 + b * 0.6 - 5], [32 + a, 556 + b], [32 + a * 0.5, 556 + b * 0.5 + 3]], '#1cb85c', 1.6); O(g, 31, 560, 3, '#7a4408', 1.4);
      }
      if (lv === 0) { P(g, [[58, 598], [108, 598], [98, 608], [68, 608]], '#c8783a'); B(g, 76, 593, 14, 3, 1, '#ffdf96', 1.4); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(94, 588); g.lineTo(104, 612); g.stroke(); }
      if (lv === 1) { B(g, 79, 560, 3, 40, 1, '#7a4408', 1.6); P(g, [[77, 562], [77, 594], [58, 594]], '#fff'); P(g, [[84, 566], [84, 594], [104, 594]], '#ff5a6e'); P(g, [[56, 598], [110, 598], [100, 610], [66, 610]], '#fff3d8'); g.fillStyle = GOLD; g.fillRect(60, 600, 46, 2.5); }
      if (lv === 2) { P(g, [[52, 592], [76, 592], [84, 582], [92, 592], [116, 594], [102, 610], [58, 610]], '#fff'); poly(g, [[78, 591], [85, 584], [91, 591]], '#8fd8ff'); poly(g, [[54, 599], [111, 600], [107, 604], [56, 604]], '#ea2650'); B(g, 46, 590, 6, 14, 2, '#5a6a8a', 1.6); }
      if (lv === 3) {
        B(g, 33, 541, 2.5, 26, 1, '#fff', 1.4); P(g, [[36, 542], [50, 547], [36, 552]], '#ea2650', 1.6);
        P(g, [[24, 564], [54, 564], [62, 576], [20, 576]], '#fff'); P(g, [[18, 578], [70, 578], [82, 592], [14, 592]], '#fff'); P(g, [[12, 592], [117, 592], [100, 613], [16, 613]], '#fff');
        for (const [x, y, n] of [[27, 568, 4], [24, 583, 6]]) for (let i = 0; i < n; i++) B(g, x + i * 8, y, 5.5, 5, 1, '#1a78dc', 0); g.fillStyle = GOLD; g.fillRect(14, 595, 98, 3); for (let i = 0; i < 8; i++) disc(g, 24 + i * 10, 604, 2.6, '#1a78dc');
      }
      wave(611, '#125db4', 2);
      for (let i = 0; i <= lv; i++) { const x = 22 + i * 27; P(g, [[x - 10, 623], [x - 8, 616], [x, 613], [x + 8, 616], [x + 10, 623], [x + 6, 629], [x - 6, 629]], ['#ff9ab4', '#ffc46a', '#c9a2ff', '#ff9ab4'][i], 1.8); O(g, x, 620, 5, '#f6f2ff', 1.4); disc(g, x - 1.6, 618.4, 1.7, '#fff'); }
    },
    (g, lv, m, flip) => {   // Joalheria e sacos: do anel sozinho à coroa
      g.fillStyle = fall(g, 490, 635, ['#4c0724', '#7a1038']); g.fillRect(0, 480, 120, 160); for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? 'rgba(255,150,180,.12)' : 'rgba(0,0,0,.22)'; g.fillRect(i * 18, 480, 9, 160); }
      const step = (x, y, w) => { B(g, x, y, w, 640 - y, 3, fall(g, y, 636, ['#c82850', '#640a2c'])); B(g, x, y, w, 4, 2, GOLD, 0); };
      step(12, 566, 38); step(52, 591, 34); step(88, 612, 32);
      const pad = (x, y) => B(g, x - 13, y - 6, 26, 6, 3, '#fff0ff', 1.8);
      if (lv < 3) pad(31, 565); if (lv < 1) pad(69, 590);
      B(g, 95, 601, 17, 10, 2, '#5a1f9a', 1.8); O(g, 103.5, 597, 5.5, GOLD, 1.8); disc(g, 103.5, 597, 3.2, '#5c0a2c'); jewel(g, 103.5, 589.5, 0.42, 'w');
      if (lv === 0) { g.globalAlpha = 0.6; spark(g, 31, 548, 6, GOLD); spark(g, 69, 574, 6, GOLD); g.globalAlpha = 1; }
      if (lv === 1) jewel(g, 69, 577, 0.85, 'g');
      if (lv === 2) { jewel(g, 60, 580, 0.66, 'g'); jewel(g, 77, 580, 0.66, 'b'); sack(g, 31, 551, 0.72, flip); }
      if (lv === 3) { B(g, 15, 557, 32, 9, 4, '#7a35d2', 2); crown(g, 31, 543, 0.86); sack(g, 69, 577, 0.72, flip); for (const [x, y, k] of [[20, 588, 'r'], [38, 590, 'b'], [29, 602, 'y'], [62, 612, 'w'], [77, 611, 'r'], [16, 616, 'g'], [42, 616, 'w'], [30, 624, 'r'], [58, 626, 'b'], [73, 626, 'g'], [97, 624, 'y'], [111, 625, 'r']]) jewel(g, x, y, 0.5, k); }
      if (lv > 0 && lv < 3) for (const [x, y, k] of [[22, 622, 'r'], [40, 624, 'b'], [62, 624, 'y'], [78, 622, 'w'], [100, 626, 'g'], [31, 612, 'w']].slice(0, lv * 3)) jewel(g, x, y, 0.5, k);
    },
    (g, lv, m, flip) => {   // Noite VIP e caixas-fortes: do carrinho ao jatinho
      g.fillStyle = fall(g, 500, 612, ['#180842', '#561b96', '#ff64b8']); g.fillRect(0, 480, 120, 160); const R = noise(9 + m);
      for (let i = 0; i < 16; i++) disc(g, 12 + R(i) * 104, 512 + R(i + 40) * 70, 0.7 + R(i + 80), '#fff');
      for (let i = 0; i < 9; i++) { const h = 14 + R(i + 9) * 24 + (8 - i) * 2.4; g.fillStyle = '#260b64'; g.fillRect(8 + i * 13, 606 - h, 12, h + 6); for (let k = 0; k < h / 8 - 1; k++) if (R(i * 7 + k) > 0.6 - lv * 0.14) { g.fillStyle = k % 2 ? '#84eeff' : '#ffe680'; g.fillRect(11 + i * 13, 610 - h + k * 8, 5, 3.5); } }
      for (const x of lv > 1 ? [30, 92] : lv ? [60] : []) { g.globalAlpha = 0.28; poly(g, [[x - 3, 612], [x + 3, 612], [x + 26, 500], [x - 22, 500]], '#fff3b8'); g.globalAlpha = 1; }
      if (lv) { O(g, 28, 562, 17, metalAt(g, 562, 17)); disc(g, 28, 562, 13, '#7f8bb0'); g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 3; i++) { const a = i * TAU / 6; g.moveTo(28 - Math.cos(a) * 9, 562 - Math.sin(a) * 9); g.lineTo(28 + Math.cos(a) * 9, 562 + Math.sin(a) * 9); } g.stroke(); disc(g, 28, 562, 3.6, '#fff3b8'); }
      g.fillStyle = '#251040'; g.fillRect(0, 610, 120, 30); P(g, [[0, 616], [120, 616], [120, 640], [0, 640]], '#cc1e46', 1.5);
      const wheel = (x, y = 616) => { O(g, x, y, 6, '#4a4468', 1.6); disc(g, x, y, 2.8, '#ffe98a'); };
      if (lv === 0) { P(g, [[52, 612], [52, 602], [62, 600], [69, 589], [88, 589], [96, 601], [104, 604], [104, 612]], '#25b8a8'); poly(g, [[66, 600], [71, 592], [78, 592], [78, 600]], '#d6f3ff'); poly(g, [[81, 600], [81, 592], [87, 592], [92, 600]], '#d6f3ff'); wheel(64); wheel(93); disc(g, 103, 606, 2, '#fff3b8'); }
      if (lv === 1) { P(g, [[36, 612], [34, 602], [50, 599], [66, 588], [84, 588], [94, 599], [114, 604], [115, 612]], '#ea2650'); poly(g, [[58, 599], [68, 591], [74, 591], [74, 599]], '#d6f3ff'); poly(g, [[77, 599], [77, 591], [83, 591], [90, 599]], '#d6f3ff'); P(g, [[33, 597], [44, 597], [42, 601], [35, 601]], '#ea2650', 1.6); wheel(52); wheel(100); disc(g, 113, 606, 2.4, '#fff3b8'); }
      if (lv === 2) { P(g, [[14, 612], [13, 602], [20, 599], [26, 588], [88, 588], [97, 599], [115, 603], [116, 612]], '#efe9ff'); for (let i = 0; i < 5; i++) poly(g, [[25 + i * 13, 599], [28 + i * 13, 591], [36 + i * 13, 591], [36 + i * 13, 599]], '#4a2a90'); g.fillStyle = GOLD; g.fillRect(14, 603, 101, 2.4); wheel(28); wheel(102); disc(g, 115, 606, 2.4, '#fff3b8'); B(g, 48, 582, 18, 5, 2, GOLD, 1.6); }
      if (lv === 3) {
        P(g, [[14, 588], [15, 564], [25, 564], [38, 586]], '#ea2650'); P(g, [[12, 590], [36, 584], [96, 585], [115, 596], [108, 603], [30, 604]], '#fff'); poly(g, [[14, 594], [113, 597], [108, 602], [30, 603]], GOLD); poly(g, [[98, 587], [108, 593], [97, 593]], '#1a78dc'); for (let i = 0; i < 5; i++) disc(g, 46 + i * 10, 590, 2.8, '#1a78dc');
        P(g, [[52, 598], [78, 598], [58, 613], [42, 613]], '#d9d3ee'); B(g, 24, 593, 18, 7, 3.5, '#8f7fc0', 1.8); wheel(94, 610); B(g, 93, 602, 2, 4, 0, INK, 0);
      }
      for (const x of [16, 60, 104]) { B(g, x - 1.5, 617, 3, 13, 1, GOLD, 1.4); O(g, x, 615, 3, '#fff3b8', 1.4); } g.strokeStyle = '#7a35d2'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 619); g.quadraticCurveTo(38, 630, 60, 619); g.quadraticCurveTo(82, 630, 104, 619); g.stroke();
    },
    (g, lv, m, flip) => {   // Banco: do cofrinho à montanha de ouro
      g.fillStyle = fall(g, 500, 630, ['#093e48', '#158284']); g.fillRect(0, 480, 120, 160); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(220,250,238,.18)'; g.fillRect(14 + i * 23, 480, 11, 160); g.fillStyle = 'rgba(4,30,42,.32)'; g.fillRect(22 + i * 23, 480, 3, 160); }
      const R = noise(5 + m * 3), base = [604, 586, 566, 540][lv], rise = [0.1, 0.24, 0.42, 0.62][lv];
      for (let k = 0; k < 9; k++) for (let i = 0; i < 9; i++) {
        const x = i * 15 + (k % 2) * 7 + R(k * 20 + i) * 7 - 4, y = base + x * rise + k * 12 + R(k * 31 + i) * 5, q = R(k * 13 + i * 7); if (x > 124 || y > 646) continue;
        if (q > 0.86) { g.save(); g.translate(x, y); g.rotate((q - 0.93) * 6); g.fillStyle = INK; g.fillRect(-15.5, -8.5, 31, 17); note(g, 14, 7); g.fillStyle = GOLD; g.fillRect(-3, -7, 6, 14); g.restore(); } else if (q < 0.08) jewel(g, x, y, 0.56, 'rgbw'[i % 4]); else coin(g, x, y, 8);
      }
      if (lv === 0) {
        const x = 36, y = 588; for (const a of [-11, 9]) B(g, x + a, y + 8, 6, 9, 2, '#e8799c', 2); g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, 22, 17, 0, 0, TAU); g.fill(); P(g, [[x + 8, y - 13], [x + 12, y - 23], [x + 18, y - 9]], '#ff9ab4', 2); g.fillStyle = '#ff9ab4'; g.beginPath(); g.ellipse(x, y, 19.5, 14.5, 0, 0, TAU); g.fill(); O(g, x + 20, y + 1, 5, '#ff7fa0', 2); disc(g, x + 11, y - 3, 2, INK); B(g, x - 8, y - 12, 12, 2.6, 1, '#7a1f44', 0); coin(g, x - 2, y - 22, 7);
      }
      if (lv === 1) { bar(g, 14, 588); bar(g, 40, 592); bar(g, 27, 575); }
      if (lv === 2) { for (const [a, b] of [[14, 578], [40, 578], [66, 584], [27, 565], [53, 566], [16, 552]]) bar(g, a, b); }
      if (lv === 3) { for (const [a, b] of [[14, 582], [40, 582], [66, 586], [92, 604], [27, 569], [53, 570], [14, 556]]) bar(g, a, b); sack(g, 30, 540, 0.5, flip); }
    }
  ];

  // ---------- Medalhão do estágio nos cantos superiores ----------
  function badge(g, t) {
    disc(g, 0, 2, 13.5, 'rgba(18, 3, 34, .5)');
    O(g, 0, 0, 13, metal(g, 13), 2);
    disc(g, 0, 0, 10, '#3a0e68');
    g.strokeStyle = 'rgba(255, 246, 196, .55)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 11.4, -2.5, -0.5); g.stroke();
    const G = GOLD;
    if (t === 0) { g.fillStyle = G; g.fillRect(-6, -2, 5, 7.5); g.fillRect(0, -6.5, 6.2, 12); g.fillStyle = '#3a0e68'; for (const [x, y] of [[-4.5, 0], [1.4, -4.4], [3.6, -4.4], [1.4, -0.8], [3.6, -0.8], [1.4, 2.5], [3.6, 2.5]]) g.fillRect(x, y, 1.4, 1.8); }
    if (t === 1) { g.strokeStyle = G; g.lineWidth = 1.9; g.lineCap = 'round'; g.beginPath(); g.arc(0, -4.6, 1.9, 0, TAU); g.moveTo(0, -2.8); g.lineTo(0, 6); g.moveTo(-3.2, -0.8); g.lineTo(3.2, -0.8); g.moveTo(-5.8, 1.6); g.quadraticCurveTo(-4.6, 6.2, 0, 6.2); g.quadraticCurveTo(4.6, 6.2, 5.8, 1.6); g.stroke(); }
    if (t === 2) { poly(g, [[-4.2, -5.2], [4.2, -5.2], [7.2, -1.4], [0, 6.8], [-7.2, -1.4]], G); poly(g, [[-4.2, -5.2], [4.2, -5.2], [2.4, -1.4], [-2.4, -1.4]], GOLD_L); }
    if (t === 3) { disc(g, 0, 0, 6.4, G); disc(g, 2.8, -1.6, 5.4, '#3a0e68'); spark(g, 3.6, -2, 3.2, '#fff'); }
    if (t === 4) cash(g, 0, 0, 0.74, G);
  }

  // ---------- Luzes quentes da moldura (lâmpadas douradas em relevo 3D) ----------
  const BULB_GLOW = ['#ffe47a', '#9ee8ff', '#ff9ab8', '#f09cff', '#ffe47a'];
  function bulb(g, t, on) {
    if (on) {
      const h = g.createRadialGradient(0, 0, 1, 0, 0, 10.5);
      h.addColorStop(0, '#fffbe0');
      h.addColorStop(0.42, BULB_GLOW[t]);
      h.addColorStop(1, 'rgba(255, 214, 78, 0)');
      g.fillStyle = h; g.beginPath(); g.arc(0, 0, 10.5, 0, TAU); g.fill();
    }
    disc(g, 0, 0, 4.9, INK);
    disc(g, 0, 0, 4.1, on ? '#b86406' : '#7a4208');
    const dome = g.createRadialGradient(-1.1, -1.3, 0.4, 0, 0, 3.5);
    if (on) {
      dome.addColorStop(0, '#ffffff');
      dome.addColorStop(0.45, '#fff0a4');
      dome.addColorStop(1, '#f2a218');
    } else {
      dome.addColorStop(0, '#ffe89c');
      dome.addColorStop(0.55, '#d68914');
      dome.addColorStop(1, '#7a3e06');
    }
    disc(g, 0, 0, 3.4, dome);
    disc(g, -1.1, -1.2, 1.1, on ? '#fff' : 'rgba(255,250,210,.7)');
  }

  // ---------- Mesa completa: veludo texturizado + gabinete roxo/ouro 3D ----------
  const FIELD = [
    ['#1d7c52', '#13573d', '#0b3c2a'],  // Cidade (feltro esmeralda)
    ['#1d68b2', '#124384', '#092858'],  // Iate (feltro safira)
    ['#aa1e3a', '#751026', '#4a0818'],  // Joias (veludo rubi)
    ['#662ba8', '#3e1574', '#220948'],  // Noite (veludo ametista)
    ['#17787c', '#0e4f58', '#072e38']   // Banco (esmeralda-petróleo)
  ];
  const ARCH_NEON = ['#ff78d8', '#7ce8ff', '#ffcf6e', '#e882ff', '#ffe078'];

  // Recorte da vitrine de canto (tecla do flipper).
  function cap(g, m, d = 0) {
    const X = (x) => (m ? W - x : x), P = [[14 - d, 588 - d], [110 + d, 660 - d], [110 + d, 703 + d], [14 - d, 703 + d]];
    g.beginPath(); g.moveTo(X(14 - d), 650);
    P.forEach(([x, y], i) => { const [a, b] = P[(i + 1) % 4]; g.arcTo(X(x), y, X(a), b, 10); });
    g.closePath();
  }

  function corner(g, t, lv, m) {
    // Sombra e base metálica dourada da vitrine
    g.save(); cap(g, m); g.clip();
    g.save(); if (m) { g.translate(W, 0); g.scale(-1, 1); } g.translate(0, LOW); CORNERS[t](g, lv, m, m ? -1 : 1); g.restore();
    // Iluminação quente de vitrine e vinheta sutil de vidro
    const topLight = g.createLinearGradient(0, 588, 0, 646);
    topLight.addColorStop(0, 'rgba(255, 232, 150, .28)');
    topLight.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    topLight.addColorStop(1, 'rgba(18, 4, 34, .28)');
    g.fillStyle = topLight; g.fillRect(0, 580, W, 140);
    // Moldura interna iluminada
    g.lineWidth = 5; g.strokeStyle = 'rgba(255, 246, 200, .48)'; cap(g, m); g.stroke();
    g.restore();
    // Moldura dourada 3D esculpida em volta do botão-vitrine
    for (const [w, k] of [[7.5, INK], [5, GOLD_D], [3.2, GOLD], [1.1, GOLD_L]]) {
      g.lineWidth = w; g.strokeStyle = k; cap(g, m); g.stroke();
    }
  }

  function board(g, t, lv, theme, rails) {
    g.beginPath(); g.roundRect(0, 0, W, H, 26); g.clip();
    const [f0, f1, f2] = FIELD[t];
    g.fillStyle = f2; g.fillRect(0, 0, W, H);
    const gr = g.createRadialGradient(200, 255, 40, 200, 310, 440);
    gr.addColorStop(0, f0); gr.addColorStop(0.62, f1); gr.addColorStop(1, f2);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);

    // Textura sutil de feltro
    g.fillStyle = felt(g); g.fillRect(0, 0, W, H);

    // Marcações elegantes gravadas no feltro (estilo mesa de pinball de luxo)
    g.save();
    // Pista interna suave
    g.strokeStyle = 'rgba(255, 255, 255, .075)'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(96, 84, 208, 324, 28); g.stroke();
    // Arco guia superior sutil
    g.strokeStyle = 'rgba(255, 245, 200, .065)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(28, 536); g.lineTo(28, 92); g.quadraticCurveTo(28, 28, 94, 28); g.lineTo(306, 28); g.quadraticCurveTo(372, 28, 372, 92); g.lineTo(372, 536); g.stroke();
    // Rosácea guilloché bem sutil ao redor do centro
    g.strokeStyle = 'rgba(255, 238, 175, .055)'; g.lineWidth = 1.2;
    for (const r of [68, 96, 126]) { g.beginPath(); g.arc(200, 238, r, 0, TAU); g.stroke(); }
    // Linha pontilhada vertical sutil no eixo central
    g.setLineDash([7, 9]); g.strokeStyle = 'rgba(255, 255, 255, .08)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(200, 96); g.lineTo(200, 430); g.stroke(); g.setLineDash([]);
    // Vinheta escura interna das bordas para profundidade 3D
    const vig = g.createLinearGradient(0, 0, 46, 0); vig.addColorStop(0, 'rgba(10, 2, 24, .34)'); vig.addColorStop(1, 'rgba(10, 2, 24, 0)');
    g.fillStyle = vig; g.fillRect(8, 0, 44, H);
    const vigR = g.createLinearGradient(W, 0, W - 46, 0); vigR.addColorStop(0, 'rgba(10, 2, 24, .34)'); vigR.addColorStop(1, 'rgba(10, 2, 24, 0)');
    g.fillStyle = vigR; g.fillRect(W - 52, 0, 44, H);
    g.restore();

    // Chassi roxo veludo real nos cantos superiores e inferiores
    const L = [[0, 562], [10, 570], [118, 650], [118, H], [0, H]], top = [[0, 0], [82, 0], [82, 12], [32, 40], [12, 82], [0, 82]];
    const frameGrad = fall(g, 0, H, ['#5c1fa0', '#3d1070', '#2b0952']);
    for (const m of [0, 1]) {
      g.save(); if (m) { g.translate(W, 0); g.scale(-1, 1); }
      poly(g, top, frameGrad);
      poly(g, L, frameGrad);
      // Rebaixo escuro atrás do botão-vitrine
      g.save(); g.translate(0, 7); g.fillStyle = '#18042c'; cap(g, 0, 1); g.fill(); g.restore();
      // Acabamento dourado da parede do funil inferior
      for (const [w, k] of [[8, INK], [5, GOLD_D], [3, GOLD], [1, GOLD_L]]) {
        g.lineWidth = w; g.strokeStyle = k; g.lineCap = 'butt';
        g.beginPath(); g.moveTo(117, 658); g.lineTo(117, H); g.stroke();
      }
      g.restore();
    }

    // Borda externa roxa do gabinete
    g.lineWidth = 13; g.strokeStyle = frameGrad; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 22); g.stroke();
    // Filete dourado externo fino
    g.lineWidth = 2.4; g.strokeStyle = GOLD; g.beginPath(); g.roundRect(1.5, 1.5, W - 3, H - 3, 25); g.stroke();

    // Arco neon interno luminoso na curva superior (estética referência 2)
    const arch = [[18, 126], [18, 84], [38, 45], [84, 19], [316, 19], [362, 45], [382, 84], [382, 126]];
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = ARCH_NEON[t]; g.globalAlpha = 0.24; g.lineWidth = 9;
    g.beginPath(); arch.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke();
    g.globalAlpha = 0.72; g.lineWidth = 2.4; g.stroke();
    g.strokeStyle = '#fff'; g.globalAlpha = 0.5; g.lineWidth = 1; g.stroke();
    g.restore();

    // Moldura principal dourada 3D esculpida do campo
    const edge = [[10, 567], [10, 80], [30, 38], [80, 10], [320, 10], [370, 38], [390, 80], [390, 567]];
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const [w, k] of [[10, INK], [7.5, GOLD_D], [5, GOLD], [1.6, GOLD_L]]) {
      g.lineWidth = w; g.strokeStyle = k; g.beginPath(); edge.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke();
    }

    // Trilhos laterais inferiores em ouro 3D com sombra
    for (const [a, b, c, d] of rails) {
      for (const [w, k, y] of [[15, 'rgba(14,2,28,.45)', 8], [14, INK, 5], [10.5, GOLD_D, 5], [7, GOLD, 4], [2.4, GOLD_L, 2.8]]) {
        g.lineWidth = w; g.strokeStyle = k; g.beginPath(); g.moveTo(a, b + y); g.lineTo(c, d + y); g.stroke();
      }
    }

    // Medalhões dourados dos cantos superiores
    for (const x of [22, W - 22]) { g.save(); g.translate(x, 22); badge(g, t); g.restore(); }
  }

  // ---------- Fundo da página: veludo luxuoso do estágio + silhueta sutil ----------
  const PAGE = [
    ['#1d6854', '#0d3f3c', '#051f24'],  // Cidade (verde-petróleo escuro estilo ref 2)
    ['#2876c4', '#103c86', '#061945'],  // Iate (azul royal)
    ['#9e2042', '#5c0c2a', '#240414'],  // Joias (veludo rubi)
    ['#752bb8', '#42127a', '#1b0538'],  // Noite (veludo ametista)
    ['#1d787a', '#0a434e', '#041d28']   // Banco (esmeralda-ouro)
  ];
  function page(t) {
    const R = noise(t * 5 + 1), D = PAGE[t][0], sky = Array.from({ length: 12 }, (_, i) => { const h = 70 + R(i) * 80, x = i * 40; return `<path d="M${x} 170V${170 - h}h${34 + (i % 3) * 3}V170z"/>${Array.from({ length: 8 }, (_, k) => (R(i * 9 + k) > 0.45 && 14 + k * 14 < h ? `<path fill="#ffe066" fill-opacity=".48" d="M${x + 6 + (k % 2) * 13} ${180 - h + k * 14}h7v6h-7z"/>` : '')).join('')}`; }).join('');
    const art = [sky, Array.from({ length: 4 }, (_, k) => `<path opacity="${0.45 + k * 0.14}" d="M0 170V${80 + k * 22}${Array.from({ length: 12 }, () => `q10 -14 20 0t20 0`).join('')}V170z"/>`).join('') + '<path fill="#fff" opacity=".6" d="M96 26v52h-34zM102 34v44h30zM56 82h84l-14 16H70z"/><path fill="#fff" opacity=".45" d="M352 46v36h-24zM357 52v30h20zM324 85h58l-10 11h-38z"/>',
      Array.from({ length: 6 }, (_, i) => `<path d="M${i * 80 + 4} 170V80a36 36 0 0 1 72 0v90z"/><path fill="#ffe066" d="M${i * 80 + 30} 74h20l9 10-19 24-19-24z"/>`).join(''), sky,
      Array.from({ length: 8 }, (_, i) => `<path d="M${i * 60 + 8} 170V60h-6V48h48v12h-6v110z"/><path fill="#ffe066" d="M${i * 60 + 18} 66h3v104h-3zM${i * 60 + 31} 66h3v104h-3z"/>`).join('') + '<path d="M0 30h480v18H0z"/>'][t];
    const s = document.documentElement.style; PAGE[t].forEach((c, i) => s.setProperty(`--p${i}`, c));
    s.setProperty('--map', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 170" width="480" height="170"><g fill="${D}" fill-opacity=".34">${art}</g></svg>`)}")`);
  }

  // Quadro redondo do mapa: moldura dourada 3D com o cenário do estágio.
  const seen = {};
  function vignette(t, lv) {
    const id = `${t}${lv}`; if (seen[id]) return seen[id];
    const c = document.createElement('canvas'); c.width = c.height = 236; const g = c.getContext('2d'); g.scale(2, 2); g.translate(-3, -516);
    g.save(); g.beginPath(); g.roundRect(7, 520, 110, 110, 30); g.clip(); CORNERS[t](g, lv, 0, 1); g.restore();
    for (const [w, k] of [[9, INK], [6, GOLD_D], [4, GOLD], [1.4, GOLD_L]]) { g.lineWidth = w; g.strokeStyle = k; g.beginPath(); g.roundRect(7, 520, 110, 110, 30); g.stroke(); }
    return (seen[id] = c.toDataURL());
  }

  // Caminho da fase: um passo por jackpot e, no fim, a carta ou a vitória.
  const way = (act, rounds, got, card = true) => `<ol class="way" aria-label="${act} de ${rounds} mesas">${Array.from({ length: rounds }, (_, i) => `<li class="${i < act ? 'done' : i === act ? 'now' : ''}"><i>${i < act ? '✓' : i + 1}</i><small>${i < act ? 'Feito' : 'Mesa'}</small></li>`).join('')}<li class="prize ${got ? 'done' : act >= rounds ? 'now' : ''}"><i><b>★</b></i><small>${card ? 'Carta' : 'Vitória'}</small></li></ol>`;

  // Três estrelas da fase: n ganhas.
  const STAR = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>';
  const STARP = 'M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z';
  const BLAZE = `<svg class="blaze" viewBox="0 0 24 24"><path class="f1" d="M.5 15C-1.5 8 2 5 1.6-1C5 1 6.300 3 7 5C7.500-1 9.500-4 12.500-8C12.700-3 16 0 17 4C18.500 2 19.500 0 19.700-3C24 2 25.500 9 23.500 15C22 22.500 17 26 12 26C7 26 2 22.500 .5 15Z"/><path class="f2" d="M3.500 15C2.500 10 5 8 5 4C7 6 8 7.500 8.500 9C9 5 10.500 2 12.500-1C13 3 15.500 5 16 8.500C17.500 7 18.500 5 18.700 3.500C21 7 21.800 11 20.500 15C19 21 16 23.500 12 23.500C8 23.500 5 21 3.500 15Z"/><path class="fs" d="${STARP}" transform="translate(3.200 4.600) scale(.74)"/></svg>`;
  const stars = (n, k = '', h = 0) => `<span class="trio ${k}" role="img" aria-label="${n} de 3 estrelas${h ? `, ${h} no Difícil` : ''}">${[1, 2, 3].map((i) => `<i class="${i <= n || i <= h ? 'on' : ''}">${i <= h ? BLAZE : STAR}</i>`).join('')}</span>`;
  return { stars, STAR, BLAZE, BUILD, levelOf, board, corner, cap, bulb, badge, page, vignette, way, disc, poly, metal, cash, note, spark, jewel };
})();
