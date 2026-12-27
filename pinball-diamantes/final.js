// Final da fase, só quando todos os diamantes foram pegos: a mesa inteira estoura em moedas e cada bola que sobrou
// é solta de cima pelo jogador, mirando nos baldes de prêmio.
window.Final = (G) => {
  const INK = '#2b0a4a', TOP = 530, LAND = 562, X0 = 10, SW = 76, N = 5;
  const PRIZE = { s: { pts: 2000, coins: 4, txt: '2 mil', c: ['#7a4fc0', '#c9a8ff'] }, m: { pts: 5000, coins: 8, txt: '5 mil', c: ['#1a86d8', '#b8ecff'] }, x: { pts: 20000, coins: 25, txt: '20 mil', c: ['#f0a81c', '#fff3b8'] }, c: { pts: 5000, coins: 8, txt: 'Carta', c: ['#1fae58', '#caffdc'] } };
  function start(S) {
    const L = S.blocks.filter((p) => !p.out).sort((a, b) => b.y - a.y), gap = Math.min(0.05, 1.5 / Math.max(1, L.length));
    S.fin = { k: 'wave', t: 0, drops: Math.min(3, S.ballsLeft + 1), all: 0, n: 0, got: 0, x: 200, wait: L.map((p, i) => ({ p, t: 0.7 + i * gap })), glow: 0, slot: -1 };
    S.fin.all = S.fin.drops; S.tab.parts = S.tab.parts.filter((o) => !'SMUWD'.includes(o.k)); S.tab.segs = S.tab.segs.filter((s) => Math.max(s[1], s[3]) < 480); S.tab.flips = [];
    S.balls = []; S.later = []; G.big('TODOS OS DIAMANTES!'); deal(S);
  }
  // O balde grande muda de lugar a cada bola. A carta que faltou ganha um balde.
  function deal(S) { const L = ['s', 'm', 'x', 'm', 's']; for (let i = N - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } if (S.prize >= 0 && !S.caught) L[L.indexOf('m')] = 'c'; S.fin.slots = L; S.fin.slot = -1; }
  function step(S, dt) {
    const f = S.fin; f.t += dt; f.glow = Math.max(0, f.glow - dt * 1.4);
    if (f.k === 'wave') { for (const q of f.wait) if (!q.done && f.t >= q.t) { q.done = true; G.pop(q.p); } if (f.t > 1 && f.wait.every((q) => q.done) && f.t > (f.wait.length ? f.wait[f.wait.length - 1].t : 0) + 0.7) { f.k = 'aim'; f.t = 0; } return; }
    if (f.k === 'aim') { f.x = 200 + Math.sin(f.t * 1.35 + f.n * 2) * 158; if (f.t > 9) tap(S); return; }
    if (f.k === 'drop') {
      const b = S.balls[0]; G.roll(dt); if (!b) { f.k = 'land'; f.t = 0; return; }
      if (b.y > LAND || f.t > 9) {
        const i = Math.max(0, Math.min(N - 1, Math.floor((b.x - X0) / SW))), q = PRIZE[f.slots[i]]; f.slot = i; f.glow = 1; f.k = 'land'; f.t = 0; S.balls = []; S.score += q.pts; S.extra += q.coins; f.got += q.pts;
        G.prize(X0 + (i + 0.5) * SW, TOP + 20, q, f.slots[i]);
      }
      return;
    }
    if (f.k === 'land' && f.t > (f.slots[f.slot] === 'c' ? 0.5 : 1.1)) { f.drops--; f.n++; f.t = 0; if (f.drops > 0) { f.k = 'aim'; deal(S); } else { f.k = 'end'; S.endT = 0.5; } }
  }
  function tap(S) { const f = S.fin; if (f.k !== 'aim' || f.t < 0.25) return; S.balls = [{ x: f.x, y: 30, vx: 0, vy: 40, trail: [], still: 0, ghost: 0 }]; f.k = 'drop'; f.t = 0; G.drop(); }
  // Divisórias dos baldes.
  function ball(S, b) { if (S.fin.k !== 'drop') return; for (let i = 1; i < N; i++) { const x = X0 + i * SW; G.circle(b, { x, y: Math.max(TOP - 4, Math.min(LAND, b.y)), r: 4 }, 0.4, 0); } }
  function draw(S, g, time, mini) {
    const f = S.fin, k = f.k === 'wave' ? Math.max(0, Math.min(1, f.t * 1.4 - 0.6)) : 1, dy = (1 - k) * 60; g.globalAlpha = k; g.textAlign = 'center'; g.lineJoin = 'round';
    f.slots.forEach((id, i) => {
      const q = PRIZE[id], x = X0 + i * SW, on = f.slot === i, up = on ? f.glow * 6 : 0, big = id === 'x' || id === 'c';
      g.fillStyle = INK; g.beginPath(); g.roundRect(x + 1, TOP - 2 + dy - up, SW - 2, 62, 10); g.fill(); g.fillStyle = q.c[0]; g.beginPath(); g.roundRect(x + 4, TOP + 1 + dy - up, SW - 8, 56, 8); g.fill();
      g.fillStyle = on && f.glow > 0.3 ? '#fff' : q.c[1]; g.beginPath(); g.roundRect(x + 4, TOP + 1 + dy - up, SW - 8, big ? 12 : 8, 6); g.fill();
      if (big && !on) { g.globalAlpha = k * (0.25 + 0.2 * Math.sin(time * 4)); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x + 4, TOP + 1 + dy, SW - 8, 56, 8); g.fill(); g.globalAlpha = k; }
      if (id === 'c') mini(x + SW / 2, TOP + 30 + dy - up); else { g.font = `700 ${big ? 21 : 17}px Fredoka, sans-serif`; g.lineWidth = 5; g.strokeStyle = INK; g.fillStyle = '#fff'; g.strokeText(q.txt, x + SW / 2, TOP + 40 + dy - up); g.fillText(q.txt, x + SW / 2, TOP + 40 + dy - up); }
    });
    g.globalAlpha = 1;
    if (f.k === 'aim') {
      g.setLineDash([5, 9]); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x, 46); g.lineTo(f.x, 150); g.stroke(); g.setLineDash([]);
      G.hold(f.x, 30); g.font = '700 28px Fredoka, sans-serif'; g.lineWidth = 8; g.strokeStyle = INK; g.fillStyle = '#ffdc50'; g.strokeText('Toque para soltar!', 200, 490); g.fillText('Toque para soltar!', 200, 490); g.font = '700 17px Fredoka, sans-serif'; g.lineWidth = 6; g.fillStyle = '#fff'; const s = f.drops > 1 ? `${f.drops} bolas de bônus` : 'Última bola de bônus'; g.strokeText(s, 200, 514); g.fillText(s, 200, 514);
    }
  }
  const aim = (S) => { const f = S.fin, i = f.slots.indexOf(f.slots.includes('c') ? 'c' : 'x'); return X0 + (i + 0.5) * SW; };
  return { start, step, tap, ball, draw, aim };
};
