// A carta dentro da mesa: aparece no meio da fase, sem parar o jogo, e cada fase tem um jeito próprio de pegar.
// Pegar é opcional. Se os diamantes acabarem antes, ela volta em um dos baldes do final.
window.Hunt = (G) => {
  const { TAU, VAULT } = G, INK = '#2b0a4a', CW = 32, CH = 45;
  // need: quantas vezes; k: peça da mesa que conta. Sem k, a bola toca na própria carta.
  const MODES = {
    solta: { need: 2, tell: 'Acerte a carta voadora' }, giro: { need: 2, tell: 'Acerte a carta que gira' }, queda: { need: 1, tell: 'Quebre a peça e pegue a carta' },
    pedacos: { need: 4, tell: 'Junte os 4 pedaços da carta' }, rampa: { need: 2, k: 'R', tell: 'Complete a rampa pela carta' }, buraco: { need: 1, k: 'H', tell: 'Acerte o buraco da carta' },
    alvos: { need: 1, k: 'T', tell: 'Derrube os alvos pela carta' }, faixas: { need: 1, k: 'L', tell: 'Acenda uma faixa pela carta' }, rebate: { need: 3, k: 'B', tell: 'Bata nos rebatedores pela carta' }, catraca: { need: 14, k: 'G', tell: 'Gire a catraca pela carta' }
  };
  const seat = (o) => (o.k === 'R' ? [o.x + (o.x < 200 ? -34 : 34), o.y + 8] : o.k === 'T' ? (o.h > o.w ? [o.x + (o.x < 200 ? 44 : -44), o.y] : [o.x + (o.x < 200 ? 62 : -62), o.y + 8]) : o.k === 'L' ? [o.x, o.y + 46] : o.k === 'G' ? [o.x, o.y + 44] : [o.x, o.y - 26]);

  function make(mode, miss) { const M = MODES[mode]; return { mode, ...M, need: M.need > 4 ? M.need - miss * 3 : Math.max(1, M.need - miss), got: 0, on: false, t: 0, cd: 0, hit: 0, x: 200, y: 60 }; }
  // Pontos livres e visíveis dos flippers, espalhados pela mesa.
  function spots(S, n) {
    const T = S.tab, free = []; for (let y = 90; y <= 480; y += 22) for (let x = 40; x <= 360; x += 20) {
      if (Math.hypot(x - VAULT.x, y - VAULT.y) < 56 || S.blocks.some((p) => !p.out && Math.hypot(p.x - x, p.y - y) < 34) || T.segs.some((s) => G.far(x, y, s) < 22) || (T.area && x > T.area[0] && x < T.area[2] && y > T.area[1] && y < T.area[3])) continue;
      if (T.parts.some((o) => o.k !== 'W' && o.k !== 'D' && (o.list ? o.list.some((z) => Math.hypot(z.x - x, z.y - y) < 28) : o.path ? o.path.some((p) => Math.hypot(p[0] - x, p[1] - y) < 30) : Math.hypot(o.x - x, o.y - y) < (o.r || 14) + 22)) || !G.sees(200, 630, x, y)) continue; free.push([x, y]);
    }
    const out = [free[Math.floor(Math.random() * free.length)] || [200, 420]];
    while (out.length < n && free.length) { let best = null, far = -1; for (const p of free) { const d = Math.min(...out.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1]))) + Math.random() * 30; if (d > far) { far = d; best = p; } } out.push(best); }
    return out;
  }
  function appear(S) {
    const h = S.hunt; h.on = true; h.t = 0; if (h.k) { h.all = S.tab.parts.filter((o) => o.k === h.k); h.o = h.all[Math.floor(Math.random() * h.all.length)]; if (!h.o) { h.mode = 'solta'; h.k = null; h.need = 2; h.tell = MODES.solta.tell; } }
    if (h.mode === 'queda') { const L = S.blocks.filter((p) => !p.out && p.gem < 0 && p.kind === 'n'); h.p = L[Math.floor(Math.random() * L.length)]; if (!h.p) fall(h); }
    if (h.mode === 'pedacos') h.bits = spots(S, h.need).map(([x, y], i) => ({ x, y, i, got: false }));
    h.x = VAULT.x; h.y = VAULT.y; G.ring(h.x, h.y, 60); G.say('A carta apareceu!'); G.word(h.tell, 200, 540, 25, '#ffe98a', 1.2); G.card();
  }
  const fall = (h) => { h.p = null; h.drop = true; h.fx = h.x; h.t = 0; };
  function goal(h) {   // para onde a carta desliza
    if (h.mode === 'solta') return [200 + Math.sin(h.t * 0.62) * 128, 262 + Math.sin(h.t * 0.97 + 1) * 92];
    if (h.mode === 'giro') return [VAULT.x + Math.cos(h.t * 1.1) * 66, VAULT.y + Math.sin(h.t * 1.1) * 66];
    if (h.p) return [h.p.x, h.p.y]; if (h.o) return seat(h.o); return [h.x, h.y];
  }
  function step(S, g) {
    const h = S.hunt; if (!h || !h.on || S.caught) return; h.t += g; h.cd = Math.max(0, h.cd - g); h.hit = Math.max(0, h.hit - g * 3);
    if (h.mode === 'pedacos') return;
    if (h.drop) { h.x = Math.max(40, Math.min(360, h.fx + Math.sin(h.t * 2.2) * 34)); h.y += 62 * g; if (h.y > 630) { h.y = 36; h.fx = h.x = 90 + Math.random() * 220; } return; }   // caiu: volta pelo alto
    const [x, y] = goal(h), k = Math.min(1, g * (h.t < 1 ? 3 : 5)); h.x += (x - h.x) * k; h.y += (y - h.y) * k;
  }
  function mark(S, n = 1) {
    const h = S.hunt; h.got += n; h.hit = 1; G.hit(500, h.x, h.y - 30);
    if (h.got >= h.need) { G.got(h.x, h.y); return; }
    G.gem(h.got); if (h.need <= 4) G.word(`Carta ${h.got}/${h.need}`, 200, 540, 28, '#ffe98a');
    if (h.all && h.all.length > 1 && h.mode !== 'rampa') h.o = h.all[(h.all.indexOf(h.o) + 1 + Math.floor(Math.random() * (h.all.length - 1))) % h.all.length];
    if (h.mode === 'solta' || h.mode === 'giro') h.t += 2.2;
  }
  // A peça certa da mesa foi acionada.
  function part(S, o) { const h = S.hunt; if (!h || !h.on || S.caught || h.k !== o.k) return; if (o.k === 'H' && o !== h.o) return; mark(S); }
  function broke(S, p) { const h = S.hunt; if (h && h.on && h.p === p) { h.x = p.x; h.y = p.y; fall(h); G.word('Pegue a carta!', 200, 540, 28, '#ffe98a'); } }
  function ball(S, b) {
    const h = S.hunt; if (!h || !h.on || S.caught || h.k || h.p) return;
    if (h.bits) { for (const z of h.bits) if (!z.got && Math.hypot(z.x - b.x, z.y - b.y) < 24) { z.got = true; h.x = z.x; h.y = z.y; G.ring(z.x, z.y, 30); mark(S); return; } return; }
    if (h.cd > 0 || Math.hypot(h.x - b.x, h.y - b.y) > 28) return; h.cd = 0.5; if (!h.drop) G.circle(b, { x: h.x, y: h.y, r: 20 }, 0.5, 200); mark(S);
  }
  const target = (S) => { const h = S.hunt; if (!h || !h.on || S.caught) return []; if (h.bits) return h.bits.filter((z) => !z.got); if (h.k) return h.o.k === 'T' || h.o.k === 'L' ? h.o.list.filter((z) => !z.down && !z.on) : [h.o]; return [{ x: h.x, y: h.y }]; };

  // ---------- Desenho ----------
  function face(g, im, w, h, glow) { g.fillStyle = INK; g.beginPath(); g.roundRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 8); g.fill(); g.fillStyle = glow; g.beginPath(); g.roundRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4, 6); g.fill(); if (im.complete && im.naturalWidth) g.drawImage(im, -w / 2, -h / 2, w, h); }
  function draw(S, g, im, glow, time) {
    const h = S.hunt; if (!h || !h.on || S.caught) return;
    if (h.bits) for (const z of h.bits) {
      if (z.got) continue; g.save(); g.translate(z.x, z.y + Math.sin(time * 3 + z.i) * 2); g.fillStyle = INK; g.beginPath(); g.roundRect(-13, -16, 26, 32, 6); g.fill(); g.fillStyle = glow; g.beginPath(); g.roundRect(-11, -14, 22, 28, 5); g.fill();
      const sx = z.i % 2, sy = z.i >> 1 & 1; if (im.complete && im.naturalWidth) g.drawImage(im, sx * im.naturalWidth / 2, sy * im.naturalHeight / 2, im.naturalWidth / 2, im.naturalHeight / 2, -9, -12, 18, 24); g.restore();
    } else {
      const k = (h.p ? 0.62 : 1) * Math.min(1, 0.3 + h.t * 2) * (1 + h.hit * 0.25), turn = h.drop ? Math.cos(h.t * 2.4) : h.mode === 'catraca' ? Math.cos(h.got * 0.9) : 1;
      g.save(); g.translate(h.x, h.y); g.globalAlpha = 0.35 + Math.sin(time * 4) * 0.12; g.fillStyle = glow; g.beginPath(); g.arc(0, 0, 32 * k, 0, TAU); g.fill(); g.globalAlpha = 1; g.rotate(h.drop ? Math.sin(h.t * 2.2) * 0.4 : Math.sin(time * 2.4) * 0.08); g.scale(k * Math.max(0.15, Math.abs(turn)), k); face(g, im, CW, CH, glow); g.restore();
      if (h.need > 1) { const w = h.need > 4 ? 40 : h.need * 11, y = h.y + 32 * k; g.fillStyle = INK; g.beginPath(); g.roundRect(h.x - w / 2 - 2, y - 5, w + 4, 10, 5); g.fill(); if (h.need > 4) { g.fillStyle = '#4dff6a'; g.beginPath(); g.roundRect(h.x - w / 2, y - 3, Math.max(4, w * h.got / h.need), 6, 3); g.fill(); } else for (let i = 0; i < h.need; i++) G.disc(g, h.x - w / 2 + 5.5 + i * 11, y, 3.4, i < h.got ? '#4dff6a' : '#fff'); }
    }
  }
  return { MODES, make, appear, step, part, broke, ball, target, draw };
};
