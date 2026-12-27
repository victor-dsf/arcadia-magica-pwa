// As três mecânicas em teste. Todas usam a mesma mesa, cofre, Golpe e cartas.
// Regra comum: uma bola só, caminho livre e reação grande a cada batida.
// Contrato: init, step(g), ball(b, strong), targets(), strike(alvo), blast(x, y, r), clear(), draw(ctx).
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
  const LEFT = [[82, 352], [48, 270], [44, 150], [92, 58], [200, 40], [308, 58], [358, 150], [362, 300], [366, 420], [340, 500]];
  const RAILS = [LEFT, [[200, 356], [246, 306], [272, 238], [246, 176], [200, 160], [140, 184], [124, 244], [130, 320], [142, 410], [130, 496]], flipX(LEFT)]
    .map((p, i) => ({ i, path: curve(p), x: p[0][0], y: p[0][1], r: 32 }));
  const rails = {
    id: 'a', name: 'Trilhos', hint: 'Mande a bola nas rampas. A rampa acesa vale o triplo, e acertos seguidos aumentam o combo.', need: (l, act) => 13 + l * 1.2 + act * 5,
    init(S) { S.lit = 1; S.chain = 0; S.chainT = 0; S.ride = 0; S.loot = JEWELS.map(([x, y], i) => ({ x, y, c: i % 4, dead: 0 })); S.railPop = [0, 0, 0]; },
    step(S, g) {
      if (S.chainT > 0 && !S.balls.some((b) => b.rail)) { S.chainT -= g; if (S.chainT <= 0) S.chain = 0; }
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
      b.rail = { i: R.i, s: 0, v: 620 + Math.min(4, S.chain) * 60 }; b.ghost = 0;
      G.gain((lit ? 3 : 1) + Math.min(3, S.chain - 1) + (fire ? 2 : 0), R.x, R.y); G.hit(200 * S.chain * (lit ? 3 : 1), R.x, R.y - 24);
      G.quake(4 + S.chain); G.ring(R.x, R.y, 70); G.burst(R.x, R.y, '#ffd23f', 16);
      G.word(S.chain > 1 ? `Combo x${S.chain}!` : lit ? 'Rampa acesa!' : 'Boa!', 200, 430, 28 + Math.min(5, S.chain) * 4, ['#fff', '#a8f3ff', '#7dffb0', '#ffe27a', '#ff9f1a'][Math.min(4, S.chain - 1)]);
      if (S.chain % 3 === 0) G.power(R.x, R.y);
      if (lit) S.lit = (S.lit + 1 + Math.floor(Math.random() * 2)) % 3;
    },
    ball(S, b) {
      if (b.rail) return;
      if (!b.railCd) for (const R of RAILS) if (Math.hypot(b.x - R.x, b.y - R.y) < R.r && (b.vy < -40 || b.comet > 0)) return this.enter(S, b, R);
      for (const q of S.loot) if (!q.dead && Math.hypot(b.x - q.x, b.y - q.y) < 21) { q.dead = 7; G.hit(40, q.x, q.y - 10); G.gain(0.5, q.x, q.y); G.burst(q.x, q.y, G.GEMS[q.c][0], 10); }
    },
    targets: () => RAILS,
    strike(S, q) { G.gain(1.5, q.x, q.y); G.hit(150, q.x, q.y); G.burst(q.x, q.y, '#ffd23f', 14); S.railPop[q.i] = 1; },
    blast(S, x, y, r) { for (const q of S.loot) if (!q.dead && Math.hypot(q.x - x, q.y - y) < r * 1.6) { q.dead = 7; G.gain(0.5, q.x, q.y); G.burst(q.x, q.y, G.GEMS[q.c][0], 10); } G.gain(1.5, x, y); },
    clear() {},
    draw(S, ctx) {
      const T = G.clock();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = S.open ? 0.35 : 1;
      for (const R of RAILS) {
        const hot = S.lit === R.i || S.balls.some((b) => b.rail && b.rail.i === R.i), line = () => { ctx.beginPath(); for (let i = 5; i < R.path.length; i += 2) ctx.lineTo(...R.path[i]); ctx.stroke(); };
        ctx.lineWidth = 25; ctx.strokeStyle = 'rgba(38,4,66,.22)'; line();
        ctx.lineWidth = 21; ctx.strokeStyle = hot ? '#ffb800' : 'rgba(255,255,255,.5)'; line();
        ctx.lineWidth = 14; ctx.strokeStyle = hot ? '#7a2a00' : 'rgba(58,10,94,.55)'; line();
        const shift = (T * (hot ? 26 : 8)) % 12;
        for (let i = 8 + shift; i < R.path.length - 2; i += 12) { const [x, y] = R.path[Math.floor(i)]; if (hot) G.coin(x, y, 0.55); else G.disc(ctx, x, y, 1.8, 'rgba(255,255,255,.6)'); }
      }
      for (const R of RAILS) {   // bocas por cima de todos os trilhos
        const hot = S.lit === R.i || S.balls.some((b) => b.rail && b.rail.i === R.i);
        const k = 1 + S.railPop[R.i] * 0.4 + (hot ? Math.sin(T * 8) * 0.06 : 0);
        ctx.save(); ctx.translate(R.x, R.y); ctx.scale(k, k);
        G.disc(ctx, 0, 0, 27, '#260442'); G.disc(ctx, 0, 0, 23, hot ? '#ffb800' : '#fff'); G.disc(ctx, 0, 0, 17, hot ? '#e0245e' : '#64209a');
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; for (const dy of [-3, 6]) { ctx.beginPath(); ctx.moveTo(-8, dy + 3); ctx.lineTo(0, dy - 5); ctx.lineTo(8, dy + 3); ctx.stroke(); }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      for (const q of S.loot) if (!q.dead) G.gem(q.c, q.x, q.y + Math.sin(T * 4 + q.x) * 2, 0.95);
    }
  };
  const JEWELS = [[86, 240], [314, 240], [276, 316], [262, 416], [88, 440], [312, 440], [170, 126], [230, 126]];

  // ---------- B: Sinuca de Joias. A bola espalha as joias; elas caem nas caçapas e no cofre ----------
  const POCKETS = [[28, 176], [372, 176], [28, 330], [372, 330]].map(([x, y]) => ({ x, y, r: 24, pop: 0 }));
  const pool = {
    id: 'b', name: 'Sinuca', hint: 'Bata nas joias para jogá-las nas caçapas. No cofre, valem o dobro.', need: (l, act) => 30 + l * 2.5 + act * 9,
    init(S) { S.jewels = []; S.rackT = 0.2; S.pocketN = 0; S.pocketT = 0; S.total = 0; },
    rack(S) {   // triângulo de sinuca apontado para os flippers
      let n = 0;
      for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) S.jewels.push({ x: 200 + (i - row / 2) * 31, y: 420 - row * 28, vx: 0, vy: 0, r: 13.5, c: (row + i * 2) % 4, t: -n++ * 0.035, rot: 0, age: 0, power: row === 2 && i === 1, home: null });
      G.word('Nova rodada de joias!', 200, 480, 24);
    },
    step(S, g) {
      S.pocketT -= g; if (S.pocketT <= 0) S.pocketN = 0;
      for (const p of POCKETS) p.pop = Math.max(0, p.pop - g * 4);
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
            if (q.age > 9) { const p = q.x < 200 ? POCKETS[2] : POCKETS[3]; q.vx += Math.sign(p.x - q.x) * 40 * h; q.vy += Math.sign(p.y - q.y) * 40 * h; }
          }
          q.x += q.vx * h; q.y += q.vy * h; q.rot += q.vx * h * 0.02;
          if (!q.home) {
            if (q.x < 24 || q.x > W - 24) { q.x = Math.max(24, Math.min(W - 24, q.x)); q.vx *= -0.85; }
            if (q.y < 40 || q.y > 462) { q.y = Math.max(40, Math.min(462, q.y)); q.vy *= -0.85; }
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
      const big = p === VAULT, n = S.pocketN; if (!big) p.pop = 1;
      G.gain((big ? 2 : 1) + (n > 2 ? 1 : 0), p.x, p.y); G.hit((big ? 300 : 150) * n, Math.max(50, Math.min(350, p.x)), p.y - 26);
      G.burst(p.x, p.y, G.GEMS[q.c][0], 14); G.ring(p.x, p.y, big ? 80 : 48); G.quake(3 + n * 1.5); G.coinPop(p.x, p.y, 3);
      const w = big && n < 2 ? 'No cofre! x2' : { 2: 'Dupla!', 3: 'Tripla!', 4: 'Quádrupla!', 5: 'INCRÍVEL!', 7: 'LIMPOU A MESA!' }[n]; if (w) G.word(w, 200, 440, 28 + n * 3, ['#fff', '#a8f3ff', '#7dffb0', '#ffe27a', '#ff9f1a'][Math.min(4, n - 1)]);
      if (q.power) G.power(p.x, p.y);
    },
    ball(S, b, strong) {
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
    targets: (S) => S.jewels.filter((q) => q.t > 0 && !q.done && !q.home),
    strike(S, q) { q.home = this.best(q); },
    blast(S, x, y, r) { for (const q of this.targets(S).filter((q) => Math.hypot(q.x - x, q.y - y) < r).slice(0, 3)) q.home = this.best(q); },
    clear(S) { for (const q of S.jewels) { q.t = Math.max(0.01, q.t); q.home = VAULT; } },
    draw(S, ctx) {
      for (const p of POCKETS) { const r = p.r + p.pop * 7; G.disc(ctx, p.x, p.y, r + 4, '#ffb800'); G.disc(ctx, p.x, p.y, r, '#260442'); ctx.globalAlpha = 0.35 + Math.sin(G.clock() * 4) * 0.15; ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, r - 6, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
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

  // ---------- C: Trinca. Três rolos na mesa; a batida trava o símbolo que está passando ----------
  const REELS = [[82, 316], [200, 352], [318, 316]], SYMS = ['coin', 'gem', 'card', 'seven', 'bolt'];
  const PRIZE = { coin: ['Chuva de moedas!', 30], gem: ['Trinca de diamantes!', 48], card: ['Poder da carta!', 26], seven: ['777!', 100], bolt: ['Bola em chamas!', 30] };
  const trio = {
    id: 'c', name: 'Trinca', hint: 'Bata nos rolos para travar o símbolo. Três iguais soltam um prêmio na mesa.', need: (l, act) => 100 + l * 6 + act * 25,
    init(S) { S.reels = REELS.map(([x, y], i) => ({ i, x, y, w: 74, h: 66, r: 34, pos: Math.random() * 5, v: 1.5, lock: false, hit: 0, cd: 0, win: 0 })); S.evalT = 0; S.rain = []; S.rainT = 0; },
    sym(S, r) {   // depois do primeiro travado, o símbolo dele aparece mais vezes
      const base = SYMS[((Math.floor(r.pos) % 5) + 5) % 5], want = S.reels.find((q) => q.lock && q !== r);
      return r.lock ? r.lock : want && Math.floor(r.pos) % 2 === 0 ? want.lock : base;
    },
    at(S, r, d) { const p = r.pos; r.pos = p + d; const s = this.sym(S, r); r.pos = p; return s; },
    step(S, g) {
      const speed = 1.5 + S.lvl * 0.08;
      for (const r of S.reels) { r.hit = Math.max(0, r.hit - g * 4); r.cd = Math.max(0, r.cd - g); r.win = Math.max(0, r.win - g); if (!r.lock) { r.v += (speed - r.v) * Math.min(1, g * 2.5); r.pos += r.v * g; } }
      if (S.evalT > 0) { S.evalT -= g; if (S.evalT <= 0) this.reset(S); }
      if (S.rainT > 0) { S.rainT -= g; if (Math.random() < g * 11) S.rain.push({ x: rnd(40, 360), y: 24, vy: rnd(90, 150), r: 10 }); }
      for (const c of S.rain) { c.y += c.vy * g; if (c.y > 455) { c.x += (200 - c.x) * g * 2; } if (c.y > 590) { c.done = true; G.gain(0.6, c.x, 560, true); G.sound(5); } }
      S.rain = S.rain.filter((c) => !c.done);
    },
    reset(S) { for (const r of S.reels) { r.lock = false; r.v = 14; r.pos = Math.random() * 5; r.win = 0; } },
    lockReel(S, r, force) {
      if (r.lock || S.evalT > 0) return;
      const other = S.reels.find((q) => q.lock);
      r.lock = force ? (other ? other.lock : 'gem') : this.sym(S, { ...r, pos: r.pos + 0.5 });
      r.hit = 1; r.win = 0.5; G.gain(3, r.x, r.y); G.hit(80, r.x, r.y - 40); G.burst(r.x, r.y, '#ffd23f', 14); G.quake(5); G.lockSound(S.reels.filter((q) => q.lock).length);
      const L = S.reels.filter((q) => q.lock); if (L.length === 2 && L[0].lock === L[1].lock) G.word('Falta um!', 200, 440, 32, '#ffe27a');
      if (L.length < 3) return;
      const a = S.reels.map((q) => q.lock), same = a.filter((x) => x === a[0]).length === 3, pair = !same && (a[0] === a[1] || a[1] === a[2] || a[0] === a[2]);
      S.evalT = same ? 1.5 : 0.75;
      if (same) return this.prize(S, a[0]);
      G.word(pair ? 'Par!' : 'Quase!', 200, 440, pair ? 36 : 28, pair ? '#a8f3ff' : '#fff'); G.gain(pair ? 12 : 4, 200, 352); if (pair) G.coinPop(200, 352, 14);
    },
    prize(S, s) {
      const [txt, n] = PRIZE[s];
      for (const r of S.reels) { r.win = 1.5; G.ring(r.x, r.y, 90); G.burst(r.x, r.y, '#ffd23f', 20); }
      G.quake(12); G.freeze(0.12); G.word(txt, 200, 440, 44, '#ffe27a'); G.fanfare(); G.hit(1500, 200, 300); G.coinPop(200, 340, 26);
      if (s === 'coin') S.rainT = 3.5; if (s === 'card') G.power(200, 330); if (s === 'bolt') G.fire(5);
      G.gain(n, 200, 330);
    },
    ball(S, b) {
      for (const r of S.reels) if (G.rect(b, r, 0.7, 250) && !r.cd) { r.cd = 0.12; const comet = b.comet > 0; if (r.lock) { r.hit = 0.6; G.hit(10, r.x, r.y - 40); G.gain(0.5, r.x, r.y, true); } else this.lockReel(S, r, comet); }
      for (const c of S.rain) if (Math.hypot(b.x - c.x, b.y - c.y) < 24) { c.done = true; G.gain(1.2, c.x, c.y); G.hit(40, c.x, c.y); G.coinPop(c.x, c.y, 2); }
    },
    targets: (S) => { const f = S.reels.filter((r) => !r.lock); return f.length ? f : S.reels; },
    strike(S, r) { this.lockReel(S, r, S.reels.filter((q) => q.lock).length < 2); },
    blast(S) { const f = S.reels.filter((r) => !r.lock); if (f.length > 1) this.lockReel(S, f[0], true); },
    clear(S) { S.rain = []; S.rainT = 0; },
    icon(ctx, s, x, y, k) {
      if (s === 'coin') G.coin(x, y, 1.75 * k); if (s === 'gem') G.gem(0, x, y, 1.35 * k);
      if (s === 'card') { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12); ctx.fillStyle = '#260442'; ctx.beginPath(); ctx.roundRect(-14 * k, -19 * k, 28 * k, 38 * k, 5); ctx.fill(); ctx.fillStyle = '#2ed573'; ctx.beginPath(); ctx.roundRect(-11.5 * k, -16.5 * k, 23 * k, 33 * k, 3); ctx.fill(); ctx.restore(); G.star(x, y, 9 * k, '#fff'); }
      if (s === 'seven') { ctx.font = `700 ${44 * k}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = '#7a0a34'; ctx.fillStyle = '#ff3d5f'; ctx.strokeText('7', x, y + 2); ctx.fillText('7', x, y + 2); ctx.textBaseline = 'alphabetic'; }
      if (s === 'bolt') { G.poly([[4, -20], [-13, 4], [-2, 4], [-5, 20], [13, -5], [2, -5]].map(([a, b]) => [x + a * k, y + b * k]), '#7a3a00'); G.poly([[3, -15], [-9, 2], [0, 2], [-3, 14], [9, -3], [1, -3]].map(([a, b]) => [x + a * k, y + b * k]), '#ffb800'); }
    },
    draw(S, ctx) {
      const T = G.clock(); ctx.globalAlpha = S.open ? 0.3 : 1;
      for (const r of S.reels) {
        const k = 1 + r.hit * 0.14, glow = r.win > 0 && Math.sin(T * 26) > 0;
        ctx.save(); ctx.translate(r.x, r.y); ctx.scale(k, k);
        const box = (m, c, q) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(-r.w / 2 - m, -r.h / 2 - m, r.w + m * 2, r.h + m * 2, q); ctx.fill(); };
        ctx.fillStyle = 'rgba(38,4,66,.35)'; ctx.beginPath(); ctx.roundRect(-r.w / 2, -r.h / 2 + 7, r.w, r.h, 14); ctx.fill();
        box(0, glow ? '#fff' : r.lock ? '#ffd23f' : '#d98200', 14); box(-6, r.lock ? '#fff6c9' : '#fff', 9);
        ctx.beginPath(); ctx.roundRect(-r.w / 2 + 6, -r.h / 2 + 6, r.w - 12, r.h - 12, 9); ctx.clip();
        if (r.lock) this.icon(ctx, r.lock, 0, 0, 1);
        else { const p = r.pos + 0.5, f = p - Math.floor(p); for (const d of [-1, 0, 1]) this.icon(ctx, this.sym(S, { ...r, pos: Math.floor(p) + d }), 0, (f - 0.5 - d) * 52, 1); ctx.fillStyle = 'rgba(38,4,66,.2)'; ctx.fillRect(-40, -40, 80, 17); ctx.fillRect(-40, 23, 80, 17); }
        ctx.restore();
      }
      ctx.globalAlpha = 1; for (const c of S.rain) G.coin(c.x, c.y, 1.05);
    }
  };
  return { a: rails, b: pool, c: trio };
};
