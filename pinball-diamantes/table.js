// A mesa de pinball: barreiras, rampas, rebatedores, alvos, buracos, catracas, faixas, portas, correnteza e peças que se mexem.
// As peças com um diamante desenhado pagam diamante daquela cor. As outras pagam pontos.
window.Table = (G) => {
  const { TAU } = G, INK = '#2b0a4a', WR = 7, WY = 1, DR = 9.5, DY = -1.5,   // WR e DR: meia espessura de barreira e porta, como desenhadas; WY e DY: centro do desenho em relação à linha
    CAR = [[56, 42], [70, 38], [56, 48], [76, 24], [60, 29]],   // o que cada veículo ocupa na tela
    HITS = 3, SPIN = 5;   // batidas por diamante no rebatedor; voltas por diamante na catraca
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
      if ('ocp'.includes(p.k)) Object.assign(o, { x0: p.x, w: p.k === 'o' ? CAR[spec.st][0] : 28, h: p.k === 'o' ? CAR[spec.st][1] : 28, r: p.k === 'p' ? 9.5 : p.k === 'c' ? 8 : 0, l: 27, dy: p.k === 'o' ? -5 : p.k === 'c' ? -3 : 0, a: i, v: 0, spd: 2.4 });
      if (p.k === 'G') o.a = 0;
      return o;
    });
    return { id: `${q.id}${q.side}`, name: q.name, st: spec.st, segs: q.segs, parts, side: q.side, area: q.area, zones: q.zones, flips: parts.filter((o) => o.k === 'F'), key: Math.random() };
  }

  // ---------- Diamantes da mesa ----------
  const goal = (S, k) => (S.fin || S.over ? null : S.goals.find((q) => q.src === k && q.got < q.n));
  function pay(S, o, x = o.x, y = o.y) {
    const q = goal(S, o.k); o.n = 0; G.ring(x, y, 34); 
    if (q) G.collect(q.c, x, y); else { G.hit(o.k === 'G' ? 150 : 400, x, y); G.coinPop(x, y, 8); }
  }
  const open = (T) => { for (const o of T.parts) if (o.k === 'D' && !o.open) { o.open = true; o.hit = 1; T.opened = true; } };

  function step(S, T, g) {
    for (const o of T.parts) {
      o.hit = Math.max(0, o.hit - g * 5); o.cd = Math.max(0, o.cd - g);
      if (o.list) for (const z of o.list) z.hit = Math.max(0, z.hit - g * 5);
      if (o.k === 'o') { o.t += g; const x = o.x0 + Math.sin(o.t * 0.9) * o.amp; o.v = g ? (x - o.x) / g : 0; o.x = x; }
      if (o.k === 'c') { o.spd += (2.4 - o.spd) * Math.min(1, g); o.a += o.spd * g * (o.x0 > 200 ? -1 : 1); }
      if (o.k === 'W') { o.t += g; o.f = o.osc ? Math.sin(o.t * 0.8) : 1; }
      if (o.k === 'G' && o.spin > 0) { const was = Math.floor(o.a); o.a += o.spin * g; o.spin -= o.spin * 1.5 * g + g; if (Math.floor(o.a) > was) { G.sfx('spin'); G.hit(40, o.x, o.y, true); if (++o.n >= SPIN) pay(S, o); } }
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
  function seg(b, s, r, rest, kick, off = 0) {
    const q = near(b.x, b.y - off, s), qx = q[0], qy = q[1] + off, dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy), R = G.size(b) + r; if (d >= R || !d) return false;
    b.x = qx + dx / d * R; b.y = qy + dy / d * R; push(b, dx / d, dy / d, rest, kick); return true;
  }
  function ball(S, T, b, dt) {
    if (b.ghost > 0) return; for (const s of T.segs) seg(b, s, WR, 0.4, 0, WY);
    for (const o of T.parts) {
      const k = o.k;
      if (k === 'D') { if (!o.open && seg(b, o.s, DR, 0.5, 0, DY) && o.cd <= 0) { o.cd = 0.4; o.hit = 1; G.sfx('door'); G.sparks?.(b.x, b.y, '#cfe4ff', 6, 190); } }
      else if (k === 'S') {
        const [a, c, d] = o.p; seg(b, [...a, ...c], 5, 0.4); seg(b, [...c, ...d], 5, 0.4);
        if (seg(b, [...a, ...d], 5, 0.5, o.cd > 0 ? 0 : 230) && o.cd <= 0) {
          o.cd = 0.25; o.hit = 1; G.sfx('bump'); G.hit(40, b.x, b.y, true);
          G.ring(b.x, b.y, 34, '#ffe47a'); G.glow?.(b.x, b.y, 44, '#ffdc50'); G.sparks?.(b.x, b.y, '#ffe98a', 9, 250); G.punch?.(1.3);
        }
      }
      else if (k === 'M') {
        if (G.circle(b, o, 0.5, o.cd > 0 ? 0 : 240) && o.cd <= 0) {
          o.cd = 0.15; o.hit = 1; G.sfx('bump'); G.hit(40, o.x, o.y, true);
          G.ring(o.x, o.y, 30, '#ffb84a'); G.glow?.(o.x, o.y, 38, '#ffae30'); G.sparks?.(o.x, o.y, '#ffe98a', 7, 230);
        }
      }
      else if (k === 'U') {   // luzes de piso: todas acesas protegem a bola e aumentam o jackpot
        if (o.wait > 0) continue;
        for (const z of o.list) if (!z.on && Math.hypot(b.x - z.x, b.y - z.y) < 17) {
          z.on = true; z.hit = 1; G.sfx('lane'); G.hit(60, z.x, z.y, true); G.glow?.(z.x, z.y, 28, '#ffe87a'); G.sparks?.(z.x, z.y, '#fff2a8', 5, 160);
          if (o.list.every((y) => y.on)) { o.wait = 1.4; G.hit(600, 200, 470, true); S.saveT = Math.max(S.saveT, 8); S.saved = false; G.ring(200, 480, 90, '#88f2ff'); G.glow?.(200, 480, 90, '#88f2ff'); G.punch?.(2.2); G.word('Luzes acesas!', 200, 520, 30, '#ffe98a'); G.sfx('gate'); }
        }
      }
      else if (k === 'I') { if (G.circle(b, o, 0.6, 60) && o.cd <= 0) { o.cd = 0.2; o.hit = 0.6; G.hit(30, o.x, o.y, true); G.sparks?.(b.x, b.y, '#ffe4a0', 4, 150); } }
      else if (k === 'B') {
        if (!G.circle(b, o, 0.6, 330) || o.cd > 0) continue;
        o.cd = 0.12; o.hit = 1; G.sfx('bump'); G.hit(100, o.x, o.y, true);
        G.ring(o.x, o.y, 48, '#ffe066'); G.glow?.(o.x, o.y, 64, '#ffd44d'); G.sparks?.(o.x, o.y, '#fff2a8', 11, 290); G.punch?.(1.9);
        if (!goal(S, 'B')) { o.n = 0; } else if (++o.n >= HITS) pay(S, o);
      }
      else if (k === 'T') {
        for (const z of o.list) if (!z.down && G.rect(b, { x: z.x, y: z.y, w: o.w, h: o.h }, 0.6, 140) && !S.endT) {
          z.down = true; z.hit = 1; G.sfx('target'); G.hit(120, z.x, z.y, true);
          G.ring(z.x, z.y, 32, '#ff6a9a'); G.glow?.(z.x, z.y, 40, '#ff80b0'); G.sparks?.(z.x, z.y, '#ffd4e6', 8, 230); G.punch?.(1.4);
          if (o.list.every((y) => y.down)) { o.wait = 1.6; pay(S, o); G.punch?.(2.5, 0.03); if (T.parts.some((d) => d.k === 'D' && !d.open)) { open(T); G.sfx('gate'); G.word('Porta aberta!', 200, 520, 32, '#ffe98a'); } }
          break;
        }
      }
      else if (k === 'H') {
        if (o.cd > 0 || b.ghost > 0 || S.fin) continue; const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy);
        if (o.pull && d < 74 && d > 1) { b.vx += (dx / d * 620 - dy / d * 420) * dt; b.vy += (dy / d * 620 + dx / d * 420) * dt; }
        if (d < 12) { b.hole = { o, t: 0.65 }; b.x = o.x; b.y = o.y; o.hit = 1; o.cd = 2; G.sfx('hole'); G.ring(o.x, o.y, 48, '#a8e6ff'); G.glow?.(o.x, o.y, 58, '#8ad8ff'); G.sparks?.(o.x, o.y, '#c8f2ff', 10, 220); pay(S, o); return; }
      }
      else if (k === 'G') { if (Math.abs(b.x - o.x) < o.w / 2 && Math.abs(b.y - o.y) < 7 && o.cd <= 0 && Math.abs(b.vy) > 40) { o.cd = 0.25; o.hit = 1; o.spin = Math.min(16, (o.spin || 0) + Math.abs(b.vy) / 60); G.sparks?.(o.x, o.y, '#ffe47a', 6, 200); } }
      else if (k === 'L') {
        if (o.wait > 0) continue;
        for (const z of o.list) if (!z.on && Math.hypot(b.x - z.x, b.y - z.y) < 17) { z.on = true; z.hit = 1; G.sfx('lane'); G.hit(120, z.x, z.y, true); G.glow?.(z.x, z.y, 32, '#ffe87a'); G.sparks?.(z.x, z.y, '#fff2a8', 6, 170); if (o.list.every((y) => y.on)) { o.wait = 1.4; G.punch?.(2.0); pay(S, o); } }
      }
      else if (k === 'W') { if (Math.abs(b.x - o.x - o.w / 2) < o.w / 2 && Math.abs(b.y - o.y - o.h / 2) < o.h / 2) { b.vx += o.ax * o.f * dt; b.vy += o.ay * o.f * dt; } }
      else if (k === 'E') {
        if (S.fin || S.endT || S.over || b.lifted > S.time || Math.abs(b.x - o.x) > o.w / 2 || Math.abs(b.y - o.y) > o.h / 2) continue;
        b.lifted = S.time + 1.2; o.hit = 1; G.lift(o.i, b); return;
      }
      else if (k === 'R') {
        if (o.cd > 0 || S.fin || S.endT) continue; const v = Math.hypot(b.vx, b.vy), [, , dx, dy] = along(o.path, 2);
        if (Math.hypot(b.x - o.x, b.y - o.y) < 19 && v > 170 && (b.vx * dx + b.vy * dy) / v > 0.45) { b.rail = { o, s: 0, v: Math.max(430, v) }; o.hit = 1; G.sfx('ramp'); G.ring(o.x, o.y, 36, '#ffe98a'); G.sparks?.(o.x, o.y, '#fff2a8', 8, 220); return; }
      }
      else if ('ocp'.includes(k)) {
        if (b.ghost > 0 || !touch(o, b, G.size(b))) continue;
        const fresh = o.hit < 0.5; o.hit = 1; if (!fresh) continue; if (k === 'c') o.spd = Math.min(9, o.spd + 3); G.hit(k === 'p' ? 20 : 40, o.x, o.y, true); G.sfx('pin'); G.sparks?.(b.x, b.y, '#ffe48a', 6, 200); G.glow?.(b.x, b.y, 30, '#ffd854');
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
    let [qx, qy] = edge(o, b.x, b.y - o.dy); qy += o.dy; let dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy); const rr = R + o.r; if (d >= rr) return false;
    if (d < 0.01) { dx = 0; dy = b.y < o.y + o.dy ? -1 : 1; d = 1; if (o.k === 'o') qy = o.y + o.dy + dy * o.h / 2; }
    const nx = dx / d, ny = dy / d; let sx = 0, sy = 0;
    if (o.k === 'o') sx = o.v; if (o.k === 'c') { const w = o.spd * (o.x0 > 200 ? -1 : 1); sx = -(qy - o.dy - o.y) * w * 2; sy = (qx - o.x) * w * 2; }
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

  // ---------- Desenho 3D da mesa ----------
  const box = (g, x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const lines = (g, L, w, c, dy = 0) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); for (const [a, b, x, y] of L) { g.moveTo(a, b + dy); g.lineTo(x, y + dy); } g.stroke(); };
  const trace = (g, P, w, c, dash) => { g.lineWidth = w; g.strokeStyle = c; g.setLineDash(dash || []); g.beginPath(); for (const p of P) g.lineTo(p[0], p[1]); g.stroke(); g.setLineDash([]); };
  // Domo metálico 3D com pedestal proporcional ao raio (volume limpo sem parecer esticado).
  function dome(g, x, y, r, c0, c1, c2, hit) {
    const h = Math.min(4.2, Math.max(2.4, r * 0.25)), lift = -Math.min(2.2, Math.max(1.2, r * 0.12));
    G.disc(g, x, y + h + 2.8, r + 1.8, 'rgba(6, 1, 18, .44)');
    const sk = g.createLinearGradient(x - r, y, x + r, y);
    sk.addColorStop(0, '#5a2404'); sk.addColorStop(0.5, '#d68214'); sk.addColorStop(1, '#4c1d04');
    G.disc(g, x, y + h, r + 1.2, INK);
    G.disc(g, x, y + h - 0.6, r + 0.3, sk);
    if (Sprites.draw(g, 'bumper-gold', x, y + lift, r * 2.4, r * 2.4)) {
      if (hit) { g.globalAlpha = 0.58; G.disc(g, x, y + lift, r * 0.92, '#fff6c4'); g.globalAlpha = 1; }
      return;
    }
    G.disc(g, x, y + lift, r + 1.5, INK);
    G.disc(g, x, y + lift, r, '#f2a61c');
    G.disc(g, x, y + lift, r * 0.78, hit ? '#fff' : c1);
  }
  // Chão temático, sempre de baixo contraste: rua, água, galeria, pista de dança, tapete do banco.
  function floor(g, st, [x, y, w, h]) {
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 14); g.clip();
    g.fillStyle = ['rgba(10,22,42,.26)', 'rgba(130,220,255,.13)', 'rgba(24,4,14,.28)', 'rgba(20,4,50,.3)', 'rgba(4,26,38,.3)'][st]; g.fillRect(x, y, w, h);
    g.strokeStyle = g.fillStyle = ['rgba(255,245,200,.14)', 'rgba(220,248,255,.18)', 'rgba(255,205,150,.13)', 'rgba(255,150,235,.13)', 'rgba(255,224,130,.14)'][st]; g.lineWidth = 2;
    if (st === 0) { const tall = h > w; g.setLineDash([10, 12]); g.beginPath(); g.moveTo(tall ? x + w / 2 : x, tall ? y : y + h / 2); g.lineTo(tall ? x + w / 2 : x + w, tall ? y + h : y + h / 2); g.stroke(); }
    if (st === 1) for (let j = y + 14; j < y + h; j += 22) { g.beginPath(); g.moveTo(x, j); for (let i = x; i <= x + w; i += 6) g.lineTo(i, j + Math.sin(i / 9 + j) * 2.6); g.stroke(); }
    if (st === 2) for (let i = 0; i < w * h / 900; i++) { const a = x + (i * 61.8) % w, b = y + (i * 37.3) % h; g.beginPath(); g.moveTo(a - 4, b); g.lineTo(a, b - 5); g.lineTo(a + 4, b); g.lineTo(a, b + 5); g.fill(); }
    if (st === 3) for (let i = 0; i < w / 24; i++) for (let j = 0; j < h / 24; j++) if ((i + j) % 2) g.fillRect(x + i * 24, y + j * 24, 24, 24);
    if (st === 4) { g.beginPath(); g.roundRect(x + 7, y + 7, w - 14, h - 14, 9); g.stroke(); for (let i = -h; i < w; i += 20) { g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + h, y); g.lineWidth = 1; g.stroke(); } }
    g.restore();
    g.strokeStyle = 'rgba(255, 240, 180, .1)'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(x, y, w, h, 14); g.stroke();
  }
  // Parte parada da mesa, desenhada uma vez por rodada.
  let still = null;
  function base(T, w, h) {
    if (still && still.key === T.key && still.width === w) return still;
    const c = document.createElement('canvas'), k = G.scale(); c.width = w; c.height = h; c.key = T.key; const g = c.getContext('2d'), Q = LOOK[T.st]; g.scale(k, k); g.lineCap = g.lineJoin = 'round';
    for (const z of T.zones) floor(g, T.st, z);
    if (T.name) { g.textAlign = 'center'; g.font = '700 22px Fredoka, sans-serif'; g.fillStyle = 'rgba(255,250,230,.14)'; g.fillText(T.name.toUpperCase(), 200, 548, 138); }
    for (const o of T.parts) {
      if (o.k === 'W') { box(g, o.x, o.y, o.w, o.h, 10, T.st === 4 ? 'rgba(10,14,40,.48)' : 'rgba(150,226,255,.18)'); if (T.st === 4) { g.strokeStyle = 'rgba(255,220,120,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(o.x + 6, o.y + 1); g.lineTo(o.x + o.w - 6, o.y + 1); g.moveTo(o.x + 6, o.y + o.h - 1); g.lineTo(o.x + o.w - 6, o.y + o.h - 1); g.stroke(); } }
      if (o.k === 'H') {
        G.disc(g, o.x, o.y + 3, 20.5, 'rgba(12, 3, 24, .45)');
        if (!Sprites.draw(g, 'table-vortex', o.x, o.y, 44, 44)) {
          G.disc(g, o.x, o.y, 19.5, INK); G.disc(g, o.x, o.y, 17.5, '#f0a61c'); G.disc(g, o.x, o.y, 13.8, '#12041f');
        }
        g.setLineDash([3, 7]); g.lineWidth = 2; g.strokeStyle = 'rgba(255,240,180,.26)'; g.beginPath(); g.moveTo(o.x, o.y); g.quadraticCurveTo((o.x + o.out[0]) / 2 + 20, (o.y + o.out[1]) / 2, ...o.out); g.stroke(); g.setLineDash([]);
        G.disc(g, ...o.out, 10.5, 'rgba(18,4,31,.65)'); g.lineWidth = 2.2; g.strokeStyle = 'rgba(255,230,140,.45)'; g.beginPath(); g.arc(...o.out, 10.5, 0, TAU); g.stroke();
      }
      if (o.k === 'I') {
        G.disc(g, o.x, o.y + 6.0, o.r + 2.2, 'rgba(6,10,36,.44)');
        G.disc(g, o.x, o.y + 2.8, o.r + 1, INK);
        G.disc(g, o.x, o.y + 2.0, o.r, '#5e2c08');
        if (!Sprites.draw(g, 'table-island', o.x, o.y - 2.0, o.r * 2.25, o.r * 2.25)) {
          G.disc(g, o.x, o.y - 2.0, o.r, '#bff0ff'); G.disc(g, o.x, o.y - 2.0, o.r - 3, '#d8a850');
        }
      }
    }
    // Barreiras metálicas com extrusão vertical 3D equilibrada
    lines(g, T.segs, 14.5, 'rgba(6,1,18,.46)', 7.4);
    lines(g, T.segs, 13, INK, 3.0);
    lines(g, T.segs, 9.8, '#3a1204', 2.8);
    lines(g, T.segs, 8.8, Q.wall[0], 1.8);
    lines(g, T.segs, 12, INK, -1.4);
    lines(g, T.segs, 8.6, Q.wall[0], -1.4);
    lines(g, T.segs, 6.4, Q.wall[1], -1.7);
    lines(g, T.segs, 2.4, Q.wall[2], -2.7);
    // Rebites/postes dourados nas pontas das barreiras
    for (const [a, b, x, y] of T.segs) for (const [px, py] of [[a, b], [x, y]]) {
      G.disc(g, px, py - 1.4, 5.0, INK); G.disc(g, px, py - 1.7, 3.5, Q.wall[1]); G.disc(g, px - 0.8, py - 2.4, 1.3, Q.wall[2]);
    }
    return (still = c);
  }
  Sprites.onLoad(() => { still = null; });
  // Setas luminosas no chão apontando para o alvo que paga diamante.
  function arrow(g, S, o, time) {
    const q = goal(S, o.k); if (!q) return; let dx = 200 - o.x, dy = 640 - o.y; if (o.k === 'R') { const [, , a, b] = along(o.path, 2); dx = -a; dy = -b; } if (o.k === 'G' || o.k === 'L') dx = 0;
    const n = Math.hypot(dx, dy), run = Math.floor(time * 3) % 3; dx /= n; dy /= n;
    for (let i = 0; i < 3; i++) {
      const s = (o.k === 'L' ? 22 : 34) + i * 15, x = o.x + dx * s, y = o.y + dy * s, w = 7 - i * 0.9, lit = 2 - run === i;
      g.fillStyle = lit ? '#fff' : Gems.COLORS[q.c][0];
      g.globalAlpha = lit ? 0.96 : 0.52;
      g.beginPath(); g.moveTo(x - dx * w, y - dy * w); g.lineTo(x + dx * w * 0.7 - dy * w, y + dy * w * 0.7 + dx * w); g.lineTo(x + dx * w * 0.25, y + dy * w * 0.25); g.lineTo(x + dx * w * 0.7 + dy * w, y + dy * w * 0.7 - dx * w); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
  }
  const gemAt = (g, S, o, x, y, k) => { const q = goal(S, o.k); if (q) G.gemAt(q.c, x, y, k); return !!q; };
  function under(S, T, g, w, h, time) {
    if (!T) return; g.save(); const m = g.getTransform(), z = m.a / G.scale(); g.setTransform(z, 0, 0, z, m.e, m.f);   // a camada já está na escala da tela: o zoom não pode depender da largura, que inclui os trilhos laterais
     g.drawImage(base(T, w, h), 0, 0); g.restore(); const Q = LOOK[T.st], [c, l] = Q.tint; g.lineCap = g.lineJoin = 'round';
    for (const o of T.parts) {
      const z = 1 + o.hit * 0.16, k = o.k;
      if (k === 'W') { g.strokeStyle = T.st === 4 ? 'rgba(255,224,128,.6)' : 'rgba(230,250,255,.55)'; g.lineWidth = 3; const vert = Math.abs(o.ay) > Math.abs(o.ax), s = Math.sign(vert ? o.ay : o.ax * o.f), L = vert ? o.h : o.w, n = Math.floor(L / 44); g.globalAlpha = Math.min(1, Math.abs(o.f)); g.beginPath(); for (let i = 0; i < n; i++) { const p = (((i * L / n + time * 34 * s) % L) + L) % L, x = vert ? o.x + o.w / 2 : o.x + p, y = vert ? o.y + p : o.y + o.h / 2; if (p < 8 || p > L - 8) continue; if (vert) { g.moveTo(x - 8, y - 5 * s); g.lineTo(x, y + 3 * s); g.lineTo(x + 8, y - 5 * s); } else { g.moveTo(x - 5 * s, y - 8); g.lineTo(x + 3 * s, y); g.lineTo(x - 5 * s, y + 8); } } g.stroke(); g.globalAlpha = 1; }
      if (k === 'S') {
        const xs = o.p.map((p) => p[0]), ys = o.p.map((p) => p[1]);
        const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
        const sw = Math.max(...xs) - Math.min(...xs) + 18, sh = Math.max(...ys) - Math.min(...ys) + 16;
        // Sombra e parede frontal 3D sob o slingshot
        g.save(); g.translate(0, 7.5); g.fillStyle = 'rgba(6,1,18,.44)'; g.beginPath(); for (const p of o.p) g.lineTo(...p); g.closePath(); g.fill(); g.restore();
        g.save(); g.translate(0, 3.6); g.lineWidth = 9.5; g.strokeStyle = '#5a2404'; g.fillStyle = '#32095e'; g.beginPath(); for (const p of o.p) g.lineTo(...p); g.closePath(); g.stroke(); g.fill(); g.restore();
        const path = () => { g.beginPath(); for (const p of o.p) g.lineTo(...p); g.closePath(); };
        g.save(); path(); g.fillStyle = o.hit > 0.2 ? '#fff4c4' : '#531b8e'; g.fill(); g.clip();   // o sprite entra recortado: o contorno é o da colisão
        if (o.hit <= 0.2) { g.translate(cx, cy); g.scale((o.side ? -1 : 1) * 1.3, 1.3); Sprites.draw(g, 'table-slingshot', 0, 0, sw, sh); }
        g.restore();
        for (const [w0, f] of [[10.5, INK], [7, '#c97810'], [4.6, '#f2b22c'], [1.8, '#fff6c4']]) { g.lineWidth = w0; g.strokeStyle = f; path(); g.stroke(); }
      }
      if (k === 'M') {
        g.save(); g.translate(o.x, o.y); g.scale(z, z);
        if (!Sprites.draw(g, 'table-mini-bumper', 0, -1, o.r * 2.55, o.r * 2.55)) dome(g, 0, 0, o.r, '#c4460e', '#ff8c28', '#fff4b8', o.hit > 0.28);
        else if (o.hit > 0.28) { g.globalAlpha = o.hit * 0.5; G.disc(g, 0, -1, o.r, '#fff6c4'); g.globalAlpha = 1; }
        g.restore();
      }
      if (k === 'E') {   // trilho lateral: pad 3D Nano Banana + setas luminosas subindo
        const x0 = o.x - o.w / 2, y0 = o.y - o.h / 2;
        if (!Sprites.draw(g, 'table-lift', o.x, o.y, o.w + 10, o.h + 10)) {
          box(g, x0 - 2, y0 - 2, o.w + 4, o.h + 4, 9, INK);
          const f = g.createLinearGradient(0, y0, 0, y0 + o.h); f.addColorStop(0, '#2fe08a'); f.addColorStop(1, '#0b5a34'); g.fillStyle = f; g.beginPath(); g.roundRect(x0, y0, o.w, o.h, 7); g.fill();
        }
        if (o.hit > 0) { g.globalAlpha = o.hit * 0.7; box(g, x0, y0, o.w, o.h, 7, '#eafff2'); g.globalAlpha = 1; }
        for (let i = 0; i < 3; i++) { const y = y0 + o.h - 6 - ((time * 40 + i * 26) % 78); g.globalAlpha = Math.max(0, Math.min(1, (y - y0 - 4) / 14, (y0 + o.h - 2 - y) / 14)); for (const [w, z] of [[7, INK], [3.6, '#f2fff7']]) { g.lineWidth = w; g.strokeStyle = z; g.beginPath(); g.moveTo(o.x - 7, y + 6); g.lineTo(o.x, y - 1); g.lineTo(o.x + 7, y + 6); g.stroke(); } } g.globalAlpha = 1;
      }
      if (k === 'U') for (const q of o.list) {
        if (q.on) { g.globalAlpha = 0.42; G.disc(g, q.x, q.y, 14, '#ffe67a'); g.globalAlpha = 1; }
        if (!Sprites.draw(g, q.on ? 'table-lane-on' : 'table-lane-off', q.x, q.y, 18, 18)) {
          G.disc(g, q.x, q.y, 7.2, INK); G.disc(g, q.x, q.y, 5.6, q.on ? '#fff6c4' : '#b8700e');
        }
      }
      if ('RBTHGL'.includes(k)) arrow(g, S, o, time);
      if (k === 'B') {
        // Bumper grande com tambor cilíndrico 3D sólido e proporcional
        g.save(); g.translate(o.x, o.y); g.scale(z, z);
        G.disc(g, 0, 8.6, 22.0, 'rgba(6,1,18,.46)');
        const cyl = g.createLinearGradient(-22, 0, 22, 0);
        cyl.addColorStop(0, '#3a0d68'); cyl.addColorStop(0.28, '#9c520a'); cyl.addColorStop(0.5, '#f2b22c'); cyl.addColorStop(0.75, '#8a4406'); cyl.addColorStop(1, '#260748');
        G.disc(g, 0, 4.4, 21.8, INK);
        G.disc(g, 0, 3.6, 20.0, cyl);
        if (Sprites.draw(g, 'bumper-big', 0, -2.4, 47, 47)) {
          if (o.hit > 0.25) { g.globalAlpha = o.hit * 0.6; G.disc(g, 0, -2.4, 18, '#fff6c4'); g.globalAlpha = 1; }
        } else {
          G.disc(g, 0, -2.4, 21, INK); G.disc(g, 0, -2.4, 19, '#f2a81c'); G.disc(g, 0, -2.4, 14, '#320d58');
        }
        g.restore();
        if (gemAt(g, S, o, o.x, o.y - 2.4, 0.84 * z)) { for (let i = 0; i < HITS; i++) { const a = -Math.PI / 2 + (i - (HITS - 1) / 2) * 0.62; G.disc(g, o.x + Math.cos(a) * 17, o.y - 2.4 + Math.sin(a) * 17, 3.4, INK); G.disc(g, o.x + Math.cos(a) * 17, o.y - 2.4 + Math.sin(a) * 17, 2.2, i < o.n ? '#58ff7c' : '#fff6d8'); } } else if (!Sprites.get('bumper-big')) G.badge(g, T.st, o.x, o.y - 2.4, 0.96);
      }
      if (k === 'T') {
        const vert = o.h > o.w;
        for (const q of o.list) {
          if (q.down) { box(g, q.x - o.w / 2, q.y - o.h / 2, o.w, o.h, 3, 'rgba(14,3,30,.42)'); continue; }
          // Base 3D elevada sob cada alvo rebatível
          box(g, q.x - o.w / 2 - 1, q.y - o.h / 2 + 4.2, o.w + 2, o.h + 1.8, 4, 'rgba(6,1,18,.44)');
          box(g, q.x - o.w / 2 - 2, q.y - o.h / 2 + 1.2, o.w + 4, o.h + 2.5, 4.5, INK);
          box(g, q.x - o.w / 2 - 1, q.y - o.h / 2 + 1.2, o.w + 2, o.h + 1.2, 3.5, '#7a3c06');
          g.save(); g.translate(q.x, q.y - 2.0); if (vert) g.rotate(Math.PI / 2);
          const tw = (vert ? o.h : o.w) + 6, th = (vert ? o.w : o.h) + 6;
          if (!Sprites.draw(g, 'table-target', 0, 0, tw, th)) {
            box(g, -tw / 2, -th / 2, tw, th, 4, '#f2a61c'); box(g, -tw / 2 + 2, -th / 2 + 2, tw - 4, th - 4, 2, c);
          }
          g.restore();
        }
        const m = vert ? (o.x < 200 ? 1 : -1) : 0; gemAt(g, S, o, o.x + m * 21, o.y + (vert ? 0 : 20), 0.78); if (T.area && !T.opened && !goal(S, 'T')) key(g, o.x + m * 21, o.y + (vert ? 0 : 20));
      }
      if (k === 'H') {
        g.save(); g.translate(o.x, o.y); g.rotate(time * 1.4);
        Sprites.draw(g, 'table-vortex', 0, 0, 44, 44);
        g.restore();
        if (o.pull) { g.strokeStyle = 'rgba(220,244,255,.32)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); for (let a = 0; a < 3; a += 0.2) g.lineTo(o.x + Math.cos(a + time * 1.4 + i * TAU / 3) * (22 + a * 12), o.y + Math.sin(a + time * 1.4 + i * TAU / 3) * (22 + a * 12)); g.stroke(); } }
        gemAt(g, S, o, o.x, o.y - 1, 0.78 * z);
      }
      if (k === 'G') {
        const h = Math.abs(Math.cos(o.a * Math.PI)) * 12 + 2;
        for (const s of [-1, 1]) { G.disc(g, o.x + s * o.w / 2, o.y + 5, 6.4, 'rgba(6,1,18,.45)'); G.disc(g, o.x + s * o.w / 2, o.y + 2, 6.2, '#6b3404'); G.disc(g, o.x + s * o.w / 2, o.y - 2, 6.4, INK); G.disc(g, o.x + s * o.w / 2, o.y - 2, 4.4, '#ffd44d'); }
        g.lineWidth = 3; g.strokeStyle = INK; g.beginPath(); g.moveTo(o.x - o.w / 2, o.y - 2); g.lineTo(o.x + o.w / 2, o.y - 2); g.stroke();
        const p = Math.min(34, o.w - 4);
        if (!Sprites.draw(g, 'table-gate', o.x, o.y - 2, p, h * 2.2)) {
          box(g, o.x - p / 2 - 2, o.y - h - 4, p + 4, h * 2 + 4, 4, INK); box(g, o.x - p / 2, o.y - h - 2, p, h * 2, 3, '#ffd854');
        }
        if (h > 7) gemAt(g, S, o, o.x, o.y - 2, 0.68);
        if (goal(S, 'G')) { box(g, o.x - 15, o.y + 17, 30, 6.5, 3, INK); box(g, o.x - 13.5, o.y + 18.5, 27 * Math.max(0.08, o.n / SPIN), 3.5, 1.5, '#58ff7c'); }
      }
      if (k === 'L') {
        for (const q of o.list) {
          if (q.on) { g.globalAlpha = 0.38; G.disc(g, q.x, q.y, 15, '#ffe87a'); g.globalAlpha = 1; }
          if (!Sprites.draw(g, q.on ? 'table-lane-on' : 'table-lane-off', q.x, q.y, 23, 23)) {
            G.disc(g, q.x, q.y, 10, INK); G.disc(g, q.x, q.y, 8, q.on ? '#ffe87a' : '#592c8a');
          }
          gemAt(g, S, o, q.x, q.y, q.on ? 0.68 : 0.48);
        }
      }
      if (k === 'D' && !o.open) {
        const [a, b, x, y] = o.s, m = Math.atan2(y - b, x - a), n = Math.hypot(x - a, y - b);
        g.save(); g.translate(o.x + (o.hit > 0.2 ? 2 : 0), o.y); g.rotate(m);
        box(g, -n / 2 + 2, -2, n - 4, 15, 5, 'rgba(6,1,18,.48)');
        box(g, -n / 2 + 2, -4, n - 4, 14, 4, '#363d58');
        if (!Sprites.draw(g, 'table-door', 0, -3.5, n + 4, 22)) {
          box(g, -n / 2 + 3, -11, n - 6, 15, 4.5, INK); box(g, -n / 2 + 5, -9, n - 10, 11, 3, '#7b8bb2');
        }
        g.restore(); lock(g, o.x, o.y - 3.5);
      }
      if (k === 'R') { const P = o.path; trace(g, P, 34, 'rgba(14,3,30,.24)'); }
      if (k === 'p') {
        g.save(); g.translate(o.x, o.y); g.scale(z, z);
        if (!Sprites.draw(g, 'table-peg', 0, -1, 22, 22)) dome(g, 0, 0, 9, '#c4460e', '#ff8c28', '#fff4b8', o.hit > 0.2);
        else if (o.hit > 0.2) { g.globalAlpha = o.hit * 0.55; G.disc(g, 0, -1, 9, '#fff6c4'); g.globalAlpha = 1; }
        g.restore();
      }
      if (k === 'c') {
        // Barra giratória elevada sobre eixo cilíndrico 3D
        G.disc(g, o.x, o.y + 8, 12.5, 'rgba(6,1,18,.46)');
        G.disc(g, o.x, o.y + 4, 11, INK); G.disc(g, o.x, o.y + 3, 9.2, '#8a4406');
        g.save(); g.translate(o.x, o.y - 3); g.rotate(o.a);
        const w = (o.l + 10) * 2, h = w * (80 / 220);
        g.save(); g.translate(0, 7); g.lineWidth = 12; g.strokeStyle = 'rgba(6,1,18,.38)'; g.beginPath(); g.moveTo(-o.l, 0); g.lineTo(o.l, 0); g.stroke(); g.restore();
        if (!Sprites.draw(g, 'spinner-bar', 0, 0, w, h)) {
          for (const [w0, f] of [[15, INK], [11, '#8c3c08'], [7.5, '#f28c22'], [2.5, '#fff0a4']]) { g.lineWidth = w0; g.strokeStyle = f; g.beginPath(); g.moveTo(-o.l, 0); g.lineTo(o.l, 0); g.stroke(); }
        }
        g.restore();
      }
      if (k === 'o') mover(g, o, T.st, c);
    }
  }
  const lock = (g, x, y) => { if (!Sprites.draw(g, 'icon-lock', x, y, 24, 24)) { box(g, x - 8, y - 4, 16, 12, 3, '#ffd44d'); } };
  const key = (g, x, y) => { if (!Sprites.draw(g, 'power-key', x, y, 24, 24)) { G.disc(g, x, y, 9, '#fff6c8'); } };
  const MOVERS = [
    ['mover-tram', 72, 48],
    ['mover-boat', 78, 45],
    ['mover-cart', 68, 56],
    ['mover-limo', 82, 35],
    ['mover-gold', 72, 34]
  ];
  function mover(g, o, st, c) {
    const [spr, mw, mh] = MOVERS[st] || MOVERS[0];
    g.save(); g.translate(o.x, o.y); g.scale(o.v < 0 ? -1 : 1, 1);
    box(g, -32, 2, 64, 16, 8, 'rgba(6,1,18,.44)');
    if (st === 4) { box(g, -33, -4, 66, 20, 6, INK); box(g, -31, -3, 62, 17, 5, '#7a3c06'); }
    if (!Sprites.draw(g, spr, 0, -5, mw, mh)) {
      box(g, -33.5, -15, 67, 24, 7, INK); box(g, -31, -13, 62, 19, 5, '#ff8c28');
    }
    g.restore();
  }
  // Rampas elevadas em 3D: sombra projetada 15px abaixo e pilares de latão até o feltro.
  function over(S, T, g, time) {
    if (!T) return; const Q = LOOK[T.st]; g.lineCap = g.lineJoin = 'round';
    for (const o of T.parts) if (o.k === 'R') {
      const P = o.path, on = goal(S, 'R'), side = (d) => P.map(([x, y], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (b[1] - a[1]) / L * d, y + (b[0] - a[0]) / L * d]; }), A = side(13), B = side(-13);
      // Sombra projetada da rampa elevada sobre o feltro (+15px em Y)
      g.save(); g.translate(0, 15); trace(g, P, 28, 'rgba(6,1,18,.30)'); g.restore();
      // Pilares verticais de sustentação em bronze dourado
      for (let s = 48; s < o.len - 24; s += 84) {
        const [x, y] = along(P, s);
        g.lineWidth = 5; g.strokeStyle = INK; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 14); g.stroke();
        g.lineWidth = 2.6; g.strokeStyle = '#c97810'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 13); g.stroke();
      }
      g.globalAlpha = 0.62; g.lineCap = 'butt'; trace(g, P, 24, Q.ramp[0]); g.globalAlpha = 1;
      if (T.st === 2) { g.globalAlpha = 0.6; trace(g, P, 18, '#3a2214', [4, 9]); g.globalAlpha = 1; }
      g.lineCap = 'round'; for (const L of [A, B]) { trace(g, L, 7.5, INK); trace(g, L, 4.4, '#f2a81c'); trace(g, L, 1.8, '#fff6c4'); }
      g.strokeStyle = on ? '#fff' : Q.ramp[2]; g.lineWidth = 3; for (let s = (time * 60) % 46; s < o.len - 8; s += 46) { const [x, y, dx, dy] = along(P, s); g.globalAlpha = on ? 0.94 : 0.5; g.beginPath(); g.moveTo(x - dx * 4 - dy * 6, y - dy * 4 + dx * 6); g.lineTo(x + dx * 3, y + dy * 3); g.lineTo(x - dx * 4 + dy * 6, y - dy * 4 - dx * 6); g.stroke(); } g.globalAlpha = 1;
      const [x, y] = P[0]; g.save(); g.translate(x, y); g.globalAlpha = on ? 1 : 0.78; g.strokeStyle = INK; g.lineWidth = 7.5; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.stroke(); g.strokeStyle = on ? '#fff6c4' : '#ffd44d'; g.lineWidth = 3.5; g.stroke(); g.restore(); if (on) gemAt(g, S, o, x, y, 0.84);
    }
  }
  // As formas exatas que a física usa, para o visor de colisão da aba Teste. ['l', x1, y1, x2, y2, raio], ['c', x, y, raio] ou ['r', x, y, larg, alt].
  function shapes(T) {
    const out = T.segs.map(([a, b, c, d]) => ['l', a, b + WY, c, d + WY, WR]);
    for (const o of T.parts) {
      if (o.k === 'D' && !o.open) out.push(['l', o.s[0], o.s[1] + DY, o.s[2], o.s[3] + DY, DR]);
      if (o.k === 'S') { const [a, c, d] = o.p; out.push(['l', ...a, ...c, 5], ['l', ...c, ...d, 5], ['l', ...a, ...d, 5]); }
      if (o.k === 'E') out.push(['r', o.x, o.y, o.w, o.h]);
      if ('MIB'.includes(o.k)) out.push(['c', o.x, o.y, o.r]);
      if (o.k === 'p') out.push(['c', o.x, o.y, o.r]);
      if (o.k === 'T') for (const z of o.list) if (!z.down) out.push(['r', z.x, z.y, o.w, o.h]);
      if (o.k === 'c') { const c = Math.cos(o.a) * o.l, s = Math.sin(o.a) * o.l; out.push(['l', o.x - c, o.y + o.dy - s, o.x + c, o.y + o.dy + s, o.r]); }
      if (o.k === 'o') out.push(['r', o.x, o.y + o.dy, o.w, o.h]);
    }
    return out;
  }
  return { shapes, make, step, carry, ball, shift, sees, targets, strike, under, over };
};
