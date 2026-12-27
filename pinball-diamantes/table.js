// A mesa de pinball: barreiras, rampas, rebatedores, alvos, buracos, catracas, faixas, portas, correnteza e peças que se mexem.
// As peças com um diamante desenhado pagam diamante daquela cor. As outras pagam pontos.
window.Table = (G) => {
  const { TAU } = G, INK = '#2b0a4a', WR = 4, HITS = 3, SPIN = 5;   // batidas por diamante no rebatedor; voltas por diamante na catraca
  // Cores por estágio: barreira [escura, média, clara], rampa [piso, borda, faixa], detalhe.
  const LOOK = [
    { wall: ['#8a4a08', '#ffb52e', '#fff0b8'], ramp: ['#5b6078', '#e8ecf8', '#ffdc50'], tint: ['#ff8a2a', '#ffd9b0'] },
    { wall: ['#8a5a2a', '#e8c48a', '#fff6dc'], ramp: ['#2f9ad8', '#e8fbff', '#bff0ff'], tint: ['#ff4a5e', '#ffe0e4'] },
    { wall: ['#5a3214', '#b87a3e', '#eab878'], ramp: ['#6a4a34', '#e0b070', '#d8dff0'], tint: ['#b04ae0', '#f0d0ff'] },
    { wall: ['#8a1a6a', '#ff7ad0', '#ffe0f4'], ramp: ['#c81f44', '#ffdc50', '#ff8fa8'], tint: ['#ff5ab8', '#ffe0f4'] },
    { wall: ['#0b5a4a', '#4fd0a8', '#d8fff0'], ramp: ['#1f8a5a', '#ffdc50', '#c9f5cf'], tint: ['#f0a81c', '#fff3b8'] }
  ];
  const near = (px, py, [ax, ay, bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return [ax + dx * t, ay + dy * t]; };
  // Rampa: curva suave pelos pontos de controle, medida em passos de comprimento conhecido.
  function smooth(P) {
    const out = [], at = (i) => P[Math.max(0, Math.min(P.length - 1, i))];
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 14; k++) { const t = k / 14, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
    out.push(P[P.length - 1]); let s = 0; return out.map((p, i) => { if (i) s += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]); return [p[0], p[1], s]; });
  }
  const along = (path, s) => { let i = 1; while (i < path.length - 1 && path[i][2] < s) i++; const a = path[i - 1], b = path[i], L = b[2] - a[2] || 1, t = Math.max(0, Math.min(1, (s - a[2]) / L)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / L, (b[1] - a[1]) / L]; };

  function make(spec) {
    const q = spec.tab, parts = q.parts.map((p, i) => {
      const o = { ...p, hit: 0, cd: 0, n: 0, t: i * 2 };
      if (p.list) o.list = p.list.map((z) => ({ ...z }));
      if (p.k === 'R') { o.path = smooth(p.ctl); o.len = o.path[o.path.length - 1][2]; }
      if (p.k === 'F') Object.assign(o, { a: 0.46, w: 0, on: false, side: p.dir > 0 ? 0 : 1 });
      if ('ocp'.includes(p.k)) Object.assign(o, { x0: p.x, w: p.k === 'o' ? 62 : 28, h: p.k === 'o' ? 20 : 28, r: p.k === 'p' ? 7 : p.k === 'c' ? 5 : 0, l: 27, a: i, v: 0, spd: 2.4 });
      if (p.k === 'G') o.a = 0;
      return o;
    });
    return { id: `${q.id}${q.side}`, name: q.name, st: spec.st, segs: q.segs, parts, side: q.side, area: q.area, zones: q.zones, flips: parts.filter((o) => o.k === 'F'), key: Math.random() };
  }
  // Na captura da carta, ficam só as peças longe da caixa.
  const clear = (T, x, y) => ({ ...T, name: '', segs: [], area: null, zones: [], flips: [], parts: T.parts.filter((o) => o.k === 'S' || o.k === 'M' || (o.k === 'B' && Math.hypot(o.x - x, o.y - y) > 125)), key: Math.random() });

  // ---------- Diamantes da mesa ----------
  const goal = (S, k) => (S.pet || S.open ? null : S.goals.find((q) => q.src === k && q.got < q.n));
  function pay(S, o, x = o.x, y = o.y) {
    const q = goal(S, o.k); o.n = 0; G.ring(x, y, 34);
    if (q) G.collect(q.c, x, y); else { S.pot += 100; G.hit(150, x, y); G.coinPop(x, y, 8); }
  }
  const open = (T) => { for (const o of T.parts) if (o.k === 'D' && !o.open) { o.open = true; o.hit = 1; T.opened = true; } };

  function step(S, T, g) {
    for (const o of T.parts) {
      o.hit = Math.max(0, o.hit - g * 5); o.cd = Math.max(0, o.cd - g);
      if (o.list) for (const z of o.list) z.hit = Math.max(0, z.hit - g * 5);
      if (o.k === 'o') { o.t += g; const x = o.x0 + Math.sin(o.t * 0.9) * o.amp; o.v = g ? (x - o.x) / g : 0; o.x = x; }
      if (o.k === 'c') { o.spd += (2.4 - o.spd) * Math.min(1, g); o.a += o.spd * g * (o.x0 > 200 ? -1 : 1); }
      if (o.k === 'W') { o.t += g; o.f = o.osc ? Math.sin(o.t * 0.8) : 1; }
      if (o.k === 'G' && o.spin > 0) { const was = Math.floor(o.a); o.a += o.spin * g; o.spin -= o.spin * 1.5 * g + g; if (Math.floor(o.a) > was) { G.sfx('spin'); G.hit(20, o.x, o.y, true); if (++o.n >= (S.rage ? 1 : SPIN)) pay(S, o); } }
      if (o.k === 'T' && o.wait > 0) { o.wait -= g; if (o.wait <= 0) { o.wait = 0; for (const z of o.list) z.down = false; } }
      if ((o.k === 'L' || o.k === 'U') && o.wait > 0) { o.wait -= g; if (o.wait <= 0) { o.wait = 0; for (const z of o.list) z.on = false; } }
    }
    if (S.open) open(T);
  }

  // ---------- Bola ----------
  // Dentro da rampa ou do buraco, a mesa é quem leva a bola. Devolve true enquanto isso.
  function carry(S, b, dt) {
    if (b.rail) {
      const { o } = b.rail; b.rail.v += (430 - b.rail.v) * Math.min(1, dt * 2); b.rail.s += b.rail.v * dt;
      const [x, y, dx, dy] = along(o.path, b.rail.s); b.x = x; b.y = y; b.vx = dx * 300; b.vy = dy * 300;
      if (b.rail.s >= o.len) { b.rail = null; o.cd = 0.6; pay(S, o, x, y); }
      return true;
    }
    if (b.hole) {
      b.hole.t -= dt; const { o } = b.hole; b.vx = b.vy = 0; b.trail = [];
      if (b.hole.t <= 0) { b.hole = null; [b.x, b.y] = o.out; [b.vx, b.vy] = o.v; b.vx += (Math.random() - 0.5) * 60; b.ghost = 0.12; for (const z of S.tab.parts) if (z.k === 'H') z.cd = 1.2; G.ring(b.x, b.y, 30); G.sfx('out'); }
      return true;
    }
    return false;
  }
  function push(b, nx, ny, rest, kick) {
    const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + rest) * vn * nx; b.vy -= (1 + rest) * vn * ny; }
    const now = b.vx * nx + b.vy * ny; if (kick && now < kick) { b.vx += (kick - now) * nx; b.vy += (kick - now) * ny; }
  }
  function seg(b, s, r, rest, kick) {
    const [qx, qy] = near(b.x, b.y, s), dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy), R = G.size(b) + r; if (d >= R || !d) return false;
    b.x = qx + dx / d * R; b.y = qy + dy / d * R; push(b, dx / d, dy / d, rest, kick); return true;
  }
  function ball(S, T, b, dt) {
    if (b.ghost > 0) return; for (const s of T.segs) seg(b, s, WR, 0.4);
    for (const o of T.parts) {
      const k = o.k;
      if (k === 'D') { if (!o.open && seg(b, o.s, WR + 1, 0.5) && o.cd <= 0) { o.cd = 0.4; o.hit = 1; G.sfx('door'); } }
      else if (k === 'S') {
        const [a, c, d] = o.p; seg(b, [...a, ...c], 4, 0.4); seg(b, [...c, ...d], 4, 0.4);
        if (seg(b, [...a, ...d], 4, 0.5, o.cd > 0 ? 0 : 230) && o.cd <= 0) { o.cd = 0.25; o.hit = 1; G.sfx('bump'); G.hit(20, b.x, b.y, true); }
      }
      else if (k === 'M') { if (G.circle(b, o, 0.5, o.cd > 0 ? 0 : 240) && o.cd <= 0) { o.cd = 0.15; o.hit = 1; G.sfx('bump'); G.hit(20, o.x, o.y, true); } }
      else if (k === 'U') {   // luzes de piso: todas acesas protegem a bola e aumentam o jackpot
        if (o.wait > 0) continue;
        for (const z of o.list) if (!z.on && Math.hypot(b.x - z.x, b.y - z.y) < 17) { z.on = true; z.hit = 1; G.sfx('lane'); G.hit(20, z.x, z.y, true); if (o.list.every((y) => y.on)) { o.wait = 1.4; S.pot += 500; S.saveT = Math.max(S.saveT, 8); S.saved = false; G.word('Luzes acesas!', 200, 470, 30, '#ffe98a'); G.sfx('gate'); } }
      }
      else if (k === 'I') { if (G.circle(b, o, 0.6, 60) && o.cd <= 0) { o.cd = 0.2; o.hit = 0.6; G.hit(10, o.x, o.y, true); } }
      else if (k === 'B') {
        if (!G.circle(b, o, 0.6, 330) || o.cd > 0) continue;
        o.cd = 0.12; o.hit = 1; G.sfx('bump'); G.hit(40, o.x, o.y, true); if (++o.n >= (S.rage || !goal(S, 'B') ? 1 : HITS) && goal(S, 'B')) pay(S, o); else if (!goal(S, 'B')) { o.n = 0; S.pot += 20; }
      }
      else if (k === 'T') {
        for (const z of o.list) if (!z.down && G.rect(b, { x: z.x, y: z.y, w: o.w, h: o.h }, 0.6, 140) && !S.endT) {
          z.down = true; z.hit = 1; G.sfx('target'); G.hit(50, z.x, z.y, true); if (S.rage) for (const y of o.list) y.down = true;
          if (o.list.every((y) => y.down)) { o.wait = 1.6; pay(S, o); if (T.parts.some((d) => d.k === 'D' && !d.open)) { open(T); G.sfx('gate'); G.word('Porta aberta!', 200, 470, 30, '#ffe98a'); } }
          break;
        }
      }
      else if (k === 'H') {
        if (o.cd > 0 || b.ghost > 0) continue; const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy);
        if (o.pull && d < 74 && d > 1) { b.vx += (dx / d * 620 - dy / d * 420) * dt; b.vy += (dy / d * 620 + dx / d * 420) * dt; }
        if (d < 12) { b.hole = { o, t: 0.65 }; b.x = o.x; b.y = o.y; o.hit = 1; o.cd = 2; G.sfx('hole'); pay(S, o); return; }
      }
      else if (k === 'G') { if (Math.abs(b.x - o.x) < o.w / 2 && Math.abs(b.y - o.y) < 7 && o.cd <= 0 && Math.abs(b.vy) > 40) { o.cd = 0.25; o.hit = 1; o.spin = Math.min(16, (o.spin || 0) + Math.abs(b.vy) / 60); } }
      else if (k === 'L') {
        if (o.wait > 0) continue;
        for (const z of o.list) if (!z.on && Math.hypot(b.x - z.x, b.y - z.y) < 17) { z.on = true; z.hit = 1; G.sfx('lane'); G.hit(50, z.x, z.y, true); if (S.rage) for (const y of o.list) y.on = true; if (o.list.every((y) => y.on)) { o.wait = 1.4; pay(S, o); } }
      }
      else if (k === 'W') { if (Math.abs(b.x - o.x - o.w / 2) < o.w / 2 && Math.abs(b.y - o.y - o.h / 2) < o.h / 2) { b.vx += o.ax * o.f * dt; b.vy += o.ay * o.f * dt; } }
      else if (k === 'R') {
        if (o.cd > 0 || S.open || S.endT) continue; const v = Math.hypot(b.vx, b.vy), [, , dx, dy] = along(o.path, 2);
        if (Math.hypot(b.x - o.x, b.y - o.y) < 19 && v > 170 && (b.vx * dx + b.vy * dy) / v > 0.45) { b.rail = { o, s: 0, v: Math.max(430, v) }; o.hit = 1; G.sfx('ramp'); return; }
      }
      else if ('ocp'.includes(k)) {
        if (b.ghost > 0 || !touch(o, b, G.size(b))) continue;
        const fresh = o.hit < 0.5; o.hit = 1; if (!fresh) continue; if (k === 'c') o.spd = Math.min(9, o.spd + 3); G.hit(k === 'p' ? 10 : 25, o.x, o.y, true); G.sfx('pin');
      }
    }
  }
  // Ponto da peça móvel mais perto de (x, y).
  function edge(o, x, y) {
    if (o.k === 'p') return [o.x, o.y];
    if (o.k === 'c') { const c = Math.cos(o.a), s = Math.sin(o.a), t = Math.max(-o.l, Math.min(o.l, (x - o.x) * c + (y - o.y) * s)); return [o.x + c * t, o.y + s * t]; }
    return [Math.max(o.x - o.w / 2, Math.min(o.x + o.w / 2, x)), Math.max(o.y - o.h / 2, Math.min(o.y + o.h / 2, y))];
  }
  function touch(o, b, R) {
    let [qx, qy] = edge(o, b.x, b.y), dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy); const rr = R + o.r; if (d >= rr) return false;
    if (d < 0.01) { dx = 0; dy = b.y < o.y ? -1 : 1; d = 1; if (o.k === 'o') qy = o.y + dy * o.h / 2; }
    const nx = dx / d, ny = dy / d; let sx = 0, sy = 0;
    if (o.k === 'o') sx = o.v; if (o.k === 'c') { const w = o.spd * (o.x0 > 200 ? -1 : 1); sx = -(qy - o.y) * w * 2; sy = (qx - o.x) * w * 2; }
    b.x = qx + nx * rr; b.y = qy + ny * rr; b.vx -= sx; b.vy -= sy; push(b, nx, ny, 0.65, 0); b.vx += sx; b.vy += sy; push(b, nx, ny, 0, { p: 110, o: 170, c: 210 }[o.k]);
    return true;
  }
  // Os flippers trocam as luzes das faixas de lugar.
  function shift(T, i) { for (const o of T.parts) if (o.k === 'L' && !o.wait) { const L = o.list.map((z) => z.on), n = L.length; o.list.forEach((z, k) => { z.on = L[(k + (i ? n - 1 : 1)) % n]; }); } }

  // ---------- Mira ----------
  const cross = (ax, ay, bx, by, [cx, cy, dx, dy]) => { const f = (x1, y1, x2, y2, x, y) => Math.sign((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)); return f(ax, ay, bx, by, cx, cy) !== f(ax, ay, bx, by, dx, dy) && f(cx, cy, dx, dy, ax, ay) !== f(cx, cy, dx, dy, bx, by); };
  const sees = (T, x, y, x2, y2) => !T.segs.some((s) => cross(x, y, x2, y2, s)) && !T.parts.some((o) => o.k === 'D' && !o.open && cross(x, y, x2, y2, o.s));
  const shut = (T, x, y) => T.area && !T.opened && x > T.area[0] && x < T.area[2] && y > T.area[1] && y < T.area[3];
  function targets(S, T, blocks) {
    const out = []; let bank = false; for (const p of blocks) if (shut(T, p.x, p.y)) bank = true; else out.push(p);
    for (const o of T.parts) {
      if (!goal(S, o.k) && !(o.k === 'T' && bank)) continue;
      if (o.k === 'T') { for (const z of o.list) if (!z.down) out.push({ x: z.x, y: z.y, part: o, z }); } else if (o.k === 'L') { for (const z of o.list) if (!z.on) out.push({ x: z.x, y: z.y + 14, part: o, z }); }
      else out.push({ x: o.x, y: o.y + (o.k === 'G' ? 30 : 0), part: o });
    }
    return out;
  }
  const strike = (S, T, q) => { if (q.part.k === 'T') { for (const z of q.part.list) z.down = true; q.part.wait = 1.6; if (T.parts.some((d) => d.k === 'D')) open(T); } pay(S, q.part, q.x, q.y); };

  // ---------- Desenho ----------
  const box = (g, x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const lines = (g, L, w, c, dy = 0) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); for (const [a, b, x, y] of L) { g.moveTo(a, b + dy); g.lineTo(x, y + dy); } g.stroke(); };
  const trace = (g, P, w, c, dash) => { g.lineWidth = w; g.strokeStyle = c; g.setLineDash(dash || []); g.beginPath(); for (const p of P) g.lineTo(p[0], p[1]); g.stroke(); g.setLineDash([]); };
  // Chão temático, sempre de baixo contraste: rua, água, galeria, pista de dança, tapete do banco.
  function floor(g, st, [x, y, w, h]) {
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 14); g.clip(); g.fillStyle = ['rgba(20,28,60,.34)', 'rgba(130,220,255,.16)', 'rgba(24,4,14,.34)', 'rgba(20,4,50,.36)', 'rgba(4,30,44,.36)'][st]; g.fillRect(x, y, w, h);
    g.strokeStyle = g.fillStyle = ['rgba(255,255,255,.2)', 'rgba(220,248,255,.2)', 'rgba(255,190,140,.14)', 'rgba(255,140,230,.13)', 'rgba(255,220,120,.14)'][st]; g.lineWidth = 2.5;
    if (st === 0) { const tall = h > w; g.setLineDash([12, 12]); g.beginPath(); g.moveTo(tall ? x + w / 2 : x, tall ? y : y + h / 2); g.lineTo(tall ? x + w / 2 : x + w, tall ? y + h : y + h / 2); g.stroke(); }
    if (st === 1) for (let j = y + 14; j < y + h; j += 22) { g.beginPath(); g.moveTo(x, j); for (let i = x; i <= x + w; i += 6) g.lineTo(i, j + Math.sin(i / 9 + j) * 2.6); g.stroke(); }
    if (st === 2) for (let i = 0; i < w * h / 900; i++) { const a = x + (i * 61.8) % w, b = y + (i * 37.3) % h; g.beginPath(); g.moveTo(a - 4, b); g.lineTo(a, b - 5); g.lineTo(a + 4, b); g.lineTo(a, b + 5); g.fill(); }
    if (st === 3) for (let i = 0; i < w / 24; i++) for (let j = 0; j < h / 24; j++) if ((i + j) % 2) g.fillRect(x + i * 24, y + j * 24, 24, 24);
    if (st === 4) { g.beginPath(); g.roundRect(x + 7, y + 7, w - 14, h - 14, 9); g.stroke(); for (let i = -h; i < w; i += 20) { g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + h, y); g.lineWidth = 1; g.stroke(); } }
    g.restore();
  }
  // Parte parada da mesa, desenhada uma vez por rodada.
  let still = null;
  function base(T, w, h) {
    if (still && still.key === T.key && still.width === w) return still;
    const c = document.createElement('canvas'), k = G.scale(); c.width = w; c.height = h; c.key = T.key; const g = c.getContext('2d'), Q = LOOK[T.st]; g.scale(k, k); g.lineCap = g.lineJoin = 'round';
    for (const z of T.zones) floor(g, T.st, z);
    if (T.name) { g.textAlign = 'center'; g.font = '700 21px Fredoka, sans-serif'; g.fillStyle = 'rgba(255,255,255,.13)'; g.fillText(T.name.toUpperCase(), 200, 462, 128); }   // nome da mesa pintado no chão
    for (const o of T.parts) {
      if (o.k === 'W') { box(g, o.x, o.y, o.w, o.h, 10, T.st === 4 ? 'rgba(10,14,40,.5)' : 'rgba(150,226,255,.2)'); if (T.st === 4) { g.strokeStyle = 'rgba(255,220,120,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(o.x + 6, o.y + 1); g.lineTo(o.x + o.w - 6, o.y + 1); g.moveTo(o.x + 6, o.y + o.h - 1); g.lineTo(o.x + o.w - 6, o.y + o.h - 1); g.stroke(); } }
      if (o.k === 'H') { G.disc(g, o.x, o.y, 19, INK); G.disc(g, o.x, o.y, 17, Q.wall[1]); G.disc(g, o.x, o.y, 13.5, '#12041f'); g.setLineDash([3, 7]); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(o.x, o.y); g.quadraticCurveTo((o.x + o.out[0]) / 2 + 20, (o.y + o.out[1]) / 2, ...o.out); g.stroke(); g.setLineDash([]); G.disc(g, ...o.out, 10, 'rgba(18,4,31,.6)'); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(...o.out, 10, 0, TAU); g.stroke(); }
      if (o.k === 'I') { G.disc(g, o.x, o.y + 3, o.r + 2, 'rgba(10,20,60,.35)'); G.disc(g, o.x, o.y, o.r, '#bff0ff'); G.disc(g, o.x, o.y, o.r - 3, '#d8a850'); G.disc(g, o.x, o.y - 1, o.r - 5, '#ffdf96'); g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.moveTo(o.x - 3, o.y + 8); g.lineTo(o.x, o.y - 7); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#a8683a'; g.stroke(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 0.3; g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.moveTo(o.x, o.y - 7); g.lineTo(o.x + Math.cos(a) * 12, o.y - 7 + Math.sin(a) * 8); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#1fae58'; g.stroke(); } }
    }
    lines(g, T.segs, 12, 'rgba(20,4,40,.32)', 4); lines(g, T.segs, 11, INK); lines(g, T.segs, 7.5, Q.wall[0]); lines(g, T.segs, 6, Q.wall[1]); lines(g, T.segs, 2, Q.wall[2], -1.2);
    return (still = c);
  }
  // Setas de luz no chão, da cor do diamante, apontando do lado dos flippers para o lugar que paga.
  function arrow(g, S, o, time) {
    const q = goal(S, o.k); if (!q) return; let dx = 200 - o.x, dy = 560 - o.y; if (o.k === 'R') { const [, , a, b] = along(o.path, 2); dx = -a; dy = -b; } if (o.k === 'G' || o.k === 'L') dx = 0;
    const n = Math.hypot(dx, dy), run = Math.floor(time * 3) % 3; dx /= n; dy /= n; g.fillStyle = Gems.COLORS[q.c][0];
    for (let i = 0; i < 3; i++) { const s = (o.k === 'L' ? 22 : 34) + i * 15, x = o.x + dx * s, y = o.y + dy * s, w = 6.5 - i; g.globalAlpha = 2 - run === i ? 0.95 : 0.45; g.beginPath(); g.moveTo(x - dx * w, y - dy * w); g.lineTo(x + dx * w * 0.7 - dy * w, y + dy * w * 0.7 + dx * w); g.lineTo(x + dx * w * 0.7 + dy * w, y + dy * w * 0.7 - dx * w); g.fill(); } g.globalAlpha = 1;
  }
  const gemAt = (g, S, o, x, y, k) => { const q = goal(S, o.k); if (q) G.gem(q.c, x, y, k); return !!q; };
  function under(S, T, g, w, h, time) {
    if (!T) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(base(T, w, h), 0, 0); g.restore(); const Q = LOOK[T.st], [c, l] = Q.tint; g.lineCap = g.lineJoin = 'round';
    for (const o of T.parts) {
      const z = 1 + o.hit * 0.12, k = o.k;
      if (k === 'W') { g.strokeStyle = T.st === 4 ? 'rgba(255,220,120,.55)' : 'rgba(230,250,255,.5)'; g.lineWidth = 3; const vert = Math.abs(o.ay) > Math.abs(o.ax), s = Math.sign(vert ? o.ay : o.ax * o.f), L = vert ? o.h : o.w, n = Math.floor(L / 44); g.globalAlpha = Math.min(1, Math.abs(o.f)); g.beginPath(); for (let i = 0; i < n; i++) { const p = (((i * L / n + time * 34 * s) % L) + L) % L, x = vert ? o.x + o.w / 2 : o.x + p, y = vert ? o.y + p : o.y + o.h / 2; if (p < 8 || p > L - 8) continue; if (vert) { g.moveTo(x - 8, y - 5 * s); g.lineTo(x, y + 3 * s); g.lineTo(x + 8, y - 5 * s); } else { g.moveTo(x - 5 * s, y - 8); g.lineTo(x + 3 * s, y); g.lineTo(x - 5 * s, y + 8); } } g.stroke(); g.globalAlpha = 1; }
      if (k === 'S') { const [a, b, d] = o.p, m = o.side ? -1 : 1; for (const [w, f] of [[11, INK], [7, Q.wall[1]]]) { g.lineWidth = w; g.strokeStyle = f; g.fillStyle = o.hit > 0.2 ? '#fff' : Q.wall[0]; g.beginPath(); for (const p of o.p) g.lineTo(...p); g.closePath(); g.stroke(); g.fill(); } g.lineWidth = 3; g.strokeStyle = o.hit > 0.2 ? '#fff' : Q.wall[2]; g.beginPath(); g.moveTo(...a); g.lineTo(...d); g.stroke(); G.disc(g, b[0] + 11 * m, b[1] - 6, 4, l); }
      if (k === 'M') { G.disc(g, o.x, o.y + 3, o.r + 2, 'rgba(20,4,40,.35)'); G.disc(g, o.x, o.y, (o.r + 1.5) * z, INK); G.disc(g, o.x, o.y, (o.r - 0.5) * z, o.hit > 0.3 ? '#fff' : Q.wall[1]); G.disc(g, o.x, o.y, o.r - 4, Q.wall[0]); G.disc(g, o.x, o.y, o.r - 6.5, l); }
      if (k === 'U') for (const q of o.list) { G.disc(g, q.x, q.y, 7, INK); G.disc(g, q.x, q.y, 5.4, q.on ? '#fff3b8' : Q.wall[1]); if (!q.on) G.disc(g, q.x, q.y, 3.6, Q.wall[0]); if (q.on) { g.globalAlpha = 0.3; G.disc(g, q.x, q.y, 11, '#ffe98a'); g.globalAlpha = 1; } }
      if ('RBTHGL'.includes(k)) arrow(g, S, o, time);
      if (k === 'B') {
        g.save(); g.translate(o.x, o.y); g.scale(z, z); G.disc(g, 0, 3, 20, 'rgba(20,4,40,.35)'); G.disc(g, 0, 0, 20, INK); G.disc(g, 0, 0, 18, c); G.disc(g, 0, 0, 14.5, l); G.disc(g, 0, 0, 12, o.hit > 0.3 ? '#fff' : INK); g.restore();
        if (gemAt(g, S, o, o.x, o.y, 0.72 * z)) { for (let i = 0; i < HITS; i++) { const a = -Math.PI / 2 + (i - (HITS - 1) / 2) * 0.62; G.disc(g, o.x + Math.cos(a) * 16.5, o.y + Math.sin(a) * 16.5, 3.2, INK); G.disc(g, o.x + Math.cos(a) * 16.5, o.y + Math.sin(a) * 16.5, 2.1, i < o.n ? '#4dff6a' : '#fff'); } } else G.badge(g, T.st, o.x, o.y, 0.95);
      }
      if (k === 'T') {
        for (const q of o.list) { if (q.down) { box(g, q.x - o.w / 2, q.y - o.h / 2, o.w, o.h, 3, 'rgba(20,4,40,.4)'); continue; } box(g, q.x - o.w / 2 - 2, q.y - o.h / 2 - 2, o.w + 4, o.h + 4, 5, INK); box(g, q.x - o.w / 2, q.y - o.h / 2, o.w, o.h, 3, c); box(g, q.x - o.w / 2 + 2, q.y - o.h / 2 + 2, o.w - 4, o.h - 4, 2, l); }
        const v = o.h > o.w, m = v ? (o.x < 200 ? 1 : -1) : 0; gemAt(g, S, o, o.x + m * 21, o.y + (v ? 0 : 20), 0.72); if (T.area && !T.opened && !goal(S, 'T')) key(g, o.x + m * 21, o.y + (v ? 0 : 20));
      }
      if (k === 'H') { for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(200,240,255,${0.5 - i * 0.12})`; g.lineWidth = 2; g.beginPath(); g.arc(o.x, o.y, 11 - i * 3.4, time * (2 + i) + i * 2, time * (2 + i) + i * 2 + 3.6); g.stroke(); } if (o.pull) { g.strokeStyle = 'rgba(200,240,255,.28)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); for (let a = 0; a < 3; a += 0.2) g.lineTo(o.x + Math.cos(a + time * 1.4 + i * TAU / 3) * (22 + a * 12), o.y + Math.sin(a + time * 1.4 + i * TAU / 3) * (22 + a * 12)); g.stroke(); } } gemAt(g, S, o, o.x, o.y - 1, 0.7 * z); }
      if (k === 'G') {
        const h = Math.abs(Math.cos(o.a * Math.PI)) * 11 + 1.6; for (const s of [-1, 1]) { G.disc(g, o.x + s * o.w / 2, o.y, 6, INK); G.disc(g, o.x + s * o.w / 2, o.y, 4, Q.wall[1]); } g.lineWidth = 3; g.strokeStyle = INK; g.beginPath(); g.moveTo(o.x - o.w / 2, o.y); g.lineTo(o.x + o.w / 2, o.y); g.stroke();
        const p = Math.min(26, o.w - 10); box(g, o.x - p / 2 - 2, o.y - h - 2, p + 4, h * 2 + 4, 4, INK); box(g, o.x - p / 2, o.y - h, p, h * 2, 3, l); if (h > 7) gemAt(g, S, o, o.x, o.y, 0.62); if (goal(S, 'G')) { box(g, o.x - 15, o.y + 17, 30, 6, 3, INK); box(g, o.x - 13.5, o.y + 18.5, 27 * Math.max(0.08, o.n / SPIN), 3, 1.5, '#4dff6a'); }
      }
      if (k === 'L') { for (const q of o.list) { G.disc(g, q.x, q.y, 9.5, INK); G.disc(g, q.x, q.y, 7.5, q.on ? '#ffe98a' : '#6a4a90'); if (!gemAt(g, S, o, q.x, q.y, q.on ? 0.62 : 0.42)) G.disc(g, q.x, q.y, 3.4, q.on ? '#fff' : '#a98fc8'); if (q.on) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(q.x, q.y, 11, 0, TAU); g.stroke(); } } }
      if (k === 'D' && !o.open) { const [a, b, x, y] = o.s, m = Math.atan2(y - b, x - a), n = Math.hypot(x - a, y - b); g.save(); g.translate(o.x + (o.hit > 0.2 ? 2 : 0), o.y); g.rotate(m); box(g, -n / 2 + 3, -7, n - 6, 14, 4, INK); box(g, -n / 2 + 5, -5, n - 10, 10, 3, '#8a97bb'); for (let i = -n / 2 + 12; i < n / 2 - 10; i += 14) box(g, i, -5, 6, 10, 0, '#ffcf3a'); g.restore(); lock(g, o.x, o.y); }
      if (k === 'R') { const P = o.path; trace(g, P, 34, 'rgba(20,4,40,.26)'); }
      if (k === 'p') { g.save(); g.translate(o.x, o.y); g.scale(z, z); G.disc(g, 0, 3, 11, 'rgba(28,6,48,.35)'); G.disc(g, 0, 0, 10.5, INK); G.disc(g, 0, 0, 8.5, o.hit > 0.2 ? '#fff' : c); G.disc(g, 0, 0, 5.4, l); G.disc(g, 0, 0, 3, c); g.restore(); }
      if (k === 'c') { g.save(); g.translate(o.x, o.y); g.rotate(o.a); for (const [w, f] of [[15, INK], [10, Q.wall[0]], [6, Q.wall[1]]]) { g.lineWidth = w; g.strokeStyle = f; g.beginPath(); g.moveTo(-o.l, 0); g.lineTo(o.l, 0); g.stroke(); } for (const s of [-1, 1]) { G.disc(g, s * o.l, 0, 6.5, INK); G.disc(g, s * o.l, 0, 4.6, c); } G.disc(g, 0, 0, 11, INK); G.disc(g, 0, 0, 8.6, c); G.disc(g, 0, 0, 4, l); g.restore(); }
      if (k === 'o') mover(g, o, T.st, c);
    }
  }
  const lock = (g, x, y) => { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(x, y - 5, 5, Math.PI, TAU); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.stroke(); box(g, x - 9, y - 5, 18, 14, 4, INK); box(g, x - 7, y - 3, 14, 10, 3, '#ffcf3a'); G.disc(g, x, y + 1.5, 2, INK); };
  const key = (g, x, y) => { G.disc(g, x, y, 10, INK); G.disc(g, x, y, 8.4, '#fff3c4'); g.strokeStyle = '#a8600a'; g.lineWidth = 2.4; g.beginPath(); g.arc(x - 3, y, 2.6, 0, TAU); g.moveTo(x, y); g.lineTo(x + 5.5, y); g.lineTo(x + 5.5, y + 3); g.stroke(); };
  function mover(g, o, st, c) {
    g.save(); g.translate(o.x, o.y); g.scale(o.v < 0 ? -1 : 1, 1); box(g, -32, -8, 64, 22, 8, 'rgba(28,6,48,.35)');
    if (st === 1) { G.poly([[-34, -5], [34, -5], [24, 14], [-24, 14]], INK); G.poly([[-30, -2], [30, -2], [22, 11], [-22, 11]], '#fff'); box(g, -24, 2, 48, 3, 0, c); box(g, -15, -13, 26, 11, 3, INK); box(g, -13, -11, 22, 9, 2, '#8fd8ff'); }
    else if (st === 4) { G.poly([[-34, 13], [-26, -13], [26, -13], [34, 13]], INK); G.poly([[-30, 10.5], [-24, -10.5], [24, -10.5], [30, 10.5]], '#f0a81c'); G.poly([[-21, -7], [21, -7], [24, 5], [-24, 5]], '#ffdc50'); }
    else if (st === 2) { box(g, -33.5, -12.5, 67, 25, 6, INK); box(g, -31, -10, 62, 20, 4, '#cfeeff'); for (const [x, q] of [[-19, 3], [0, 0], [19, 2]]) G.gem(q, x, 0, 0.55); box(g, -31, 7, 62, 3, 0, '#f0a81c'); }
    else { box(g, -33.5, -12.5, 67, 24, 7, INK); box(g, -31, -10, 62, 19, 5, st ? '#fff' : '#ff8a2a'); for (let i = 0; i < 4; i++) box(g, -26 + i * 13, -7, 10, 7, 2, st ? '#4a2a7a' : '#d8f4ff'); box(g, -31, 3, 62, 2.4, 0, st ? '#f7bb2c' : '#fff'); for (const x of [-18, 18]) { G.disc(g, x, 11, 5.5, INK); G.disc(g, x, 11, 2.4, '#d8dff0'); } }
    g.restore();
  }
  // Rampas passam por cima da bola e dos blocos: meio transparentes, com setas que correm no sentido da volta.
  function over(S, T, g, time) {
    if (!T) return; const Q = LOOK[T.st]; g.lineCap = g.lineJoin = 'round';
    for (const o of T.parts) if (o.k === 'R') {
      const P = o.path, on = goal(S, 'R'), side = (d) => P.map(([x, y], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (b[1] - a[1]) / L * d, y + (b[0] - a[0]) / L * d]; }), A = side(13), B = side(-13);
      g.globalAlpha = 0.55; g.lineCap = 'butt'; trace(g, P, 24, Q.ramp[0]); g.globalAlpha = 1;
      if (T.st === 2) { g.globalAlpha = 0.6; trace(g, P, 18, '#3a2214', [4, 9]); g.globalAlpha = 1; }
      g.lineCap = 'round'; for (const L of [A, B]) { trace(g, L, 6.5, INK); trace(g, L, 3.4, Q.ramp[1]); }
      g.strokeStyle = on ? '#fff' : Q.ramp[2]; g.lineWidth = 3; for (let s = (time * 60) % 46; s < o.len - 8; s += 46) { const [x, y, dx, dy] = along(P, s); g.globalAlpha = on ? 0.9 : 0.45; g.beginPath(); g.moveTo(x - dx * 4 - dy * 6, y - dy * 4 + dx * 6); g.lineTo(x + dx * 3, y + dy * 3); g.lineTo(x - dx * 4 + dy * 6, y - dy * 4 - dx * 6); g.stroke(); } g.globalAlpha = 1;
      const [x, y] = P[0]; g.save(); g.translate(x, y); g.globalAlpha = on ? 1 : 0.7; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.stroke(); g.strokeStyle = on ? '#fff' : Q.ramp[1]; g.lineWidth = 3.4; g.stroke(); g.restore(); if (on) gemAt(g, S, o, x, y, 0.8);
    }
  }
  return { make, clear, step, carry, ball, shift, sees, targets, strike, under, over };
};
