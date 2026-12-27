// Diamantes: quatro cores, cada uma com uma lapidação, para não depender só da cor.
window.Gems = (() => {
  const COLORS = [['#12b4ee', '#b4f1ff', '#0668ae'], ['#ffc21f', '#fff3b4', '#c26a00'], ['#2fd675', '#caffdc', '#0b8440'], ['#ff4d92', '#ffcadd', '#b0104f']], NAMES = [['azul', 'azuis'], ['amarelo', 'amarelos'], ['verde', 'verdes'], ['rosa', 'rosas']];
  const ring = (n, r, a = 0) => Array.from({ length: n }, (_, i) => [Math.cos(a + i * Math.PI * 2 / n) * r, Math.sin(a + i * Math.PI * 2 / n) * r]);
  const CUT = [[[-8, -11], [8, -11], [14, -3], [0, 13], [-14, -3]], [[-6, -13], [6, -13], [12, -7], [12, 7], [6, 13], [-6, 13], [-12, 7], [-12, -7]], [[0, -14], [12, -6], [12, 6], [0, 14], [-12, 6], [-12, -6]], ring(10, 13, 0.31)];
  // Faces [pontos, cor]: contorno, lados mais claros em cima e mesa brilhante no centro.
  const faces = CUT.map((O, c) => {
    const [m, l, d] = COLORS[c], I = O.map(([x, y]) => [x * 0.52, y * 0.52 - (c ? 0 : 1.5)]);
    return [...O.map((p, i) => { const j = (i + 1) % O.length, y = (p[1] + O[j][1]) / 2, x = (p[0] + O[j][0]) / 2; return [[p, O[j], I[j], I[i]], y < -5 ? l : y > 4 || x > 8 ? d : m]; }), [I, c ? l : m], [[I[0], I[1], [I[1][0] * 0.2, 0], [I[0][0], 1]], '#fff']];
  });
  const line = (g, pts) => { g.beginPath(); pts.forEach((p) => g.lineTo(...p)); g.closePath(); };
  function draw(g, c, s = 1) {
    g.save(); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#2b0a4a'; line(g, CUT[c]); g.stroke(); g.lineWidth = 1.6; g.strokeStyle = '#fff';
    for (const [p, f] of faces[c]) { line(g, p); g.fillStyle = f; g.fill(); } line(g, CUT[c]); g.stroke(); g.restore();
  }
  const svg = (c) => `<svg class="gem" viewBox="-17 -17 34 34" aria-hidden="true"><path d="M${CUT[c].join('L')}Z" fill="#2b0a4a" stroke="#2b0a4a" stroke-width="5" stroke-linejoin="round"/>${faces[c].map(([p, f]) => `<path d="M${p.map((q) => q.map((v) => +v.toFixed(1))).join('L')}Z" fill="${f}"/>`).join('')}</svg>`;
  const say = (c, n) => `${n} ${NAMES[c][n > 1 ? 1 : 0]}`;
  // where: nome do lugar da mesa que dá aquela cor.
  const list = (need, where) => `<span class="needs">${need.map((q) => `<span aria-label="${say(q.c, q.n)}">${svg(q.c)}<b>${q.n}</b>${where ? `<small>${where(q)}</small>` : ''}</span>`).join('')}</span>`;
  return { COLORS, NAMES, draw, svg, say, list };
})();

