// Pinball Jackpot: protótipo isolado (flippers + dash + um jackpot).
(() => {
  const $ = (id) => document.getElementById(id);
  const W = 400, H = 640, R = 9, TAU = Math.PI * 2;
  const VAULT = { x: 200, y: 238, r: 36 };
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SAVE = 'pinball_jackpot_v1';

  // ---------- Ajustes de duração e dificuldade ----------
  const TUNE = {
    balls: 5,          // bolas por fase
    ballSave: 10,      // segundos em que a bola perdida volta de graça
    frenzyAt: 180,     // após este tempo cada diamante vale 2 (evita fase arrastada)
    gemRespawn: 8,
    vaultOpen: 10,
    jackpotGems: 5,    // diamantes que cada jackpot entrega
    gravity: 560
  };
  const LEVELS = [
    { gems: 60, jacks: 1, layout: 'ring' },
    { gems: 90, jacks: 2, layout: 'ring' },
    { gems: 105, jacks: 2, layout: 'wings' },
    { gems: 110, jacks: 3, layout: 'wings', tough: 0.25 },
    { gems: 115, jacks: 3, layout: 'crown', tough: 0.35 },
    { gems: 115, jacks: 4, layout: 'crown', tough: 0.5 }
  ];
  const GEM_COLORS = [['#12bfe6', '#a8f3ff', '#0780b8'], ['#ff3d7f', '#ffc0d6', '#b50e4e'], ['#2ed573', '#c4ffd9', '#0c8f43']];

  const ring = (n, rad, off = 0) => Array.from({ length: n }, (_, i) => {
    const a = off + i * TAU / n; return [VAULT.x + Math.cos(a) * rad, VAULT.y + Math.sin(a) * rad];
  });
  const LAYOUTS = {
    ring: [...ring(8, 84, TAU / 16), [42, 250], [42, 300], [358, 250], [358, 300]],
    wings: [[60, 210], [84, 250], [108, 290], [132, 330], [340, 210], [316, 250], [292, 290], [268, 330], [40, 330], [360, 330], [200, 335], [200, 160]],
    crown: [...ring(6, 80), [48, 210], [48, 260], [48, 310], [352, 210], [352, 260], [352, 310], [130, 370], [270, 370]]
  };
  const COINS = [
    ...Array.from({ length: 9 }, (_, i) => [72 + i * 32, 432 - Math.sin(i / 8 * Math.PI) * 26]),
    ...Array.from({ length: 7 }, (_, i) => [104 + i * 32, 470 - Math.sin(i / 6 * Math.PI) * 22]),
    [26, 380], [26, 408], [26, 436], [374, 380], [374, 408], [374, 436],
    [60, 66], [100, 46], [150, 38], [250, 38], [300, 46], [340, 66]
  ];
  const BUMPERS = [[112, 122], [288, 122], [200, 92]].map(([x, y]) => ({ x, y, r: 22, hit: 0 }));
  const WALLS = [
    [10, 80, 10, 490], [390, 80, 390, 490], [80, 10, 320, 10],
    [10, 80, 30, 38], [30, 38, 80, 10], [390, 80, 370, 38], [370, 38, 320, 10],
    [10, 490, 118, 570], [390, 490, 282, 570]
  ];

  // ---------- Dados salvos ----------
  let save = { unlocked: 0, stars: {}, runs: [], replays: 0 };
  try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE) || '{}') }; } catch (_) {}
  const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (_) {} };

  // ---------- Estado ----------
  const flips = [
    { x: 118, y: 572, dir: 1, a: 0.46, on: false, w: 0 },
    { x: 282, y: 572, dir: -1, a: 0.46, on: false, w: 0 }
  ];
  const FL = 64, FR = 8, REST = 0.46, UP = -0.5;
  let S = null, level = Math.min(save.unlocked, LEVELS.length - 1), mode = 'menu';
  let parts = [], floats = [], flying = [], shake = 0, clock = 0, aim = null;

  function start(i) {
    level = i;
    const L = LEVELS[i];
    S = {
      L, gemsLeft: L.gems, jacksLeft: L.jacks, score: 0, combo: 0, comboT: 0, mult: 1, coins: 0,
      ballsLeft: TUNE.balls - 1, balls: [], launchT: 0.7, saveT: 0, time: 0, energy: 2,
      charge: 0, openT: 0, frenzy: false, freeze: 0, endT: 0, won: false, jackpots: 0,
      gems: LAYOUTS[L.layout].map(([x, y], k) => ({ x, y, r: 13, c: k % 3, dead: 0, pop: 0, hp: 1, tough: Math.random() < (L.tough || 0) })),
      coinsOn: COINS.map(([x, y]) => ({ x, y, dead: 0 }))
    };
    S.gems.forEach((g) => { g.hp = g.tough ? 2 : 1; });
    parts = []; floats = []; flying = []; aim = null;
    flips.forEach((f) => { f.on = false; f.a = REST; });
    mode = 'play';
    $('modal').hidden = true;
    banner(`Fase ${i + 1}`);
    hud();
  }

  // A proteção vale uma vez por bola: a relançada de graça não ganha outra.
  function launch() {
    S.balls.push({ x: 378, y: 420, vx: -20 - Math.random() * 40, vy: -860, trail: [], still: 0 });
    S.saveT = S.saved ? 0 : TUNE.ballSave; S.saved = false;
    MagicAudio.place();
  }

  // ---------- Pontuação ----------
  function hit(points, x, y) {
    S.combo++; S.comboT = 2.2;
    const m = Math.min(5, 1 + Math.floor(S.combo / 8));
    if (m > S.mult) banner(`Combo x${m}`);
    S.mult = m;
    S.score += points * m;
    S.energy = Math.min(2, S.energy + 0.035);
    if (points >= 50) floats.push({ x, y, t: 0, s: `+${points * m}` });
    MagicAudio.pegHit(Math.min(9, S.combo % 10));
  }
  function chargeVault(v) {
    if (S.openT > 0) return;
    S.charge += v;
    if (S.charge >= 1) { S.charge = 1; S.openT = TUNE.vaultOpen; banner('Cofre aberto!'); MagicAudio.upgrade(); }
  }
  function takeGems(n) { S.gemsLeft = Math.max(0, S.gemsLeft - n); pop('goal-gems'); checkWin(); }
  function breakGem(g) {
    g.hp--; g.pop = 1;
    if (g.hp > 0) { hit(20, g.x, g.y); return; }
    g.dead = TUNE.gemRespawn;
    hit(100, g.x, g.y); chargeVault(0.045);
    burst(g.x, g.y, GEM_COLORS[g.c][0], 9);
    flying.push({ x: g.x, y: g.y, t: 0, c: g.c });
    takeGems(S.frenzy ? 2 : 1);
  }
  function jackpot(b) {
    S.openT = 0; S.charge = 0; S.jackpots++;
    S.jacksLeft = Math.max(0, S.jacksLeft - 1);
    S.score += 2500 * S.mult; S.freeze = 0.3; shake = REDUCED ? 0 : 10;
    banner('JACKPOT!'); MagicAudio.jackpot(); pop('goal-jack');
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * TAU, v = 120 + Math.random() * 420;
      parts.push({ x: VAULT.x, y: VAULT.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, t: 0, life: 1.3 + Math.random() * 0.8, coin: true, r: 6 + Math.random() * 5 });
    }
    if (S.balls.length < 3) S.balls.push({ x: b.x, y: b.y, vx: -b.vx, vy: -420, trail: [], still: 0 });
    S.saveT = Math.max(S.saveT, 6);
    takeGems(TUNE.jackpotGems);
  }
  function checkWin() {
    if (S.gemsLeft > 0 || S.jacksLeft > 0 || S.endT) return;
    S.won = true; S.endT = 1.3; banner('Fase vencida!'); MagicAudio.seal(5);
  }

  // ---------- Física ----------
  function bounce(b, nx, ny, rest, kick = 0) {
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) { b.vx -= (1 + rest) * vn * nx; b.vy -= (1 + rest) * vn * ny; }
    if (kick) {
      const now = b.vx * nx + b.vy * ny;
      if (now < kick) { b.vx += (kick - now) * nx; b.vy += (kick - now) * ny; }
    }
  }
  function circle(b, c, rest, kick) {
    const dx = b.x - c.x, dy = b.y - c.y, rr = c.r + R, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return false;
    const d = Math.sqrt(d2) || 1, nx = d2 ? dx / d : 0, ny = d2 ? dy / d : -1;
    b.x = c.x + nx * rr; b.y = c.y + ny * rr;
    bounce(b, nx, ny, rest, kick);
    return true;
  }
  function nearest(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    return [ax + dx * t, ay + dy * t];
  }
  const tip = (f) => [f.x + Math.cos(f.a) * FL * f.dir, f.y + Math.sin(f.a) * FL];

  function sub(dt) {
    for (const f of flips) {
      const target = f.on ? UP : REST, max = (f.on ? 19 : 11) * dt, old = f.a;
      f.a += Math.max(-max, Math.min(max, target - f.a));
      f.w = (f.a - old) / dt;
    }
    for (const b of S.balls) {
      b.vy += TUNE.gravity * dt;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 920) { b.vx *= 920 / sp; b.vy *= 920 / sp; }
      b.x += b.vx * dt; b.y += b.vy * dt;

      for (const [ax, ay, bx, by] of WALLS) {
        const [qx, qy] = nearest(b.x, b.y, ax, ay, bx, by), dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy);
        if (d < R && d > 0) { b.x = qx + dx / d * R; b.y = qy + dy / d * R; bounce(b, dx / d, dy / d, 0.45); }
      }
      if (b.y < 490) b.x = Math.max(10 + R, Math.min(W - 10 - R, b.x));
      b.y = Math.max(10 + R, b.y);

      for (const f of flips) {
        const [tx, ty] = tip(f), [qx, qy] = nearest(b.x, b.y, f.x, f.y, tx, ty);
        const dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy);
        if (d >= R + FR || d === 0) continue;
        const nx = dx / d, ny = dy / d, w = f.w * f.dir;
        const sx = -(qy - f.y) * w, sy = (qx - f.x) * w;
        b.x = qx + nx * (R + FR); b.y = qy + ny * (R + FR);
        b.vx -= sx; b.vy -= sy; bounce(b, nx, ny, 0.3); b.vx += sx; b.vy += sy;
      }
      for (const m of BUMPERS) if (circle(b, m, 0.6, 430)) { m.hit = 1; hit(25, m.x, m.y - 26); chargeVault(0.025); }
      for (const g of S.gems) if (!g.dead && circle(b, g, 0.55, 190)) breakGem(g);
      if (circle(b, VAULT, 0.6, 380)) {
        if (S.openT > 0) { jackpot(b); break; }
        hit(50, VAULT.x, VAULT.y - 44); chargeVault(0.1); burst(b.x, b.y, '#ffd23f', 5);
      }
      for (const c of S.coinsOn) {
        if (c.dead || Math.abs(b.x - c.x) > 18 || Math.abs(b.y - c.y) > 18) continue;
        c.dead = 9; S.coins++; S.score += 10 * S.mult; MagicAudio.coin(); burst(c.x, c.y, '#ffd23f', 3);
      }
    }
  }

  function step(dt) {
    clock += dt;
    if (mode !== 'play') return;
    if (S.freeze > 0) { S.freeze -= dt; vfx(dt); return; }
    vfx(dt);
    if (S.endT > 0) {
      S.endT -= dt;
      if (S.endT <= 0) { finish(); return; }
    } else S.time += dt;
    const g = aim && aim.active ? dt * 0.12 : dt;

    if (!S.frenzy && S.time > TUNE.frenzyAt) { S.frenzy = true; banner('Diamantes em dobro!'); }
    if (S.launchT > 0) { S.launchT -= dt; if (S.launchT <= 0) launch(); }
    S.saveT = Math.max(0, S.saveT - g);
    if (S.comboT > 0) { S.comboT -= g; if (S.comboT <= 0) { S.combo = 0; S.mult = 1; } }
    if (S.openT > 0) { S.openT -= g; if (S.openT <= 0) { S.openT = 0; S.charge = 0.6; } }
    for (const q of S.gems) if (q.dead) {
      q.dead = Math.max(0, q.dead - g);
      if (!q.dead) {
        if (S.balls.some((b) => Math.hypot(b.x - q.x, b.y - q.y) < 40)) q.dead = 0.3;
        else { q.hp = q.tough ? 2 : 1; q.pop = 1; }
      }
    }
    for (const c of S.coinsOn) c.dead = Math.max(0, c.dead - g);

    const n = Math.max(1, Math.ceil(g * 300));
    for (let i = 0; i < n; i++) sub(g / n);

    for (const b of S.balls) {
      b.trail.push([b.x, b.y]); if (b.trail.length > 12) b.trail.shift();
      b.still = Math.hypot(b.vx, b.vy) < 22 && !flips.some((f) => f.on) ? b.still + g : 0;
      if (b.still > 1.2) { b.vy = -380; b.vx = (Math.random() - 0.5) * 260; b.still = 0; }
    }
    S.balls = S.balls.filter((b) => b.y < H + 30);
    if (!S.balls.length && S.launchT <= 0 && !S.endT) lostBall();
    hud();
  }
  function lostBall() {
    aim = null;
    if (S.saveT > 0) { S.saved = true; S.saveT = 0; S.launchT = 0.5; banner('Bola salva!'); return; }
    if (S.ballsLeft > 0) { S.ballsLeft--; S.launchT = 0.9; S.combo = 0; S.mult = 1; MagicAudio.hurt(); return; }
    S.endT = 0.8; MagicAudio.gameover();
  }

  function finish() {
    mode = 'end';
    save.runs.push({ f: level + 1, v: S.won ? 1 : 0, s: Math.round(S.time), q: 0 });
    save.runs = save.runs.slice(-300);
    const stars = S.won ? 1 + (S.ballsLeft >= 2) + (S.ballsLeft >= 3) : 0;
    if (S.won) {
      save.stars[level] = Math.max(save.stars[level] || 0, stars);
      save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length - 1, level + 1));
    }
    persist();
    const last = level === LEVELS.length - 1;
    show({
      title: S.won ? 'Você venceu!' : 'Quase lá!', stars: S.won ? stars : null,
      text: S.won ? `${fmt(S.score)} pontos em ${mmss(S.time)}` : `Faltou: ${missing()}`,
      main: S.won && !last ? 'Próxima fase' : 'Jogar de novo',
      onMain: () => { save.replays++; persist(); start(S.won && !last ? level + 1 : level); }
    });
  }
  const missing = () => [S.gemsLeft && `${S.gemsLeft} diamante${S.gemsLeft > 1 ? 's' : ''}`, S.jacksLeft && `${S.jacksLeft} jackpot${S.jacksLeft > 1 ? 's' : ''}`].filter(Boolean).join(' e ');

  // ---------- Telas ----------
  const fmt = (n) => n.toLocaleString('pt-BR');
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let onMain = () => {};
  function show(o) {
    $('modal').hidden = false;
    $('m-title').textContent = o.title; $('m-text').textContent = o.text;
    $('m-main').textContent = o.main; onMain = o.onMain;
    $('m-stars').hidden = o.stars == null; $('m-img').hidden = o.stars != null;
    if (o.stars != null) $('m-stars').innerHTML = [1, 2, 3].map((i) => `<span class="${i <= o.stars ? '' : 'off'}">★</span>`).join('');
    $('m-levels').innerHTML = '';
    if (o.levels) LEVELS.forEach((_, i) => {
      const b = document.createElement('button');
      b.disabled = i > save.unlocked; b.className = i === level ? 'sel' : '';
      b.innerHTML = `${i + 1}<small>${'★'.repeat(save.stars[i] || 0) || '–'}</small>`;
      b.onclick = () => { level = i; MagicAudio.tap(); menu(); };
      $('m-levels').append(b);
    });
    $('m-second').hidden = !!o.levels;
    $('m-data').hidden = !o.levels;
    $('m-sound').textContent = `Som: ${MagicAudio.isMuted() ? 'desligado' : 'ligado'}`;
    const t = save.runs.map((r) => r.s).sort((a, b) => a - b);
    $('m-stats').textContent = t.length
      ? `Partidas: ${t.length}\nDuração mediana: ${mmss(t[t.length >> 1])}\nVitórias: ${Math.round(save.runs.filter((r) => r.v).length / t.length * 100)}%\nContinuou jogando: ${save.replays} vezes`
      : 'Nenhuma partida terminada ainda.';
  }
  function menu() {
    mode = 'menu';
    const L = LEVELS[level];
    show({
      title: 'Pinball Jackpot', levels: true, main: `Jogar fase ${level + 1}`, onMain: () => start(level),
      text: `Quebre ${L.gems} diamantes${L.jacks ? ` e faça ${L.jacks} jackpot${L.jacks > 1 ? 's' : ''}` : ''}.\nEncha o cofre do coelho e acerte-o aberto.`
    });
  }
  function pause() {
    if (mode !== 'play') return;
    mode = 'pause'; aim = null; flips.forEach((_, i) => press(i, false));
    show({ title: 'Pausado', text: `Falta: ${missing() || 'nada'}`, main: 'Continuar', onMain: () => { mode = 'play'; $('modal').hidden = true; } });
  }
  $('m-main').onclick = () => { MagicAudio.unlock(); onMain(); };
  $('m-second').onclick = () => {
    if (mode === 'pause') { save.runs.push({ f: level + 1, v: 0, s: Math.round(S.time), q: 1 }); persist(); }
    menu();
  };
  $('m-sound').onclick = () => { MagicAudio.toggleMute(); $('m-sound').textContent = `Som: ${MagicAudio.isMuted() ? 'desligado' : 'ligado'}`; };
  $('m-copy').onclick = async () => {
    const txt = JSON.stringify({ replays: save.replays, runs: save.runs });
    try { await navigator.clipboard.writeText(txt); $('m-copy').textContent = 'Copiado'; } catch (_) { $('m-stats').textContent = txt; }
  };
  $('btn-pause').onclick = pause;
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  function pop(id) { const e = $(id); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  function banner(s) { const e = $('banner'); e.textContent = s; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  const last = {};
  const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
  function hud() {
    if (window.__noHud) return;
    put('gems-left', S.gemsLeft || '✓'); put('jacks-left', S.jacksLeft || '✓');
    put('score', fmt(S.score)); put('mult', `x${S.mult}`);
    $('goal-gems').classList.toggle('done', !S.gemsLeft);
    $('goal-jack').hidden = !S.L.jacks; $('goal-jack').classList.toggle('done', !S.jacksLeft);
    if (last.balls !== S.ballsLeft) {
      last.balls = S.ballsLeft;
      $('balls').innerHTML = Array.from({ length: TUNE.balls - 1 }, (_, i) => `<i class="${i < S.ballsLeft ? '' : 'off'}"></i>`).join('');
    }
    for (const i of [0, 1]) $(`pip${i}`).firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, S.energy - i))})`;
  }

  // ---------- Controles ----------
  function press(i, on) {
    if (on && mode !== 'play') return;
    if (on && !flips[i].on) MagicAudio.tick();
    flips[i].on = on; $(i ? 'btn-r' : 'btn-l').classList.toggle('on', on);
  }
  ['btn-l', 'btn-r'].forEach((id, i) => {
    const e = $(id);
    e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); e.setPointerCapture(ev.pointerId); press(i, true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, () => press(i, false));
    e.addEventListener('contextmenu', (ev) => ev.preventDefault());
  });
  const KEYS = { ArrowLeft: 0, a: 0, ArrowRight: 1, d: 1 };
  addEventListener('keydown', (e) => { if (e.key in KEYS) press(KEYS[e.key], true); if (e.key === 'Escape') pause(); });
  addEventListener('keyup', (e) => { if (e.key in KEYS) press(KEYS[e.key], false); });

  // Na mesa: toque aciona o flipper daquele lado; arrastar vira dash.
  const cv = $('cv'), ctx = cv.getContext('2d');
  const touches = new Map();
  cv.addEventListener('pointerdown', (e) => {
    if (mode !== 'play') return;
    cv.setPointerCapture(e.pointerId);
    const side = e.offsetX > cv.clientWidth / 2 ? 1 : 0;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY, side }); press(side, true);
  });
  cv.addEventListener('pointermove', (e) => {
    const t = touches.get(e.pointerId); if (!t || mode !== 'play') return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y, d = Math.hypot(dx, dy);
    if (d > 26 && !aim && S.energy >= 1 && S.balls.length) { press(t.side, false); aim = { id: e.pointerId, active: true }; }
    if (aim && aim.id === e.pointerId && d > 4) { aim.dx = dx / d; aim.dy = dy / d; }
  });
  const release = (e, fire) => {
    const t = touches.get(e.pointerId); if (!t) return;
    touches.delete(e.pointerId); press(t.side, false);
    if (aim && aim.id === e.pointerId) { if (fire) dash(aim.dx, aim.dy); aim = null; }
  };
  cv.addEventListener('pointerup', (e) => release(e, true));
  cv.addEventListener('pointercancel', (e) => release(e, false));
  // A bola mais baixa é a que precisa de ajuda.
  const dashBall = () => S.balls.reduce((a, b) => (!a || b.y > a.y ? b : a), null);
  function dash(dx, dy) {
    const b = dashBall(); if (!b || S.energy < 1 || mode !== 'play') return;
    S.energy -= 1; b.vx = dx * 840; b.vy = dy * 840; burst(b.x, b.y, '#20e0ff', 14); MagicAudio.burst();
  }

  // ---------- Efeitos ----------
  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = 60 + Math.random() * 200;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.35 + Math.random() * 0.3, color, r: 2 + Math.random() * 3 });
    }
  }
  function vfx(dt) {
    shake = Math.max(0, shake - dt * 26);
    for (const p of parts) { p.t += dt; p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    parts = parts.filter((p) => p.t < p.life);
    for (const f of floats) f.t += dt; floats = floats.filter((f) => f.t < 0.8);
    for (const f of flying) f.t += dt * 2.2; flying = flying.filter((f) => f.t < 1);
    for (const m of BUMPERS) m.hit = Math.max(0, m.hit - dt * 5);
    for (const g of S.gems) g.pop = Math.max(0, g.pop - dt * 5);
  }

  // ---------- Desenho ----------
  let scale = 1, bg = null, gemSpr = [], coinSpr = null;
  const img = new Image(); img.src = '../assets/plink-mascot.jpg';
  function sprite(size, draw) {
    const c = document.createElement('canvas'); c.width = c.height = Math.ceil(size * scale);
    const g = c.getContext('2d'); g.scale(scale, scale); g.translate(size / 2, size / 2); draw(g); return c;
  }
  const disc = (g, x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = f; g.fill(); };
  const poly = (g, pts, f) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = f; g.fill(); };
  function resize() {
    const box = $('stage').getBoundingClientRect(); if (!box.width || !box.height) return;
    const k = Math.min(box.width / W, box.height / H), dpr = Math.min(2.5, devicePixelRatio || 1);
    cv.style.width = `${W * k}px`; cv.style.height = `${H * k}px`;
    scale = k * dpr; cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
    gemSpr = GEM_COLORS.map(([m, l, d]) => sprite(40, (g) => {
      poly(g, [[-9, -14], [9, -14], [17, -4], [0, 16], [-17, -4]], '#fff');
      poly(g, [[-8, -12], [8, -12], [14, -4], [0, 13], [-14, -4]], m);
      poly(g, [[-8, -12], [8, -12], [5, -4], [-5, -4]], l);
      poly(g, [[5, -4], [14, -4], [0, 13]], d);
      poly(g, [[-8, -12], [-5, -4], [-14, -4]], '#fff');
    }));
    coinSpr = sprite(24, (g) => { disc(g, 0, 0, 10, '#b85c00'); disc(g, 0, -1, 9, '#ffb800'); disc(g, 0, -1, 6.5, '#ffe27a'); g.fillStyle = '#d98200'; g.fillRect(-1.5, -5, 3, 8); });
    bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
    const g = bg.getContext('2d'); g.scale(scale, scale);
    g.beginPath(); g.roundRect(0, 0, W, H, 26); g.clip();
    const gr = g.createRadialGradient(VAULT.x, VAULT.y, 20, VAULT.x, VAULT.y, 470);
    gr.addColorStop(0, '#ff5fa8'); gr.addColorStop(0.45, '#c026b8'); gr.addColorStop(1, '#5a129a');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.09;
    for (let i = 0; i < 20; i += 2) { g.beginPath(); g.moveTo(VAULT.x, VAULT.y); g.arc(VAULT.x, VAULT.y, 700, i * TAU / 20, (i + 1) * TAU / 20); g.fillStyle = '#fff'; g.fill(); }
    g.globalAlpha = 1;
    poly(g, [[0, 482], [10, 490], [118, 570], [118, H], [0, H]], '#3a0a5e'); poly(g, [[W, 482], [390, 490], [282, 570], [282, H], [W, H]], '#3a0a5e');
    g.lineCap = 'round'; g.lineWidth = 8; g.strokeStyle = '#ffb800';
    for (const [a, b, c, d] of WALLS.slice(-2)) { g.beginPath(); g.moveTo(a, b + 5); g.lineTo(c, d + 5); g.stroke(); }
    poly(g, [[0, 0], [80, 0], [80, 10], [30, 38], [10, 80], [0, 80]], '#3a0a5e'); poly(g, [[W, 0], [320, 0], [320, 10], [370, 38], [390, 80], [W, 80]], '#3a0a5e');
    g.lineWidth = 10; g.strokeStyle = '#3a0a5e'; g.beginPath(); g.roundRect(5, 5, W - 10, H - 10, 22); g.stroke();
  }
  const BULBS = [];
  for (let x = 30; x <= 370; x += 34) BULBS.push([x, 5]);
  for (let y = 38; y <= 480; y += 34) BULBS.push([395, y]);
  for (let y = 480; y >= 38; y -= 34) BULBS.unshift([5, y]);

  function spr(s, x, y, size, k = 1) { ctx.drawImage(s, x - size * k / 2, y - size * k / 2, size * k, size * k); }
  function draw() {
    if (!bg) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0);
    ctx.setTransform(scale, 0, 0, scale, (Math.random() - 0.5) * shake * scale, (Math.random() - 0.5) * shake * scale);
    const open = S && S.openT > 0;
    const tick = Math.floor(clock * (REDUCED ? 1 : open ? 9 : 3));
    BULBS.forEach(([x, y], i) => disc(ctx, x, y, 3.4, (i + tick) % 3 ? '#a35c00' : '#ffe27a'));
    if (!S) { drawVault(0, false); return; }

    for (const c of S.coinsOn) if (!c.dead) spr(coinSpr, c.x, c.y, 24);
    for (const m of BUMPERS) {
      const r = m.r + m.hit * 4;
      disc(ctx, m.x, m.y + 4, r, '#5a129a'); disc(ctx, m.x, m.y, r, '#fff'); disc(ctx, m.x, m.y, r - 4, m.hit > 0.2 ? '#ffe27a' : '#ff8a00');
      disc(ctx, m.x, m.y, r - 11, '#fff');
    }
    drawVault(S.charge, open);
    for (const g of S.gems) if (!g.dead) {
      if (g.hp > 1) { ctx.beginPath(); ctx.arc(g.x, g.y, 18, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); }
      spr(gemSpr[g.c], g.x, g.y, 40, 0.95 + g.pop * 0.3);
    }
    if (S.saveT > 0) { ctx.globalAlpha = S.saveT < 3 && tick % 2 ? 0.35 : 1; ctx.fillStyle = '#20e0ff'; ctx.beginPath(); ctx.roundRect(150, 622, 100, 7, 4); ctx.fill(); ctx.globalAlpha = 1; }

    ctx.lineCap = 'round';
    for (const f of flips) {
      const [tx, ty] = tip(f);
      for (const [w, c] of [[FR * 2 + 4, '#3a0a5e'], [FR * 2, '#fff'], [6, '#ff3d7f']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(tx, ty); ctx.stroke(); }
    }
    for (const b of S.balls) {
      b.trail.forEach(([x, y], i) => { ctx.globalAlpha = i / 26; disc(ctx, x, y, R * i / 12, '#fff'); }); ctx.globalAlpha = 1;
      disc(ctx, b.x, b.y, R + 1.5, '#3a0a5e'); disc(ctx, b.x, b.y, R, '#e8f0ff'); disc(ctx, b.x + 1.5, b.y + 2, R - 3, '#aebcd8'); disc(ctx, b.x - 3, b.y - 3, 3, '#fff');
    }
    if (aim && aim.dx != null) {
      const b = dashBall();
      if (b) for (let i = 1; i < 9; i++) disc(ctx, b.x + aim.dx * i * 17, b.y + aim.dy * i * 17, 6 - i * 0.45, '#20e0ff');
    }
    for (const p of parts) {
      if (p.coin) spr(coinSpr, p.x, p.y, 24, p.r / 9);
      else { ctx.globalAlpha = 1 - p.t / p.life; disc(ctx, p.x, p.y, p.r, p.color); ctx.globalAlpha = 1; }
    }
    for (const f of flying) { const e = f.t * f.t; spr(gemSpr[f.c], f.x + (85 - f.x) * e, f.y + (-20 - f.y) * e, 40, 1 - e * 0.4); }
    ctx.textAlign = 'center'; ctx.font = '700 17px Fredoka, sans-serif'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    for (const f of floats) { ctx.globalAlpha = 1 - f.t / 0.8; ctx.strokeStyle = '#3a0a5e'; ctx.fillStyle = '#fff'; ctx.strokeText(f.s, f.x, f.y - f.t * 40); ctx.fillText(f.s, f.x, f.y - f.t * 40); ctx.globalAlpha = 1; }
  }
  function drawVault(charge, open) {
    const { x, y, r } = VAULT;
    if (open) for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + clock * 0.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r + 20 + Math.sin(clock * 8) * 4, a, a + 0.26); ctx.fillStyle = '#ffe27a'; ctx.fill();
    }
    disc(ctx, x, y, r + 1, '#3a0a5e');
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - 7, 0, TAU); ctx.clip();
    if (img.complete && img.naturalWidth) ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
    if (!open) { ctx.fillStyle = 'rgba(58,10,94,.45)'; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    ctx.restore();
    ctx.lineCap = 'butt'; ctx.lineWidth = 7; ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, r - 4, -Math.PI / 2, -Math.PI / 2 + TAU * (open ? S.openT / TUNE.vaultOpen : charge)); ctx.stroke();
  }

  // ---------- Loop ----------
  let prev = 0;
  function loop(t) { const dt = Math.min(0.034, (t - prev) / 1000 || 0); prev = t; step(dt); draw(); requestAnimationFrame(loop); }
  new ResizeObserver(resize).observe($('stage'));
  resize(); menu();
  const test = new URLSearchParams(location.search).has('teste');
  if (test) window.__pj = { start, step, press, dash, draw, flips, get S() { return S; }, get mode() { return mode; } };
  if (!test) requestAnimationFrame(loop);
})();
