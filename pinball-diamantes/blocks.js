// Diamantes: quatro cores, cada uma com lapidação própria em imagem gerada (Nano Banana).
window.Gems = (() => {
  const COLORS = [
    ['#18baff', '#c4f6ff', '#0762b0'],  // Safira azul
    ['#ffc828', '#fff6bc', '#bf6600'],  // Topázio ouro
    ['#2ae074', '#ceffe0', '#0a823c'],  // Esmeralda verde
    ['#ff46a2', '#ffd0eb', '#aa0e58']   // Rubi magenta
  ], NAMES = [['azul', 'azuis'], ['amarelo', 'amarelos'], ['verde', 'verdes'], ['rosa', 'rosas']], KEYS = ['gem-blue', 'gem-gold', 'gem-green', 'gem-pink'];
  function draw(g, c, s = 1) {
    const sz = 29 * s;
    g.save();
    g.fillStyle = 'rgba(18, 4, 34, .34)'; g.beginPath(); g.ellipse(0, 2.2 * s, 9.5 * s, 7.5 * s, 0, 0, Math.PI * 2); g.fill();
    if (!Sprites.draw(g, KEYS[c], 0, 0, sz)) {
      g.fillStyle = COLORS[c][0]; g.beginPath(); g.arc(0, 0, 10 * s, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }
  const svg = (c) => `<img class="gem" src="./assets/${KEYS[c]}.png" alt="" aria-hidden="true" />`;
  const say = (c, n) => `${n} ${NAMES[c][n > 1 ? 1 : 0]}`;
  const list = (need, where) => `<span class="needs">${need.map((q) => `<span aria-label="${say(q.c, q.n)}">${svg(q.c)}<b>${q.n}</b>${where ? `<small>${where(q)}</small>` : ''}</span>`).join('')}</span>`;
  return { COLORS, NAMES, draw, svg, say, list };
})();

// A mesa: peças para quebrar, com diamantes dentro. O material muda o jeito de quebrar:
// bloco cai quando perde o apoio, bolha deixa a bola passar, pedra racha, vidro estilhaça em grupo, porquinho paga moedas.
window.Blocks = (G) => {
  const { TAU, VAULT } = G, INK = '#24073d', { w: CW, h: CH } = Levels.GRID, W = CW - 2, H = CH - 2, STRONG = 400;
  const MATS = {
    bloco: { id: 'bloco', spr: 'block-wood', name: 'Blocos de montar', hp: 1, hint: 'Acerte os blocos para soltar os diamantes. Quando um sai, os de cima descem.', tone: [['#d4864a', '#f4be82', '#7e3f18'], ['#be6f3d', '#e4a46e', '#6d3314']], bits: '#f4be82' },
    bolha: { id: 'bolha', spr: 'block-bubble', name: 'Bolhas', hp: 1, hint: 'Bolhas estouram com um toque e a bola passa direto. Elas balançam com a maré.', tone: [['#58b8f0', '#e4f8ff', '#216bb4'], ['#4caae8', '#dff6ff', '#1b5da4']], bits: '#dff6ff' },
    pedra: { id: 'pedra', spr: 'block-stone', name: 'Pedras', hp: 2, hint: 'A primeira batida racha, a segunda quebra. Batida forte quebra de uma vez.', tone: [['#9c8896', '#d6c6d0', '#5a4654'], ['#8b7688', '#c6b4c0', '#4c3a48']], bits: '#d6c6d0' },
    vidro: { id: 'vidro', spr: 'block-glass', name: 'Vidros', hp: 2, hint: 'Trinque vários vidros vizinhos. Quando um quebra, os trincados encostados vão juntos.', tone: [['#8e72eb', '#e2d8ff', '#4b32a2'], ['#7d62de', '#d6c8ff', '#3f2890']], bits: '#e2d8ff' },
    porco: { id: 'porco', spr: 'block-piggy', name: 'Cofrinhos', hp: 2, hint: 'Cofrinhos aguentam duas batidas e soltam moedas em cada uma.', tone: [['#ef8fb0', '#ffd4e2', '#a03e64'], ['#e27ea0', '#ffc4d6', '#923458']], bits: '#ffd4e2' }
  };
  const live = (S) => S.blocks.filter((p) => !p.out);
  const wants = (S, c) => c >= 0 && S.goals.some((q) => q.c === c && q.got < q.n);

  function add(q, mat, i) { const m = MATS[mat], hp = m.hp + (q.arm ? 3 - m.hp : 0); return { ...q, mat, x0: q.x, y0: q.y, hp, max: hp, base: m.hp, out: false, wait: 0, hit: 0, cd: 0, fall: 0, t: -i * 0.006 }; }
  function init(S, spec) {
    S.mat = spec.t; S.blocks = Levels.build(spec).map((q, i) => add(q, spec.t, i)); S.later = []; S.sway = 0; S.chain = 0; S.chainT = 0;
  }
  function step(S, g) {
    const sway = S.mat === 'bolha' && !S.ready ? S.time : 0, dx = Math.sin(sway * 0.9) * 9; S.sway += (dx - S.sway) * Math.min(1, g * 6);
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
    if (p.out || S.endT || S.fin) return false;
    p.hit = 1;
    if (p.pet != null) return hop(S, p);
    if (p.kind === 'steel') { G.fx('steel'); G.sparks?.(p.x, p.y, '#cfe4ff', 5, 180); return false; }
    if (p.lock) { G.fx('steel'); G.sparks?.(p.x, p.y, '#ffe48a', 5, 160); return false; }
    // Gelo: cada batida (ou explosão) tira uma camada; sem gelo, a seguinte quebra o bloco. Não congela de novo.
    if (p.ice) { p.ice--; G.hit(40, p.x, p.y, true); G.fx('vidro', true, 1); G.burst(p.x, p.y, '#dff6ff', 12); G.shards?.(p.x, p.y, ['#a8e4ff', '#f2fcff', '#4aa8dc'], 7, false); G.ring(p.x, p.y, 34, '#bdf0ff'); return false; }
    p.hp -= n; G.hit(p.hp > 0 ? 20 : 50, p.x, p.y, true);
    if (p.hp > 0) {
      G.fx(p.mat, false); G.burst(p.x, p.y, MATS[p.mat].bits, 6);
      G.shards?.(p.x, p.y, MATS[p.mat].tone[0], 3, p.mat === 'bolha');
      G.glow?.(p.x, p.y, 26, MATS[p.mat].bits);
      if (p.mat === 'porco') { S.score += 50; G.coinPop(p.x, p.y, 7); G.sparks?.(p.x, p.y, '#ffe47a', 6, 200); }
      return false;
    }
    shatter(S, p); return true;
  }
  // Bicho não quebra: qualquer batida nele, de qualquer lado, quebra o bloco de baixo e ele desce um degrau.
  function hop(S, p) {
    const z = under(S, p); if (!z) return false;
    G.ring(p.x, p.y, 40, '#7dffb0'); G.sparks?.(p.x, p.y, '#b8ffd6', 8, 240); z.lock = false; z.ice = 0; if (z.kind === 'steel') z.kind = 'n'; return damage(S, z, 9);
  }
  const under = (S, p) => S.blocks.filter((z) => !z.out && z.c === p.c && z.r > p.r && z.pet == null).sort((a, b) => a.r - b.r)[0];
  function shatter(S, p) {
    p.out = true; S.broken++; S.chain++; S.chainT = 0.75; G.fx(p.mat, true, S.chain);
    G.burst(p.x, p.y, MATS[p.mat].bits, 10);
    G.shards?.(p.x, p.y, MATS[p.mat].tone[0], p.mat === 'vidro' ? 8 : 6, p.mat === 'bolha');
    G.sparks?.(p.x, p.y, MATS[p.mat].bits, 6, 230);
    G.glow?.(p.x, p.y, 34, MATS[p.mat].bits);
    if (S.chain >= 3) G.ring(p.x, p.y, 28 + Math.min(20, S.chain * 2), MATS[p.mat].bits);
    if (S.chain === 5 || S.chain === 10 || S.chain === 16) {
      G.word(S.chain >= 16 ? 'DEVASTADOR!' : S.chain >= 10 ? 'DESMORONOU!' : 'QUE QUEBRADEIRA!', 200, 520, S.chain >= 10 ? 36 : 30, '#ffe98a');
      G.punch?.(2.4);
    }
    const next = (f) => S.blocks.filter((z) => !z.out && z !== p && f(Math.abs(z.c - p.c), Math.abs(z.r - p.r), z));
    if (p.mat === 'porco') { S.score += 100; G.coinPop(p.x, p.y, 12); G.sparks?.(p.x, p.y, '#ffe47a', 9, 240); }
    if (p.gem >= 0) G.collect(p.gem, p.x, p.y);
    if (S.fin) return;
    if (p.kind === 'star') G.power(p.x, p.y);
    if (p.kind === 're') { p.wait = 8; return; }
    if (p.kind === 'key') { for (const z of S.blocks) if (z.lock) { z.lock = false; z.hit = 1; G.ring(z.x, z.y, 38, '#ffe98a'); G.glow?.(z.x, z.y, 44, '#ffe98a'); } G.word('Destrancou!', 200, 520, 32, '#ffe98a'); G.punch?.(2.6, 0.03); G.fx('key'); }
    if (p.kind === 'bomb') {
      G.ring(p.x, p.y, 82, '#ff9f1a'); G.ring(p.x, p.y, 48, '#fff6c4');
      G.glow?.(p.x, p.y, 96, '#ffae30'); G.burst(p.x, p.y, '#ff9f1a', 26);
      G.sparks?.(p.x, p.y, '#ffe98a', 18, 360); G.punch?.(4.2, 0.042); G.fx('bomb');
      for (const z of next((c, r) => c < 2 && r < 2)) S.later.push({ p: z, n: 9, t: 0.065 });
    }
    if (p.mat === 'vidro') for (const z of next((c, r, z) => c + r === 1 && z.kind !== 'steel' && !z.lock && z.hp === 1)) S.later.push({ p: z, n: 1, t: 0.05 });
    if (p.mat === 'bloco') for (let r = p.r - 1; ; r--) { const z = S.blocks.find((q) => !q.out && q.c === p.c && q.r === r); if (!z || z.kind === 'steel') break; z.r++; z.y0 += CH; z.fall -= CH; }
  }

  function ball(S, b, strong) {
    const R = G.size(b); let p = null, best = 1e9;
    for (const z of S.blocks) {
      if (z.out || z.t < 0 || Math.abs(z.x - b.x) > 34 || Math.abs(z.y - b.y) > 32) continue;
      const round = z.mat === 'bolha', dx = Math.max(0, Math.abs(b.x - z.x) - (round ? 0 : W / 2)), dy = Math.max(0, Math.abs(b.y - z.y) - (round ? 0 : H / 2)), d = Math.hypot(dx, dy) - (round ? 12.5 : 0);
      if (d < R && d < best) { best = d; p = z; }
    }
    if (!p) return;
    const vx = b.vx, vy = b.vy, wrong = (p.tint != null && p.tint !== b.tint) || (p.cold && !strong), solid = (p.kind === 'steel' || p.lock || p.pet != null || wrong), inside = Math.abs(b.x - p.x) < W / 2 && Math.abs(b.y - p.y) < H / 2;
    if (strong && p.ice && !solid) { p.ice = 0; G.shards?.(p.x, p.y, ['#a8e4ff', '#f2fcff', '#4aa8dc'], 5, false); }   // a bola em chamas derrete o gelo e atravessa
      if (!solid && (strong || inside) && !p.ice) {
      damage(S, p, 9); return; }
    if (p.mat === 'bolha' && !solid && p.hp === 1) { damage(S, p, 1); b.vx *= 0.95; b.vy *= 0.95; return; }
    if (p.mat === 'bolha') G.circle(b, { x: p.x, y: p.y, r: 12.5 }, 0.7, 170); else G.rect(b, { x: p.x, y: p.y, w: W, h: H }, 0.7, 170);
    const force = Math.hypot(b.vx - vx, b.vy - vy) / 1.7; if (p.cd > 0) return; p.cd = p.pet != null ? 0.22 : 0.06; if (wrong) { p.hit = 0.6; G.fx('steel'); return; }
    const n = force > STRONG ? 2 : 1; if (n === 2 && p.max > 1) { G.ring(b.x, b.y, 32, '#ffe98a'); G.sparks?.(b.x, b.y, '#fff6c4', 8, 250); }
    damage(S, p, n);
  }
  function targets(S) {
    const L = live(S), T = L.filter((p) => wants(S, p.gem)); return T.some((p) => !p.lock) ? T.filter((p) => !p.lock) : [...L.filter((p) => p.kind === 'key')];
  }
  const strike = (S, q) => damage(S, q, 9), crash = (S, p) => { p.out = true; G.fx(p.mat, true, 3); G.burst(p.x, p.y, MATS[p.mat].bits, 10); G.shards?.(p.x, p.y, MATS[p.mat].tone[0], 5, p.mat === 'bolha'); G.glow?.(p.x, p.y, 30, '#ffe98a'); };
  const blast = (S, x, y, r) => { for (const p of live(S)) if (Math.hypot(p.x - x, p.y - y) < r) S.later.push({ p, n: 2, t: 0.03 + Math.hypot(p.x - x, p.y - y) / 900 }); };

  // ---------- Desenho com sprites PNG Nano Banana ----------
  let cache = {}, at = 0;
  Sprites.onLoad(() => { cache = {}; });
  const box = (g, x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const PWR = { bomb: 'power-bomb', star: 'power-bolt', key: 'power-key', re: 'power-respawn' };

  const SIDE = {
    bloco: ['#5c280c', '#8a441a'],
    pedra: ['#3f2f3c', '#635060'],
    vidro: ['#341d7a', '#6444c2'],
    porco: ['#7d2648', '#b84b74'],
    bolha: ['#124c8a', '#3588d8'],
    steel: ['#28304a', '#485678']
  };
  function paint(g, p, key) {
    const M = MATS[p.mat], round = p.mat === 'bolha' || p.mat === 'porco', lift = -2.4;
    const [sd0, sd1] = SIDE[p.kind === 'steel' ? 'steel' : p.mat];
    const sideGrad = g.createLinearGradient(-W / 2, 0, W / 2, 0);
    sideGrad.addColorStop(0, sd0); sideGrad.addColorStop(0.5, sd1); sideGrad.addColorStop(1, sd0);
    if (p.kind === 'steel') {
      box(g, -W / 2, -H / 2 + 5.2, W, H, 5, 'rgba(6, 1, 18, .46)');
      box(g, -W / 2 - 1, -H / 2 + 2.4, W + 2, H + 1.0, 5.2, INK);
      box(g, -W / 2, -H / 2 + 1.8, W, H + 0.5, 4.5, sideGrad);
      if (!Sprites.draw(g, 'block-steel', 0, lift, W + 2, H + 2)) box(g, -W / 2, -H / 2 + lift, W, H, 4, '#59658a');
      return;
    }
    // Sombra projetada e parede vertical 3D extrudada proporcional (eixo Y)
    if (round) {
      G.disc(g, 0, 5.0, 12.2, 'rgba(6, 1, 18, .40)');
      G.disc(g, 0, 1.8, 12.8, INK);
      G.disc(g, 0, 1.2, 11.8, sideGrad);
    } else {
      box(g, -W / 2, -H / 2 + 5.6, W, H, 5.2, 'rgba(6, 1, 18, .46)');
      box(g, -W / 2 - 1, -H / 2 + 2.5, W + 2, H + 1.2, 5.2, INK);
      box(g, -W / 2, -H / 2 + 1.8, W, H + 0.6, 4.5, sideGrad);
      // Filete sutil de brilho na quina frontal da face 3D
      g.fillStyle = 'rgba(255, 245, 210, .18)'; g.fillRect(-W / 2 + 3, H / 2 - 1.2, W - 6, 1.2);
    }
    // Face superior elevada em sprite Nano Banana
    const szW = round ? 28 : W + 2.5, szH = round ? 28 : H + 2.5;
    if (!Sprites.draw(g, M.spr, 0, lift, szW, szH)) {
      box(g, -W / 2, -H / 2 + lift, W, H, 4, M.tone[p.tone][0]);
    }
    // Dinamite: bloco listrado de amarelo e preto, para se destacar de longe
    if (p.kind === 'bomb') {
      g.save(); g.beginPath(); g.roundRect(-W / 2, -H / 2 + lift, W, H, 4.5); g.clip(); g.fillStyle = '#ffc928'; g.fillRect(-W / 2, -H / 2 + lift, W, H);
      g.fillStyle = INK; for (let x = -W; x < W; x += 11) { g.beginPath(); g.moveTo(x, H / 2 + lift); g.lineTo(x + 5.5, H / 2 + lift); g.lineTo(x + 5.5 + H, -H / 2 + lift); g.lineTo(x + H, -H / 2 + lift); g.fill(); }
      g.restore(); g.strokeStyle = '#fff3b0'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(-W / 2 + 0.7, -H / 2 + 0.7 + lift, W - 1.4, H - 1.4, 4); g.stroke(); G.disc(g, 0, lift, 11, '#fff6d8'); G.disc(g, 0, lift, 9.8, '#ffd9a0');
    }
    // Sutil alternância de tom no xadrez para manter ritmo visual
    if (p.tone && !round && p.kind !== 'bomb') {
      g.fillStyle = 'rgba(28, 6, 48, .12)';
      g.beginPath(); g.roundRect(-W / 2 + 1, -H / 2 + 1 + lift, W - 2, H - 2, 4); g.fill();
    }
    const lost = p.base - Math.min(p.base, p.hp);
    if (p.hp > p.base) {
      g.strokeStyle = INK; g.lineWidth = 4.6; g.beginPath(); g.roundRect(-W / 2 + 1.5, -H / 2 + 1.5 + lift, W - 3, H - 3, 4); g.stroke();
      g.strokeStyle = '#e6eefc'; g.lineWidth = 2.2; g.stroke();
    }
    if (key === 'gem') {
      G.disc(g, 0, 0.5 + lift, 10.6, 'rgba(28, 6, 48, .48)');
      g.strokeStyle = 'rgba(255, 224, 120, .42)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0.5 + lift, 10.2, 0, TAU); g.stroke();
    }
    if (PWR[p.kind]) Sprites.draw(g, PWR[p.kind], 0, lift, 24, 24);
    if (lost > 0) { for (const [w, c] of [[3.4, INK], [1.5, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-9, -8 + lift); g.lineTo(-4, -2 + lift); g.lineTo(-8, 3 + lift); g.moveTo(-4, -2 + lift); g.lineTo(2, -7 + lift); g.moveTo(9, -6 + lift); g.lineTo(5, 2 + lift); g.lineTo(8, 8 + lift); g.moveTo(5, 2 + lift); g.lineTo(-1, 8 + lift); g.stroke(); } }
  }
  const sprite = (id, size, f) => { if (at !== G.scale()) { cache = {}; at = G.scale(); } return cache[id] || (cache[id] = G.sprite(size, f)); };
  function draw(S, ctx) {
    for (const p of S.blocks) {
      if (p.out) { if (p.wait > 0 && !S.fin) { ctx.globalAlpha = p.wait < 1.2 ? 0.45 : 0.16; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(p.x - 10, p.y - 9, 20, 18, 4); ctx.stroke(); } continue; }
      if (p.t < 0) continue;
      const k = Math.min(1, p.t * 6) * (p.kind === 'bomb' ? 1.03 + Math.sin(p.t * 5) * 0.05 : 1) * (1 + (p.kind === 'steel' ? 0.05 : 0.14) * p.hit), id = `${p.mat}${p.tone}${p.kind}${p.gem >= 0 ? 'g' : ''}${Math.min(p.hp, p.base)}${p.hp > p.base ? 'h' : ''}`;
      ctx.globalAlpha = 1; G.put(sprite(id, 44, (g) => paint(g, p, p.gem >= 0 ? 'gem' : '')), p.x, p.y, 44, k);
      if (p.hit > 0.35 && p.kind !== 'steel') {
        ctx.globalAlpha = p.hit * 0.42; G.disc(ctx, p.x, p.y - 2.4 * k, 13 * k, '#fff6d0'); ctx.globalAlpha = 1;
      }
      if (p.gem >= 0) { if (!wants(S, p.gem)) ctx.globalAlpha = 0.45; G.put(sprite(`G${p.gem}`, 28, (g) => Gems.draw(g, p.gem, 0.78)), p.x, p.y - 2.4 * k, 28, k); ctx.globalAlpha = 1; }
      if (p.ice) G.put(sprite(`ice${p.ice}`, 34, (g) => {
        g.beginPath(); g.roundRect(-W / 2 - 1.5, -H / 2 - 1.5, W + 3, H + 3, 6); const f = g.createLinearGradient(-W / 2, -H / 2, W / 2, H / 2); f.addColorStop(0, 'rgba(236, 252, 255, .7)'); f.addColorStop(0.4, 'rgba(150, 222, 255, .3)'); f.addColorStop(1, 'rgba(60, 160, 230, .62)'); g.fillStyle = f; g.fill();
        g.strokeStyle = '#0b4f86'; g.lineWidth = 3; g.stroke(); g.strokeStyle = '#eafaff'; g.lineWidth = 1.7; g.stroke();
        g.lineCap = 'round'; g.strokeStyle = 'rgba(255, 255, 255, .95)'; g.lineWidth = 2.4; if (p.ice > 1) { g.fillStyle = 'rgba(214, 244, 255, .5)'; g.fill(); g.lineWidth = 3.6; g.strokeStyle = '#ffffff'; g.beginPath(); g.roundRect(-W / 2 + 1, -H / 2 + 1, W - 2, H - 2, 4); g.stroke(); g.lineWidth = 2.4; }   // duas camadas: moldura branca
        for (const [a, b, c, d] of [[-10, -3, -5, -8], [6, 8, 10, 4]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      }), p.x, p.y - 2.4 * k, 34, k);
      if (p.lock) G.put(sprite('lock', 34, (g) => {
        g.strokeStyle = INK; g.lineWidth = 2.6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-12, -9 * s); g.lineTo(12, 9 * s); g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1; }
        Sprites.draw(g, 'icon-lock', 5, 3, 20, 20);
      }), p.x, p.y - 2.4 * k, 34, k);
    }
    ctx.globalAlpha = 1;
  }
  return { hop, under, MATS, init, step, ball, targets, strike, crash, blast, draw, live };
};
