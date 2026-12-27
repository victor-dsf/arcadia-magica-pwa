// As ações do dedo na mesa. Cada fase combina uma mesa (modes.js) com uma ação daqui.
// Contrato: down(p), move(p), up(), step(g), draw(ctx). p vem em coordenadas da mesa.
// O Golpe usa a mira do núcleo (game.js); aqui ele só se identifica.
window.Actions = (G) => {
  const { VAULT, TAU } = G;
  const spend = (n) => { const S = G.S; if (S.energy < n) { G.empty(); return false; } S.energy -= n; G.used(); return true; };

  const impulso = {
    id: 'impulso', name: 'Impulso', label: 'Toque: impulso', how: 'Toque na mesa e a bola salta na direção de um alvo. No trilho, toque rápido para acelerar.',
    down() {
      const S = G.S, b = G.ball(); if (!b) return;
      if (b.rail) {
        b.rail.v = Math.min(1150, b.rail.v + 70); G.gain(0.22, b.x, b.y); G.coinPop(b.x, b.y, 2); G.sound(Math.min(9, b.rail.v / 120)); G.quake(2); G.used(); S.score += 50 * S.mult; return;
      }
      if (!spend(0.5)) return;
      const q = G.targets().filter((z) => z.y < b.y - 20).sort((m, n) => Math.hypot(m.x - b.x, m.y - b.y) - Math.hypot(n.x - b.x, n.y - b.y))[0];
      const dx = q ? q.x - b.x : 0, dy = q ? q.y - b.y : -1, d = Math.hypot(dx, dy) || 1, v = 820;
      b.vx = dx / d * v; b.vy = dy / d * v - (q ? 300 * d / v : 0); b.ghost = 0; b.trail = [];
      G.ring(b.x, b.y, 60); G.burst(b.x, b.y, '#a8f3ff', 14); G.quake(4); G.mark(0.4); G.place();
    }
  };

  const golpe = { id: 'golpe', name: 'Golpe', label: 'Arraste: golpe', how: 'Arraste para mirar e solte. A bola sai em chamas na direção escolhida.' };

  const dedo = {
    id: 'dedo', name: 'Dedo de Ouro', label: 'Toque no alvo', how: 'Toque direto num alvo da mesa para acioná-lo sem a bola. Nos rolos, pare no símbolo certo.',
    down(p) {
      const S = G.S, q = G.targets().filter((z) => Math.hypot(z.x - p.x, z.y - p.y) < (z.r || 14) + 26).sort((m, n) => Math.hypot(m.x - p.x, m.y - p.y) - Math.hypot(n.x - p.x, n.y - p.y))[0];
      if (!q || S.open || q.lock || !spend(0.8)) return;
      G.ring(p.x, p.y, 60); G.burst(p.x, p.y, '#ffd54a', 16); G.quake(5); G.place();
      if (S.M.touch) S.M.touch(S, q); else S.M.strike(S, q);
    }
  };

  let hold = null;
  const ima = {
    id: 'ima', name: 'Ímã', label: 'Segure: ímã', how: 'Segure o dedo na mesa e a bola vem até ele. Solte para lançar.',
    down(p) { if (G.S.energy < 0.15) { G.empty(); return; } hold = p; G.used(); G.place(); }, move(p) { if (hold) hold = p; }, up() { hold = null; },
    active: () => !!hold,
    step(g) {
      const S = G.S, b = G.ball(); S.energy = Math.min(2, S.energy + g * 0.1);
      if (!hold || !b || b.rail) return;
      S.energy -= g * 0.75; if (S.energy <= 0) { S.energy = 0; hold = null; G.empty(); return; }
      const dx = hold.x - b.x, dy = hold.y - b.y, d = Math.hypot(dx, dy) || 1, f = Math.exp(-1.6 * g);
      b.vx = b.vx * f + dx / d * 3000 * g; b.vy = b.vy * f + dy / d * 3000 * g - 600 * g;
    },
    draw(ctx) {
      const b = G.ball(); if (!hold) return;
      ctx.strokeStyle = '#20e0ff'; for (let i = 0; i < 3; i++) { const k = 1 - ((G.clock() * 1.6 + i / 3) % 1); ctx.globalAlpha = 1 - k; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(hold.x, hold.y, 12 + k * 62, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 0.7; if (b) { ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.setLineDash([2, 10]); ctx.lineDashOffset = -G.clock() * 60; ctx.beginPath(); ctx.moveTo(hold.x, hold.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]); }
      ctx.globalAlpha = 1; G.disc(ctx, hold.x, hold.y, 12, '#20e0ff'); G.disc(ctx, hold.x, hold.y, 6, '#fff');
    }
  };

  // O Barão joga pedras de ônix em direção aos flippers. Tocar na pedra devolve; no anel certo, vale mais.
  const PERFECT = [0.58, 0.9];
  const stones = {
    step(g, every) {
      const S = G.S; S.stoneT -= g;
      if (S.stoneT <= 0 && !S.open) { S.stoneT = every * (0.85 + Math.random() * 0.3); S.stones.push({ t: 0, d: 1.95 - S.f * 0.06, tx: 95 + Math.random() * 210, x: VAULT.x, y: VAULT.y, rot: 0 }); G.tick(); }
      for (const c of S.stones) {
        if (c.back != null) { c.back += g * 4; c.x += (VAULT.x - c.x) * Math.min(1, c.back); c.y += (VAULT.y - c.y) * Math.min(1, c.back); if (c.back >= 1) { c.done = true; this.land(S, c); } continue; }
        c.t += g / c.d; c.rot += g * 5; c.x = VAULT.x + (c.tx - VAULT.x) * c.t; c.y = VAULT.y + 300 * c.t;
        if (c.t >= 1) { c.done = true; S.parry = 0; if (S.action.id === 'rebate') S.energy = 0; if (!S.pet) { S.fill = Math.max(0, S.fill - 0.06); G.word('O Barão levou!', 200, 470, 28, '#ff8fc0'); } G.burst(c.x, c.y, '#ff3d5f', 16); G.quake(6); G.hurt(); }
      }
      S.stones = S.stones.filter((c) => !c.done);
    },
    land(S, c) {
      G.ring(VAULT.x, VAULT.y, 90); G.burst(VAULT.x, VAULT.y, '#ffd54a', 18); G.coinPop(VAULT.x, VAULT.y, c.good ? 14 : 6); G.quake(c.good ? 9 : 5); G.hit(c.good ? 400 : 150, VAULT.x, VAULT.y - 44);
      G.gain(S.need * (c.good ? 0.075 : 0.035), VAULT.x, VAULT.y);
      const L = G.targets(); if (c.good && !S.open && !S.endT && L.length) { const q = L[Math.floor(Math.random() * L.length)]; G.bolt(VAULT.x, VAULT.y, q.x, q.y); S.M.strike(S, q); }
    },
    parry(p) {
      const S = G.S, c = S.stones.filter((z) => z.back == null && z.t > 0.18 && Math.hypot(z.x - p.x, z.y - p.y) < 58).sort((a, b) => b.t - a.t)[0]; if (!c) return false;
      c.good = c.t > PERFECT[0] && c.t < PERFECT[1]; c.back = 0; G.used(); if (c.good) G.blink(0.35); G.burst(c.x, c.y, '#fff', 14); G.ring(c.x, c.y, 60); G.freeze(0.05); G.place();
      S.parry = c.good ? S.parry + 1 : 0; G.word(c.good ? (S.parry > 1 ? `Perfeito x${S.parry}!` : 'Perfeito!') : 'Rebateu!', 200, 470, c.good ? 36 : 26, c.good ? '#ffe98a' : '#fff');
      if (S.action.id === 'rebate') { S.energy = Math.min(2, S.parry * 0.67); if (S.parry >= 3 && !S.pet && !S.open) { S.parry = 0; S.energy = 0; G.power(200, 330); } }
      return true;
    },
    draw(ctx) {
      for (const c of G.S.stones) {
        const k = c.back != null ? 1 : 0.7 + c.t * 0.5, good = c.t > PERFECT[0] && c.t < PERFECT[1];
        if (c.back == null) { ctx.strokeStyle = good ? '#7dffb0' : '#fff'; ctx.lineWidth = good ? 6 : 3; ctx.beginPath(); ctx.arc(c.x, c.y, 20 * k + 3 + Math.max(0, 0.72 - c.t) * 60, 0, TAU); ctx.stroke(); }
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.scale(k, k);
const oct = (r) => Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * Math.PI / 4) * r, Math.sin((i + 0.5) * Math.PI / 4) * r]), O = oct(17), I = oct(9.5), lit = c.back != null;
        G.poly(oct(21), '#fff3b8'); G.poly(oct(19), '#b8700f');   // ônix lapidado com aro de ouro
        O.forEach((p, i) => G.poly([p, O[(i + 1) % 8], I[(i + 1) % 8], I[i]], (lit ? ['#ffe98a', '#f7bb2c', '#e0921a', '#ffd54a'] : ['#6a4a8a', '#2e1548', '#180828', '#46286a'])[i % 4])); G.poly(I, lit ? '#fff8d8' : '#120819'); G.star(0, 0, 7, lit ? '#b8700f' : '#ff3d5f'); ctx.restore();
      }
    }
  };
  const rebate = { id: 'rebate', name: 'Contra-ataque', label: 'Rebata as pedras', how: 'O Barão joga pedras de ônix. Toque nelas para devolver; com o anel verde, vale o dobro. Três perfeitas soltam o poder.' };

  return { list: { impulso, golpe, dedo, ima, rebate }, stones, reset() { hold = null; } };
};

// Os estágios: seis fases cada. A fase N dá sempre a carta N do estágio; a sexta é o chefe.
window.STAGES = [
  { table: 'a', act: 'impulso' }, { table: 'b', act: 'golpe' }, { table: 'c', act: 'dedo' }, { table: 'd', act: 'ima' },
  { mix: [[['a', 'ima']], [['b', 'impulso'], ['c', 'golpe']], [['d', 'dedo'], ['a', 'rebate']], [['c', 'ima'], ['b', 'rebate']], [['d', 'golpe'], ['a', 'dedo']], [['b', 'ima'], ['d', 'impulso'], ['c', 'rebate']]] }
];
