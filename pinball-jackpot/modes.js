// As três mecânicas em teste. Todas usam a mesma mesa, cofre, dash e cartas.
// Contrato: init, step(g), ball(b, strong), targets(), strike(alvo), blast(x, y, r), clear(), draw(ctx).
window.Modes = (G) => {
  const { W, VAULT, TAU } = G;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- A: Invasão. Monstros descem; acertar um o arremessa nos outros ----------
  const invasion = {
    id: 'a', name: 'Invasão', hint: 'Arremesse os monstros uns nos outros antes que cheguem embaixo.', need: (l, act) => 62 + l * 7 + act * 18,
    init(S) { S.mobs = []; S.spawnT = 0.3; S.wave = 0; S.strike = 0; S.strikeT = 0; },
    spawn(S) {
      const kind = S.wave++ % 4, out = [];
      if (kind === 0) for (let i = 0; i < 6; i++) out.push([50 + i * 60, 172 + Math.abs(i - 2.5) * -6]);
      if (kind === 1) for (let i = 0; i < 3; i++) out.push([52, 170 + i * 36], [348, 170 + i * 36]);
      if (kind === 2) for (let i = 0; i < 5; i++) out.push([110 + i * 45, 300 + Math.abs(i - 2) * 20]);
      if (kind === 3) out.push([80, 200, 1], [320, 200, 1], [60, 262], [340, 262]);
      const power = S.wave % 2 === 1 ? Math.floor(Math.random() * out.length) : -1;
      out.forEach(([x, y, big], i) => S.mobs.push({ x: x + rnd(-5, 5), y, r: big ? 25 : 16, hp: big ? 3 : 1, big: !!big, art: Math.floor(Math.random() * 4) + (big ? 2 : 0), ph: Math.random() * 6, t: -i * 0.05, hit: 0, cd: 0, fly: 0, vx: 0, vy: 0, rot: 0, power: i === power }));
    },
    step(S, g) {
      if (S.open || S.pet) return void this.move(S, g);
      S.spawnT -= g;
      const n = S.mobs.filter((m) => !m.fly).length;
      if (n < 5) S.spawnT = Math.min(S.spawnT, 0.35);
      if (S.spawnT <= 0 && n < 17) { this.spawn(S); S.spawnT = 3.4; }
      this.move(S, g);
    },
    move(S, g) {
      S.strikeT -= g; if (S.strikeT <= 0) S.strike = 0;
      for (const m of S.mobs) {
        m.t += g; m.cd = Math.max(0, m.cd - g); m.hit = Math.max(0, m.hit - g * 4);
        if (m.t < 0) continue;
        if (m.fly) {
          m.vy += 260 * g; m.x += m.vx * g; m.y += m.vy * g; m.rot += m.vx * g * 0.05; m.fly -= g;
          if (m.x < 26 || m.x > W - 26) { m.vx *= -0.8; m.x = Math.max(26, Math.min(W - 26, m.x)); }
          if (m.y < 30) { m.vy = Math.abs(m.vy); m.y = 30; }
          for (const o of S.mobs) if (o !== m && !o.fly && !o.cd && o.t > 0 && Math.hypot(o.x - m.x, o.y - m.y) < o.r + m.r) {
            const d = Math.hypot(o.x - m.x, o.y - m.y) || 1, v = Math.max(300, Math.hypot(m.vx, m.vy));
            this.knock(o, (o.x - m.x) / d * v + m.vx * 0.3, (o.y - m.y) / d * v - 60, 1);
            m.vx *= 0.8; m.vy *= 0.8;
          }
          if (m.fly <= 0) { m.dead = true; G.burst(m.x, m.y, G.theme().color, 10); G.ring(m.x, m.y, 30); }
          continue;
        }
        m.x += Math.sin(m.t * 2.2 + m.ph) * 16 * g; m.y += (15 + S.lvl * 1.3) * (m.big ? 0.7 : 1) * g;
        for (const o of [VAULT, ...G.BUMPERS]) { const dx = m.x - o.x, dy = m.y - o.y, d = Math.hypot(dx, dy) || 1, q = o.r + m.r + 5; if (d < q) { m.x += dx / d * (q - d); m.y += dy / d * (q - d); if (Math.abs(dx) < 4) m.x += 30 * g; } }
        for (const o of S.mobs) if (o !== m && !o.fly) { const dx = m.x - o.x, dy = m.y - o.y, d = Math.hypot(dx, dy) || 1, q = o.r + m.r; if (d < q) { const k = (q - d) / d * 0.25; m.x += dx * k; m.y += dy * k * 0.4; } }
        m.x = Math.max(28, Math.min(W - 28, m.x));
        if (m.y > 474) { m.dead = true; G.lose(m.big ? 4 : 2, m.x, m.y); }
      }
      S.mobs = S.mobs.filter((m) => !m.dead);
    },
    knock(m, vx, vy, dmg) {
      const S = G.S; if (m.fly || m.cd) return;
      m.hit = 1; m.hp -= dmg;
      if (m.hp > 0) { m.cd = 0.12; m.y = Math.max(60, m.y - 14); G.hit(30, m.x, m.y - 20); G.burst(m.x, m.y, '#fff', 4); return; }
      m.fly = 0.62; m.vx = vx; m.vy = vy;
      S.strike++; S.strikeT = 0.9;
      G.hit(40 * S.strike, m.x, m.y - 18); G.gain(m.big ? 4 : 1, m.x, m.y); G.quake(Math.min(9, 2 + S.strike));
      const w = { 4: 'Strike!', 7: 'Super strike!', 11: 'STRIKE LENDÁRIO!' }[S.strike]; if (w) G.word(w, 200, 415, 28 + S.strike);
      if (m.power) G.power(m.x, m.y);
    },
    ball(S, b, strong) {
      for (const m of S.mobs) {
        if (m.fly || m.cd || m.t < 0) continue;
        const vx = b.vx, vy = b.vy;
        if (!(strong ? G.near(b, m) : G.circle(b, m, 0.7, m.big ? 300 : 210))) continue;
        const v = Math.hypot(vx, vy) || 1, d = Math.hypot(m.x - b.x, m.y - b.y) || 1, k = Math.max(430, Math.min(700, v));
        this.knock(m, (vx / v * 0.5 + (m.x - b.x) / d * 0.6) * k, (vy / v * 0.5 + (m.y - b.y) / d * 0.6) * k - 70, strong ? 3 : 1);
      }
    },
    targets: (S) => S.mobs.filter((m) => !m.fly && m.t > 0),
    strike(S, m) { this.knock(m, rnd(-380, 380), -420, 3); },
    blast(S, x, y, r) { for (const m of S.mobs) { const d = Math.hypot(m.x - x, m.y - y) || 1; if (d < r + m.r) this.knock(m, (m.x - x) / d * 520, (m.y - y) / d * 520 - 60, 3); } },
    clear(S) { this.blast(S, VAULT.x, VAULT.y, 999); },
    draw(S, ctx) {
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.setLineDash([9, 9]); ctx.beginPath(); ctx.moveTo(20, 482); ctx.lineTo(W - 20, 482); ctx.stroke(); ctx.setLineDash([]);
      for (const m of S.mobs) {
        if (m.t < 0) continue;
        const k = Math.min(1, m.t * 5) * (1 + m.hit * 0.25), sq = m.fly ? 1 : 1 + Math.sin(m.t * 9 + m.ph) * 0.05;
        if (m.power) { ctx.globalAlpha = 0.6; G.disc(ctx, m.x, m.y, m.r + 8 + Math.sin(m.t * 8) * 2, '#fff6a8'); ctx.globalAlpha = 1; }
        ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.rot); ctx.scale(k / sq, k * sq); G.spr(G.mob(m.art), 0, 0, m.r * 2.9); ctx.restore();
        if (m.big && !m.fly) for (let i = 0; i < m.hp; i++) G.disc(ctx, m.x + (i - (m.hp - 1) / 2) * 11, m.y + m.r + 9, 4, '#fff');
        if (m.y > 420 && !m.fly && Math.sin(m.t * 14) > 0) { ctx.strokeStyle = '#ff3d7f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(m.x, m.y, m.r + 7, 0, TAU); ctx.stroke(); }
      }
    }
  };

  // ---------- B: Serpente. Corrente de joias que anda, fecha e explode em cascata ----------
  const GAP = 24, A1 = Math.PI * 69, A2 = Math.PI * 38, L1 = 286, L2 = 226, L3 = 262, LEN = L1 + A1 + L2 + A2 + L3;
  const at = (s) => {
    if (s < L1) return [22 + s, 172]; s -= L1;
    if (s < A1) { const a = -Math.PI / 2 + s / 69; return [308 + Math.cos(a) * 69, 241 + Math.sin(a) * 69]; } s -= A1;
    if (s < L2) return [308 - s, 310]; s -= L2;
    if (s < A2) { const a = -Math.PI / 2 - s / 38; return [82 + Math.cos(a) * 38, 348 + Math.sin(a) * 38]; } s -= A2;
    return [82 + s, 386];
  };
  const snake = {
    id: 'b', name: 'Serpente', hint: 'Estoure as joias. Quando a corrente fecha com cores iguais, explode de novo.', need: (l, act) => 84 + l * 6 + act * 25,
    init(S) { S.links = []; S.rush = true; S.pops = []; S.casc = 0; S.stun = 0; S.fed = 0; S.last = 0; },
    step(S, g) {
      for (const p of S.pops) { p.t += g; if (p.t >= 0 && !p.done) { p.done = true; G.burst(p.x, p.y, G.GEMS[p.c][0], 8); G.sound(p.n); } }
      S.pops = S.pops.filter((p) => !p.done);
      if (S.open || S.pet) return;
      const K = S.links;
      S.stun = Math.max(0, S.stun - g);
      const speed = S.rush ? 420 : S.stun ? 0 : K.length < 16 ? 90 : 20 + S.lvl * 2;
      if (!K.length || K[K.length - 1].s >= GAP) {
        S.fed++; if (Math.random() > 0.58) S.last = Math.floor(Math.random() * 4);
        K.push({ c: S.last, s: K.length ? K[K.length - 1].s - GAP : 0, pop: 0, kind: S.fed % 26 === 12 ? 'power' : S.fed % 17 === 8 ? 'bomb' : '' });
      }
      K[K.length - 1].s += speed * g;
      for (let i = K.length - 2; i >= 0; i--) {
        const q = K[i], want = K[i + 1].s + GAP;
        if (q.s > want + 0.5) { q.gap = true; q.s = Math.max(want, q.s - 340 * g); if (q.s === want) { q.gap = false; this.join(S, i); return; } } else { q.s = want; q.gap = false; }
      }
      if (S.rush && K[0].s > 560) S.rush = false;
      if (K[0].s > LEN - 8) { const [x, y] = at(LEN); G.lose(5, x - 30, y); K.splice(0, 5); }
      for (const q of K) { [q.x, q.y] = at(Math.max(0, q.s)); q.r = 12; q.pop = Math.max(0, q.pop - g * 5); }
    },
    // As duas pontas se encontraram: cores iguais explodem sozinhas.
    join(S, i) {
      const K = S.links;
      if (K[i].c !== K[i + 1].c) { K[i].pop = K[i + 1].pop = 0.6; G.sound(1); return; }
      S.casc++; G.word(`Cascata x${S.casc + 1}!`, 200, 440, 28 + S.casc * 5, ['#a8f3ff', '#ffe27a', '#ff9f1a', '#ff8fc0'][Math.min(3, S.casc - 1)]);
      G.quake(5 + S.casc * 2); this.pop(S, i, 1 + S.casc);
    },
    pop(S, i, mult) {
      const K = S.links, c = K[i].c; let a = i, b = i;
      while (a > 0 && K[a - 1].c === c && !K[a - 1].gap) a--;
      while (b < K.length - 1 && K[b + 1].c === c && !K[b].gap) b++;
      this.cut(S, a, b, i, mult);
    },
    cut(S, a, b, i, mult) {
      const K = S.links, out = K.splice(a, b - a + 1), n = out.length, m = out[Math.min(n - 1, i - a)];
      out.forEach((q, k) => S.pops.push({ x: q.x, y: q.y, c: q.c, t: -Math.abs(k - (i - a)) * 0.045, n: k }));
      G.hit(15 * n * n * mult, m.x, m.y); G.gain(n * mult, m.x, m.y);
      if (n >= 4) { G.quake(n); if (mult === 1) G.word(n >= 7 ? `INCRÍVEL! ${n}` : `Boa! ${n}`, 200, 440, 26 + n); }
      for (const q of out) { if (q.kind === 'bomb') { q.kind = ''; this.blast(S, q.x, q.y, 70); } else if (q.kind === 'power') G.power(q.x, q.y); }
    },
    ball(S, b, strong) {
      const K = S.links; if (!K.length || S.rush) return;
      const h = this.head(S);
      if (h && G.circle(b, h, 0.8, 420)) { S.stun = 2.5; G.hit(200, h.x, h.y - 20); G.burst(h.x, h.y, '#fff', 10); G.word('Atordoada!', 200, 440, 26); G.quake(5); }
      for (let i = 0; i < K.length; i++) {
        const q = K[i]; if (q.x == null || q.s < 6) continue;
        if (strong ? G.near(b, q) : G.circle(b, q, 0.75, 230)) { S.casc = 0; this.pop(S, i, 1); return; }
      }
    },
    head(S) { if (!S.links.length || S.links[0].x == null) return null; const [x, y] = at(Math.min(LEN, S.links[0].s + 27)); return { x, y, r: 17 }; },
    targets: (S) => (S.rush ? [] : S.links.filter((q) => q.x != null && q.s > 6)),
    strike(S, q) { const i = S.links.indexOf(q); if (i >= 0) this.pop(S, i, 1); },
    blast(S, x, y, r) {
      const K = S.links; let a = -1, b = -1;
      K.forEach((q, i) => { if (q.x != null && Math.hypot(q.x - x, q.y - y) < r) { if (a < 0) a = i; if (i - b <= 1 || b < 0) b = i; } });
      if (a >= 0) this.cut(S, a, b, a, 1);
    },
    clear(S) { S.links.forEach((q, i) => q.x != null && S.pops.push({ x: q.x, y: q.y, c: q.c, t: -i * 0.014, n: i % 10 })); S.links = []; },
    draw(S, ctx) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const [w, c] of [[30, 'rgba(38,4,66,.28)'], [3, 'rgba(255,255,255,.22)']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); for (let s = 0; s <= LEN; s += 14) ctx.lineTo(...at(s)); ctx.stroke(); }
      const [ex, ey] = at(LEN); G.disc(ctx, ex + 6, ey, 19, '#260442'); G.disc(ctx, ex + 6, ey, 11 + Math.sin(G.clock() * 6) * 2, '#ff3d7f'); G.disc(ctx, 20, 172, 17, '#260442');
      for (const q of S.pops) if (q.x != null) G.gem(q.c, q.x, q.y, 1.25);
      for (let i = S.links.length - 1; i >= 0; i--) {
        const q = S.links[i]; if (q.x == null || q.s < 6) continue;
        const wob = Math.sin(G.clock() * 7 - i * 0.7) * 1.6;
        if (q.kind) G.disc(ctx, q.x, q.y + wob, 16 + Math.sin(G.clock() * 8) * 1.5, q.kind === 'bomb' ? '#260442' : '#fff6a8');
        G.gem(q.c, q.x, q.y + wob, 0.9 + q.pop * 0.3);
        if (q.kind === 'bomb') { G.disc(ctx, q.x, q.y + wob, 6.5, '#260442'); G.disc(ctx, q.x + 4, q.y - 5 + wob, 3, '#ff9f1a'); }
        if (q.kind === 'power') G.star(q.x, q.y + wob, 8);
      }
      const h = this.head(S); if (h) { ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(S.stun ? Math.sin(G.clock() * 30) * 0.2 : Math.sin(G.clock() * 5) * 0.1); G.spr(G.mob(5), 0, 0, 50); ctx.restore(); }
    }
  };

  // ---------- C: Multibolas. Portões móveis multiplicam; diamantes gigantes têm vida ----------
  const SLOTS = [[60, 196], [60, 292], [340, 196], [340, 292], [122, 262], [278, 262], [148, 344], [252, 344], [200, 318]];
  const multi = {
    id: 'c', name: 'Multibolas', hint: 'Passe pelos portões para multiplicar a bola e quebre os diamantes gigantes.', need: (l, act) => 165 + l * 14 + act * 60,
    init(S) {
      S.rocks = []; S.rockN = 0; S.maxBalls = 0; S.called = 0; S.rockT = 0;
      S.gates = [{ x: 120, y: 412, w: 104, n: 2, v: 62 }, { x: 290, y: 452, w: 78, n: 3, v: -84 }, { x: 200, y: 166, w: 84, n: 3, v: 70 }];
      for (let i = 0; i < 5; i++) this.add(S);
    },
    add(S) {
      const free = SLOTS.filter(([x, y]) => S.rocks.every((r) => Math.hypot(r.x - x, r.y - y) > 56)); if (!free.length) return;
      const [x, y] = free[Math.floor(Math.random() * free.length)], hp = Math.round(rnd(14, 26) + S.lvl * 3 + S.act * 6);
      S.rocks.push({ x, y, r: 24, hp, max: hp, c: S.rockN % 4, hit: 0, t: 0, power: ++S.rockN % 4 === 2 });
    },
    step(S, g) {
      for (const q of S.gates) { q.x += q.v * g; if (q.x < 20 + q.w / 2 || q.x > W - 20 - q.w / 2) { q.v *= -1; q.x += q.v * g * 2; } q.pop = Math.max(0, (q.pop || 0) - g * 6); }
      for (const r of S.rocks) { r.hit = Math.max(0, r.hit - g * 7); r.t += g; }
      if (S.open || S.pet) return;
      S.rockT -= g; if (S.rocks.length < 5 && S.rockT <= 0) { this.add(S); S.rockT = 0.6; }
      const n = S.balls.length; S.maxBalls = Math.max(S.maxBalls, n);
      for (const [k, w] of [[12, 'Chuva!'], [24, 'Tempestade!'], [40, 'DILÚVIO!']]) if (n >= k && S.called < k) { S.called = k; G.word(`${w} ${n} bolas`, 200, 500, 26 + k / 3, '#ffe27a'); G.quake(6); }
      if (n < 6) S.called = 0;
    },
    ball(S, b, strong) {
      for (const [i, q] of S.gates.entries()) {
        if (b.py == null || Math.abs(b.py - b.y) > 14 || (b.py - q.y) * (b.y - q.y) > 0 || Math.abs(b.x - q.x) > q.w / 2 || (b.gate && b.gate[i] > G.clock())) continue;
        b.gate = b.gate || {}; b.gate[i] = G.clock() + 1.3; q.pop = 1; G.sound(6 + i);
        for (let k = 1; k < q.n && S.balls.length + S.born.length < 55; k++) {
          const a = Math.atan2(b.vy, b.vx) + (k % 2 ? 1 : -1) * rnd(0.12, 0.34), v = Math.max(420, Math.hypot(b.vx, b.vy));
          S.born.push({ x: b.x, y: b.y, py: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, trail: [], still: 0, mini: true, life: 6.5, gate: { ...b.gate } });
        }
      }
      b.py = b.y;
      for (const r of S.rocks) {
        const hot = b.rcd > G.clock();
        if (strong && !b.mini ? G.near(b, r) && !hot : G.circle(b, r, 0.8, b.mini ? 260 : 330)) { if (strong) b.rcd = G.clock() + 0.07; this.hurt(S, r, b.mini ? 1 : strong ? 6 : 4); if (r.hp <= 0) break; }
      }
    },
    hurt(S, r, n) {
      if (r.hp <= 0) return;
      n = Math.min(n, r.hp); r.hp -= n; r.hit = 1; G.hit(5 * n, r.x, r.y, true); G.gain(n, r.x, r.y, true);
      G.burst(r.x + rnd(-14, 14), r.y + rnd(-14, 14), G.GEMS[r.c][0], 2);
      if (r.hp > 0) return;
      S.rocks = S.rocks.filter((q) => q !== r); S.rockT = 0.6;
      G.burst(r.x, r.y, G.GEMS[r.c][0], 22); G.ring(r.x, r.y, 80); G.quake(8); G.crash(); G.gain(8, r.x, r.y); G.hit(300, r.x, r.y - 20);
      if (r.power) G.power(r.x, r.y);
    },
    targets: (S) => S.rocks.filter((r) => r.hp > 0),
    strike(S, r) { this.hurt(S, r, 9); },
    blast(S, x, y, rad) { for (const r of [...S.rocks]) if (Math.hypot(r.x - x, r.y - y) < rad + r.r) this.hurt(S, r, 9); },
    clear(S) { for (const r of S.rocks) { G.burst(r.x, r.y, G.GEMS[r.c][0], 16); G.ring(r.x, r.y, 70); } S.rocks = []; },
    draw(S, ctx) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const q of S.gates) {
        const k = 1 + (q.pop || 0) * 0.18, c = q.n === 2 ? '#20e0ff' : '#7dffb0';
        ctx.save(); ctx.translate(q.x, q.y); ctx.scale(k, k);
        ctx.globalAlpha = 0.4; ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(-q.w / 2, -12, q.w, 24, 8); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.roundRect(s * q.w / 2 - 4, -16, 8, 32, 4); ctx.fill(); }
        ctx.font = '700 22px Fredoka, sans-serif'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = '#260442'; ctx.strokeText(`x${q.n}`, 0, 1); ctx.fillText(`x${q.n}`, 0, 1); ctx.restore();
      }
      for (const r of S.rocks) {
        const k = Math.min(1, r.t * 5) * (0.82 + 0.18 * r.hp / r.max) * (1 + r.hit * 0.1), j = r.hit * 2;
        if (r.power) { ctx.globalAlpha = 0.6; G.disc(ctx, r.x, r.y, 33 + Math.sin(r.t * 7) * 2, '#fff6a8'); ctx.globalAlpha = 1; }
        G.gem(r.c, r.x + rnd(-j, j), r.y + rnd(-j, j), 1.75 * k);
        ctx.font = '700 20px Fredoka, sans-serif'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = '#260442'; ctx.fillStyle = '#fff'; ctx.strokeText(r.hp, r.x, r.y); ctx.fillText(r.hp, r.x, r.y);
      }
      ctx.textBaseline = 'alphabetic';
    }
  };
  return { a: invasion, b: snake, c: multi };
};
