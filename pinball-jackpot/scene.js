// Cenário: cada estágio tem céu, cantos, luzes e efeitos próprios, e cada jackpot constrói o próximo nível (0 a 3).
window.Scene = (() => {
  const W = 400, H = 640, TAU = Math.PI * 2, INK = '#2b0a4a', GOLD = '#ffcf3a';
  // O que o Coelho tem em cada nível.
  const BUILD = [['Terreno', 'Bairro', 'Centro', 'Metrópole'], ['Canoa', 'Veleiro', 'Lancha', 'Iate'], ['Banquinha', 'Lojinha', 'Joalheria', 'Tesouro real'], ['Carrinho', 'Carrão', 'Limusine', 'Jatinho'], ['Cofrinho', 'Agência', 'Banco', 'Banco Real']];
  const levelOf = (act, rounds) => Math.min(3, Math.round(act / rounds * 3));

  // ---------- Traços comuns ----------
  const disc = (g, x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = f; g.fill(); };
  const poly = (g, pts, f) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = f; g.fill(); };
  const metal = (g, r, c = ['#fff8d8', '#ffdc50', '#f0a81c', '#b8690c']) => { const q = g.createLinearGradient(0, -r, 0, r); c.forEach((k, i) => q.addColorStop([0, 0.3, 0.6, 1][i], k)); return q; };
  const fall = (g, y0, y1, c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
  // Cifrão desenhado, para não depender da fonte.
  const cash = (g, x, y, s, c, flip = 1) => { g.save(); g.translate(x, y); g.scale(s * flip, s); g.lineCap = 'round'; g.lineWidth = 2.6; g.strokeStyle = c; g.beginPath(); g.moveTo(4, -3.4); g.bezierCurveTo(3.4, -7, -4.4, -7, -4.2, -3); g.bezierCurveTo(-4, 0.4, 4.2, -0.4, 4.2, 3); g.bezierCurveTo(4.2, 7, -3.6, 7, -4.2, 3.4); g.moveTo(0, -8.6); g.lineTo(0, 8.6); g.stroke(); g.restore(); };
  const note = (g, w, h) => { g.fillStyle = '#0b5a2c'; g.fillRect(-w, -h, w * 2, h * 2); g.fillStyle = '#4fc777'; g.fillRect(-w * 0.9, -h * 0.82, w * 1.8, h * 1.64); g.fillStyle = '#c9f5cf'; g.beginPath(); g.ellipse(0, 0, w * 0.36, h * 0.66, 0, 0, TAU); g.fill(); };
  const noise = (seed) => (i) => { const v = Math.sin(i * 91.7 + seed) * 4375.5; return v - Math.floor(v); };
  // Peça com contorno: polígono ou retângulo arredondado.
  const P = (g, pts, f, w = 2.5) => { g.lineJoin = 'round'; g.lineWidth = w * 2; g.strokeStyle = INK; g.beginPath(); pts.forEach((p) => g.lineTo(...p)); g.closePath(); g.stroke(); g.fillStyle = f; g.fill(); };
  const B = (g, x, y, w, h, r, f, o = 2.5) => { if (o) { g.fillStyle = INK; g.beginPath(); g.roundRect(x - o, y - o, w + o * 2, h + o * 2, r + o * (r ? 1 : 0.6)); g.fill(); } g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const O = (g, x, y, r, f, o = 2.5) => { disc(g, x, y, r + o, INK); disc(g, x, y, r, f); };
  const spark = (g, x, y, k, c = '#fff') => poly(g, [[x, y - k], [x + k * 0.22, y - k * 0.22], [x + k, y], [x + k * 0.22, y + k * 0.22], [x, y + k], [x - k * 0.22, y + k * 0.22], [x - k, y], [x - k * 0.22, y - k * 0.22]], c);
  const JEWEL = { r: ['#ff4a6a', '#ffa3b3', '#a80f34'], g: ['#2fcf73', '#a8f5c4', '#0a7a3c'], b: ['#2ea8ff', '#b0e0ff', '#0b56b0'], w: ['#d9f4ff', '#ffffff', '#8fc3e6'], y: ['#ffc42e', '#fff0a8', '#b8700f'] };
  const jewel = (g, x, y, s, k = 'r') => { const [m, l, d] = JEWEL[k], q = (a) => a.map(([i, j]) => [x + i * s, y + j * s]); P(g, q([[-8, -10], [8, -10], [14, -3], [0, 13], [-14, -3]]), m, 2); poly(g, q([[-8, -10], [8, -10], [5, -3], [-5, -3]]), l); poly(g, q([[5, -3], [14, -3], [0, 13]]), d); };
  const bar = (g, x, y, w = 26) => { P(g, [[x, y], [x + 5, y - 13], [x + w - 5, y - 13], [x + w, y]], '#f0a81c', 2); poly(g, [[x + 5, y - 13], [x + w - 5, y - 13], [x + w - 7, y - 9], [x + 7, y - 9]], '#fff3b8'); };
  const coin = (g, x, y, r) => { O(g, x, y, r, metalAt(g, y, r), 1.6); g.strokeStyle = '#b8700f'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r * 0.7, 0, TAU); g.stroke(); };
  const metalAt = (g, y, r) => fall(g, y - r, y + r, ['#fff3b8', '#ffcf3a', '#d1840f']);
  const crown = (g, x, y, s) => { const q = (a) => a.map(([i, j]) => [x + i * s, y + j * s]); P(g, q([[-20, -10], [-10, 1], [0, -17], [10, 1], [20, -10], [16, 12], [-16, 12]]), fall(g, y - 17 * s, y + 12 * s, ['#fff3b8', '#ffcf3a', '#d1840f'])); for (const [i, j, c] of [[-20, -11, 'r'], [0, -18, 'b'], [20, -11, 'r']]) O(g, x + i * s, y + j * s, 2.8 * s, JEWEL[c][0], 1.6); poly(g, q([[-16, 6], [16, 6], [16, 12], [-16, 12]]), '#c9780e'); for (const i of [-9, 0, 9]) disc(g, x + i * s, y + 9 * s, 2.2 * s, i ? '#2fcf73' : '#ff4a6a'); };
  const sack = (g, x, y, s, flip) => { g.save(); g.translate(x, y); g.scale(s, s); P(g, [[-7, -14], [-12, -24], [-4, -21], [0, -25], [4, -21], [12, -24], [7, -14]], '#eccb8c', 2); g.beginPath(); g.moveTo(-7, -14); g.bezierCurveTo(-22, -4, -23, 14, -14, 16); g.lineTo(14, 16); g.bezierCurveTo(23, 14, 22, -4, 7, -14); g.closePath(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#eccb8c'; g.fill(); B(g, -9, -17, 18, 4, 2, GOLD, 1.5); cash(g, 0, 2, 0.95, '#0f8640', flip); g.restore(); };

  // ---------- Cantos: 108 de largura, topo inclinado, chão em 630. Desenhados à esquerda e espelhados à direita ----------
  const CORNERS = [
    (g, lv, m, flip) => {   // Cidade e trilhos: do terreno à metrópole
      g.fillStyle = fall(g, 500, 625, ['#123c56', '#2b7a78', '#ffc46a']); g.fillRect(0, 480, 120, 160);
      const R = noise(3 + m * 5), bld = (x, w, h, c, top) => {
        B(g, x, 612 - h, w, h + 6, 2, c); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, 612 - h, 4, h);
        const n = Math.max(2, Math.floor(w / 9)), d = (w - 4) / n; for (let i = 0; i < n; i++) for (let k = 0; k < Math.floor((h - 5) / 10); k++) { g.fillStyle = R(x + i * 17 + k * 3) > 0.62 - lv * 0.16 ? '#ffe27a' : 'rgba(20,10,60,.45)'; g.fillRect(x + 3 + i * d, 617 - h + k * 10, d - 3, 6); }
        if (top) { P(g, [[x + 3, 611 - h], [x + w / 2, 597 - h], [x + w - 3, 611 - h]], GOLD, 2); B(g, x + w / 2 - 1, 588 - h, 2, 9, 1, '#fff3b8', 1.2); }
      }, house = (x, c, r) => { B(g, x, 594, 22, 22, 1, c); P(g, [[x - 4, 595], [x + 11, 581], [x + 26, 595]], r); B(g, x + 8, 603, 7, 13, 1, '#7a4408', 1.2); };
      if (lv === 0) {   // guindaste, cerca e placa
        for (const [x, y, w, h] of [[24, 532, 6, 84], [14, 532, 52, 5]]) B(g, x, y, w, h, 1, '#ffb52e', 2); g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(58, 537); g.lineTo(58, 566); g.stroke(); B(g, 51, 566, 14, 8, 1, '#d8553a', 2);
        for (let i = 0; i < 6; i++) B(g, 42 + i * 12, 604 - (i % 2), 8, 14, 1, i % 2 ? '#ffb52e' : '#fff', 1.6); B(g, 84, 592, 24, 11, 2, '#2fcf73', 2); cash(g, 96, 597.5, 0.5, '#fff', flip);
      }
      if (lv === 1) { bld(15, 24, 52, m ? '#4a7fd0' : '#d8553a'); house(46, '#ffe0a0', '#c23a4a'); house(78, '#b8e8ff', '#2f7ac0'); }
      if (lv === 2) { bld(14, 24, 80, '#5a4bc0'); bld(41, 24, 56, m ? '#d8553a' : '#2f8ad0'); bld(68, 20, 38, '#d8963a'); house(92, '#ffe0a0', '#c23a4a'); }
      if (lv === 3) { bld(14, 25, 86, '#6a4be0', 1); bld(42, 23, 62, '#1f9ad8', 1); bld(68, 20, 44, '#e0566a', 0); bld(91, 22, 26, '#ffb52e', 0); B(g, 66, 556, 24, 13, 2, '#0f8640', 2); cash(g, 78, 562.5, 0.58, '#ffe98a', flip); }
      g.fillStyle = '#33284e'; g.fillRect(0, 614, 120, 26); for (let x = 8; x < 120; x += 9) { g.fillStyle = '#7a5230'; g.fillRect(x, 623, 5, 7); } g.fillStyle = '#d9d3ee'; g.fillRect(0, 623, 120, 2.2);
      if (lv) {   // trem nos trilhos, com mais vagões a cada nível
        for (let i = 0; i < lv; i++) { const x = 84 - i * 33; B(g, x, 604, 29, 17, 3, i ? '#ffcf3a' : '#e8274f', 2); for (let k = 0; k < 3; k++) B(g, x + 3.5 + k * 8, 607.5, 5.5, 6, 1, '#d6f3ff', 0); disc(g, x + 7, 622, 3.4, INK); disc(g, x + 22, 622, 3.4, INK); } disc(g, 112, 615, 2.6, '#fff3b8');
      }
    },
    (g, lv, m, flip) => {   // Iate e pérolas: da canoa ao iate
      g.fillStyle = fall(g, 500, 606, ['#4fb8ff', '#c8f2ff']); g.fillRect(0, 480, 120, 160); disc(g, 74, 580, 13, '#fff3b8'); disc(g, 74, 580, 9, '#ffd54a');
      const wave = (y, c, s) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= 120; x += 4) g.lineTo(x, y + Math.sin(x / 8 + s) * 2.4); g.lineTo(120, H); g.fill(); };
      wave(600, '#1a86dc', 0);
      if (lv < 3) {   // ilha com coqueiro
        g.fillStyle = INK; g.beginPath(); g.ellipse(26, 610, 28, 13, 0, 0, TAU); g.fill(); g.fillStyle = '#ffdf96'; g.beginPath(); g.ellipse(26, 610, 25.5, 10.5, 0, 0, TAU); g.fill();
        g.lineCap = 'round'; for (const [w, c] of [[9, INK], [5, '#a8683a']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(22, 606); g.quadraticCurveTo(22, 576, 32, 556); g.stroke(); }
        for (const [a, b] of [[-20, 4], [-13, -12], [6, -13], [20, -3], [18, 11]]) P(g, [[32, 556], [32 + a * 0.6 - b * 0.25, 556 + b * 0.6 - 5], [32 + a, 556 + b], [32 + a * 0.5, 556 + b * 0.5 + 3]], '#1fae58', 1.6); O(g, 31, 560, 3, '#7a4408', 1.4);
      }
      if (lv === 0) { P(g, [[58, 598], [108, 598], [98, 608], [68, 608]], '#c8783a'); B(g, 76, 593, 14, 3, 1, '#ffdf96', 1.4); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(94, 588); g.lineTo(104, 612); g.stroke(); }
      if (lv === 1) { B(g, 79, 560, 3, 40, 1, '#7a4408', 1.6); P(g, [[77, 562], [77, 594], [58, 594]], '#fff'); P(g, [[84, 566], [84, 594], [104, 594]], '#ff5a6e'); P(g, [[56, 598], [110, 598], [100, 610], [66, 610]], '#fff3d8'); g.fillStyle = GOLD; g.fillRect(60, 600, 46, 2.5); }
      if (lv === 2) { P(g, [[52, 592], [76, 592], [84, 582], [92, 592], [116, 594], [102, 610], [58, 610]], '#fff'); poly(g, [[78, 591], [85, 584], [91, 591]], '#8fd8ff'); poly(g, [[54, 599], [111, 600], [107, 604], [56, 604]], '#e8274f'); B(g, 46, 590, 6, 14, 2, '#5a6a8a', 1.6); }
      if (lv === 3) {   // três andares, bandeira e filete de ouro
        B(g, 33, 541, 2.5, 26, 1, '#fff', 1.4); P(g, [[36, 542], [50, 547], [36, 552]], '#e8274f', 1.6);
        P(g, [[24, 564], [54, 564], [62, 576], [20, 576]], '#fff'); P(g, [[18, 578], [70, 578], [82, 592], [14, 592]], '#fff'); P(g, [[12, 592], [117, 592], [100, 613], [16, 613]], '#fff');
        for (const [x, y, n] of [[27, 568, 4], [24, 583, 6]]) for (let i = 0; i < n; i++) B(g, x + i * 8, y, 5.5, 5, 1, '#1a78dc', 0); g.fillStyle = GOLD; g.fillRect(14, 595, 98, 3); for (let i = 0; i < 8; i++) disc(g, 24 + i * 10, 604, 2.6, '#1a78dc');
      }
      wave(611, '#1668c4', 2);
      for (let i = 0; i <= lv; i++) { const x = 22 + i * 27; P(g, [[x - 10, 623], [x - 8, 616], [x, 613], [x + 8, 616], [x + 10, 623], [x + 6, 629], [x - 6, 629]], ['#ff9ab4', '#ffc46a', '#c9a2ff', '#ff9ab4'][i], 1.8); O(g, x, 620, 5, '#f4f0ff', 1.4); disc(g, x - 1.6, 618.4, 1.7, '#fff'); }   // concha com pérola
    },
    (g, lv, m, flip) => {   // Joalheria e sacos: do anel sozinho à coroa
      g.fillStyle = '#5c0a2c'; g.fillRect(0, 480, 120, 160); for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? 'rgba(255,120,150,.14)' : 'rgba(0,0,0,.2)'; g.fillRect(i * 18, 480, 9, 160); }
      const step = (x, y, w) => { B(g, x, y, w, 640 - y, 3, fall(g, y, 636, ['#c22a50', '#6a0c30'])); B(g, x, y, w, 4, 2, GOLD, 0); };
      step(12, 566, 38); step(52, 591, 34); step(88, 612, 32);
      const pad = (x, y) => B(g, x - 13, y - 6, 26, 6, 3, '#f8ebff', 1.8);
      if (lv < 3) pad(31, 565); if (lv < 1) pad(69, 590);
      B(g, 95, 601, 17, 10, 2, '#5a1f9a', 1.8); O(g, 103.5, 597, 5.5, GOLD, 1.8); disc(g, 103.5, 597, 3.2, '#5c0a2c'); jewel(g, 103.5, 589.5, 0.42, 'w');   // anel
      if (lv === 0) { g.globalAlpha = 0.5; spark(g, 31, 548, 6, GOLD); spark(g, 69, 574, 6, GOLD); g.globalAlpha = 1; }
      if (lv === 1) jewel(g, 69, 577, 0.85, 'g');
      if (lv === 2) { jewel(g, 60, 580, 0.66, 'g'); jewel(g, 77, 580, 0.66, 'b'); sack(g, 31, 551, 0.72, flip); }
      if (lv === 3) { B(g, 15, 557, 32, 9, 4, '#7a35d2', 2); crown(g, 31, 543, 0.86); sack(g, 69, 577, 0.72, flip); for (const [x, y, k] of [[20, 588, 'r'], [38, 590, 'b'], [29, 602, 'y'], [62, 612, 'w'], [77, 611, 'r'], [16, 616, 'g'], [42, 616, 'w'], [30, 624, 'r'], [58, 626, 'b'], [73, 626, 'g'], [97, 624, 'y'], [111, 625, 'r']]) jewel(g, x, y, 0.5, k); }
      if (lv > 0 && lv < 3) for (const [x, y, k] of [[22, 622, 'r'], [40, 624, 'b'], [62, 624, 'y'], [78, 622, 'w'], [100, 626, 'g'], [31, 612, 'w']].slice(0, lv * 3)) jewel(g, x, y, 0.5, k);
    },
    (g, lv, m, flip) => {   // Noite VIP e caixas-fortes: do carrinho ao jatinho
      g.fillStyle = fall(g, 500, 612, ['#1a0a4a', '#5a1f9a', '#ff6ab8']); g.fillRect(0, 480, 120, 160); const R = noise(9 + m);
      for (let i = 0; i < 16; i++) disc(g, 12 + R(i) * 104, 512 + R(i + 40) * 70, 0.7 + R(i + 80), '#fff');
      for (let i = 0; i < 9; i++) { const h = 14 + R(i + 9) * 24 + (8 - i) * 2.4; g.fillStyle = '#2a0d6c'; g.fillRect(8 + i * 13, 606 - h, 12, h + 6); for (let k = 0; k < h / 8 - 1; k++) if (R(i * 7 + k) > 0.6 - lv * 0.14) { g.fillStyle = k % 2 ? '#7fe9ff' : '#ffe27a'; g.fillRect(11 + i * 13, 610 - h + k * 8, 5, 3.5); } }
      for (const x of lv > 1 ? [30, 92] : lv ? [60] : []) { g.globalAlpha = 0.28; poly(g, [[x - 3, 612], [x + 3, 612], [x + 26, 500], [x - 22, 500]], '#fff3b8'); g.globalAlpha = 1; }   // holofotes
      if (lv) { O(g, 28, 562, 17, metalAt(g, 562, 17)); disc(g, 28, 562, 13, '#7f8bb0'); g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 3; i++) { const a = i * TAU / 6; g.moveTo(28 - Math.cos(a) * 9, 562 - Math.sin(a) * 9); g.lineTo(28 + Math.cos(a) * 9, 562 + Math.sin(a) * 9); } g.stroke(); disc(g, 28, 562, 3.6, '#fff3b8'); }
      g.fillStyle = '#251040'; g.fillRect(0, 610, 120, 30); P(g, [[0, 616], [120, 616], [120, 640], [0, 640]], '#c81f44', 1.5);
      const wheel = (x, y = 616) => { O(g, x, y, 6, '#4a4468', 1.6); disc(g, x, y, 2.8, '#ffe98a'); };
      if (lv === 0) { P(g, [[52, 612], [52, 602], [62, 600], [69, 589], [88, 589], [96, 601], [104, 604], [104, 612]], '#25b8a8'); poly(g, [[66, 600], [71, 592], [78, 592], [78, 600]], '#d6f3ff'); poly(g, [[81, 600], [81, 592], [87, 592], [92, 600]], '#d6f3ff'); wheel(64); wheel(93); disc(g, 103, 606, 2, '#fff3b8'); }
      if (lv === 1) { P(g, [[36, 612], [34, 602], [50, 599], [66, 588], [84, 588], [94, 599], [114, 604], [115, 612]], '#e8274f'); poly(g, [[58, 599], [68, 591], [74, 591], [74, 599]], '#d6f3ff'); poly(g, [[77, 599], [77, 591], [83, 591], [90, 599]], '#d6f3ff'); P(g, [[33, 597], [44, 597], [42, 601], [35, 601]], '#e8274f', 1.6); wheel(52); wheel(100); disc(g, 113, 606, 2.4, '#fff3b8'); }
      if (lv === 2) { P(g, [[14, 612], [13, 602], [20, 599], [26, 588], [88, 588], [97, 599], [115, 603], [116, 612]], '#efe9ff'); for (let i = 0; i < 5; i++) poly(g, [[25 + i * 13, 599], [28 + i * 13, 591], [36 + i * 13, 591], [36 + i * 13, 599]], '#4a2a90'); g.fillStyle = GOLD; g.fillRect(14, 603, 101, 2.4); wheel(28); wheel(102); disc(g, 115, 606, 2.4, '#fff3b8'); B(g, 48, 582, 18, 5, 2, GOLD, 1.6); }
      if (lv === 3) {
        P(g, [[14, 588], [15, 564], [25, 564], [38, 586]], '#e8274f'); P(g, [[12, 590], [36, 584], [96, 585], [115, 596], [108, 603], [30, 604]], '#fff'); poly(g, [[14, 594], [113, 597], [108, 602], [30, 603]], GOLD); poly(g, [[98, 587], [108, 593], [97, 593]], '#1a78dc'); for (let i = 0; i < 5; i++) disc(g, 46 + i * 10, 590, 2.8, '#1a78dc');
        P(g, [[52, 598], [78, 598], [58, 613], [42, 613]], '#d9d3ee'); B(g, 24, 593, 18, 7, 3.5, '#8f7fc0', 1.8); wheel(94, 610); B(g, 93, 602, 2, 4, 0, INK, 0);
      }
      for (const x of [16, 60, 104]) { B(g, x - 1.5, 617, 3, 13, 1, GOLD, 1.4); O(g, x, 615, 3, '#fff3b8', 1.4); } g.strokeStyle = '#7a35d2'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 619); g.quadraticCurveTo(38, 630, 60, 619); g.quadraticCurveTo(82, 630, 104, 619); g.stroke();
    },
    (g, lv, m, flip) => {   // Banco: do cofrinho à montanha de ouro
      g.fillStyle = fall(g, 500, 630, ['#0a4a54', '#1a9a98']); g.fillRect(0, 480, 120, 160); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(210,247,236,.2)'; g.fillRect(14 + i * 23, 480, 11, 160); g.fillStyle = 'rgba(4,36,48,.3)'; g.fillRect(22 + i * 23, 480, 3, 160); }
      const R = noise(5 + m * 3), base = [604, 586, 566, 540][lv], rise = [0.1, 0.24, 0.42, 0.62][lv];
      for (let k = 0; k < 9; k++) for (let i = 0; i < 9; i++) {   // montanha que cresce
        const x = i * 15 + (k % 2) * 7 + R(k * 20 + i) * 7 - 4, y = base + x * rise + k * 12 + R(k * 31 + i) * 5, q = R(k * 13 + i * 7); if (x > 124 || y > 646) continue;
        if (q > 0.86) { g.save(); g.translate(x, y); g.rotate((q - 0.93) * 6); g.fillStyle = INK; g.fillRect(-15.5, -8.5, 31, 17); note(g, 14, 7); g.fillStyle = GOLD; g.fillRect(-3, -7, 6, 14); g.restore(); } else if (q < 0.08) jewel(g, x, y, 0.56, 'rgbw'[i % 4]); else coin(g, x, y, 8);
      }
      if (lv === 0) {   // porquinho
        const x = 36, y = 588; for (const a of [-11, 9]) B(g, x + a, y + 8, 6, 9, 2, '#e8799c', 2); g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, 22, 17, 0, 0, TAU); g.fill(); P(g, [[x + 8, y - 13], [x + 12, y - 23], [x + 18, y - 9]], '#ff9ab4', 2); g.fillStyle = '#ff9ab4'; g.beginPath(); g.ellipse(x, y, 19.5, 14.5, 0, 0, TAU); g.fill(); O(g, x + 20, y + 1, 5, '#ff7fa0', 2); disc(g, x + 11, y - 3, 2, INK); B(g, x - 8, y - 12, 12, 2.6, 1, '#7a1f44', 0); coin(g, x - 2, y - 22, 7);
      }
      if (lv === 1) { bar(g, 14, 588); bar(g, 40, 592); bar(g, 27, 575); }
      if (lv === 2) { for (const [a, b] of [[14, 578], [40, 578], [66, 584], [27, 565], [53, 566], [16, 552]]) bar(g, a, b); }
      if (lv === 3) { for (const [a, b] of [[14, 582], [40, 582], [66, 586], [92, 604], [27, 569], [53, 570], [14, 556]]) bar(g, a, b); sack(g, 30, 540, 0.5, flip); }
    }
  ];

  // ---------- Fundo da mesa, em silhueta: também cresce a cada nível ----------
  function scenery(g, t, lv, dark) {
    const R = noise(t * 7), win = 'rgba(255,220,80,.85)', box = (x, y, w, h, c = dark) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    g.save(); g.globalAlpha = 0.46;
    if (t === 0 || t === 3) for (let i = 0; i < 13; i++) {   // prédios: mais altos e mais acesos
      const w = 28 + R(i) * 14, x = i * 31 - 6, side = Math.abs(x + w / 2 - W / 2) / 200, h = (95 + side * (t ? 150 : 110) + R(i + 30) * 50) * (0.5 + lv * 0.18), y = H - h;
      box(x, y, w, h); if (lv > 1 && i % 3 === 1) poly(g, [[x + 4, y], [x + w / 2, y - 26], [x + w - 4, y]], dark); if (lv > 0 && i % 3 === 0) { box(x + 5, y - 9, w - 10, 9); box(x + w / 2 - 1, y - 28, 2, 20); }
      for (let a = 0; a < 3; a++) for (let b = 0; b < h / 13 - 1; b++) if (R(i * 50 + a * 9 + b) > 0.88 - lv * 0.2) box(x + 5 + a * (w - 8) / 3, y + 7 + b * 13, 5, 7, win);
    }
    if (t === 3) { disc(g, 338, 150, 19, '#fff3b8'); disc(g, 330, 145, 17, '#7a35d2'); for (let i = 0; i < 12 + lv * 12; i++) disc(g, 30 + R(i) * 340, 70 + R(i + 90) * 330, 0.8 + R(i + 60) * 1.3, '#fff'); }
    if (t === 1) {   // uma vela a mais no horizonte por nível, e o iate no fim
      for (const [x, y, s] of [[70, 512, 1], [330, 500, 0.8], [262, 516, 0.6]].slice(0, Math.min(3, lv + 1))) { poly(g, [[x - 3 * s, y - 62 * s], [x - 3 * s, y - 8 * s], [x - 34 * s, y - 8 * s]], '#fff'); poly(g, [[x + 3 * s, y - 54 * s], [x + 3 * s, y - 8 * s], [x + 28 * s, y - 8 * s]], '#ffcf3a'); poly(g, [[x - 38 * s, y - 4 * s], [x + 36 * s, y - 4 * s], [x + 24 * s, y + 12 * s], [x - 26 * s, y + 12 * s]], '#fff'); }
      if (lv === 3) { g.save(); g.translate(176, 500); poly(g, [[-74, 0], [84, 0], [62, 30], [-58, 30]], '#fff'); poly(g, [[-50, -20], [34, -20], [56, 0], [-56, 0]], '#e6f2ff'); poly(g, [[-34, -38], [10, -38], [28, -20], [-40, -20]], '#fff'); for (let i = 0; i < 6; i++) disc(g, -40 + i * 16, 13, 3.4, dark); box(-44, -14, 70, 7); g.restore(); }
      for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? '#0d3f9a' : '#1557b8'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 10) g.lineTo(x, 520 + k * 18 + Math.sin(x / 26 + k * 1.7) * 6); g.lineTo(W, H); g.fill(); }
    }
    if (t === 2) for (let i = 0; i < 4; i++) {   // arcos da joalheria: uma fileira de pedras por nível
      const x = 14 + i * 95, y = 420 + Math.abs(i - 1.5) * -14; g.fillStyle = dark; g.beginPath(); g.roundRect(x, y, 86, H - y, [43, 43, 0, 0]); g.fill(); g.strokeStyle = lv ? '#ffcf3a' : '#a85a50'; g.lineWidth = 2 + lv; g.stroke();
      for (let k = 0; k < lv; k++) poly(g, [[-11, -9], [11, -9], [18, 0], [0, 19], [-18, 0]].map(([a, b]) => [x + 43 + a, y + 46 + k * 58 + b]), ['#fff', '#ffcf3a', '#ff9aa8'][(i + k) % 3]);
    }
    if (t === 4) {   // banco: colunas, teto e ouro
      for (let i = 0; i < 6; i++) { const x = 26 + i * 63, y = lv ? 456 : 520 + (i % 3) * 14; box(x, y, 34, 9); box(x + 5, y + 9, 24, H - y); if (lv > 1) { box(x + 10, y + 9, 3, H, '#ffcf3a'); box(x + 20, y + 9, 3, H, '#ffcf3a'); } }
      if (lv) box(14, 440, 372, 16); if (lv > 1) { poly(g, [[14, 440], [200, 352], [386, 440]], dark); poly(g, [[60, 430], [200, 364], [340, 430]], lv > 2 ? '#ffcf3a' : '#1a7a80'); disc(g, 200, 408, 19, dark); cash(g, 200, 408, 1.5, '#ffe98a'); }
    }
    g.restore();
  }

  // ---------- Placa do estágio nos cantos de cima ----------
  function badge(g, t) {
    O(g, 0, 0, 12.5, metal(g, 12), 2); disc(g, 0, 0, 9.5, INK); const G = GOLD;
    if (t === 0) { g.fillStyle = G; g.fillRect(-6, -2, 5, 7); g.fillRect(0, -6, 6, 11); g.fillStyle = INK; for (const [x, y] of [[-4.5, 0], [1.4, -4], [3.6, -4], [1.4, -0.6], [3.6, -0.6]]) g.fillRect(x, y, 1.3, 1.8); }
    if (t === 1) { g.strokeStyle = G; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.arc(0, -4.6, 1.8, 0, TAU); g.moveTo(0, -2.8); g.lineTo(0, 6); g.moveTo(-3, -0.8); g.lineTo(3, -0.8); g.moveTo(-5.6, 1.6); g.quadraticCurveTo(-4.6, 6, 0, 6); g.quadraticCurveTo(4.6, 6, 5.6, 1.6); g.stroke(); }
    if (t === 2) { poly(g, [[-4, -5], [4, -5], [7, -1.4], [0, 6.5], [-7, -1.4]], G); poly(g, [[-4, -5], [4, -5], [2.4, -1.4], [-2.4, -1.4]], '#fff8d8'); }
    if (t === 3) { disc(g, 0, 0, 6.4, G); disc(g, 2.8, -1.6, 5.4, INK); spark(g, 3.6, -2, 3, '#fff'); }
    if (t === 4) cash(g, 0, 0, 0.72, G);
  }
  // ---------- Luzes da moldura: janela, pérola, pedra, estrela, moeda ----------
  function bulb(g, t, on) {
    if (on) { g.globalAlpha = 0.42; disc(g, 0, 0, 8.5, ['#ffe98a', '#bff3ff', '#ffb3c2', '#ff9be8', '#ffe98a'][t]); g.globalAlpha = 1; }
    if (t === 0) { B(g, -3.4, -3.4, 6.8, 6.8, 1, on ? '#fff3b8' : '#c9780e', 1.4); g.fillStyle = 'rgba(43,10,74,.55)'; g.fillRect(-0.5, -3.4, 1, 6.8); g.fillRect(-3.4, -0.5, 6.8, 1); }
    if (t === 1) { O(g, 0, 0, 3.8, on ? '#fff' : '#d9cdf2', 1.4); disc(g, -1.2, -1.3, 1.4, '#fff'); }
    if (t === 2) { P(g, [[-3, -3.6], [3, -3.6], [5, -1], [0, 4.8], [-5, -1]], on ? '#fff' : '#ff4a6a', 1.3); poly(g, [[-3, -3.6], [3, -3.6], [1.8, -1], [-1.8, -1]], '#ffd0d8'); }
    if (t === 3) { spark(g, 0, 0, 7.5, INK); spark(g, 0, 0, 5.8, on ? '#fff' : '#ff8fe0'); }
    if (t === 4) { O(g, 0, 0, 3.8, on ? '#fff3b8' : '#f0a81c', 1.4); g.fillStyle = '#8a4a08'; g.fillRect(-0.7, -2.2, 1.4, 4.4); }
  }
  // ---------- Efeito vivo no fundo, atrás das peças ----------
  function ambient(g, t, lv, T) {
    const n = 6 + lv * 3, R = noise(t * 11 + 2);
    if (t === 3) for (const [x, s] of [[70, 1], [330, -1]].slice(0, lv ? 2 : 1)) { const a = -Math.PI / 2 + s * (0.25 + Math.sin(T * 0.5 + x) * 0.3); g.globalAlpha = 0.09; g.fillStyle = '#fff3b8'; g.beginPath(); g.moveTo(x, 590); g.arc(x, 590, 560, a - 0.09, a + 0.09); g.fill(); }
    for (let i = 0; i < n; i++) {
      const sp = 0.05 + R(i) * 0.06, k = (T * sp + R(i + 20)) % 1, x = 30 + R(i + 40) * 340 + Math.sin(T * 0.8 + i) * 10, fade = Math.sin(k * Math.PI);
      if (t === 0) { g.globalAlpha = fade * 0.4; disc(g, x, 600 - k * 420, 2 + R(i + 60) * 3, '#ffe98a'); }   // luzes da cidade subindo
      if (t === 1) { g.globalAlpha = fade * 0.5; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, 610 - k * 430, 3 + R(i + 60) * 5, 0, TAU); g.stroke(); }   // bolhas
      if (t === 2 || t === 3) { g.globalAlpha = 0.55; const z = Math.max(0, Math.sin(T * 1.6 + i * 2.3)) ** 6; if (z > 0.05) spark(g, 30 + R(i + 40) * 340, 130 + R(i + 70) * 400, z * (t === 2 ? 9 : 6), t === 2 ? '#fff' : '#ffd0f5'); }
      if (t === 4) { g.save(); g.globalAlpha = fade * 0.4; g.translate(x, 70 + k * 500); g.rotate(Math.sin(T + i) * 0.7); g.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(T * 1.3 + i))); note(g, 11, 5.5); g.restore(); }   // notas caindo
    }
    g.globalAlpha = 1;
  }

  // ---------- Mesa completa de um estágio e nível ----------
  function board(g, t, lv, sky, dark, rails, at = [200, 238]) {
    const VAULT = { x: at[0], y: at[1] };
    g.beginPath(); g.roundRect(0, 0, W, H, 26); g.clip();
    const { x: vx, y: vy } = VAULT, gr = g.createRadialGradient(vx, vy, 20, vx, vy, 470); sky.forEach((k, i) => gr.addColorStop([0, 0.45, 1][i], k)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = `rgba(255,255,255,${0.05 + lv * 0.025})`; for (let i = 0; i < 18; i++) { const a = i * TAU / 18; g.beginPath(); g.moveTo(vx, vy); g.arc(vx, vy, 700, a, a + TAU / 36); g.fill(); }
    g.lineWidth = 0.8; g.strokeStyle = 'rgba(255,246,200,.3)';   // rosetas de papel-moeda
    for (const [r0, A, n] of [[92, 13, 12], [150, 20, 18]]) for (let k = 0; k < 6; k++) { g.beginPath(); for (let i = 0; i <= 240; i++) { const a = i * TAU / 240, r = r0 + A * Math.cos(a * n + k * TAU / 6); g.lineTo(vx + Math.cos(a) * r, vy + Math.sin(a) * r); } g.stroke(); }
    scenery(g, t, lv, dark);
    if (lv) { g.fillStyle = `rgba(255,243,184,${0.12 + lv * 0.08})`; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.beginPath(); g.moveTo(vx, vy); g.arc(vx, vy, 58 + lv * 8, a, a + 0.26); g.fill(); } }   // brilho do medalhão, maior a cada nível
    const L = [[0, 482], [10, 490], [118, 570], [118, H], [0, H]], top = [[0, 0], [80, 0], [80, 10], [30, 38], [10, 80], [0, 80]], frame = '#35105c';
    for (const m of [0, 1]) {
      g.save(); if (m) { g.translate(W, 0); g.scale(-1, 1); } poly(g, top, frame);
      g.save(); g.beginPath(); L.forEach((p) => g.lineTo(...p)); g.clip(); CORNERS[t](g, lv, m, m ? -1 : 1); g.restore();
      for (const [w, k] of [[7, INK], [3.5, GOLD]]) { g.lineWidth = w; g.strokeStyle = k; g.lineCap = 'butt'; g.beginPath(); g.moveTo(117, 580); g.lineTo(117, H); g.stroke(); }
      g.restore();
    }
    g.lineWidth = 10; g.strokeStyle = frame; g.beginPath(); g.roundRect(5, 5, W - 10, H - 10, 22); g.stroke();
    const edge = [[10, 487], [10, 80], [30, 38], [80, 10], [320, 10], [370, 38], [390, 80], [390, 487]]; g.lineJoin = 'round'; g.lineCap = 'round';
    for (const [w, k] of [[9, INK], [6.5, '#b8700f'], [4.5, GOLD], [1.4, '#fff8d8']]) { g.lineWidth = w; g.strokeStyle = k; g.beginPath(); edge.forEach((p) => g.lineTo(...p)); g.stroke(); }
    for (const [a, b, c, d] of rails) for (const [w, k, y] of [[14, INK, 5], [10, '#b8700f', 5], [7, GOLD, 4], [2.5, '#fff8d8', 3]]) { g.lineWidth = w; g.strokeStyle = k; g.beginPath(); g.moveTo(a, b + y); g.lineTo(c, d + y); g.stroke(); }
    for (const x of [21, W - 21]) { g.save(); g.translate(x, 21); badge(g, t); g.restore(); }
  }

  // ---------- Fundo da página: cor do estágio e silhueta atrás dos botões ----------
  const PAGE = [['#2f9a6a', '#0f5a48', '#062a2c'], ['#3aa0e8', '#1554b0', '#0a1f5c'], ['#c03050', '#7a1238', '#2c0618'], ['#8a35c8', '#551a94', '#260845'], ['#2a9a98', '#0c5c66', '#042430']];
  function page(t) {
    const R = noise(t * 5 + 1), D = PAGE[t][0], sky = Array.from({ length: 12 }, (_, i) => { const h = 70 + R(i) * 80, x = i * 40; return `<path d="M${x} 170V${170 - h}h${34 + (i % 3) * 3}V170z"/>${Array.from({ length: 8 }, (_, k) => (R(i * 9 + k) > 0.45 && 14 + k * 14 < h ? `<path fill="#ffd54a" fill-opacity=".55" d="M${x + 6 + (k % 2) * 13} ${180 - h + k * 14}h7v6h-7z"/>` : '')).join('')}`; }).join('');
    const art = [sky, Array.from({ length: 4 }, (_, k) => `<path opacity="${0.5 + k * 0.16}" d="M0 170V${80 + k * 22}${Array.from({ length: 12 }, (_, i) => `q10 -14 20 0t20 0`).join('')}V170z"/>`).join('') + '<path fill="#fff" opacity=".7" d="M96 26v52h-34zM102 34v44h30zM56 82h84l-14 16H70z"/><path fill="#fff" opacity=".5" d="M352 46v36h-24zM357 52v30h20zM324 85h58l-10 11h-38z"/>',
      Array.from({ length: 6 }, (_, i) => `<path d="M${i * 80 + 4} 170V80a36 36 0 0 1 72 0v90z"/><path fill="#ffd54a" d="M${i * 80 + 30} 74h20l9 10-19 24-19-24z"/>`).join(''), sky,
      Array.from({ length: 8 }, (_, i) => `<path d="M${i * 60 + 8} 170V60h-6V48h48v12h-6v110z"/><path fill="#ffd54a" d="M${i * 60 + 18} 66h3v104h-3zM${i * 60 + 31} 66h3v104h-3z"/>`).join('') + '<path d="M0 30h480v18H0z"/>'][t];
    const s = document.documentElement.style; PAGE[t].forEach((c, i) => s.setProperty(`--p${i}`, c));
    s.setProperty('--map', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 170" width="480" height="170"><g fill="${D}" fill-opacity=".42">${art}</g></svg>`)}")`);
  }
  // Quadro redondo do mapa: o mesmo cenário dos cantos, no nível pedido.
  const seen = {};
  function vignette(t, lv) {
    const id = `${t}${lv}`; if (seen[id]) return seen[id];
    const c = document.createElement('canvas'); c.width = c.height = 236; const g = c.getContext('2d'); g.scale(2, 2); g.translate(-3, -516);
    g.save(); g.beginPath(); g.roundRect(7, 520, 110, 110, 30); g.clip(); CORNERS[t](g, lv, 0, 1); g.restore();
    for (const [w, k] of [[8, INK], [4.5, GOLD]]) { g.lineWidth = w; g.strokeStyle = k; g.beginPath(); g.roundRect(7, 520, 110, 110, 30); g.stroke(); }
    return (seen[id] = c.toDataURL());
  }
  // Caminho da fase: um passo por jackpot e, no fim, a carta ou a vitória.
  const way = (act, rounds, got, card = true) => `<ol class="way" aria-label="${act} de ${rounds} jackpots">${Array.from({ length: rounds }, (_, i) => `<li class="${i < act ? 'done' : i === act ? 'now' : ''}"><i>${i < act ? '✓' : i + 1}</i><small>${i < act ? 'Feito' : 'Jackpot'}</small></li>`).join('')}<li class="prize ${got ? 'done' : act >= rounds ? 'now' : ''}"><i><b>★</b></i><small>${card ? 'Carta' : 'Vitória'}</small></li></ol>`;

  return { BUILD, levelOf, board, bulb, ambient, page, vignette, way, disc, poly, metal, cash, note, spark, jewel };
})();
