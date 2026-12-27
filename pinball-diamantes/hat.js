// A carta da fase: três acertos na cartola abrem o truque do Coelho, um momento à parte em que o jogador puxa e solta
// um estilingue para acertar a carta. O truque muda a cada estágio, e a raridade define quantos acertos são precisos.
// Serve para qualquer fase: a cartola procura sozinha um lugar livre na mesa.
window.Hat = (G) => {
  const { TAU, VAULT } = G, INK = '#2b0a4a', GOLD = '#ffd54a', NEED = 3, SX = 200, SY = 590, PULL = 120, POW = 7.6, GRAV = 520;
  const TRICKS = [
    { name: 'Desvie do ônibus', back: ['#2c8a5a', '#0c3a30'] }, { name: 'Acerte por cima das ondas', back: ['#2f86d8', '#0f2f70'] }, { name: 'Quebre a redoma', back: ['#c23a54', '#4a0c20'] },
    { name: 'Ela pula de luz em luz', back: ['#7a3ed0', '#260c58'] }, { name: 'Acerte entre os lingotes', back: ['#1c9298', '#08343e'] }
  ];
  const SPOTS = [[92, 190], [200, 130], [308, 190], [200, 260]];

  // Lugar da cartola: o ponto mais folgado da mesa que os flippers enxergam.
  function make(S, stars) {
    const T = S.tab, gap = (x, y) => Math.min(Math.hypot(x - S.v[0], y - S.v[1]) - 40, ...S.blocks.map((p) => Math.hypot(p.x - x, p.y - y) - 18), ...T.segs.map((s) => G.far(x, y, s) - 5), ...T.parts.filter((o) => o.k !== 'W').map((o) => (o.list ? Math.min(...o.list.map((z) => Math.hypot(z.x - x, z.y - y) - 12)) : o.path ? Math.min(...o.path.map((p) => Math.hypot(p[0] - x, p[1] - y) - 18)) : Math.hypot(Math.max(0, Math.abs(o.x - x) - (o.amp || 0)), o.y - y) - (o.k === 'c' ? 42 : o.r || 24))));
    let best = [200, 440], top = -1e9; for (let y = 130; y <= 470; y += 10) for (let x = 70; x <= 330; x += 10) { if (T.area && x > T.area[0] - 20 && x < T.area[2] + 20 && y > T.area[1] - 20 && y < T.area[3] + 20) continue; const k = Math.min(52, gap(x, y)) - Math.abs(x - 200) * 0.03 - (G.sees(200, 630, x, y) ? 0 : 60); if (k > top) { top = k; best = [x, y]; } }
    return { x: best[0], y: best[1], got: Math.min(NEED - 1, stars), hit: 0, cd: 0, tries: 0 };
  }
  function step(S, g) { const h = S.hat; if (h) { h.cd = Math.max(0, h.cd - g); h.hit = Math.max(0, h.hit - g * 3); } }
  function ball(S, b, dt) {
    const h = S.hat; if (!h || S.caught || S.over || S.open || b.ghost > 0) return false; const dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy);
    if (d < 84 && d > 1 && !h.cd) { b.vx += dx / d * 620 * dt; b.vy += dy / d * 620 * dt; }   // puxa de leve quem passa perto
    if (d > 32) return false;
    if (h.cd > 0 || h.got < NEED - 1) { if (G.circle(b, { x: h.x, y: h.y, r: 21 }, 0.6, 300) && !h.cd) { h.got++; h.cd = 0.5; h.hit = 1; G.hit(300, h.x, h.y - 34, true); G.ring(h.x, h.y, 60); G.coinPop(h.x, h.y - 10, 12); G.gem(h.got * 3); G.word(h.got === NEED - 1 ? 'Só mais uma!' : `Cartola ${h.got}/${NEED}`, 200, 540, 30, '#ffe98a'); } return false; }
    h.got = NEED; h.tries++; begin(S, b); return true;
  }
  const target = (S) => (S.hat && !S.caught && !S.open ? [S.hat] : []);

  // ---------- O truque ----------
  function begin(S, b) {
    const rar = G.rarity(S), hp = [1, 2, 2, 3][rar] + (S.stage === 2 ? 1 : 0), ease = Math.min(3, S.hat.tries - 1);
    S.held = b; b.x = S.hat.x; b.y = S.hat.y; b.vx = b.vy = 0; b.trail = [];
    S.trick = { k: 'in', t: 0, all: 0, st: S.stage, hp, max: hp, shots: hp + 2 + (ease > 0 ? 1 : 0), v: (0.85 + rar * 0.14) * (1 - ease * 0.12), from: [S.hat.x, S.hat.y], x: S.hat.x, y: S.hat.y, b: null, drag: null, ang: 0, hit: 0, cd: 0, spot: 1, next: 2, spotT: 0, pops: [110, 200, 290].map((x) => ({ x, y: 330, on: true })), dome: S.stage === 2 };
    G.card(); G.big('Truque do Coelho!'); G.ring(S.hat.x, S.hat.y, 90);
  }
  // Onde a carta está em cada truque.
  function goal(q) {
    const t = q.all * q.v; if (q.st === 0) return [200 + Math.sin(t * 1.15) * 128, 180]; if (q.st === 1) return [200 + Math.sin(t * 0.85) * 120, 200 + Math.sin(t * 1.9) * 58]; if (q.st === 2) return [200 + Math.sin(t * 0.8) * 92, 190]; if (q.st === 3) return SPOTS[q.spot]; return [200 + Math.sin(t * 0.6) * 60, 200];
  }
  const guard = (q) => { const t = q.all * q.v; return q.st === 0 ? [{ x: 200 + Math.sin(t * 0.9 + 2) * 120, y: 312, w: 88, h: 30 }] : q.st === 4 ? [0, 1, 2].map((i) => ({ x: q.x + Math.cos(t * 1.1 + i * TAU / 3) * 66, y: q.y + Math.sin(t * 1.1 + i * TAU / 3) * 66, r: 14 })) : q.st === 1 ? q.pops.filter((z) => z.on).map((z, i) => ({ z, x: z.x, y: z.y + Math.sin(t * 2 + i * 2) * 10, r: 20 })) : []; };
  // Mira: vetor do puxão, limitado. Pelo teclado, as setas giram e o espaço solta.
  function pull(q) { if (q.drag) { const dx = q.drag[0] - q.at[0], dy = q.drag[1] - q.at[1], d = Math.hypot(dx, dy), k = Math.min(1, PULL / (d || 1)); return [dx * k, dy * k]; } return null; }
  function shoot(q, dx, dy) {
    if (q.k !== 'aim') return; if (Math.hypot(dx, dy) < 26 || dy < 12) { q.drag = null; return; }
    q.b = { x: SX + dx * 0.6, y: SY + dy * 0.6, vx: -dx * POW, vy: -dy * POW, trail: [], ghost: 0 }; q.drag = null; q.k = 'fly'; q.t = 0; q.shots--; q.used = true; G.shot();
  }
  const down = (S, x, y) => { const q = S.trick; if (q && q.k === 'aim') { q.at = [x, y]; q.drag = [x, y]; } };
  const move = (S, x, y) => { const q = S.trick; if (q && q.drag) q.drag = [x, y]; };
  const up = (S) => { const q = S.trick, p = q && pull(q); if (p) shoot(q, p[0], p[1]); };
  const key = (S) => { const q = S.trick; if (q && q.k === 'aim') shoot(q, -Math.sin(q.ang) * PULL, Math.cos(q.ang) * PULL); };
  function play(S, dt, turn) {
    const q = S.trick; q.t += dt; q.all += dt; q.cd = Math.max(0, q.cd - dt); q.hit = Math.max(0, q.hit - dt * 2.2); q.ang = Math.max(-1, Math.min(1, q.ang + turn * dt * 1.2));
    if (q.st === 3) { q.spotT += dt * q.v; if (q.spotT > 1.7) { q.spotT = 0; q.spot = q.next; do q.next = Math.floor(Math.random() * SPOTS.length); while (q.next === q.spot); } }
    const [x, y] = goal(q), k = q.k === 'in' ? Math.min(1, q.t * 0.9) ** 2 * 0.25 : Math.min(1, dt * (q.st === 3 ? 14 : 9)); q.x += (x - q.x) * k; q.y += (y - q.y) * k;
    if (q.k === 'in') { if (q.t > 1.1) { q.k = 'aim'; q.t = 0; } return; }
    if (q.k === 'fly') {
      const b = q.b, n = Math.ceil(dt * 240); b.trail.push([b.x, b.y]); if (b.trail.length > 12) b.trail.shift();
      for (let i = 0; i < n; i++) {
        const h = dt / n; b.vy += GRAV * h; b.x += b.vx * h; b.y += b.vy * h;
        if (b.x < 18) { b.x = 18; b.vx = Math.abs(b.vx) * 0.85; } if (b.x > 382) { b.x = 382; b.vx = -Math.abs(b.vx) * 0.85; } if (b.y < 18) { b.y = 18; b.vy = Math.abs(b.vy) * 0.6; }
        for (const o of guard(q)) if (o.w ? G.rect(b, o, 0.6, 160) : G.circle(b, o, 0.6, 160)) { if (o.z) { o.z.on = false; G.fx('bolha', true, 2); G.burst(o.x, o.y, '#bff3ff', 14); } else G.fx('steel', false, 1); }
        if (!q.cd && Math.hypot(b.x - q.x, b.y - q.y) < 36) { G.circle(b, { x: q.x, y: q.y, r: 27 }, 0.5, 220); if (strike(S, q)) return; }
      }
      if (b.y > 740 || q.t > 4) { q.b = null; q.t = 0; if (q.shots > 0) { q.k = 'aim'; q.pops.forEach((z) => { z.on = true; }); } else { q.k = 'lose'; G.word('A carta fugiu!', 200, 430, 38, '#fff'); G.bad(); } }
      return;
    }
    if (q.k === 'win' && q.t > 0.45) { S.trick = null; G.got(q.x, q.y); return; }
    if (q.k === 'lose') { q.y -= q.t * 14; if (q.t > 1.1) { S.trick = null; S.hat.got = 1; G.back(); } }
  }
  function strike(S, q) {
    q.hp--; q.cd = 0.45; q.hit = 1; G.hit(1000, q.x, q.y - 40, true); G.ring(q.x, q.y, 110); G.burst(q.x, q.y, GOLD, 22); G.coinPop(q.x, q.y, 30); G.gem(10 - q.hp * 2); G.freeze(0.09);
    if (q.dome) { q.dome = false; G.fx('vidro', true, 3); G.word('A redoma quebrou!', 200, 430, 32, '#ffe98a'); return false; }
    if (q.hp > 0) { G.word(q.hp === 1 ? 'Só mais uma!' : 'Acertou!', 200, 430, 36, '#ffe98a'); return false; }
    q.k = 'win'; q.t = 0; q.b = null; return true;
  }

  // ---------- Desenho ----------
  function hat(g, z, lit) {   // cartola de boca para cima
    g.save(); g.scale(z, z); g.lineJoin = 'round'; g.beginPath(); g.moveTo(-17, -10); g.lineTo(-13, 17); g.quadraticCurveTo(0, 23, 13, 17); g.lineTo(17, -10); g.closePath(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#7a35d2'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#9a5cf0'; g.fillRect(-17, -12, 9, 36); g.fillStyle = GOLD; g.fillRect(-20, 6, 40, 6); g.restore();
    for (const [w, h, c] of [[27, 9, INK], [24.5, 6.6, '#8a45e0'], [17, 4, lit ? '#ffe98a' : '#1a0530']]) { g.fillStyle = c; g.beginPath(); g.ellipse(0, -11, w, h, 0, 0, TAU); g.fill(); } g.restore();
  }
  function card(g, im, x, y, k, rot, glow, flat = 1) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(k * Math.max(0.12, Math.abs(flat)), k); g.fillStyle = INK; g.beginPath(); g.roundRect(-22, -29, 44, 58, 8); g.fill(); g.fillStyle = glow; g.beginPath(); g.roundRect(-19.5, -26.5, 39, 53, 6); g.fill(); if (im.complete && im.naturalWidth) g.drawImage(im, -17, -24, 34, 48); g.restore(); }
  function draw(S, g, im, glow, time) {
    const h = S.hat; if (!h || S.caught) return; const n = h.got, near = n === NEED - 1, z = 1 + h.hit * 0.3;
    if (near) { g.fillStyle = '#ffe98a'; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + time * 0.6; g.globalAlpha = 0.3; g.beginPath(); g.moveTo(h.x, h.y); g.arc(h.x, h.y, 44, a, a + 0.36); g.fill(); } g.globalAlpha = 1; }
    card(g, im, h.x, h.y - 16 - n * 6 - Math.abs(Math.sin(time * 2.4)) * (near ? 5 : 2), 0.62, Math.sin(time * 3) * 0.08, glow); g.save(); g.translate(h.x, h.y); hat(g, z, near); g.restore();
    for (let i = 0; i < NEED; i++) { G.disc(g, h.x - 14 + i * 14, h.y + 30, 6, INK); G.disc(g, h.x - 14 + i * 14, h.y + 30, 4.2, i < n ? '#4dff6a' : '#fff3d8'); }
  }
  function text(g, s, x, y, size, c = '#fff') { g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * 0.34; g.strokeStyle = INK; g.fillStyle = c; g.strokeText(s, x, y); g.fillText(s, x, y); }
  function scene(S, g, im, glow, time, still) {
    const q = S.trick, T = TRICKS[q.st], inn = q.k === 'in' ? Math.min(1, q.t * 2.4) : 1; g.save(); g.globalAlpha = inn; g.textAlign = 'center'; g.lineJoin = 'round';
    const f = g.createRadialGradient(200, 230, 40, 200, 300, 460); f.addColorStop(0, T.back[0]); f.addColorStop(1, T.back[1]); g.fillStyle = f; g.fillRect(0, 0, 400, 720);
    // Holofotes seguem a carta
    g.fillStyle = '#fff'; for (const x of [40, 360]) { g.globalAlpha = 0.1 * inn; g.beginPath(); g.moveTo(x - 6, 720); g.lineTo(q.x - 58, q.y); g.lineTo(q.x + 58, q.y); g.lineTo(x + 6, 720); g.fill(); } g.globalAlpha = inn;
    // Cortina do palco
    for (const m of [0, 1]) { g.save(); if (m) { g.translate(400, 0); g.scale(-1, 1); } for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? '#8a45e0' : '#6a2bb0'; g.beginPath(); g.moveTo(i * 15 - 2, 0); g.lineTo(i * 15 + 16, 0); g.quadraticCurveTo(i * 9 + 6, 300, i * 5 + 6, 720); g.lineTo(-2, 720); g.fill(); } g.restore(); }
    for (let i = 0; i < 8; i++) { g.fillStyle = INK; g.beginPath(); g.arc(25 + i * 50, 0, 29, 0, TAU); g.fill(); g.fillStyle = i % 2 ? '#8a45e0' : '#6a2bb0'; g.beginPath(); g.arc(25 + i * 50, 0, 26, 0, TAU); g.fill(); } for (let i = 1; i < 8; i++) { G.disc(g, i * 50, 10, 6, INK); G.disc(g, i * 50, 10, 4, GOLD); }
    // Raridade alta brilha mais
    g.fillStyle = glow; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + time * 0.4; g.globalAlpha = 0.18 * inn; g.beginPath(); g.moveTo(q.x, q.y); g.arc(q.x, q.y, 84, a, a + 0.26); g.fill(); } g.globalAlpha = inn;
    if (q.st === 3) SPOTS.forEach(([x, y], i) => { g.globalAlpha = (i === q.spot ? 0.4 : i === q.next && q.spotT > 0.8 ? 0.28 : 0.1) * inn; g.fillStyle = '#ffe98a'; g.beginPath(); g.ellipse(x, y + 8, 46, 50, 0, 0, TAU); g.fill(); g.globalAlpha = inn; });
    if (q.st === 1) for (let k = 0; k < 2; k++) { g.fillStyle = k ? 'rgba(190,240,255,.22)' : 'rgba(120,210,255,.2)'; g.beginPath(); g.moveTo(0, 720); for (let x = 0; x <= 400; x += 10) g.lineTo(x, 356 + k * 26 + Math.sin(x * 0.03 + time * (1 + k)) * 9); g.lineTo(400, 720); g.fill(); }
    card(g, im, q.x, q.y, 1.15 * (q.k === 'in' ? 0.5 + inn * 0.5 : 1) * (1 + q.hit * 0.25), Math.sin(time * 2.2) * 0.1 + q.hit * Math.sin(q.hit * 20) * 0.3, glow, Math.cos(q.hit * Math.PI * 2));
    if (q.dome) { g.fillStyle = 'rgba(200,240,255,.28)'; g.strokeStyle = '#eaf9ff'; g.lineWidth = 4; g.beginPath(); g.arc(q.x, q.y - 4, 44, Math.PI, 0); g.lineTo(q.x + 44, q.y + 42); g.lineTo(q.x - 44, q.y + 42); g.closePath(); g.fill(); g.stroke(); g.fillStyle = GOLD; g.beginPath(); g.roundRect(q.x - 50, q.y + 38, 100, 9, 4); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(q.x, q.y - 4, 34, Math.PI * 1.1, Math.PI * 1.4); g.stroke(); }
    for (const o of guard(q)) {
      if (q.st === 0) { g.fillStyle = INK; g.beginPath(); g.roundRect(o.x - 47, o.y - 18, 94, 36, 9); g.fill(); g.fillStyle = '#ff8a3a'; g.beginPath(); g.roundRect(o.x - 44, o.y - 15, 88, 30, 7); g.fill(); g.fillStyle = '#fff3d8'; for (let i = 0; i < 5; i++) g.fillRect(o.x - 38 + i * 16, o.y - 10, 11, 10); for (const d of [-26, 26]) { G.disc(g, o.x + d, o.y + 16, 7, INK); G.disc(g, o.x + d, o.y + 16, 3, '#c9b8e8'); } }
      else if (q.st === 1) { G.disc(g, o.x, o.y, 21, '#eaf9ff'); G.disc(g, o.x, o.y, 18, '#5cc0f0'); G.disc(g, o.x - 6, o.y - 7, 5, '#fff'); }
      else { g.save(); g.translate(o.x, o.y); g.fillStyle = INK; g.beginPath(); g.roundRect(-19, -11, 38, 22, 5); g.fill(); g.fillStyle = '#f0a81c'; g.beginPath(); g.roundRect(-16, -8, 32, 16, 3); g.fill(); g.fillStyle = '#fff3b8'; g.fillRect(-13, -6, 26, 4); g.restore(); }
    }
    G.coelho(66, 652 - (q.hit > 0 ? Math.sin(q.hit * 9) * 9 : 0), 0.82 + q.hit * 0.12);   // o Coelho assiste e pula a cada acerto
    // Acertos que faltam
    for (let i = 0; i < q.max; i++) { const x = 200 + (i - (q.max - 1) / 2) * 26; G.disc(g, x, 58, 10, INK); G.disc(g, x, 58, 7.5, i < q.max - q.hp ? '#4dff6a' : '#fff3d8'); }
    // Estilingue: garfo dourado, elástico e bola
    const p = pull(q) || (q.k === 'aim' && q.ang ? [-Math.sin(q.ang) * PULL, Math.cos(q.ang) * PULL] : [0, 0]), bx = SX + p[0] * 0.6, by = SY + p[1] * 0.6, fork = (w, c) => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.beginPath(); g.moveTo(SX, 712); g.lineTo(SX, 652); g.quadraticCurveTo(SX - 46, 640, SX - 44, 588); g.moveTo(SX, 652); g.quadraticCurveTo(SX + 46, 640, SX + 44, 588); g.stroke(); };
    const band = (x, c, w) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x, 590); g.lineTo(q.k === 'aim' ? bx : SX, q.k === 'aim' ? by : SY + 6); g.stroke(); };
    band(SX + 44, INK, 9); band(SX + 44, '#ff5a7a', 5); fork(20, INK); fork(13, '#b8700f'); fork(8, GOLD);
    if (q.k === 'aim') {
      if (Math.hypot(...p) >= 26 && p[1] >= 12) { let x = bx, y = by, vx = -p[0] * POW, vy = -p[1] * POW; for (let i = 0; i < 44; i++) { vy += GRAV * 0.016; x += vx * 0.016; y += vy * 0.016; if (x < 18 || x > 382) vx *= -0.85; if (i % 4 === 3) G.disc(g, x, y, 5 - i * 0.06, `rgba(255,255,255,${0.95 - i * 0.017})`); } }
      G.ballAt(bx, by);
    }
    band(SX - 44, INK, 9); band(SX - 44, '#ff5a7a', 5);
    if (q.b) { q.b.trail.forEach(([x, y], i, a) => { g.globalAlpha = i / a.length * 0.7; G.disc(g, x, y, 9 * i / a.length, ['#ff3d5f', '#ff9f1a', '#ffe98a'][Math.min(2, Math.floor(i / a.length * 3))]); }); g.globalAlpha = 1; G.ballAt(q.b.x, q.b.y); }
    for (let i = 0; i < q.shots - (q.k === 'aim' ? 1 : 0); i++) { G.disc(g, 300 + i * 20, 690, 8, INK); G.disc(g, 300 + i * 20, 690, 6, '#dfe6f5'); }
    if (q.k === 'aim' && !q.drag) {
      text(g, 'Puxe e solte!', 200, 470, 36, '#ffdc50'); text(g, T.name, 200, 500, 19);
      if (!q.used) { const k = still ? 0.6 : (time * 0.7) % 1, y = SY + 14 + Math.min(1, k * 1.6) * 62; g.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 0.95; G.disc(g, SX, y, 17, INK); G.disc(g, SX, y, 13.5, '#fff'); poly3(g, SX, y); g.globalAlpha = 1; }
    }
    g.restore();
  }
  const poly3 = (g, x, y) => { g.fillStyle = INK; g.beginPath(); g.moveTo(x, y + 7); g.lineTo(x - 6, y - 3); g.lineTo(x + 6, y - 3); g.fill(); };
  // Para os robôs de teste: tiro direto com erro de mira.
  const auto = (S, err) => { const q = S.trick; if (!q || q.k !== 'aim') return; const a = Math.atan2(q.x - SX, SY - q.y) + (Math.random() - 0.5) * err; shoot(q, -Math.sin(a) * PULL, Math.cos(a) * PULL); };
  return { NEED, make, step, ball, target, draw, play, scene, down, move, up, key, auto };
};