// A mesa: peças para quebrar, com diamantes dentro. O material muda o jeito de quebrar:
// bloco cai quando perde o apoio, bolha deixa a bola passar, pedra racha, vidro estilhaça em grupo, porquinho paga moedas.
window.Blocks = (G) => {
  const { TAU, VAULT } = G, INK = '#2b0a4a', { w: CW, h: CH } = Levels.GRID, W = CW - 2, H = CH - 2, STRONG = 400;
  const MATS = {
    bloco: { id: 'bloco', name: 'Blocos de montar', hp: 1, hint: 'Acerte os blocos para soltar os diamantes. Quando um sai, os de cima descem.', tone: [['#c9824c', '#e8ab74', '#8f5226'], ['#b86f42', '#dc9a68', '#7d451f']], bits: '#e8ab74' },
    bolha: { id: 'bolha', name: 'Bolhas', hp: 1, hint: 'Bolhas estouram com um toque e a bola passa direto. Elas balançam com a maré.', tone: [['#5fb2e6', '#d8f4ff', '#2c74b4'], ['#5fb2e6', '#d8f4ff', '#2c74b4']], bits: '#d8f4ff' },
    pedra: { id: 'pedra', name: 'Pedras', hp: 2, hint: 'A primeira batida racha, a segunda quebra. Batida forte quebra de uma vez.', tone: [['#a08a94', '#c8b6bc', '#6a5560'], ['#8f7a86', '#b8a4ae', '#5c4854']], bits: '#c8b6bc' },
    vidro: { id: 'vidro', name: 'Vidros', hp: 2, hint: 'Trinque vários vidros vizinhos. Quando um quebra, os trincados encostados vão juntos.', tone: [['#8f7ae0', '#d6ccff', '#5a45ac'], ['#7f6ad4', '#c8bcff', '#4f3b9e']], bits: '#d6ccff' },
    porco: { id: 'porco', name: 'Cofrinhos', hp: 2, hint: 'Cofrinhos aguentam duas batidas e soltam moedas em cada uma.', tone: [['#e890ac', '#ffc4d4', '#a84a6c'], ['#dd809e', '#f8b4c8', '#9c4062']], bits: '#ffc4d4' }
  };
  const live = (S) => S.blocks.filter((p) => !p.out);
  const wants = (S, c) => c >= 0 && S.goals.some((q) => q.c === c && q.got < q.n);

  function add(q, mat, i) { const m = MATS[mat], hp = m.hp + (q.arm ? 3 - m.hp : 0); return { ...q, mat, x0: q.x, y0: q.y, hp, max: hp, base: m.hp, out: false, wait: 0, hit: 0, cd: 0, fall: 0, t: -i * 0.006 }; }
  function init(S, spec) {
    S.mat = spec.t; S.blocks = Levels.build(spec).map((q, i) => add(q, spec.t, i)); S.later = []; S.sway = 0; S.fade = 1; S.chain = 0; S.chainT = 0;
  }
  // A carta sai do cofre presa numa caixa do mesmo material. Cada fuga anterior tira três peças da caixa.
  function capture(S, q) {
    q.x = Math.max(92, Math.min(308, VAULT.x)); q.y = Math.max(112, Math.min(300, VAULT.y)); q.w = 48; q.h = 67; q.r = 30; q.need = 2;
    const L = []; for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) if ((Math.abs(r) === 2) !== (Math.abs(c) === 2)) L.push({ c: c + 20, r: r + 20, x: q.x + c * CW, y: q.y + r * CH, kind: 'n', gem: -1, arm: 0, lock: false, tone: (c + r + 4) % 2 });
    S.blocks = L.filter((_, i) => i % 4 >= q.miss).map((p, i) => add(p, S.mat, i)); S.later = []; S.sway = 0; S.fade = 1;
  }

  function step(S, g) {
    const sway = S.mat === 'bolha' && !S.pet && !S.ready ? S.time : 0, dx = Math.sin(sway * 0.9) * 9; S.sway += (dx - S.sway) * Math.min(1, g * 6);
    if (S.open || S.hold > 0 && S.final) S.fade = Math.max(0, S.fade - g * 3);
    for (const p of S.blocks) {
      p.t += g; p.hit = Math.max(0, p.hit - g * 6); p.cd = Math.max(0, p.cd - g);
      if (p.fall) p.fall = Math.min(0, p.fall + g * 190);
      p.x = p.x0 + (p.mat === 'bolha' ? S.sway : 0); p.y = p.y0 + p.fall;
      if (p.out && p.wait > 0) { p.wait -= g; if (p.wait <= 0) { if (S.balls.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < 34)) p.wait = 0.3; else { p.out = false; p.hp = p.max; p.t = 0; } } }
    }
    const now = S.later.filter((q) => (q.t -= g) <= 0); S.later = S.later.filter((q) => q.t > 0); for (const q of now) damage(S, q.p, q.n);
    S.chainT -= g; if (S.chainT <= 0) S.chain = 0;
  }

  // n: força. Devolve true se a peça saiu.
  function damage(S, p, n) {
    if (p.out || S.open || S.endT) return false;
    p.hit = 1;
    if (p.kind === 'steel' && !S.rage) { G.fx('steel'); return false; }
    if (p.lock && !S.rage) { G.fx('steel'); return false; }
    p.hp -= n; G.hit(10, p.x, p.y, true);
    if (p.hp > 0) { G.fx(p.mat, false); G.burst(p.x, p.y, MATS[p.mat].bits, 5); if (p.mat === 'porco') { S.score += 50; G.coinPop(p.x, p.y, 5); } return false; }
    shatter(S, p); return true;
  }
  function shatter(S, p) {
    p.out = true; S.broken++; S.chain++; S.chainT = 0.7; G.fx(p.mat, true, S.chain); G.burst(p.x, p.y, MATS[p.mat].bits, 9);
    if (S.chain === 6 || S.chain === 12) G.word(S.chain === 6 ? 'Que quebradeira!' : 'DESMORONOU!', 200, 470, 30);
    const next = (f) => S.blocks.filter((z) => !z.out && z !== p && f(Math.abs(z.c - p.c), Math.abs(z.r - p.r), z));
    if (p.mat === 'porco') { S.score += 100; G.coinPop(p.x, p.y, 8); }
    if (p.gem >= 0) G.collect(p.gem, p.x, p.y);
    if (S.open) return;
    if (p.kind === 'star') G.power(p.x, p.y);
    if (p.kind === 're') { p.wait = 8; return; }
    if (p.kind === 'key') { for (const z of S.blocks) if (z.lock) { z.lock = false; z.hit = 1; G.ring(z.x, z.y, 30); } G.word('Destrancou!', 200, 470, 30, '#ffe98a'); G.fx('key'); }
    if (p.kind === 'bomb') { G.ring(p.x, p.y, 62); G.burst(p.x, p.y, '#ff9f1a', 24); G.fx('bomb'); for (const z of next((c, r) => c < 2 && r < 2)) S.later.push({ p: z, n: 9, t: 0.07 }); }
    if (p.mat === 'vidro') for (const z of next((c, r, z) => c + r === 1 && z.kind !== 'steel' && !z.lock && z.hp === 1)) S.later.push({ p: z, n: 1, t: 0.05 });
    if (p.mat === 'bloco' && !S.pet) for (let r = p.r - 1; ; r--) { const z = S.blocks.find((q) => !q.out && q.c === p.c && q.r === r); if (!z || z.kind === 'steel') break; z.r++; z.y0 += CH; z.fall -= CH; }
  }

  function ball(S, b, strong) {
    if (S.pet) {
      const q = S.pet; if (G.rect(b, q, 0.7, 260) && q.cd <= 0) { q.cd = 0.3; if (--q.need > 0) G.petHit('Mais uma!'); else { G.petHit(''); G.caught(); } }
      if (S.endT) return;
    }
    // Só a peça mais próxima responde por vez: a bola não enrosca nas emendas.
    const R = G.size(b); let p = null, best = 1e9;
    for (const z of S.blocks) {
      if (z.out || z.t < 0 || Math.abs(z.x - b.x) > 34 || Math.abs(z.y - b.y) > 32) continue;
      const round = z.mat === 'bolha', dx = Math.max(0, Math.abs(b.x - z.x) - (round ? 0 : W / 2)), dy = Math.max(0, Math.abs(b.y - z.y) - (round ? 0 : H / 2)), d = Math.hypot(dx, dy) - (round ? 12.5 : 0);
      if (d < R && d < best) { best = d; p = z; }
    }
    if (!p) return;
    const vx = b.vx, vy = b.vy, solid = (p.kind === 'steel' || p.lock) && !S.rage, inside = Math.abs(b.x - p.x) < W / 2 && Math.abs(b.y - p.y) < H / 2;
    if (!solid && (strong || inside)) { damage(S, p, 9); return; }   // em chamas, a bola atravessa
    if (p.mat === 'bolha' && !solid && p.hp === 1) { damage(S, p, 1); b.vx *= 0.95; b.vy *= 0.95; return; }
    if (p.mat === 'bolha') G.circle(b, { x: p.x, y: p.y, r: 12.5 }, 0.7, 170); else G.rect(b, { x: p.x, y: p.y, w: W, h: H }, 0.7, 170);
    const force = Math.hypot(b.vx - vx, b.vy - vy) / 1.7; if (p.cd > 0) return; p.cd = 0.06;
    const n = S.rage ? 9 : force > STRONG ? 2 : 1; if (n === 2 && p.max > 1) G.ring(b.x, b.y, 26);
    damage(S, p, n);
  }
  function targets(S) {
    if (S.pet) return [S.pet];
    const L = live(S), T = L.filter((p) => wants(S, p.gem)); return S.rage ? T : T.some((p) => !p.lock) ? T.filter((p) => !p.lock) : [...L.filter((p) => p.kind === 'key')];
  }
  const strike = (S, q) => { if (S.pet) { if (--q.need > 0) G.petHit(''); else { G.petHit(''); G.caught(); } } else damage(S, q, 9); };
  const blast = (S, x, y, r) => { for (const p of live(S)) if (Math.hypot(p.x - x, p.y - y) < r) S.later.push({ p, n: 2, t: 0.03 + Math.hypot(p.x - x, p.y - y) / 900 }); };

  // ---------- Desenho: cada tipo de peça vira uma imagem pronta ----------
  let cache = {}, at = 0;
  const box = (g, x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const path = (g, pts, f) => { g.beginPath(); pts.forEach((p) => g.lineTo(...p)); g.closePath(); g.fillStyle = f; g.fill(); };
  function body(g, mat, [m, l, d], v) {
    const x = -W / 2, y = -H / 2;
    if (mat === 'bloco') { box(g, x, y, W, H, 4, d); box(g, x, y, W, H - 3, 4, m); for (const q of [-6.5, 6.5]) { box(g, q - 4, y + 1.5, 8, 4, 2, l); } g.fillStyle = l; g.fillRect(x + 2, y + 7, W - 4, 1.4); }
    if (mat === 'bolha') { G.disc(g, 0, 0, 12.6, d); G.disc(g, 0, 0, 11.3, m); g.globalAlpha = 0.35; G.disc(g, 1.5, 2, 8.5, d); g.globalAlpha = 1; G.disc(g, -4.6, -5, 2.6, l); G.disc(g, 5.4, 5.6, 1.4, l); }
    if (mat === 'pedra') { const P = v ? [[-9, -11], [6, -11.5], [12.5, -5], [12.5, 7], [6, 11.5], [-7, 11], [-13, 5], [-12.5, -6]] : [[-7, -11.5], [9, -11], [13, -3], [11.5, 9], [3, 11.5], [-10, 10.5], [-13, 1], [-11, -8]]; path(g, P, d); path(g, P.map(([a, b]) => [a * 0.92, b * 0.86 - 1]), m); path(g, [P[0], P[1], [P[1][0] * 0.5, -5], [P[7][0] * 0.6, -4], P[7]].map(([a, b]) => [a * 0.88, b * 0.86]), l); }
    if (mat === 'vidro') { box(g, x, y, W, H, 3, d); box(g, x + 1.6, y + 1.6, W - 3.2, H - 3.2, 2, m); g.save(); g.beginPath(); g.rect(x + 2, y + 2, W - 4, H - 4); g.clip(); g.globalAlpha = 0.55; path(g, [[-12, 4], [2, -12], [7, -12], [-12, 9]], l); path(g, [[4, 12], [13, 2], [13, 5], [7, 12]], l); g.restore(); }
    if (mat === 'porco') { path(g, [[-11, -5], [-10, -12], [-3, -9]], d); path(g, [[11, -5], [10, -12], [3, -9]], d); g.fillStyle = d; g.beginPath(); g.ellipse(0, 1, 13, 10.8, 0, 0, TAU); g.fill(); g.fillStyle = m; g.beginPath(); g.ellipse(0, 0, 12, 9.6, 0, 0, TAU); g.fill(); g.fillStyle = l; g.beginPath(); g.ellipse(-3, -4.5, 5, 2.4, -0.3, 0, TAU); g.fill(); }
  }
  function paint(g, p, key) {
    const M = MATS[p.mat];
    if (p.kind === 'steel') { box(g, -W / 2, -H / 2, W, H, 4, INK); box(g, -W / 2 + 1.5, -H / 2 + 1.5, W - 3, H - 3, 3, '#59658a'); box(g, -W / 2 + 1.5, -H / 2 + 1.5, W - 3, 6, 3, '#8a97bb'); g.strokeStyle = '#39426a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-8, -5); g.lineTo(8, 7); g.moveTo(8, -5); g.lineTo(-8, 7); g.stroke(); return; }
    body(g, p.mat, M.tone[p.tone], p.tone);
    const lost = p.base - Math.min(p.base, p.hp), disc = (f) => { G.disc(g, 0, 0, 9.6, INK); if (f) G.disc(g, 0, 0, 8, f); };
    if (p.mat === 'porco' && p.gem < 0 && p.kind === 'n') { G.disc(g, -5, -1.5, 1.4, INK); G.disc(g, 5, -1.5, 1.4, INK); g.fillStyle = M.tone[0][2]; g.beginPath(); g.ellipse(0, 3, 4, 2.8, 0, 0, TAU); g.fill(); G.disc(g, -1.4, 3, 0.9, INK); G.disc(g, 1.4, 3, 0.9, INK); }
    if (p.hp > p.base) { g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.roundRect(-W / 2 + 2, -H / 2 + 2, W - 4, H - 4, 4); g.stroke(); g.strokeStyle = '#d9e0f2'; g.lineWidth = 2.6; g.stroke(); }
    if (key === 'gem') { G.disc(g, 0, 0, 10.6, 'rgba(43,10,74,.62)'); }
    if (p.kind === 'bomb') { disc('#e0342f'); g.strokeStyle = '#ffe98a'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(3, -6); g.quadraticCurveTo(6, -12, 10, -9); g.stroke(); path(g, [[0, -5], [1.6, -1.6], [5, 0], [1.6, 1.6], [0, 5], [-1.6, 1.6], [-5, 0], [-1.6, -1.6]], '#ffe98a'); }
    if (p.kind === 'star') { disc('#5a1f9a'); path(g, Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10 - Math.PI / 2, r = i % 2 ? 3 : 7; return [Math.cos(a) * r, Math.sin(a) * r]; }), '#ffdc50'); }
    if (p.kind === 'key') { disc('#fff3c4'); g.strokeStyle = '#a8600a'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.arc(-3, 0, 2.7, 0, TAU); g.moveTo(0, 0); g.lineTo(6, 0); g.lineTo(6, 3); g.moveTo(3, 0); g.lineTo(3, 2.6); g.stroke(); }
    if (p.kind === 're') { disc('#fff'); g.strokeStyle = '#1f7ac0'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 4.4, -0.4, 4.4); g.stroke(); path(g, [[-4.6, -6.4], [2, -5.8], [-1.6, -1]], '#1f7ac0'); }
    if (lost > 0) { for (const [w, c] of [[3.4, INK], [1.5, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-9, -8); g.lineTo(-4, -2); g.lineTo(-8, 3); g.moveTo(-4, -2); g.lineTo(2, -7); g.moveTo(9, -6); g.lineTo(5, 2); g.lineTo(8, 8); g.moveTo(5, 2); g.lineTo(-1, 8); g.stroke(); } }
  }
  const sprite = (id, size, f) => { if (at !== G.scale()) { cache = {}; at = G.scale(); } return cache[id] || (cache[id] = G.sprite(size, f)); };
  function draw(S, ctx) {
    if (S.fade <= 0) return;
    for (const p of S.blocks) {
      if (p.out) { if (p.wait > 0 && !S.open) { ctx.globalAlpha = p.wait < 1.2 ? 0.45 : 0.16; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(p.x - 10, p.y - 9, 20, 18, 4); ctx.stroke(); } continue; }
      if (p.t < 0) continue;
      const k = Math.min(1, p.t * 6) * (1 + (p.kind === 'steel' ? 0.05 : 0.12) * p.hit), id = `${p.mat}${p.tone}${p.kind}${p.gem >= 0 ? 'g' : ''}${Math.min(p.hp, p.base)}${p.hp > p.base ? 'h' : ''}`;
      ctx.globalAlpha = S.fade; G.put(sprite(id, 34, (g) => paint(g, p, p.gem >= 0 ? 'gem' : '')), p.x, p.y, 34, k);
      if (p.gem >= 0) { if (!wants(S, p.gem)) ctx.globalAlpha = S.fade * 0.45; G.put(sprite(`G${p.gem}`, 24, (g) => Gems.draw(g, p.gem, 0.66)), p.x, p.y, 24, k); ctx.globalAlpha = S.fade; }
      if (p.lock) G.put(sprite('lock', 34, (g) => { g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(7, 1, 3.6, Math.PI, TAU); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.stroke(); box(g, 0, 1, 14, 11, 3, INK); box(g, 2, 3, 10, 7, 2, '#ffcf3a'); g.strokeStyle = INK; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-12, -9 * s); g.lineTo(12, 9 * s); g.globalAlpha = 0.55; g.stroke(); g.globalAlpha = 1; } }), p.x, p.y, 34, k);
    }
    ctx.globalAlpha = 1;
  }
  return { MATS, time: 34, goal: 'Quebre a caixa e acerte a carta duas vezes.', init, step, ball, targets, strike, blast, capture, draw, live };
};
