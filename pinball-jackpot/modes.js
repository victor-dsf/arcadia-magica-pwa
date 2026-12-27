// As mesas: o que existe entre os flippers e o cofre. A ação do dedo fica em actions.js.
// Regra comum: uma bola só, caminho livre e reação grande a cada batida.
// S.f (0 a 5) é o nível da fase: cada nível liga uma novidade descrita em `news`.
// Contrato: init, step(g), ball(b, strong), targets(), strike(alvo), blast(x, y, r), clear(), draw(ctx).
// Captura (S.pet): capture(S, q) prepara, e a própria mesa chama G.caught() quando a carta é ganha.
window.Modes = (G) => {
  const { W, VAULT, TAU } = G;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- A: Trilhos de Ouro. Rampas que levam a bola em passeio e devolvem no flipper ----------
  const curve = (pts) => {   // Catmull-Rom amostrada por distância
    const raw = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
      for (let t = 0; t < 1; t += 0.04) raw.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
    }
    const out = [raw[0]]; let acc = 0;
    for (let i = 1; i < raw.length; i++) { acc += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]); if (acc >= 4) { out.push(raw[i]); acc = 0; } }
    return out;
  };
  const flipX = (pts) => pts.map(([x, y]) => [W - x, y]);
  const RAILS = [], POCKETS = [];   // refeitos a cada rodada a partir da planta (S.L)
  const route = {
    L: (x, y) => [[x, y], [48, y - 82], [44, 150], [92, 58], [200, 40], [308, 58], [358, 150], [362, 300], [366, 420], [340, 500]],
    R: (x, y) => flipX(route.L(W - x, y)),
    M: (s, ex, [x, y]) => [[0, 118], [46, 68], [72, 0], [46, -62], [0, -78], [-60, -54], [-76, 6], [-70, 82]].map(([a, b]) => [x + a * s, y + b]).concat([[(x - 70 * s + ex) / 2, (y + 82 + 496) / 2 + 20], [ex, 496]]),
    H: (x, y, w, ex) => [[x, y], [x - w * 0.06, y - 75], [x + w * 0.06, y - 145], [x + w * 0.5, y - 172], [x + w * 0.96, y - 142], [x + w * 1.02, y - 60], [x + w * 0.94, y + 30], [ex, 496]]
  };
  const lay = (S) => { RAILS.splice(0, 9, ...(S.L.r || []).map(([t, ...q], i) => { const p = route[t](...q, S.L.v); return { i, path: curve(p), x: p[0][0], y: p[0][1], r: 32 }; })); };
  const rails = {
    id: 'a', name: 'Trilhos', hint: 'Mande a bola nas rampas. A rampa acesa vale o triplo.', need: (l, act) => 13 + l * 1.4 + act * 4,
    news: ['', 'uma terceira rampa, em volta do Coelho', 'joias soltas pela mesa', 'a rampa acesa muda sozinha', 'passe em todas as rampas para a Volta Completa', ''],
    goal: 'Cada rampa abre um cadeado da carta.', time: 32,
    avail: () => RAILS,
    capture(S, q) { q.locks = this.avail(S).map((R) => ({ i: R.i, open: false })); for (let k = 0; k < Math.min(q.miss, q.locks.length - 1); k++) q.locks[k].open = true; S.chain = 0; },
    unlock(S, R) {
      const q = S.pet, L = q.locks.find((z) => z.i === R.i); if (S.endT || !L || L.open) return;
      L.open = true; const left = q.locks.filter((z) => !z.open).length; G.petHit(left ? left === 1 ? 'Falta um cadeado!' : 'Cadeado aberto!' : ''); if (!left) G.caught();
    },
    init(S) { lay(S); S.tour = new Set(); S.litT = 5; S.lit = 0; S.chain = 0; S.chainT = 0; S.ride = 0; S.loot = S.f < 2 || (S.mix && S.M.has('b')) ? [] : JEWELS.filter(([x, y]) => G.free(x, y, 24) && !RAILS.some((R) => R.path.some(([a, b]) => Math.hypot(a - x, b - y) < 24))).map(([x, y], i) => ({ x, y, c: i % 4, dead: 0 })); S.railPop = RAILS.map(() => 0); },
    step(S, g) {
      if (S.chainT > 0 && !S.balls.some((b) => b.rail)) { S.chainT -= g; if (S.chainT <= 0) S.chain = 0; }
      if (S.f >= 3 && !S.pet && !S.balls.some((b) => b.rail)) { S.litT -= g; if (S.litT <= 0) { S.litT = 5; S.lit = (S.lit + 1) % RAILS.length; S.railPop[S.lit] = 1; G.sound(2); } }
      S.railPop = S.railPop.map((v) => Math.max(0, v - g * 3));
      for (const q of S.loot) q.dead = Math.max(0, q.dead - g);
      for (const b of S.balls) {
        if (!b.rail) continue;
        const R = RAILS[b.rail.i], old = Math.floor(b.rail.s / 6); b.rail.s += b.rail.v * g / 4;
        for (let k = old + 1; k <= Math.floor(b.rail.s / 6); k++) if (k * 6 < R.path.length) { const [x, y] = R.path[k * 6]; G.coinPop(x, y); G.sound(Math.min(9, k * 10 / (R.path.length / 6))); S.score += 10 * S.mult; }
        const n = Math.min(R.path.length - 1, Math.floor(b.rail.s)); [b.x, b.y] = R.path[n]; b.vx = b.vy = 0;
        if (n < R.path.length - 1) continue;
        const left = b.x < 200; b.rail = null; b.railCd = 0.5; b.vx = left ? 70 : -70; b.vy = 90; b.trail = []; b.comet = 0; G.mark(0.8);
      }
    },
    enter(S, b, R) {
      const lit = S.lit === R.i, fire = b.comet > 0; S.chain++; S.chainT = 6; S.railPop[R.i] = 1;
      b.rail = { i: R.i, s: 0, v: 540 + Math.min(4, S.chain) * 50 }; b.ghost = 0;
      if (S.pet) { this.unlock(S, R); return; }
      G.gain((lit ? 3 : 1) + Math.min(3, S.chain - 1) + (fire ? 2 : 0), R.x, R.y); G.hit(200 * S.chain * (lit ? 3 : 1), R.x, R.y - 24);
      G.quake(4 + S.chain); G.ring(R.x, R.y, 70); G.burst(R.x, R.y, '#ffd54a', 16);
      G.word(S.chain > 1 ? `Combo x${S.chain}!` : lit ? 'Rampa acesa!' : 'Boa!', 200, 430, 28 + Math.min(5, S.chain) * 4, ['#fff', '#a8f3ff', '#7dffb0', '#ffe98a', '#ff9f1a'][Math.min(4, S.chain - 1)]);
      if (S.chain % 3 === 0) G.power(R.x, R.y);
      if (lit) { S.lit = (S.lit + 1 + (RAILS.length > 2 ? Math.floor(Math.random() * 2) : 0)) % RAILS.length; S.litT = 5; }
      if (S.f >= 4 && RAILS.length > 1) { S.tour.add(R.i); if (S.tour.size === RAILS.length) { S.tour.clear(); G.word('Volta completa!', 200, 430, 42, '#ffe98a'); G.gain(9, R.x, R.y); G.coinPop(200, 300, 24); G.fanfare(); } }
    },
    ball(S, b) {
      if (b.rail) return;
      if (!b.railCd) for (const R of this.avail(S)) if (Math.hypot(b.x - R.x, b.y - R.y) < R.r && (b.vy < -40 || b.comet > 0)) return this.enter(S, b, R);
      if (!S.pet) for (const q of S.loot) if (!q.dead && Math.hypot(b.x - q.x, b.y - q.y) < 21) { q.dead = 7; G.hit(40, q.x, q.y - 10); G.gain(0.5, q.x, q.y); G.burst(q.x, q.y, G.GEMS[q.c][0], 10); }
    },
    targets(S) { return S.pet ? this.avail(S).filter((R) => !S.pet.locks.find((z) => z.i === R.i).open) : this.avail(S); },
    strike(S, q) { if (S.pet) return this.unlock(S, q); if (S.f >= 4) S.tour.add(q.i); G.gain(1.5, q.x, q.y); G.hit(150, q.x, q.y); G.burst(q.x, q.y, '#ffd54a', 14); S.railPop[q.i] = 1; },
    blast(S, x, y, r) { for (const q of S.loot) if (!q.dead && Math.hypot(q.x - x, q.y - y) < r * 1.6) { q.dead = 7; G.gain(0.5, q.x, q.y); G.burst(q.x, q.y, G.GEMS[q.c][0], 10); } G.gain(1.5, x, y); },
    clear() {},
    draw(S, ctx) {
      const T = G.clock();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = S.open ? 0.35 : 1;
      const lit = (R) => (S.pet ? !S.pet.locks.find((z) => z.i === R.i).open : S.lit === R.i), list = this.avail(S);
      for (const R of list) {
        const hot = lit(R) || S.balls.some((b) => b.rail && b.rail.i === R.i), line = () => { ctx.beginPath(); for (let i = 5; i < R.path.length; i += 2) ctx.lineTo(...R.path[i]); ctx.stroke(); };
        ctx.lineWidth = 25; ctx.strokeStyle = 'rgba(38,4,66,.22)'; line();
        ctx.lineWidth = 21; ctx.strokeStyle = hot ? '#ffd54a' : '#d9a032'; line();
        ctx.lineWidth = 14; ctx.strokeStyle = hot ? '#d81f44' : '#4a1c7c'; line();
        const shift = (T * (hot ? 26 : 8)) % 12;
        for (let i = 8 + shift; i < R.path.length - 2; i += 12) { const [x, y] = R.path[Math.floor(i)]; if (hot) G.coin(x, y, 0.55); else G.disc(ctx, x, y, 1.8, 'rgba(255,255,255,.85)'); }
      }
      for (const R of list) {   // bocas por cima de todos os trilhos
        const hot = lit(R) || S.balls.some((b) => b.rail && b.rail.i === R.i);
        const k = 1 + S.railPop[R.i] * 0.4 + (hot ? Math.sin(T * 8) * 0.06 : 0);
        ctx.save(); ctx.translate(R.x, R.y); ctx.scale(k, k);
        G.disc(ctx, 0, 0, 27, '#2b0a4a'); G.disc(ctx, 0, 0, 24, '#9a5a0c'); G.disc(ctx, 0, 0, 22.5, hot ? '#fff3b8' : '#e0921a'); G.disc(ctx, 0, 0, 17, hot ? '#e8274f' : '#5a1f9a');
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; for (const dy of [-3, 6]) { ctx.beginPath(); ctx.moveTo(-8, dy + 3); ctx.lineTo(0, dy - 5); ctx.lineTo(8, dy + 3); ctx.stroke(); }
        if (S.f >= 4 && !S.pet && S.tour.has(R.i)) G.star(19, -19, 9, '#ffe98a');
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (S.pet) S.pet.locks.forEach((z, i, L) => G.lock(S.pet.x + (i - (L.length - 1) / 2) * 27, S.pet.y + 34, z.open));
      else for (const q of S.loot) if (!q.dead) G.gem(q.c, q.x, q.y + Math.sin(T * 4 + q.x) * 2, 0.95);
    }
  };
  const JEWELS = [[86, 240], [314, 240], [276, 316], [262, 416], [88, 440], [312, 440], [170, 126], [230, 126]];

  // ---------- B: Sinuca de Joias. A bola espalha as joias; elas caem nas caçapas e no cofre ----------
  const pool = {
    id: 'b', name: 'Sinuca', hint: 'Jogue as joias nas caçapas. No cofre, valem o dobro.', need: (l, act) => 24 + l * 3 + act * 7,
    news: ['', 'dez joias por rodada', 'a joia com estrela solta o poder da carta', 'as caçapas se mexem', 'a caçapa acesa vale o triplo', ''],
    goal: 'Empurre a carta até uma caçapa.', time: 28,
    capture(S, q) { S.jewels = []; q.vx = 0; q.vy = 60; q.free = false; q.w = 56; q.h = 78; q.r = 34; },
    pocket(S, q) {   // a carta desliza como um disco pesado
      q.x += q.vx * S.dt; q.y += q.vy * S.dt; const f = Math.exp(-0.9 * S.dt); q.vx *= f; q.vy *= f;
      if (q.x < 44 || q.x > W - 44) { q.x = Math.max(44, Math.min(W - 44, q.x)); q.vx *= -0.8; }
      if (q.y < 60 || q.y > 440) { q.y = Math.max(60, Math.min(440, q.y)); q.vy *= -0.8; }
      for (const p of POCKETS) { const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1; if (q.free && d < 62 + q.miss * 14) { q.vx += dx / d * 700 * S.dt; q.vy += dy / d * 700 * S.dt; } if (q.free && d < 34) { p.pop = 1; G.ring(p.x, p.y, 90); return G.caught(); } }
    },
    init(S) { POCKETS.splice(0, 9, ...S.L.k.map(([x, y]) => ({ x, y, y0: y, r: 24, pop: 0 }))); S.hotP = 0; S.hotT = 6; S.jewels = []; S.rackT = 0.2; S.pocketN = 0; S.pocketT = 0; S.total = 0; },
    rack(S) {   // triângulo de sinuca apontado para os flippers
      let n = 0;
      for (let row = 0; row < (S.f < 1 ? 3 : 4); row++) for (let i = 0; i <= row; i++) S.jewels.push({ x: S.L.rk[0] + (i - row / 2) * 31, y: S.L.rk[1] - row * 28, vx: 0, vy: 0, r: 13.5, c: (row + i * 2) % 4, t: -n++ * 0.035, rot: 0, age: 0, power: S.f >= 2 && row === 2 && i === 1, home: null });
      G.word('Nova rodada de joias!', 200, 480, 24);
    },
    step(S, g) {
      S.pocketT -= g; if (S.pocketT <= 0) S.pocketN = 0;
      S.hotT -= g; if (S.hotT <= 0) { S.hotT = 6; S.hotP = (S.hotP + 1 + Math.floor(Math.random() * 3)) % 4; }
      POCKETS.forEach((p, i) => { p.pop = Math.max(0, p.pop - g * 4); if (S.f >= 3 && !S.mix) p.y = p.y0 + Math.sin(S.time * 0.9 + i * 1.6) * 26; });
      if (S.pet) { S.dt = g; if (!S.endT) this.pocket(S, S.pet); return; }
      if (!S.open && !S.pet && S.jewels.length <= 1) { S.rackT -= g; if (S.rackT <= 0) { this.rack(S); S.rackT = 0.7; } }
      const J = S.jewels, n = Math.max(1, Math.ceil(g * 120)), h = g / n;
      for (let k = 0; k < n; k++) {
        for (const q of J) {
          q.t += h; if (q.t < 0) continue;
          q.age += h;
          if (q.home) { const dx = q.home.x - q.x, dy = q.home.y - q.y, d = Math.hypot(dx, dy) || 1; q.vx = dx / d * 760; q.vy = dy / d * 760; }
          else {
            const f = Math.exp(-0.75 * h); q.vx *= f; q.vy *= f;
            // As bordas puxam; joia parada há muito tempo escorrega sozinha.
            for (const p of [...POCKETS, VAULT]) { const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1, far = p === VAULT ? 74 : 62; if (d < far) { q.vx += dx / d * 900 * h; q.vy += dy / d * 900 * h; } }
            if (q.age > 9) { const p = this.best(q); q.vx += Math.sign(p.x - q.x) * 40 * h; q.vy += Math.sign(p.y - q.y) * 40 * h; }
          }
          q.x += q.vx * h; q.y += q.vy * h; q.rot += q.vx * h * 0.02;
          if (!q.home) {
            if (q.x < 24 || q.x > W - 24) { q.x = Math.max(24, Math.min(W - 24, q.x)); q.vx *= -0.85; }
            if (q.y < 40 || q.y > 462) { q.y = Math.max(40, Math.min(462, q.y)); q.vy *= -0.85; }
            for (const o of S.obs) if (G.touch(o, q, q.r)) o.hit = Math.max(o.hit, 0.4);
            if (S.mix && S.reels && S.M.has('c')) for (const r of S.reels) G.touch({ k: 'x', x: r.x, y: r.y, w: r.w, h: r.h, r: 0 }, q, q.r);
            for (const m of G.BUMPERS) { const dx = q.x - m.x, dy = q.y - m.y, d = Math.hypot(dx, dy) || 1; if (d < m.r + q.r) { q.x = m.x + dx / d * (m.r + q.r); q.y = m.y + dy / d * (m.r + q.r); const v = Math.max(260, Math.hypot(q.vx, q.vy) * 0.9); q.vx = dx / d * v; q.vy = dy / d * v; m.hit = 1; G.sound(4); } }
          }
          if (Math.hypot(q.x - VAULT.x, q.y - VAULT.y) < VAULT.r + 4) this.sink(S, q, VAULT); else for (const p of POCKETS) if (Math.hypot(q.x - p.x, q.y - p.y) < 21) { this.sink(S, q, p); break; }
        }
        for (let a = 0; a < J.length; a++) for (let b = a + 1; b < J.length; b++) {
          const p = J[a], q = J[b]; if (p.done || q.done || p.home || q.home || p.t < 0 || q.t < 0) continue;
          const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, o = p.r + q.r - d; if (o <= 0) continue;
          const nx = dx / d, ny = dy / d, v = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny;
          p.x -= nx * o / 2; p.y -= ny * o / 2; q.x += nx * o / 2; q.y += ny * o / 2;
          if (v > 0) { p.vx -= v * 0.97 * nx; p.vy -= v * 0.97 * ny; q.vx += v * 0.97 * nx; q.vy += v * 0.97 * ny; if (v > 60) { G.sound(Math.min(9, v / 60)); if (v > 200) G.burst(p.x + nx * p.r, p.y + ny * p.r, '#fff', 2); } }
        }
      }
      S.jewels = J.filter((q) => !q.done);
    },
    sink(S, q, p) {
      if (q.done) return; q.done = true; S.pocketN++; S.pocketT = 1.4; S.total++;
      const big = p === VAULT, n = S.pocketN; G.gemSound(n); const hot = S.f >= 4 && p === POCKETS[S.hotP]; if (!big) p.pop = 1;
      G.gain((big ? 2 : hot ? 3 : 1) + (n > 2 ? 1 : 0), p.x, p.y); G.hit((big ? 300 : 150) * n, Math.max(50, Math.min(350, p.x)), p.y - 26);
      G.burst(p.x, p.y, G.GEMS[q.c][0], 14); G.ring(p.x, p.y, big ? 80 : 48); G.quake(3 + n * 1.5); G.coinPop(p.x, p.y, 3);
      const w = hot ? 'Caçapa acesa! x3' : big && n < 2 ? 'No cofre! x2' : { 2: 'Dupla!', 3: 'Tripla!', 4: 'Quádrupla!', 5: 'INCRÍVEL!', 7: 'LIMPOU A MESA!' }[n]; if (w) G.word(w, 200, 440, 28 + n * 3, ['#fff', '#a8f3ff', '#7dffb0', '#ffe98a', '#ff9f1a'][Math.min(4, n - 1)]);
      if (q.power) G.power(p.x, p.y);
    },
    ball(S, b, strong) {
      if (S.pet) {
        const q = S.pet, dx = q.x - b.x, dy = q.y - b.y, d = Math.hypot(dx, dy) || 1, o = G.size(b) + q.r - d; if (o <= 0) return;
        q.free = true; const nx = dx / d, ny = dy / d, v = Math.max(0, b.vx * nx + b.vy * ny), k = Math.max(230, Math.min(620, v * 0.75));
        b.x -= nx * o; b.y -= ny * o; q.vx = nx * k; q.vy = ny * k; b.vx -= v * 1.5 * nx; b.vy -= v * 1.5 * ny;
        if (q.cd <= 0) { q.cd = 0.25; G.petHit(''); }
        return;
      }
      for (const q of S.jewels) {
        if (q.t < 0 || q.done || q.home) continue;
        const dx = q.x - b.x, dy = q.y - b.y, d = Math.hypot(dx, dy) || 1, o = G.size(b) + q.r - d; if (o <= 0) continue;
        const nx = dx / d, ny = dy / d, v = Math.max(0, b.vx * nx + b.vy * ny);
        q.x += nx * o; q.y += ny * o; q.age = 0;
        const k = Math.max(strong ? 620 : 360, v * 1.25); q.vx = nx * k + b.vx * 0.25; q.vy = ny * k + b.vy * 0.25;
        if (!strong) { b.vx -= v * 0.45 * nx; b.vy -= v * 0.45 * ny; }   // a joia é leve: a bola segue em frente
        if (b.comet > 0 && b.grab-- > 0) { q.home = this.best(q); q.vx = q.vy = 0; }
        if ((q.cd || 0) < G.clock()) { q.cd = G.clock() + 0.15; G.hit(20, q.x, q.y); G.burst(q.x, q.y, G.GEMS[q.c][1], 5); G.quake(2); }
      }
    },
    best: (q) => (Math.hypot(q.x - VAULT.x, q.y - VAULT.y) < 150 ? VAULT : POCKETS.reduce((a, p) => (Math.hypot(p.x - q.x, p.y - q.y) < Math.hypot(a.x - q.x, a.y - q.y) ? p : a))),
    targets: (S) => (S.pet ? [S.pet] : S.jewels.filter((q) => q.t > 0 && !q.done && !q.home)),
    strike(S, q) {
      if (!S.pet) { q.home = this.best(q); return; }
      q.free = true; const p = POCKETS.reduce((a, z) => (Math.hypot(z.x - q.x, z.y - q.y) < Math.hypot(a.x - q.x, a.y - q.y) ? z : a)), d = Math.hypot(p.x - q.x, p.y - q.y) || 1;
      q.vx = (p.x - q.x) / d * 150; q.vy = (p.y - q.y) / d * 150; G.petHit('');
    },
    blast(S, x, y, r) { for (const q of this.targets(S).filter((q) => Math.hypot(q.x - x, q.y - y) < r).slice(0, 3)) q.home = this.best(q); },
    clear(S) { for (const q of S.jewels) { q.t = Math.max(0.01, q.t); q.home = VAULT; } },
    draw(S, ctx) {
      for (const p of POCKETS) { const hot = S.pet || (S.f >= 4 && p === POCKETS[S.hotP]), r = p.r + p.pop * 7 + (hot ? 2 + Math.sin(G.clock() * 9) * 2 : 0); G.disc(ctx, p.x, p.y, r + (hot ? 8 : 4), hot ? '#e8274f' : '#f7bb2c'); if (hot) G.disc(ctx, p.x, p.y, r + 3, '#ffe98a'); G.disc(ctx, p.x, p.y, r, '#2b0a4a'); ctx.globalAlpha = 0.35 + Math.sin(G.clock() * 4) * 0.15; ctx.strokeStyle = '#ffe98a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, r - 6, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.setLineDash([3, 9]); ctx.beginPath(); ctx.moveTo(18, 480); ctx.lineTo(W - 18, 480); ctx.stroke(); ctx.setLineDash([]);
      for (const q of S.jewels) {
        if (q.t < 0) continue;
        const v = Math.hypot(q.vx, q.vy), k = Math.min(1, q.t * 6);
        if (v > 160) { ctx.globalAlpha = 0.35; ctx.strokeStyle = G.GEMS[q.c][0]; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * 0.06, q.y - q.vy * 0.06); ctx.stroke(); ctx.globalAlpha = 1; }
        G.disc(ctx, q.x, q.y + 3, q.r * k, 'rgba(38,4,66,.35)');
        if (q.power) G.disc(ctx, q.x, q.y, 18 + Math.sin(G.clock() * 8) * 2, '#fff6a8');
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.sin(q.rot) * 0.5); G.gem(q.c, 0, 0, 1.05 * k); if (q.power) G.star(0, -1, 7); ctx.restore();
      }
    }
  };

  // ---------- C: Sacos de dinheiro. A figura estampada em cada saco muda; a batida segura a que está à mostra ----------
  const SYMS = ['ring', 'gem', 'crown', 'card', 'bolt', 'wild'];
  const PRIZE = { ring: ['Chuva de ouro!', 30], gem: ['Três diamantes!', 48], card: ['Poder da carta!', 26], crown: ['Três coroas!', 100], bolt: ['Bola em chamas!', 30], wild: ['Três estrelas!', 120] };
  const trio = {
    id: 'c', name: 'Sacos de dinheiro', idle: true, hint: 'Acerte os sacos e junte três figuras iguais.', need: (l, act) => 84 + l * 8 + act * 18,
    news: ['', 'três cartas soltam o poder da sua', 'três raios põem fogo na bola', 'os sacos se mexem', 'a estrela combina com qualquer figura', ''],
    goal: 'Pare os três pedaços da carta.', time: 32,
    syms: (S) => SYMS.slice(0, [3, 4, 5, 5, 6, 6][S.f]),
    capture(S, q) { q.hide = true; S.rain = []; S.rainT = 0; S.evalT = 0; this.reset(S); for (let k = 0; k < Math.min(2, q.miss); k++) S.reels[k].lock = 'piece'; },
    piece(S, r, sure) {
      if (S.endT || r.lock || r.miss > 0) return;
      if (!sure && this.sym(S, { ...r, pos: r.pos + 0.5 }) !== 'piece') { r.miss = 0.5; r.hit = 0.5; r.pos += 0.6; G.word('Quase!', r.x, 420, 24); G.sound(1); return; }
      r.lock = 'piece'; r.hit = 1; r.win = 0.6; const left = S.reels.filter((z) => !z.lock).length;
      G.burst(r.x, r.y, '#ffd54a', 18); G.petHit(left === 1 ? 'Falta um pedaço!' : left ? 'Encaixou!' : ''); if (!left) { S.pet.hide = false; G.caught(); }
    },
    init(S) { S.reels = S.L.g.map(([x, y], i) => ({ i, x, x0: x, y, w: 74, h: 66, r: 34, pos: Math.random() * 5, v: 1.5, lock: false, hit: 0, cd: 0, win: 0, miss: 0, grow: 1 })); S.evalT = 0; S.rain = []; S.rainT = 0; },
    sym(S, r) {   // depois do primeiro travado, o símbolo dele aparece mais vezes
      if (S.pet) return r.lock || (Math.floor(r.pos) % 2 ? 'blank' : 'piece');
      const L = this.syms(S), n = L.length, base = L[((Math.floor(r.pos) % n) + n) % n], want = S.reels.find((q) => q.lock && q.lock !== 'wild' && q.i !== r.i);
      return r.lock ? r.lock : want && Math.floor(r.pos) % 2 === 0 ? want.lock : base;
    },
    step(S, g) {
      const speed = S.pet ? 1.3 : 1.45 + S.f * 0.1;
      for (const r of S.reels) { r.grow = Math.min(1, r.grow + g * 3.5); r.miss = Math.max(0, r.miss - g); r.x = r.x0 + (S.f >= 3 && !S.mix ? Math.sin(G.clock() * 0.9 + r.i * 0.25) * 34 : 0); r.hit = Math.max(0, r.hit - g * 4); r.cd = Math.max(0, r.cd - g); r.win = Math.max(0, r.win - g); if (!r.lock) { r.v += (speed - r.v) * Math.min(1, g * 2.5); r.pos += r.v * g; } }
      if (S.evalT > 0) { S.evalT -= g; if (S.evalT <= 0) { for (const r of S.reels) { r.grow = 0; G.notes(r.x, r.y, 9); } G.sound(6); this.reset(S); } }
      if (S.rainT > 0) { S.rainT -= g; if (Math.random() < g * 11) S.rain.push({ x: rnd(40, 360), y: 24, vy: rnd(90, 150), r: 10 }); }
      for (const c of S.rain) { c.y += c.vy * g; if (c.y > 455) { c.x += (200 - c.x) * g * 2; } if (c.y > 590) { c.done = true; G.gain(0.6, c.x, 560, true); G.sound(5); } }
      S.rain = S.rain.filter((c) => !c.done);
    },
    reset(S) { for (const r of S.reels) { r.lock = false; r.v = 14; r.pos = Math.random() * 5; r.win = 0; } },
    lockReel(S, r, force) {
      if (S.pet) return this.piece(S, r, force);
      if (r.lock || S.evalT > 0) return;
      const other = S.reels.find((q) => q.lock);
      r.lock = force ? (other ? other.lock : 'gem') : this.sym(S, { ...r, pos: r.pos + 0.5 });
      r.hit = 1; r.win = 0.5; G.gain(3, r.x, r.y); G.hit(80, r.x, r.y - 40); G.burst(r.x, r.y, '#ffd54a', 14); G.quake(5); G.lockSound(S.reels.filter((q) => q.lock).length);
      const L = S.reels.filter((q) => q.lock); const eq = (a, b) => a === b || a === 'wild' || b === 'wild'; if (L.length === 2 && eq(L[0].lock, L[1].lock)) G.word('Falta uma!', 200, 440, 32, '#ffe98a');
      if (L.length < 3) return;
      const a = S.reels.map((q) => q.lock), same = eq(a[0], a[1]) && eq(a[1], a[2]) && eq(a[0], a[2]), pair = !same && (eq(a[0], a[1]) || eq(a[1], a[2]) || eq(a[0], a[2]));
      S.evalT = same ? 1.5 : 0.75;
      if (same) return this.prize(S, a.find((x) => x !== 'wild') || 'wild');
      G.word(pair ? 'Um par!' : 'Tudo diferente', 200, 440, pair ? 36 : 28, pair ? '#a8f3ff' : '#fff'); G.gain(pair ? 12 : 4, 200, 352); if (pair) G.coinPop(200, 352, 14);
    },
    prize(S, s) {
      const [txt, n] = PRIZE[s];
      for (const r of S.reels) { r.win = 1.5; G.ring(r.x, r.y, 90); G.burst(r.x, r.y, '#ffd54a', 20); }
      G.quake(12); G.blink(0.7); G.freeze(0.12); G.word(txt, 200, 440, 44, '#ffe98a'); G.fanfare(); G.hit(1500, 200, 300); G.coinPop(200, 340, 26);
      if (s === 'ring') S.rainT = 3.5; if (s === 'card') G.power(200, 330); if (s === 'bolt') G.fire(5);
      G.gain(n, 200, 330);
    },
    ball(S, b) {
      for (const r of S.reels) if (G.rect(b, r, 0.7, 250) && !r.cd) { r.cd = 0.12; const comet = b.comet > 0; if (r.lock) { r.hit = 0.6; if (S.pet) continue; G.hit(10, r.x, r.y - 40); G.gain(0.5, r.x, r.y, true); } else this.lockReel(S, r, comet); }
      for (const c of S.rain) if (Math.hypot(b.x - c.x, b.y - c.y) < 24) { c.done = true; G.gain(1.2, c.x, c.y); G.hit(40, c.x, c.y); G.coinPop(c.x, c.y, 2); }
    },
    touch(S, r) { this.lockReel(S, r, false); },   // Dedo de Ouro: para no símbolo que está passando
    targets: (S) => { const f = S.reels.filter((r) => !r.lock); return f.length ? f : S.reels; },
    strike(S, r) { this.lockReel(S, r, S.pet ? true : S.reels.filter((q) => q.lock).length < 2); },
    blast(S) { const f = S.reels.filter((r) => !r.lock); if (f.length > 1) this.lockReel(S, f[0], true); },
    clear(S) { S.rain = []; S.rainT = 0; },
    icon(ctx, s, x, y, k, i) {
      if (s === 'piece') G.piece(i, x, y); if (s === 'blank') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 11, y - 11); ctx.lineTo(x + 11, y + 11); ctx.moveTo(x + 11, y - 11); ctx.lineTo(x - 11, y + 11); ctx.stroke(); }
      if (s === 'wild') { G.star(x, y, 24 * k, '#5a1f9a'); G.star(x, y, 18 * k, '#ffd54a'); }
      if (s === 'ring') { for (const [c, w] of [['#7a4408', 9], ['#f7bb2c', 6], ['#fff3b8', 2]]) { ctx.strokeStyle = c; ctx.lineWidth = w * k; ctx.beginPath(); ctx.arc(x, y + 6 * k, 13 * k, 0, TAU); ctx.stroke(); } G.gem(3, x, y - 11 * k, 0.75 * k); }
      if (s === 'gem') G.gem(0, x, y, 1.35 * k);
      if (s === 'card') { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12); ctx.fillStyle = '#2b0a4a'; ctx.beginPath(); ctx.roundRect(-14 * k, -19 * k, 28 * k, 38 * k, 5); ctx.fill(); ctx.fillStyle = '#2ed573'; ctx.beginPath(); ctx.roundRect(-11.5 * k, -16.5 * k, 23 * k, 33 * k, 3); ctx.fill(); ctx.restore(); G.star(x, y, 9 * k, '#fff'); }
      if (s === 'crown') { const P = (q) => q.map(([a, b]) => [x + a * k, y + b * k]); G.poly(P([[-23, -13], [-11, -3], [0, -21], [11, -3], [23, -13], [18, 17], [-18, 17]]), '#7a4408'); G.poly(P([[-20, -8], [-10, 1], [0, -15], [10, 1], [20, -8], [16, 9], [-16, 9]]), '#ffd54a'); G.poly(P([[-16, 9], [16, 9], [15.5, 14], [-15.5, 14]]), '#b8700f'); for (const [a, c] of [[-9, '#12bfe6'], [0, '#ff3d5f'], [9, '#12bfe6']]) G.disc(ctx, x + a * k, y + 6 * k, 3 * k, c); }
      if (s === 'bolt') { G.poly([[4, -20], [-13, 4], [-2, 4], [-5, 20], [13, -5], [2, -5]].map(([a, b]) => [x + a * k, y + b * k]), '#7a3a00'); G.poly([[3, -15], [-9, 2], [0, 2], [-3, 14], [9, -3], [1, -3]].map(([a, b]) => [x + a * k, y + b * k]), '#f7bb2c'); }
    },
    draw(S, ctx) {
      const T = G.clock(); ctx.globalAlpha = S.open ? 0.3 : 1;
      for (const r of S.reels) {
        const u = r.grow, k = (1 + r.hit * 0.16) * (u < 1 ? 0.15 + 0.85 * u * (2 - u) + Math.sin(u * Math.PI) * 0.12 : 1), glow = r.win > 0 && Math.sin(T * 26) > 0, [l, m, d] = r.lock ? ['#fff0a0', '#ffcf3a', '#c9780e'] : ['#fff3d2', '#eccb8c', '#b98a45'];
        const bag = (e, c, y = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-13 - e, -31 + y); ctx.bezierCurveTo(-30 - e, -20 + y, -44 - e, 2 + y, -40 - e, 22 + y); ctx.bezierCurveTo(-36 - e, 42 + e + y, 36 + e, 42 + e + y, 40 + e, 22 + y); ctx.bezierCurveTo(44 + e, 2 + y, 30 + e, -20 + y, 13 + e, -31 + y); ctx.closePath(); ctx.fill(); };
        const tuft = (e, c) => G.poly([[-10 - e, -32], [-19 - e, -51 - e], [-9, -46 - e * 0.6], [0, -53 - e], [9, -46 - e * 0.6], [19 + e, -51 - e], [10 + e, -32]], c);
        ctx.save(); ctx.translate(r.x, r.y); ctx.scale(k, k * (1 + Math.sin(T * 2.4 + r.i * 2) * 0.012));
        bag(0, 'rgba(28,6,48,.32)', 8); tuft(3.5, '#2b0a4a'); bag(3, '#2b0a4a'); tuft(0, m); bag(0, glow ? '#fff' : d); ctx.save(); ctx.translate(-2.5, -2); ctx.scale(0.93, 0.93); bag(0, glow ? '#fff' : m); ctx.restore();
        ctx.fillStyle = l; ctx.beginPath(); ctx.ellipse(-22, -8, 5, 13, 0.55, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(0, 4, 24, 0, TAU); ctx.fill();
        ctx.fillStyle = '#2b0a4a'; ctx.beginPath(); ctx.roundRect(-17, -37, 34, 11, 5.5); ctx.fill(); ctx.fillStyle = '#c9780e'; ctx.beginPath(); ctx.roundRect(-15, -35.5, 30, 8, 4); ctx.fill(); ctx.fillStyle = '#ffdc50'; ctx.beginPath(); ctx.roundRect(-15, -35.5, 30, 4.5, 2.5); ctx.fill();   // cordão de ouro
        if (r.lock) this.icon(ctx, r.lock, 0, 4, 0.95, r.i);
        else { const p = r.pos + 0.5, turn = Math.min(1, Math.sin(Math.PI * (p - Math.floor(p))) * 1.9); ctx.save(); ctx.scale(Math.max(0.05, turn), 1); this.icon(ctx, this.sym(S, { ...r, pos: Math.floor(p) }), 0, 4, 0.95, r.i); ctx.restore(); }   // a figura gira e troca quando fica de lado
        ctx.restore();
      }
      ctx.globalAlpha = 1; for (const c of S.rain) G.coin(c.x, c.y, 1.05);
    }
  };

  // ---------- D: Caixas-fortes. A bola passa por cima e gira o volante; o giro solta as travas, e a porta aberta paga ----------
  const ARMS = 8, SECT = TAU / 8;
  const lamps = {
    id: 'd', name: 'Caixas-fortes', hint: 'Passe a bola nas caixas-fortes: o giro solta as travas. Mantenha todas girando juntas.', need: (l, act) => 52 + l * 6 + act * 12,
    news: ['', 'uma terceira caixa-forte', 'todas girando juntas soltam o poder da carta', 'as caixas-fortes se mexem', 'a caixa-forte brilhante vale o triplo', ''],
    goal: 'Gire as caixas-fortes até a carta se soltar.', time: 32,
    init(S) { S.lamps = S.L.s.slice(0, S.f < 1 ? 2 : 3).map(([x, y], i) => ({ i, x, x0: x, y, r: 43, a: Math.random() * TAU, v: 0, cd: 0, pop: 0, lit: 0, win: 0 })); S.all = false; S.hotL = 0; S.hotLT = 6; },
    capture(S, q) { q.g = Math.min(0.6, q.miss * 0.25); for (const w of S.lamps) w.v = 0; },
    full(S, w, hot) { w.lit = 0; w.win = 1; G.gain(8 * hot, w.x, w.y); G.notes(w.x, w.y, 22); G.word('Abriu!', 200, 480, 38, '#ffe98a'); G.coinPop(w.x, w.y, 22); G.fanfare(); G.ring(w.x, w.y, 100); G.quake(5); },
    spin(S, w, v) { w.v = Math.min(30, w.v + v); w.pop = 1; },
    step(S, g) {
      S.hotLT -= g; if (S.hotLT <= 0) { S.hotLT = 6; S.hotL = (S.hotL + 1) % S.lamps.length; }
      for (const w of S.lamps) {
        w.cd = Math.max(0, w.cd - g); w.pop = Math.max(0, w.pop - g * 4); w.win = Math.max(0, w.win - g); if (S.f >= 3 && !S.mix) w.x = w.x0 + Math.sin(S.time * 0.8) * 24;
        if (!w.v) continue;
        const old = Math.floor(w.a / SECT), hot = S.f >= 4 && S.hotL === w.i ? 3 : 1; w.a += w.v * g; w.v *= Math.exp(-0.62 * g);
        for (let k = old; k < Math.floor(w.a / SECT); k++) {
          if (S.pet) { if (!S.endT) S.pet.g += 0.0085; } else { G.gain(0.16 * hot, w.x, w.y, true); S.score += 10 * S.mult * hot; w.lit += 1 / 7; if (w.lit >= ARMS) this.full(S, w, hot); }
          G.sound(Math.min(9, w.v / 3)); if (w.v > 9 && k % 3 === 0) G.coinPop(w.x, w.y - 20);
        }
        if (w.v < 0.9) w.v = 0;
      }
      const all = S.lamps.every((w) => w.v > 4);
      if (all && !S.all) {
        if (S.pet) { S.pet.g += 0.15; } else { G.gain(7, 200, 330); G.coinPop(200, 330, 20); if (S.f >= 2) G.power(200, 330); }
        G.word('Todas girando!', 200, 480, 38, '#a8f3ff'); G.quake(8); G.fanfare(); for (const w of S.lamps) G.ring(w.x, w.y, 80);
      }
      if (all) S.all = true; else if (S.lamps.some((w) => w.v < 2)) S.all = false;
      if (S.pet && !S.endT) { S.pet.g = Math.max(0, S.pet.g - g * 0.02); if (S.pet.g >= 1) G.caught(); }
    },
    ball(S, b) {
      for (const w of S.lamps) {
        const dx = b.x - w.x, dy = b.y - w.y, d = Math.hypot(dx, dy), inside = d < w.r + 4;
        if (inside && !w.cd) {   // a bola não quica: o volante gira e a arremessa de lado
          const v = Math.hypot(b.vx, b.vy); w.cd = 0.45; this.spin(S, w, b.comet > 0 ? 24 : 6 + v / 75);
          const s = Math.sign(dx) || 1; b.vx += s * 70; if (v < 260) b.vy -= 190;
          G.hit(60, w.x, w.y - 46); G.burst(b.x, b.y, '#ffd54a', 8); G.quake(3); if (S.pet) S.pet.hit = 0.6;
        }
      }
    },
    targets: (S) => S.lamps,
    strike(S, w) { this.spin(S, w, 14); G.hit(80, w.x, w.y - 46); G.burst(w.x, w.y, '#ffd54a', 14); },
    blast(S, x, y, r) { for (const w of S.lamps) if (Math.hypot(w.x - x, w.y - y) < r + w.r) this.spin(S, w, 10); },
    clear() {},
    draw(S, ctx) {
      ctx.globalAlpha = S.open ? 0.4 : 1;
      for (const w of S.lamps) {
        const r = w.r + 5 + w.pop * 5, hot = S.f >= 4 && S.hotL === w.i && !S.pet, lit = w.win > 0 ? ARMS : Math.floor(w.lit), z = ctx.globalAlpha;
        if (hot || w.win) { ctx.globalAlpha = z * 0.55; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 - G.clock() * 1.5; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.arc(w.x, w.y, r + 14, a, a + 0.42); ctx.fill(); } ctx.globalAlpha = z; }
        G.disc(ctx, w.x, w.y + 7, r, 'rgba(28,6,48,.35)'); G.spr(w.win > 0 ? 'open' : 'safe', w.x, w.y, r / 50);
        for (let i = 0; i < ARMS; i++) { const a = i * SECT - Math.PI / 2, x = w.x + Math.cos(a) * r * 0.75, y = w.y + Math.sin(a) * r * 0.75, on = i < lit; if (on) { ctx.globalAlpha = z * 0.45; G.disc(ctx, x, y, 8, '#ffe98a'); ctx.globalAlpha = z; } G.disc(ctx, x, y, 5, '#2b0a4a'); G.disc(ctx, x, y, 3.6, on ? '#ffdc50' : '#8a93ad'); if (on) G.disc(ctx, x - 1, y - 1, 1.3, '#fff'); }   // travas
        if (!(w.win > 0)) {
          ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(w.a); ctx.lineCap = 'round';
          for (const [lw, c, e] of [[9, '#2b0a4a', 0], [5.5, '#e0921a', 0], [2, '#fff3b8', 1]]) { ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23); } ctx.stroke(); }
          for (let i = 0; i < 5; i++) { const a = i * TAU / 5, x = Math.cos(a) * 24, y = Math.sin(a) * 24; G.disc(ctx, x, y, 6, '#2b0a4a'); G.disc(ctx, x, y, 4.5, '#ffcf3a'); }
          ctx.restore(); G.disc(ctx, w.x, w.y, 13, '#2b0a4a'); G.disc(ctx, w.x, w.y, 11, '#f7bb2c'); G.disc(ctx, w.x, w.y - 1, 8.5, '#ffe98a'); G.gem(hot ? 3 : 0, w.x, w.y, 0.42);
        }
      }
      ctx.globalAlpha = 1;
      if (S.pet && !S.endT) { const q = S.pet; ctx.lineCap = 'round'; for (const [c, f, z] of [['#2b0a4a', 1, 15], ['#ffd54a', Math.min(1, q.g), 9]]) { ctx.strokeStyle = c; ctx.lineWidth = z; ctx.beginPath(); ctx.arc(q.x, q.y, 74, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke(); } }
    }
  };
  // ---------- Mistura: duas mesas ao mesmo tempo. A primeira manda na captura da carta ----------
  // Cada mesa conta a carga na própria escala; S.unit converte para a escala da mistura (100).
  const LOW = { a: 0, d: 1, c: 2, b: 3 };   // quem é desenhado por baixo
  const LONG = { ab: 160, ac: 105, ad: 165, bc: 125, bd: 170, cd: 150 };   // duração de cada par
  function blend(A, B) {
    const run = (S, T, f) => { const lv = S.f; S.unit = 100 / T.need(S.hard, S.act); if (T === B) S.f = Math.min(lv, 2); const out = f(T); S.f = lv; S.unit = 1; return out; };
    const both = (S, f) => { run(S, A, f); if (!S.pet) run(S, B, f); }, of = (S, q) => (S.pet || run(S, A, (T) => T.targets(S)).includes(q) ? A : B), under = LOW[A.id] < LOW[B.id] ? [A, B] : [B, A];
    return {
      id: A.id + B.id, mix: true, name: `${A.name} e ${B.name}`, hint: `${A.hint} ${B.hint}`, news: A.news, goal: A.goal, time: A.time, need: (l, act) => (LONG[A.id + B.id] || LONG[B.id + A.id]) + act * 6, has: (k) => k === A.id || k === B.id,
      init(S) { both(S, (T) => T.init(S)); }, capture(S, q) { S.jewels = []; S.loot = []; S.rain = []; run(S, A, (T) => T.capture(S, q)); },
      step(S, g) { both(S, (T) => T.step(S, g)); }, ball(S, b, strong) { run(S, A, (T) => T.ball(S, b, strong)); if (!S.pet && !b.rail && !S.open) run(S, B, (T) => T.ball(S, b, strong)); },
      targets: (S) => (S.pet ? A.targets(S) : [...A.targets(S), ...B.targets(S)]),
      strike(S, q) { run(S, of(S, q), (T) => T.strike(S, q)); }, touch(S, q) { run(S, of(S, q), (T) => (T.touch ? T.touch(S, q) : T.strike(S, q))); },
      blast(S, x, y, r) { both(S, (T) => T.blast(S, x, y, r)); }, clear(S) { both(S, (T) => T.clear(S)); },
      draw(S, ctx) { if (S.pet) run(S, A, (T) => T.draw(S, ctx)); else for (const T of under) run(S, T, () => T.draw(S, ctx)); }
    };
  }
  const all = { a: rails, b: pool, c: trio, d: lamps }, one = Object.values(all);
  for (const A of one) for (const B of one) if (A !== B) all[A.id + B.id] = blend(A, B);
  return all;
};
