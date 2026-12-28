// Final da fase, só quando todos os diamantes foram pegos: a mesa inteira estoura em moedas e cada bola que sobrou
// é solta de cima pelo jogador, mirando nos baldes de prêmio. Fora da Cidade, quem fecha com 3 estrelas ainda tenta a carta:
// ela aparece na própria mesa, agora vazia, e precisa ser acertada com a bola antes de o tempo acabar.
window.Final = (G) => {
  const INK = '#2b0a4a', TOP = 530, LAND = 562, X0 = 10, SW = 76, N = 5;
  const PRIZE = { s: { pts: 2000, coins: 4, txt: '2 mil', c: ['#7a4fc0', '#c9a8ff'] }, m: { pts: 5000, coins: 8, txt: '5 mil', c: ['#1a86d8', '#b8ecff'] }, x: { pts: 20000, coins: 25, txt: '20 mil', c: ['#f0a81c', '#fff3b8'] } };
  function start(S) {
    const L = S.blocks.filter((p) => !p.out).sort((a, b) => b.y - a.y), gap = Math.min(0.05, 1.5 / Math.max(1, L.length));
    S.fin = { k: 'wave', t: 0, drops: Math.min(3, S.ballsLeft + 1), all: 0, n: 0, got: 0, x: 200, wait: L.map((p, i) => ({ p, t: 0.7 + i * gap })), glow: 0, slot: -1 };
    S.fin.all = S.fin.drops; S.tab.parts = S.tab.parts.filter((o) => !'SMUWD'.includes(o.k)); S.tab.segs = S.tab.segs.filter((s) => Math.max(s[1], s[3]) < 480); S.tab.flips = [];
    S.balls = []; S.later = []; G.big('TODOS OS DIAMANTES!'); deal(S);
  }
  // O balde grande muda de lugar a cada bola.
  function deal(S) { const L = ['s', 'm', 'x', 'm', 's']; for (let i = N - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } S.fin.slots = L; S.fin.slot = -1; }
  function step(S, dt) {
    const f = S.fin; f.t += dt; f.glow = Math.max(0, f.glow - dt * 1.4);
    if (f.k === 'wave') { for (const q of f.wait) if (!q.done && f.t >= q.t) { q.done = true; G.pop(q.p); } if (f.t > 1 && f.wait.every((q) => q.done) && f.t > (f.wait.length ? f.wait[f.wait.length - 1].t : 0) + 0.7) { f.k = 'aim'; f.t = 0; } return; }
    if (f.k === 'aim') { f.x = 200 + Math.sin(f.t * 1.35 + f.n * 2) * 158; if (f.t > 9) tap(S); return; }
    if (f.k === 'card') { hunt(S, dt); return; }
    if (f.k === 'end' && f.card) { f.card.out = Math.min(1, f.card.out + dt * 1.6); return; }
    if (f.k === 'drop') {
      const b = S.balls[0]; G.roll(dt); if (!b) { f.k = 'land'; f.t = 0; return; }
      if (b.y > LAND || f.t > 9) {
        const i = Math.max(0, Math.min(N - 1, Math.floor((b.x - X0) / SW))), q = PRIZE[f.slots[i]]; f.slot = i; f.glow = 1; f.k = 'land'; f.t = 0; S.balls = []; S.score += q.pts; S.extra += q.coins; f.got += q.pts;
        G.prize(X0 + (i + 0.5) * SW, TOP + 20, q, f.slots[i]);
      }
      return;
    }
    if (f.k === 'land' && f.t > (1.1)) { f.drops--; f.n++; f.t = 0; if (f.drops > 0) { f.k = 'aim'; deal(S); } else if (G.stars() > 2 && G.hunts()) offer(S); else { f.k = 'end'; S.endT = 0.5; } }
  }
  // Altura de onde a bola cai: nas pontas, abaixo da quina da mesa.
  const high = (x) => 30 + Math.max(0, 84 - Math.min(x, 400 - x)) * 1.2;
  function tap(S) { const f = S.fin; if (f.k !== 'aim' || f.t < 0.25) return; S.balls = [{ x: f.x, y: high(f.x), vx: 0, vy: 40, trail: [], still: 0, ghost: 0 }]; f.k = 'drop'; f.t = 0; G.drop(); }

  // ---------- A carta na mesa ----------
  const HITS = [1, 1, 2, 3], TIME = 22, MORE = 5;   // acertos por raridade; segundos; segundos a mais por fuga anterior
  // Pontos folgados da mesa que os flippers enxergam, longe uns dos outros e acima do aviso de lançamento.
  function spots(S) {
    const T = S.tab, gap = (x, y) => Math.min(Math.hypot(x - S.v[0], y - S.v[1]) - 40, ...T.segs.map((s) => G.far(x, y, s) - 5), ...T.parts.filter((o) => o.k !== 'U').map((o) => (o.list ? Math.min(...o.list.map((z) => Math.hypot(z.x - x, z.y - y) - 12)) : o.path ? Math.min(...o.path.map((p) => Math.hypot(p[0] - x, p[1] - y) - 18)) : Math.hypot(Math.max(0, Math.abs(o.x - x) - (o.amp || 0)), o.y - y) - (o.k === 'c' ? 42 : o.r || 24)))), L = [];
    for (let y = 120; y <= 450; y += 15) for (let x = 65; x <= 335; x += 15) { if (T.area && x > T.area[0] - 20 && x < T.area[2] + 20 && y > T.area[1] - 20 && y < T.area[3] + 20) continue; L.push({ x, y, k: Math.min(46, gap(x, y)) - (G.sees(150, 630, x, y) ? 0 : 30) - (G.sees(250, 630, x, y) ? 0 : 30) - Math.max(0, y - 330) * 0.5 + Math.random() * 6 }); }
    L.sort((a, b) => b.k - a.k); const out = []; for (const q of L) if (out.length < 4 && out.every((z) => Math.hypot(z.x - q.x, z.y - q.y) > 90)) out.push(q); return out;
  }
  function offer(S) {
    const f = S.fin, hp = HITS[G.rarity()], L = spots(S), time = TIME + MORE * G.miss(); f.k = 'card'; f.t = 0; S.balls = []; S.dry = 0; S.saved = false; S.saveT = 0;
    f.card = { x: L[0].x, y: L[0].y, at: 0, L, hp, max: hp, time, all: time, hit: 0, cd: 0, out: 0, r: 25 };
    G.show(); G.ring(L[0].x, L[0].y, 110); S.intro = { small: '3 estrelas!', title: S.hard ? 'Pegue a carta foil' : 'Pegue a carta', goal: `Acerte a carta com a bola${hp > 1 ? ` ${hp} vezes` : ''} antes de o tempo acabar.` }; G.wait('card');
  }
  function hunt(S, dt) {
    const f = S.fin, c = f.card, q = c.L[c.at], k = Math.min(1, dt * 5); c.hit = Math.max(0, c.hit - dt * 2.4); c.cd = Math.max(0, c.cd - dt); c.x += (q.x - c.x) * k; c.y += (q.y - c.y) * k;
    if (S.ready) return; if (!S.balls.some((b) => b.up)) c.time -= dt; G.roll(dt); if (f.k !== 'card') return;
    if (!S.balls.length && S.saveT > 0 && c.time > 0) { S.saved = true; S.saveT = 0; S.intro = null; G.say('Bola salva!'); G.wait('card'); return; }
    if (!S.balls.length || c.time <= 0) { f.k = 'end'; S.balls = []; S.endT = 1.3; G.word('A carta escapou!', 200, 330, 40, '#fff'); G.bad(); }
  }
  // Acertou: a carta muda de lugar até levar todos os toques.
  function strike(S, b) {
    const f = S.fin, c = f.card; if (c.cd > 0 || !G.circle(b, c, 0.6, 280)) return false;
    c.hp--; c.hit = 1; c.cd = 0.35; G.hit(1000, c.x, c.y - 34, true); G.ring(c.x, c.y, 100); G.burst(c.x, c.y, '#ffd54a', 26); G.coinPop(c.x, c.y, 30); G.gem(10 - c.hp * 3);
    if (c.hp > 0) { c.at = (c.at + 1) % c.L.length; c.time = Math.max(c.time, 8); G.word(c.hp === 1 ? 'Só mais uma!' : 'Acertou!', 200, 540, 32, '#ffe98a'); return false; }
    f.k = 'end'; f.card = null; S.balls = []; S.endT = 0.3; G.got(c.x, c.y); return true;
  }
  function drawHunt(S, g, time, im, glow) {
    const c = S.fin.card; if (!c) return; const y = c.y + Math.sin(time * 2.6) * 4 - c.out * c.out * 460, late = c.time < 6 && !S.ready, k = 1.12 + c.hit * 0.3 + (late ? Math.abs(Math.sin(time * 9)) * 0.06 : 0);
    g.fillStyle = glow; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + time * 0.5; g.globalAlpha = 0.26 * (1 - c.out); g.beginPath(); g.moveTo(c.x, y); g.arc(c.x, y, 72, a, a + 0.28); g.fill(); } g.globalAlpha = 1;
    if (!c.out) { g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = INK; g.beginPath(); g.arc(c.x, y, 45, 0, 7); g.stroke(); g.lineWidth = 5; g.strokeStyle = late ? '#ff4d5e' : '#4dff6a'; g.beginPath(); g.arc(c.x, y, 45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.01, Math.min(1, c.time / c.all))); g.stroke(); }   // o anel é o tempo
    g.save(); g.translate(c.x, y); g.rotate(Math.sin(time * 2) * 0.08 + c.out * 3); g.scale(k * Math.max(0.1, Math.abs(Math.cos(c.hit * Math.PI))), k); g.fillStyle = INK; g.beginPath(); g.roundRect(-22, -29, 44, 58, 8); g.fill(); g.fillStyle = glow; g.beginPath(); g.roundRect(-19.5, -26.5, 39, 53, 6); g.fill(); if (im.complete && im.naturalWidth) g.drawImage(im, -17, -24, 34, 48); if (S.hard) G.holo(g, 39, 53, time); g.restore();
    if (c.max > 1 && !c.out) for (let i = 0; i < c.max; i++) { const x = c.x + (i - (c.max - 1) / 2) * 17; G.disc(g, x, y + 58, 7, INK); G.disc(g, x, y + 58, 5, i < c.max - c.hp ? '#4dff6a' : '#fff3d8'); }
  }

  // Divisórias dos baldes.
  function ball(S, b) { if (S.fin.k === 'card') return strike(S, b); if (S.fin.k !== 'drop') return false; for (let i = 1; i < N; i++) { const x = X0 + i * SW; G.circle(b, { x, y: Math.max(TOP - 4, Math.min(LAND, b.y)), r: 4 }, 0.4, 0); } return false; }
  function draw(S, g, time, im, glow) {
    const f = S.fin; if (f.k === 'card' || f.card) { drawHunt(S, g, time, im, glow); return; } if (f.k === 'end' && S.caught) return;
    const k = f.k === 'wave' ? Math.max(0, Math.min(1, f.t * 1.4 - 0.6)) : 1, dy = (1 - k) * 60; g.globalAlpha = k; g.textAlign = 'center'; g.lineJoin = 'round';
    const BCK = { s: 'bucket-purple', m: 'bucket-blue', x: 'bucket-gold' };
    const trackX = f.k === 'aim' ? f.x : f.k === 'drop' && S.balls[0] ? S.balls[0].x : -999;
    const hoverIdx = trackX > 0 ? Math.max(0, Math.min(N - 1, Math.floor((trackX - X0) / SW))) : -1;
    f.slots.forEach((id, i) => {
      const q = PRIZE[id], x = X0 + i * SW, on = f.slot === i, hov = hoverIdx === i && !on, up = on ? f.glow * 8 : hov ? 2 : 0, big = id === 'x';
      // Sombra e base 3D sólida sob cada balde
      g.fillStyle = 'rgba(6, 1, 18, .48)'; g.beginPath(); g.roundRect(x + 4, TOP + 6 + dy, SW - 8, 56, 11); g.fill();
      g.fillStyle = big ? '#7a3c06' : id === 'm' ? '#0e3c72' : '#3a1066'; g.beginPath(); g.roundRect(x + 3, TOP + 2 + dy - up * 0.5, SW - 6, 56, 10); g.fill();
      if (!Sprites.draw(g, BCK[id], x + SW / 2, TOP + 25 + dy - up, SW + 2, 66)) {
        g.fillStyle = INK; g.beginPath(); g.roundRect(x + 1, TOP - 4 + dy - up, SW - 2, 60, 11); g.fill();
        g.fillStyle = q.c[0]; g.beginPath(); g.roundRect(x + 5, TOP + dy - up, SW - 10, 52, 7.5); g.fill();
      }
      if (hov || on) {
        g.save(); g.globalAlpha = k * (on ? 0.55 * f.glow : 0.24 + 0.1 * Math.sin(time * 8));
        g.fillStyle = big ? '#fff6b8' : '#ffe89a';
        g.beginPath(); g.roundRect(x + 7, TOP + 4 + dy - up, SW - 14, 44, 7); g.fill();
        g.restore();
      } else if (big) {
        g.globalAlpha = k * (0.18 + 0.14 * Math.sin(time * 4)); g.fillStyle = '#fff6c4'; g.beginPath(); g.roundRect(x + 9, TOP + 6 + dy, SW - 18, 42, 7); g.fill(); g.globalAlpha = k;
      }
      { g.font = `700 ${big ? 21 : 17}px Fredoka, sans-serif`; g.lineWidth = 5; g.strokeStyle = INK; g.fillStyle = big ? '#fff9d6' : '#fff'; g.strokeText(q.txt, x + SW / 2, TOP + 38 + dy - up); g.fillText(q.txt, x + SW / 2, TOP + 38 + dy - up); }
    });
    g.globalAlpha = 1;
    if (f.k === 'aim') {
      g.setLineDash([5, 9]); g.strokeStyle = 'rgba(255,244,190,.66)'; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x, high(f.x) + 16); g.lineTo(f.x, high(f.x) + 120); g.stroke(); g.setLineDash([]);
      G.hold(f.x, high(f.x)); g.font = '700 28px Fredoka, sans-serif'; g.lineWidth = 8; g.strokeStyle = INK; g.fillStyle = '#ffe05a'; g.strokeText('Toque para soltar!', 200, 488); g.fillText('Toque para soltar!', 200, 488); g.font = '700 17px Fredoka, sans-serif'; g.lineWidth = 6; g.fillStyle = '#fff'; const left = S.marks[2] - S.score, s = `${f.drops > 1 ? `${f.drops} bolas de bônus` : 'Última bola'}. ${left > 0 ? `Faltam ${G.fmt(left)} para 3 estrelas` : G.hunts() ? 'Carta liberada!' : '3 estrelas!'}`; g.strokeText(s, 200, 512); g.fillText(s, 200, 512);
    }
  }
  const aim = (S) => { const f = S.fin, i = f.slots.indexOf('x'); return X0 + (i + 0.5) * SW; };
  return { start, step, tap, ball, draw, aim };
};
