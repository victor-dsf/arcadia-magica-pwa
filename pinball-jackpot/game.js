// Pinball Jackpot: protótipo isolado (pinos dourados + cofre + captura de cartas).
(() => {
  const $ = (id) => document.getElementById(id);
  const W = 400, H = 640, R = 9, TAU = Math.PI * 2;
  const VAULT = { x: 200, y: 238, r: 36 };
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SAVE = 'pinball_jackpot_v3';

  // ---------- Ajustes de duração e dificuldade ----------
  const TUNE = {
    balls: 4,          // bolas por fase
    ballSave: 10,      // segundos em que a bola perdida volta de graça
    refill: 7,         // segundos até o pino comum voltar
    help: 14,          // sem acertar dourado por este tempo, o coelho acerta um
    tapTime: 2.8,      // duração do toque rápido no jackpot
    tapMax: 16,        // toques para o jackpot máximo
    turbo: 6,
    capture: 20,       // segundos para capturar o bicho
    gravity: 560
  };

  // ---------- Baralho: 4 naipes x J, Q, K. Cada carta é uma fase e um bicho ----------
  const SUITS = [
    { s: '♥\uFE0E', name: 'Copas', color: '#e0245e', power: 'Multibola', about: 'solta bolas extras', table: '', sky: [['#ff5fa8', '#c026b8', '#5a129a'], ['#ff8a6b', '#e0245e', '#6a0f5c']] },
    { s: '♦\uFE0E', name: 'Ouros', color: '#d97a00', power: 'Explosão', about: 'explode os pinos em volta', table: 'Os anéis giram.', sky: [['#3ff0e0', '#1583e0', '#3b1aa8'], ['#7dd3ff', '#2f5be0', '#2a1488']] },
    { s: '♣\uFE0E', name: 'Paus', color: '#0c8f43', power: 'Bola gigante', about: 'atravessa os pinos', table: 'Pinos de pedra pedem dois acertos.', sky: [['#b6f06a', '#18a558', '#0b4a56'], ['#ffd23f', '#ff5a36', '#8a0f4c']] },
    { s: '♠\uFE0E', name: 'Espadas', color: '#4b2bb0', power: 'Raio', about: 'acerta pinos dourados', table: 'Portais ligam as duas laterais.', sky: [['#c49bff', '#6a35e0', '#1f0f6b'], ['#ff9be8', '#8a2be2', '#1b0b57']] }
  ];
  const RANKS = ['J', 'Q', 'K'];
  const PETS = [['🐸', 'Sapo Cristal'], ['🦊', 'Raposa Folha'], ['🦉', 'Coruja Estrela'], ['🦦', 'Lontra Bolha'], ['🐠', 'Peixe-Lua'], ['🐙', 'Polvo Pérola'],
    ['🐲', 'Dragãozinho'], ['🦁', 'Leão Brasa'], ['🦜', 'Fênix Doce'], ['🦄', 'Unicórnio Luz'], ['🐱', 'Gato Cósmico'], ['🦋', 'Fada Solar']];
  // gold: pinos dourados de cada rodada; shapes: desenho da mesa em cada rodada.
  const LEVELS = PETS.map(([face, name], i) => {
    const suit = Math.floor(i / 3), rank = i % 3, k = 6 + suit + rank;
    return { face, name, suit, rank, shapes: [['fan', 'suit'], ['waves', 'suit'], ['zigzag', 'fan', 'suit']][rank], gold: rank === 2 ? [k - 2, k - 1, k] : [k, k + 2], hits: 3 + (rank > 0) };
  });
  const WORDS = ['Boa!', 'Ótimo!', 'Demais!', 'Incrível!', 'Fantástico!', 'Espetacular!', 'Surreal!', 'LENDÁRIO!'];
  const GEM_COLORS = [['#12bfe6', '#a8f3ff', '#0780b8'], ['#ffb800', '#fff0a8', '#c25e00'], ['#2ed573', '#c4ffd9', '#0c8f43'], ['#ff3d7f', '#ffc0d6', '#b50e4e']];

  // ---------- Desenho das mesas ----------
  const arc = (rad, n, a0, a1, spin = 0) => Array.from({ length: n }, (_, i) => {
    const a = a0 + (a1 - a0) * i / (spin ? n : n - 1);
    return { x: VAULT.x + Math.cos(a) * rad, y: VAULT.y + Math.sin(a) * rad, rad, a, spin };
  });
  const path = (f, n) => Array.from({ length: n }, (_, i) => { const [x, y] = f(i / n * TAU); return { x, y }; });
  const heart = (t, k) => [16 * Math.sin(t) ** 3 * k, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k];
  const rhomb = (k) => path((t) => { const u = t / TAU * 4, q = Math.floor(u), f = u - q, c = [[0, -1], [1, 0], [0, 1], [-1, 0], [0, -1]]; return [200 + (c[q][0] + (c[q + 1][0] - c[q][0]) * f) * 150 * k, 268 + (c[q][1] + (c[q + 1][1] - c[q][1]) * f) * 122 * k]; }, Math.round(28 * k));
  const SHAPES = {
    fan: () => [...arc(84, 9, 0.1, 3.04), ...arc(116, 11, 0.05, 3.09), ...arc(148, 12, 0, 3.14)],
    waves: () => [0, 1, 2, 3].flatMap((k) => Array.from({ length: 11 }, (_, i) => ({ x: 45 + i * 31, y: 195 + k * 55 + Math.sin(i * 1.15 + k) * 16 }))),
    zigzag: () => [0, 1, 2, 3, 4, 5, 6].flatMap((k) => [58, 100, 142, 258, 300, 342].map((x) => ({ x: x + (k % 2 ? 14 : -10), y: 180 + k * 33 }))),
    spin: () => [...arc(76, 12, 0, TAU, 0.5), ...arc(108, 16, 0, TAU, -0.35), { x: 50, y: 330 }, { x: 80, y: 355 }, { x: 112, y: 375 }, { x: 350, y: 330 }, { x: 320, y: 355 }, { x: 288, y: 375 }],
    suit0: () => [...path((t) => { const [x, y] = heart(t, 8.6); return [200 + x, 262 + y]; }, 30), ...arc(72, 9, 0, TAU, 0)],
    suit1: () => [...arc(74, 12, 0, TAU, 0.6), ...rhomb(1), ...rhomb(0.74)],
    suit2: () => [[200, 178], [118, 280], [282, 280]].flatMap(([cx, cy]) => path((t) => [cx + Math.cos(t) * 54, cy + Math.sin(t) * 54], 12)).concat([345, 370].flatMap((y) => [186, 214].map((x) => ({ x, y })))),
    suit3: () => [...path((t) => { const [x, y] = heart(t, 8); return [200 + x, 262 - y]; }, 28), ...arc(72, 9, 0, TAU, 0), { x: 170, y: 385 }, { x: 200, y: 372 }, { x: 230, y: 385 }]
  };
  function layout(L, act) {
    let id = L.shapes[act];
    if (id === 'suit') id += L.suit; else if (L.suit === 1) id = 'spin';
    const out = [];
    for (const q of SHAPES[id]()) {
      const far = (x, y, d) => Math.hypot(q.x - x, q.y - y) >= d;
      if (q.x < 36 || q.x > 364 || q.y < 60 || q.y > 392 || !far(VAULT.x, VAULT.y, 62)) continue;
      if (BUMPERS.every((b) => far(b.x, b.y, 38)) && out.every((o) => far(o.x, o.y, 23))) out.push(q);
    }
    return out;
  }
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
  // cards[i]: nível 0 a 3; miss[i]: fugas seguidas (cada uma facilita a próxima captura).
  let save = { unlocked: 0, cards: {}, miss: {}, eq: null, runs: [], replays: 0 };
  try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE) || '{}') }; } catch (_) {}
  const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (_) {} };

  // ---------- Estado ----------
  const flips = [
    { x: 118, y: 572, dir: 1, a: 0.46, on: false, w: 0 },
    { x: 282, y: 572, dir: -1, a: 0.46, on: false, w: 0 }
  ];
  const FL = 64, FR = 8, REST = 0.46, UP = -0.5;
  let S = null, level = Math.min(save.unlocked, LEVELS.length - 1), mode = 'menu';
  let parts = [], floats = [], flying = [], rings = [], bolts = [], words = [], zoom = 1, focus = null, shake = 0, clock = 0, aim = null;

  function start(i) {
    level = i;
    const L = LEVELS[i];
    S = {
      L, act: 0, score: 0, combo: 0, comboT: 0, mult: 1, streak: 0, bestStreak: 0,
      ballsLeft: TUNE.balls - 1, balls: [], launchT: 0.7, saveT: 0, time: 0, energy: 2,
      left: 0, open: false, dry: 0, slow: 0, slowCd: 0, tapT: 0, taps: 0, turboT: 0, freeze: 0, endT: 0, won: false,
      pet: null, caught: false, mega: false, gems: [],
      coinsOn: COINS.map(([x, y]) => ({ x, y, dead: 0 }))
    };
    parts = []; floats = []; flying = []; rings = []; bolts = []; words = []; aim = null; zoom = 1; focus = null;
    round();
    flips.forEach((f) => { f.on = false; f.a = REST; });
    mode = 'play';
    $('modal').hidden = true;
    banner(`${RANKS[L.rank]} de ${SUITS[L.suit].name}`);
    hud();
  }

  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Monta a mesa da rodada: dourados espalhados, uma carta de poder e uma bomba.
  function round() {
    const L = S.L, wait = S.act ? 0.7 : 0;
    S.gems = layout(L, S.act).map((q, i) => ({ ...q, r: 10, gold: false, kind: '', hp: 1, dead: wait + i * 0.012, fuse: 0, pop: 0 }));
    const pick = shuffle([...S.gems]), gold = [];
    for (const gap of [52, 36, 0]) for (const g of pick) {
      if (gold.length < L.gold[S.act] && !g.gold && gold.every((o) => Math.hypot(o.x - g.x, o.y - g.y) >= gap)) { g.gold = true; gold.push(g); }
    }
    S.left = gold.length; S.total = gold.length; S.open = false; S.dry = 0;
    const rest = pick.filter((g) => !g.gold);
    rest[0].kind = 'power'; rest[1].kind = 'bomb';
    if (L.suit === 2) rest.slice(2, 2 + Math.floor(rest.length * 0.35)).forEach((g) => { g.hp = 2; });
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
    S.energy = Math.min(2, S.energy + 0.045);
    if (points >= 50) floats.push({ x, y, t: 0, s: `+${points * m}` });
    MagicAudio.pegHit(Math.min(9, S.combo % 10));
  }
  const quake = (n) => { if (!REDUCED) shake = Math.max(shake, n); };
  function light(g, delay) { if (!g.dead && !g.fuse) g.fuse = 0.01 + Math.max(0, delay); }
  function blast(x, y, rad) {
    rings.push({ x, y, t: 0, r: rad });
    for (const o of S.gems) { const d = Math.hypot(o.x - x, o.y - y); if (d < rad) light(o, d / 700); }
  }
  // Raio: acerta n dourados a partir de um ponto.
  function zap(n, x, y) {
    shuffle(S.gems.filter((g) => g.gold && !g.dead && !g.fuse)).slice(0, n).forEach((g, i) => { bolts.push({ x, y, x2: g.x, y2: g.y, t: -i * 0.3 }); light(g, 0.08 + i * 0.09); });
    MagicAudio.burst(); quake(6);
  }

  // Bola encostou no pino. Pinos seguidos sem tocar no flipper contam como sequência.
  function touch(g, strong) {
    S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak);
    const call = { 8: 'Boa!', 14: 'Incrível!', 20: 'Espetacular!', 28: 'LENDÁRIO!' }[S.streak];
    if (call) { word(`${call} ${S.streak} seguidos`, 200, 415, 27); quake(5); S.energy = Math.min(2, S.energy + 0.5); }
    if (g.hp > 1 && !strong) { g.hp = 1; g.pop = 1; hit(10, g.x, g.y); return; }
    explode(g);
  }
  function explode(g) {
    if (g.dead) return;
    const { gold, kind } = g;
    g.fuse = 0; g.dead = TUNE.refill + Math.random() * 2; g.gold = false; g.kind = ''; g.hp = 1;
    burst(g.x, g.y, GEM_COLORS[gold ? 1 : 0][0], gold ? 14 : 6);
    hit(gold ? 150 : 10, g.x, g.y);
    if (kind === 'bomb') { quake(9); MagicAudio.burst(); blast(g.x, g.y, 88); }
    if (kind === 'power') usePower(g.x, g.y);
    if (!gold) return;
    S.left--; S.dry = 0; S.slow = 0;
    flying.push({ x: g.x, y: g.y, t: 0 }); rings.push({ x: g.x, y: g.y, t: 0, r: 34 }); pop('goal');
    if (S.left > 0) { S.freeze = Math.max(S.freeze, 0.03); quake(3); if (S.left === 1) banner('Falta 1!'); return; }
    S.open = true; S.freeze = 0.18; quake(12); coinsOut(24, 300);
    banner('Cofre aberto!'); MagicAudio.seal(5);
    for (const o of S.gems) { const d = Math.hypot(o.x - VAULT.x, o.y - VAULT.y); if (d < 135) light(o, (d - 50) / 260); }
  }

  // Força da carta em uso: nível + figura, mais 1 se o naipe estiver completo.
  function strength(i) {
    if (i == null) return 1;
    const base = i - i % 3, full = [0, 1, 2].every((k) => save.cards[base + k]);
    return (save.cards[i] || 1) + i % 3 + (full ? 1 : 0);
  }
  function usePower(x, y) {
    const i = save.eq, n = strength(i), suit = i == null ? 1 : LEVELS[i].suit;
    word(i == null ? 'Explosão!' : `${SUITS[suit].power}!`, 200, 415, 38); quake(8); MagicAudio.upgrade();
    if (suit === 0) for (let k = 0; k < (n >= 3 ? 2 : 1) && S.balls.length < 4; k++) S.balls.push({ x, y, vx: (k ? 1 : -1) * 220, vy: -420, trail: [], still: 0 });
    if (suit === 1) blast(x, y, 70 + n * 12);
    if (suit === 2) for (const b of S.balls) b.big = 2.5 + n;
    if (suit === 3) zap(1 + Math.ceil(n / 2), x, y);
  }
  function word(txt, x, y, size, color = '#fff') { words.push({ txt, x, y, size, color, t: 0, rot: (Math.random() - 0.5) * 0.24 }); if (words.length > 5) words.shift(); }

  // Bola entrou no cofre: o jogador toca rápido para aumentar o prêmio.
  function enterVault(b) {
    S.open = false; S.tapT = TUNE.tapTime; S.taps = 0; S.held = b; aim = null;
    b.x = VAULT.x; b.y = VAULT.y; b.vx = b.vy = 0; b.trail = [];
    $('banner').classList.remove('on'); MagicAudio.seal(3); quake(6);
  }
  function tap() {
    if (mode !== 'play' || !(S.tapT > 0) || S.taps >= TUNE.tapMax) return;
    S.taps++; S.score += 100 * S.taps; quake(3 + S.taps * 0.3);
    coinsOut(3 + S.taps, 240 + S.taps * 14); MagicAudio.pegHit(Math.min(9, S.taps >> 1));
    // Elogio a cada dois toques, cada vez maior e mais quente.
    const lv = Math.min(WORDS.length, Math.ceil(S.taps / 2)) - 1;
    if (S.taps % 2) { words = words.filter((w) => w.t > 0.12); word(WORDS[lv], 200 + (lv % 2 ? 1 : -1) * Math.max(0, 40 - lv * 8), lv % 2 ? 120 : 345, 30 + lv * 4, ['#fff', '#a8f3ff', '#7dffb0', '#ffe27a', '#ffb800', '#ff9f1a', '#ff8fc0', '#ffe27a'][lv]); }
    else floats.push({ x: 200 + (Math.random() - 0.5) * 180, y: 200, t: 0, s: `+${100 * S.taps}` });
    if (S.taps >= TUNE.tapMax) S.tapT = Math.min(S.tapT, 0.5);
  }
  function coinsOut(n, v0) {
    for (let i = 0; i < n && parts.length < 420; i++) {
      const a = Math.random() * TAU, v = v0 * (0.4 + Math.random());
      parts.push({ x: VAULT.x, y: VAULT.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, t: 0, life: 1.1 + Math.random() * 0.8, coin: true, r: 6 + Math.random() * 6 });
    }
  }
  function jackpot() {
    const b = S.held, max = S.taps >= TUNE.tapMax, final = S.act === S.L.gold.length - 1;
    S.tapT = 0; S.held = null;
    S.score += (2000 + 500 * S.taps) * (S.act + 1); S.freeze = 0.25;
    banner(max ? 'MEGA JACKPOT!' : 'JACKPOT!'); MagicAudio.jackpot(); quake(14); pop('acts');
    coinsOut(max ? 130 : 60, 380); rings.push({ x: VAULT.x, y: VAULT.y, t: 0, r: 330 });
    for (const g of S.gems) if (!g.dead) burst(g.x, g.y, GEM_COLORS[0][0], 4);
    b.y = VAULT.y - VAULT.r - R - 2; b.vx = (Math.random() - 0.5) * 300; b.vy = -500;
    S.act++; S.saved = false; S.energy = 2;
    if (S.balls.length < 3) S.balls.push({ x: b.x, y: b.y, vx: -b.vx, vy: -420, trail: [], still: 0 });
    if (final) {   // o bicho sai do cofre: hora da captura
      S.won = true; S.mega = max; S.gems = [];
      S.pet = { x: VAULT.x, y: VAULT.y, r: 28, t: 0, left: TUNE.capture, hp: Math.max(1, S.L.hits - (save.miss[level] || 0)), hit: 0, cd: 0 };
      return;
    }
    S.turboT = TUNE.turbo; S.saveT = Math.max(S.saveT, TUNE.turbo);
    round();
  }
  function hitPet() {
    const q = S.pet; if (q.cd > 0 || S.endT) return;
    q.hp--; q.hit = 1; q.cd = 0.35; S.freeze = 0.08; quake(9); burst(q.x, q.y, '#ffd23f', 18); rings.push({ x: q.x, y: q.y, t: 0, r: 70 });
    hit(500, q.x, q.y - 30); MagicAudio.burst();
    if (q.hp > 0) { word(q.hp === 1 ? 'Só mais uma!' : 'Acertou!', 200, 415, 34); return; }
    S.caught = true; S.endT = 1.9; banner('Capturado!'); MagicAudio.jackpot(); quake(14); coinsOut(90, 380);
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
  const size = (b) => (b.big > 0 ? 16 : R);
  function circle(b, c, rest, kick) {
    const R = size(b), dx = b.x - c.x, dy = b.y - c.y, rr = c.r + R, d2 = dx * dx + dy * dy;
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
      b.big = Math.max(0, (b.big || 0) - dt); b.pierce = Math.max(0, (b.pierce || 0) - dt);
      const R = size(b);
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
        S.streak = 0;
        const nx = dx / d, ny = dy / d, w = f.w * f.dir;
        const sx = -(qy - f.y) * w, sy = (qx - f.x) * w;
        b.x = qx + nx * (R + FR); b.y = qy + ny * (R + FR);
        b.vx -= sx; b.vy -= sy; bounce(b, nx, ny, 0.3); b.vx += sx; b.vy += sy;
      }
      for (const m of BUMPERS) if (circle(b, m, 0.6, 430)) { m.hit = 1; hit(25, m.x, m.y - 26); }
      const strong = b.big > 0 || b.pierce > 0 || S.turboT > 0;   // atravessa pinos sem quicar
      for (const g of S.gems) {
        if (g.dead || g.fuse) continue;
        if (strong ? Math.hypot(b.x - g.x, b.y - g.y) < R + g.r + 2 : circle(b, g, 0.62, 200)) {
          if (g.gold) b.pierce = 0;
          touch(g, strong);
        }
      }
      if (S.pet && !S.endT && circle(b, S.pet, 0.7, 420)) hitPet();
      if (S.L.suit === 3 && b.y > 318 && b.y < 392 && (b.x < 22 && b.vx < 0 || b.x > W - 22 && b.vx > 0)) {
        burst(b.x, b.y, '#c49bff', 10); b.x = b.x < 200 ? W - 24 : 24; b.trail = [];
        b.vx = Math.sign(b.vx) * Math.max(320, Math.abs(b.vx)); b.vy = Math.min(b.vy, 0) - 380;
        burst(b.x, b.y, '#c49bff', 10); MagicAudio.place();
      }
      if (S.open) {   // cofre aberto puxa a bola que passa perto
        const dx = VAULT.x - b.x, dy = VAULT.y - b.y, d = Math.hypot(dx, dy);
        if (d < 135 && d > 1) { b.vx += dx / d * 1700 * dt; b.vy += dy / d * 1700 * dt; }
      }
      if (!S.pet && circle(b, VAULT, 0.6, 330)) {
        if (S.open) { enterVault(b); return; }
        hit(50, VAULT.x, VAULT.y - 44); burst(b.x, b.y, '#ffd23f', 5);
      }
      for (const c of S.coinsOn) {
        if (c.dead || Math.abs(b.x - c.x) > 18 || Math.abs(b.y - c.y) > 18) continue;
        c.dead = 9; S.score += 10 * S.mult; MagicAudio.coin(); burst(c.x, c.y, '#ffd23f', 3);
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
    const g = (aim && aim.active ? 0.12 : S.slow > 0 ? 0.22 : 1) * dt;

    for (const q of S.gems) if (q.fuse > 0) { q.fuse -= dt; if (q.fuse <= 0) explode(q); }
    if (S.tapT > 0) { S.tapT -= dt; if (S.tapT <= 0) jackpot(); hud(); return; }
    drama(dt);
    for (const q of S.gems) if (q.spin) { q.a += q.spin * g; q.x = VAULT.x + Math.cos(q.a) * q.rad; q.y = VAULT.y + Math.sin(q.a) * q.rad; }
    if (S.pet) {
      const q = S.pet;
      q.cd = Math.max(0, q.cd - g); q.hit = Math.max(0, q.hit - dt * 4); S.saveT = 1; S.saved = false;
      if (!S.endT) {
        q.t += g; q.left -= g; const grow = Math.min(1, q.t);
        q.x = VAULT.x + Math.sin(q.t * 0.9) * 105 * grow; q.y = VAULT.y + 20 + Math.sin(q.t * 1.7) * 50 * grow;
        if (q.left <= 0) { S.endT = 1.4; banner('Fugiu!'); MagicAudio.hurt(); }
      } else { const k = Math.min(1, dt * 5), up = S.caught ? 238 : -90; q.x += (200 - q.x) * k; q.y += (up - q.y) * k; }
    } else if (S.left > 0 && S.balls.length) {
      S.dry += g;
      if (S.dry > TUNE.help) { S.dry = 0; word('Ajuda do coelho!', 200, 415, 28); zap(1, VAULT.x, VAULT.y); }
    }
    S.turboT = Math.max(0, S.turboT - g);
    if (S.launchT > 0) { S.launchT -= dt; if (S.launchT <= 0) launch(); }
    S.saveT = Math.max(0, S.saveT - g);
    if (S.comboT > 0) { S.comboT -= g; if (S.comboT <= 0) { S.combo = 0; S.mult = 1; } }
    for (const q of S.gems) if (q.dead) {
      q.dead = Math.max(0, q.dead - g);
      if (!q.dead) {
        const blocked = S.open && Math.hypot(q.x - VAULT.x, q.y - VAULT.y) < 135;
        if (blocked || S.balls.some((b) => Math.hypot(b.x - q.x, b.y - q.y) < 40)) q.dead = 0.3;
        else q.pop = 1;
      }
    }
    for (const c of S.coinsOn) c.dead = Math.max(0, c.dead - g);

    const n = Math.max(1, Math.ceil(g * 300));
    for (let i = 0; i < n && !(S.tapT > 0); i++) sub(g / n);

    for (const b of S.balls) {
      b.trail.push([b.x, b.y]); if (b.trail.length > 12) b.trail.shift();
      b.still = Math.hypot(b.vx, b.vy) < 22 && !flips.some((f) => f.on) ? b.still + g : 0;
      if (b.still > 1.2) { b.vy = -380; b.vx = (Math.random() - 0.5) * 260; b.still = 0; }
    }
    S.balls = S.balls.filter((b) => b.y < H + 30);
    if (!S.balls.length && S.launchT <= 0 && !S.endT) lostBall();
    hud();
  }
  // Último dourado: quando a bola chega perto, câmera lenta com zoom.
  function drama(dt) {
    S.slowCd = Math.max(0, S.slowCd - dt); S.slow = Math.max(0, S.slow - dt);
    const g = S.left === 1 && S.gems.find((q) => q.gold && !q.dead);
    if (g && !S.slowCd && S.launchT <= 0) for (const b of S.balls) {
      const dx = g.x - b.x, dy = g.y - b.y, d = Math.hypot(dx, dy);
      if (d < 70 && (b.vx * dx + b.vy * dy) / d > 120) { S.slow = 0.9; S.slowCd = 4; focus = { x: g.x, y: g.y }; MagicAudio.tick(); break; }
    }
    zoom += ((S.slow > 0 && !REDUCED ? 1.45 : 1) - zoom) * Math.min(1, dt * 9);
  }
  function lostBall() {
    aim = null;
    if (S.saveT > 0) { S.saved = !S.pet; S.saveT = 0; S.launchT = 0.5; banner('Bola salva!'); return; }
    if (S.ballsLeft > 0) { S.ballsLeft--; S.launchT = 0.9; S.combo = 0; S.mult = 1; S.streak = 0; MagicAudio.hurt(); return; }
    S.endT = 0.8; MagicAudio.gameover();
  }

  function finish() {
    mode = 'end';
    save.runs.push({ f: level + 1, v: S.won ? 1 : 0, s: Math.round(S.time), q: 0 });
    save.runs = save.runs.slice(-300);
    const i = level, L = S.L, had = save.cards[i] || 0;
    let title = 'Quase lá!', text = `Faltou abrir ${missing()}.`;
    if (S.won) {
      save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length - 1, i + 1));
      if (S.caught) {
        const now = Math.min(3, had + (S.mega ? 2 : 1)), full = !had && [0, 1, 2].every((k) => k === L.rank || save.cards[L.suit * 3 + k]);
        save.cards[i] = now; save.miss[i] = 0;
        if (save.eq == null) save.eq = i;
        title = had ? (now > had ? `${L.name} subiu!` : `${L.name}!`) : 'Nova carta!';
        text = had ? (now > had ? `Agora está no nível ${now}.` : 'Já está no nível máximo.') : `${L.name}: ${SUITS[L.suit].about}.`;
        if (S.mega && now > had) text += '\nMega Jackpot: subiu mais rápido.';
        if (full) text += `\nNaipe completo! Cartas de ${SUITS[L.suit].name} ficaram mais fortes.`;
      } else {
        save.miss[i] = Math.min(3, (save.miss[i] || 0) + 1);
        title = `${L.name} fugiu!`; text = 'Fase vencida, mas sem a carta.\nNa próxima ele aguenta menos acertos.';
      }
    }
    persist();
    const next = S.won && i < LEVELS.length - 1;
    const again = (k) => { save.replays++; persist(); start(k); };
    show({
      title, text: `${text}\n${fmt(S.score)} pontos`, card: S.caught ? i : null,
      main: next ? 'Próxima fase' : 'Jogar de novo', onMain: () => again(next ? i + 1 : i),
      again: next ? () => again(i) : null
    });
  }
  const missing = () => { const n = S.L.gold.length - S.act; return n > 0 ? `${n} cofre${n > 1 ? 's' : ''}` : ''; };

  // ---------- Telas ----------
  const fmt = (n) => n.toLocaleString('pt-BR');
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let onMain = () => {};
  function show(o) {
    $('modal').hidden = false;
    $('m-title').textContent = o.title; $('m-text').textContent = o.text;
    $('m-main').textContent = o.main; onMain = o.onMain;
    $('m-img').hidden = o.card != null || !!o.levels;
    $('m-card').innerHTML = ''; if (o.card != null) $('m-card').append(cardEl(o.card, true));
    $('m-levels').innerHTML = '';
    if (o.levels) LEVELS.forEach((_, i) => {
      const b = cardEl(i);
      b.disabled = i > save.unlocked; b.classList.toggle('sel', i === level);
      b.onclick = () => { level = i; MagicAudio.tap(); menu(); };
      $('m-levels').append(b);
    });
    $('m-second').hidden = !!o.levels; $('m-second').textContent = 'Baralho';
    $('m-again').hidden = !o.again; $('m-again').onclick = o.again || null;
    $('m-equip').hidden = !o.equip; $('m-equip').onclick = o.equip || null;
    $('m-data').hidden = !o.levels;
    $('m-sound').textContent = `Som: ${MagicAudio.isMuted() ? 'desligado' : 'ligado'}`;
    const t = save.runs.map((r) => r.s).sort((a, b) => a - b);
    $('m-stats').textContent = t.length
      ? `Partidas: ${t.length}\nDuração mediana: ${mmss(t[t.length >> 1])}\nVitórias: ${Math.round(save.runs.filter((r) => r.v).length / t.length * 100)}%\nContinuou jogando: ${save.replays} vezes`
      : 'Nenhuma partida terminada ainda.';
  }
  // Carta do baralho: virada para baixo até o bicho ser capturado.
  function cardEl(i, big) {
    const L = LEVELS[i], lv = save.cards[i] || 0, e = document.createElement(big ? 'div' : 'button');
    e.className = `pc${lv ? ` lv${lv}` : ' down'}${big ? ' big' : ''}${save.eq === i ? ' eq' : ''}`;
    e.style.setProperty('--c', SUITS[L.suit].color);
    e.setAttribute('aria-label', `${RANKS[L.rank]} de ${SUITS[L.suit].name}${lv ? `, ${L.name}, nível ${lv}` : ', não capturada'}`);
    e.innerHTML = `<b>${RANKS[L.rank]}<span>${SUITS[L.suit].s}</span></b><em>${lv ? L.face : '?'}</em><u>${[1, 2, 3].map((k) => `<i class="${k <= lv ? 'on' : ''}"></i>`).join('')}</u>`;
    return e;
  }
  function menu() {
    mode = 'menu';
    const L = LEVELS[level], Q = SUITS[L.suit], lv = save.cards[level], n = Object.values(save.cards).filter(Boolean).length;
    show({
      title: `Baralho ${n}/12`, levels: true, main: `Jogar ${RANKS[L.rank]} de ${Q.name}`, onMain: () => start(level),
      text: (lv ? `${L.name}, nível ${lv}. ${Q.power}: ${Q.about}.` : 'Acerte os pinos dourados, abra o cofre e capture o bicho.') + (Q.table ? `\n${Q.table}` : ''),
      equip: lv && save.eq !== level ? () => { save.eq = level; persist(); MagicAudio.upgrade(); menu(); } : null
    });
  }
  function pause() {
    if (mode !== 'play') return;
    mode = 'pause'; aim = null; flips.forEach((_, i) => press(i, false));
    show({ title: 'Pausado', text: S.pet ? 'Capture o bicho!' : `Falta abrir ${missing()}.`, main: 'Continuar', onMain: () => { mode = 'play'; $('modal').hidden = true; } });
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
    put('score', fmt(S.score)); put('mult', S.turboT > 0 ? 'TURBO' : `x${S.mult}`);
    const acts = `${S.act}/${S.L.gold.length}`;
    if (last.acts !== acts) { last.acts = acts; $('acts').innerHTML = S.L.gold.map((_, i) => `<i class="${i < S.act ? 'done' : ''}"></i>`).join(''); }
    put('left', S.pet ? `${Math.max(0, S.pet.hp)}` : S.left);
    $('fill').style.transform = `scaleX(${S.pet ? Math.max(0, S.pet.left / TUNE.capture) : 1 - S.left / S.total})`;
    if (last.balls !== S.ballsLeft) {
      last.balls = S.ballsLeft;
      $('balls').innerHTML = Array.from({ length: TUNE.balls - 1 }, (_, i) => `<i class="${i < S.ballsLeft ? '' : 'off'}"></i>`).join('');
    }
    for (const i of [0, 1]) $(`pip${i}`).firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, S.energy - i))})`;
  }

  // ---------- Controles ----------
  function press(i, on) {
    if (on && mode !== 'play') return;
    if (on && S.tapT > 0) { tap(); return; }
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
  addEventListener('keydown', (e) => { if (e.key in KEYS && !e.repeat) press(KEYS[e.key], true); if (e.key === 'Escape') pause(); });
  addEventListener('keyup', (e) => { if (e.key in KEYS) press(KEYS[e.key], false); });

  // A mesa é só do dash (arrastar); os flippers ficam só nos botões.
  const cv = $('cv'), ctx = cv.getContext('2d');
  let drag = null;
  $('stage').addEventListener('pointerdown', (e) => {
    if (mode !== 'play') return;
    if (S.tapT > 0) { tap(); return; }
    if (drag) return;
    $('stage').setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  $('stage').addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || mode !== 'play' || S.tapT > 0) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, d = Math.hypot(dx, dy);
    if (d > 14 && !aim) {
      if (S.energy >= 1 && S.balls.length) aim = { active: true };
      else if (!drag.warned) { drag.warned = true; pop('dash'); }
    }
    if (aim && d > 4) { aim.dx = dx / d; aim.dy = dy / d; }
  });
  const release = (e, fire) => {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null;
    if (aim) { if (fire) dash(aim.dx, aim.dy); aim = null; }
  };
  $('stage').addEventListener('pointerup', (e) => release(e, true));
  $('stage').addEventListener('pointercancel', (e) => release(e, false));
  // A bola mais baixa é a que precisa de ajuda.
  const dashBall = () => S.balls.reduce((a, b) => (!a || b.y > a.y ? b : a), null);
  // Mira assistida: o dash trava no alvo mais próximo da direção do dedo e compensa a queda.
  function target(b, dx, dy) {
    const list = S.pet ? [S.pet] : S.open ? [VAULT] : S.gems.filter((g) => g.gold && !g.dead);
    let best = null, score = 0.34;
    for (const q of list) {
      const a = Math.abs(Math.atan2(dx * (q.y - b.y) - dy * (q.x - b.x), dx * (q.x - b.x) + dy * (q.y - b.y)));
      if (a < score) { score = a; best = q; }
    }
    return best;
  }
  function dash(dx, dy) {
    const b = dashBall(); if (!b || S.energy < 1 || mode !== 'play' || S.tapT > 0 || dx == null) return;
    const q = target(b, dx, dy);
    if (q) {
      const t = Math.hypot(q.x - b.x, q.y - b.y) / 840, ex = q.x - b.x, ey = q.y - b.y - 0.5 * TUNE.gravity * t * t, d = Math.hypot(ex, ey) || 1;
      dx = ex / d; dy = ey / d;
    }
    S.energy -= 1; b.vx = dx * 840; b.vy = dy * 840; b.pierce = 0.6; burst(b.x, b.y, '#20e0ff', 14); MagicAudio.burst();
  }

  // ---------- Efeitos ----------
  function burst(x, y, color, n) {
    for (let i = 0; i < n && parts.length < 420; i++) {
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
    for (const q of rings) q.t += dt * 2; rings = rings.filter((q) => q.t < 1);
    for (const q of bolts) q.t += dt * 3.5; bolts = bolts.filter((q) => q.t < 1);
    for (const w of words) w.t += dt; words = words.filter((w) => w.t < 0.9);
    for (const m of BUMPERS) m.hit = Math.max(0, m.hit - dt * 5);
    for (const g of S.gems) g.pop = Math.max(0, g.pop - dt * 5);
  }

  // ---------- Desenho ----------
  const SKIES = SUITS.flatMap((q) => q.sky);
  let scale = 1, bg = null, pegSpr = {}, coinSpr = null;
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
    const peg = (rim, base, hi, mark) => sprite(32, (g) => { disc(g, 0, 2, 11, 'rgba(38,4,66,.45)'); disc(g, 0, 0, 11, rim); disc(g, 0, 0, 8.5, base); disc(g, -2.5, -3, 3, hi); if (mark) mark(g); });
    pegSpr = {
      peg: peg('#fff', '#12bfe6', '#d4f8ff'), stone: peg('#d9cfe6', '#77688c', '#a99bbd'), gold: peg('#fff', '#ffb800', '#fff6c9'),
      bomb: peg('#fff', '#260442', '#fff', (g) => disc(g, 4, -5, 3, '#ff9f1a')),
      power: peg('#ffe27a', '#12a150', '#12a150', (g) => poly(g, Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10 - Math.PI / 2, q = i % 2 ? 3 : 7; return [Math.cos(a) * q, Math.sin(a) * q]; }), '#fff'))
    };
    coinSpr = sprite(24, (g) => { disc(g, 0, 0, 10, '#b85c00'); disc(g, 0, -1, 9, '#ffb800'); disc(g, 0, -1, 6.5, '#ffe27a'); g.fillStyle = '#d98200'; g.fillRect(-1.5, -5, 3, 8); });
    bg = SKIES.map(backdrop);
  }
  function backdrop(sky) {
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
    const g = c.getContext('2d'); g.scale(scale, scale);
    g.beginPath(); g.roundRect(0, 0, W, H, 26); g.clip();
    const gr = g.createRadialGradient(VAULT.x, VAULT.y, 20, VAULT.x, VAULT.y, 470);
    sky.forEach((k, i) => gr.addColorStop([0, 0.45, 1][i], k));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.09;
    for (let i = 0; i < 20; i += 2) { g.beginPath(); g.moveTo(VAULT.x, VAULT.y); g.arc(VAULT.x, VAULT.y, 700, i * TAU / 20, (i + 1) * TAU / 20); g.fillStyle = '#fff'; g.fill(); }
    g.globalAlpha = 1;
    poly(g, [[0, 482], [10, 490], [118, 570], [118, H], [0, H]], '#3a0a5e'); poly(g, [[W, 482], [390, 490], [282, 570], [282, H], [W, H]], '#3a0a5e');
    g.lineCap = 'round'; g.lineWidth = 8; g.strokeStyle = '#ffb800';
    for (const [a, b, c, d] of WALLS.slice(-2)) { g.beginPath(); g.moveTo(a, b + 5); g.lineTo(c, d + 5); g.stroke(); }
    poly(g, [[0, 0], [80, 0], [80, 10], [30, 38], [10, 80], [0, 80]], '#3a0a5e'); poly(g, [[W, 0], [320, 0], [320, 10], [370, 38], [390, 80], [W, 80]], '#3a0a5e');
    g.lineWidth = 10; g.strokeStyle = '#3a0a5e'; g.beginPath(); g.roundRect(5, 5, W - 10, H - 10, 22); g.stroke();
    return c;
  }
  const BULBS = [];
  for (let x = 30; x <= 370; x += 34) BULBS.push([x, 5]);
  for (let y = 38; y <= 480; y += 34) BULBS.push([395, y]);
  for (let y = 480; y >= 38; y -= 34) BULBS.unshift([5, y]);

  function spr(s, x, y, size, k = 1) { ctx.drawImage(s, x - size * k / 2, y - size * k / 2, size * k, size * k); }
  function draw() {
    if (!bg) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); const sky = bg[S ? S.L.suit * 2 + (S.act % 2) : LEVELS[level].suit * 2];
    const z = S && focus ? zoom : 1, fx = focus ? focus.x : 200, fy = focus ? focus.y : 320;
    ctx.setTransform(z, 0, 0, z, fx * scale * (1 - z), fy * scale * (1 - z)); ctx.drawImage(sky, 0, 0);
    ctx.setTransform(scale * z, 0, 0, scale * z, fx * scale * (1 - z) + (Math.random() - 0.5) * shake * scale, fy * scale * (1 - z) + (Math.random() - 0.5) * shake * scale);
    const open = S && S.open;
    const hot = open || (S && (S.turboT > 0 || S.tapT > 0 || S.pet));
    const tick = Math.floor(clock * (REDUCED ? 1 : hot ? 9 : 3));
    BULBS.forEach(([x, y], i) => disc(ctx, x, y, 3.4, (i + tick) % 3 ? '#a35c00' : '#ffe27a'));
    if (!S) { drawVault(0, false); return; }

    for (const c of S.coinsOn) if (!c.dead) spr(coinSpr, c.x, c.y, 24);
    for (const m of BUMPERS) {
      const r = m.r + m.hit * 4;
      disc(ctx, m.x, m.y + 4, r, '#5a129a'); disc(ctx, m.x, m.y, r, '#fff'); disc(ctx, m.x, m.y, r - 4, m.hit > 0.2 ? '#ffe27a' : '#ff8a00');
      disc(ctx, m.x, m.y, r - 11, '#fff');
    }
    if (S.L.suit === 3) for (const x of [12, W - 12]) for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = ['#fff', '#c49bff', '#ff9be8'][i]; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, 355, 5 + i * 4 + Math.sin(clock * 5 + i), 34 - i * 4, 0, 0, TAU); ctx.stroke();
    }
    drawVault(S.pet ? 0 : 1 - S.left / S.total, open);
    const beat = Math.sin(clock * 6);
    for (const g of S.gems) if (!g.dead) {
      if (g.gold) { ctx.globalAlpha = 0.35 + beat * 0.15; disc(ctx, g.x, g.y, 16 + beat * 1.5 + (S.left === 1 ? 6 : 0), '#ffe27a'); ctx.globalAlpha = 1; }
      spr(pegSpr[g.kind || (g.gold ? 'gold' : g.hp > 1 ? 'stone' : 'peg')], g.x, g.y, 32, (g.gold || g.kind ? 1.08 : 0.9) + g.pop * 0.35 + (g.fuse ? 0.3 : 0));
    }
    if (S.pet) drawPet(S.pet);
    ctx.strokeStyle = '#fff';
    for (const q of rings) { ctx.globalAlpha = 1 - q.t; ctx.lineWidth = 10 * (1 - q.t) + 1; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 - (1 - q.t) ** 2), 0, TAU); ctx.stroke(); }
    for (const q of bolts) {
      if (q.t < 0) continue;
      ctx.globalAlpha = 1 - q.t; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(q.x, q.y);
      ctx.lineTo((q.x + q.x2) / 2 + 9, (q.y + q.y2) / 2 - 9); ctx.lineTo((q.x + q.x2) / 2 - 7, (q.y + q.y2) / 2 + 7); ctx.lineTo(q.x2, q.y2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (S.saveT > 0) { ctx.globalAlpha = S.saveT < 3 && tick % 2 ? 0.35 : 1; ctx.fillStyle = '#20e0ff'; ctx.beginPath(); ctx.roundRect(150, 622, 100, 7, 4); ctx.fill(); ctx.globalAlpha = 1; }

    ctx.lineCap = 'round';
    for (const f of flips) {
      const [tx, ty] = tip(f);
      for (const [w, c] of [[FR * 2 + 4, '#3a0a5e'], [FR * 2, '#fff'], [6, '#ff3d7f']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(tx, ty); ctx.stroke(); }
    }
    const turbo = S.turboT > 0;
    for (const b of S.balls) {
      if (b === S.held) continue;
      const R = size(b);
      b.trail.forEach(([x, y], i) => { ctx.globalAlpha = i / (turbo ? 14 : 26); disc(ctx, x, y, R * i / (turbo ? 8 : 12), turbo ? GEM_COLORS[(i + tick) % 4][0] : '#fff'); }); ctx.globalAlpha = 1;
      disc(ctx, b.x, b.y, R + 1.5, '#3a0a5e'); disc(ctx, b.x, b.y, R, turbo ? '#ffd23f' : '#e8f0ff'); disc(ctx, b.x + 1.5, b.y + 2, R - 3, turbo ? '#ff9f1a' : '#aebcd8'); disc(ctx, b.x - 3, b.y - 3, 3, '#fff');
    }
    if (aim && aim.dx != null) {
      const b = dashBall();
      if (b) {
        const q = target(b, aim.dx, aim.dy), d = q ? Math.hypot(q.x - b.x, q.y - b.y) : 153, ax = q ? (q.x - b.x) / d : aim.dx, ay = q ? (q.y - b.y) / d : aim.dy;
        for (let i = 17; i < d - 14; i += 17) disc(ctx, b.x + ax * i, b.y + ay * i, 4.5, '#fff');
        if (q) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(q.x, q.y, (q.r || 10) + 9 + Math.sin(clock * 12) * 2, 0, TAU); ctx.stroke(); }
      }
    }
    for (const p of parts) {
      if (p.coin) spr(coinSpr, p.x, p.y, 24, p.r / 9);
      else { ctx.globalAlpha = 1 - p.t / p.life; disc(ctx, p.x, p.y, p.r, p.color); ctx.globalAlpha = 1; }
    }
    for (const f of flying) { const e = f.t * f.t; spr(pegSpr.gold, f.x + (VAULT.x - f.x) * e, f.y + (VAULT.y - f.y) * e, 32, 1.2 - e * 0.6); }
    ctx.textAlign = 'center'; ctx.font = '700 17px Fredoka, sans-serif'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    for (const f of floats) { ctx.globalAlpha = 1 - f.t / 0.8; ctx.strokeStyle = '#3a0a5e'; ctx.fillStyle = '#fff'; ctx.strokeText(f.s, f.x, f.y - f.t * 40); ctx.fillText(f.s, f.x, f.y - f.t * 40); ctx.globalAlpha = 1; }
    if (S.tapT > 0) {
      ctx.fillStyle = 'rgba(38,4,66,.55)'; ctx.fillRect(-20, -20, W + 40, H + 40);
      drawVault(0, true);
      for (const p of parts) if (p.coin) spr(coinSpr, p.x, p.y, 24, p.r / 9);
      ctx.lineWidth = 9; ctx.strokeStyle = '#3a0a5e'; ctx.fillStyle = '#fff';
      const k = 1 + (REDUCED ? 0 : Math.sin(clock * 22) * 0.05);
      ctx.save(); ctx.translate(200, 420); ctx.scale(k, k); ctx.font = '700 44px Fredoka, sans-serif'; ctx.strokeText('TOQUE RÁPIDO!', 0, 0); ctx.fillText('TOQUE RÁPIDO!', 0, 0); ctx.restore();
      ctx.fillStyle = '#3a0a5e'; ctx.beginPath(); ctx.roundRect(60, 446, 280, 30, 15); ctx.fill();
      ctx.fillStyle = '#ffb800'; ctx.beginPath(); ctx.roundRect(65, 451, Math.max(20, 270 * S.taps / TUNE.tapMax), 20, 10); ctx.fill();
    }
    drawWords();
  }
  function drawWords() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const w of words) {
      const k = REDUCED ? 1 : w.t < 0.1 ? 0.4 + w.t * 9 : 1.3 - Math.min(0.3, (w.t - 0.1) * 3);
      ctx.save(); ctx.globalAlpha = Math.min(1, (0.9 - w.t) * 4); ctx.translate(w.x, w.y - w.t * 14); ctx.rotate(w.rot * 0.6); ctx.scale(k, k);
      ctx.font = `700 ${w.size}px Fredoka, sans-serif`; const fit = Math.min(1, 330 / ctx.measureText(w.txt).width); ctx.scale(fit, fit); ctx.lineWidth = w.size * 0.24; ctx.strokeStyle = '#3a0a5e'; ctx.fillStyle = w.color;
      ctx.strokeText(w.txt, 0, 0); ctx.fillText(w.txt, 0, 0); ctx.restore();
    }
  }
  // O bicho aparece como carta viva; os pontos embaixo são os acertos que faltam.
  function drawPet(q) {
    const k = (1 + q.hit * 0.3) * (S.caught ? 1.7 : 1) * Math.min(1, 0.3 + q.t * 2);
    ctx.save(); ctx.translate(q.x, q.y); ctx.scale(k, k); ctx.rotate(Math.sin(clock * 5) * 0.08);
    disc(ctx, 0, 0, 36 + Math.sin(clock * 9) * 2, 'rgba(255,226,122,.5)');
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-23, -30, 46, 60, 8); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = SUITS[S.L.suit].color; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.font = '32px sans-serif'; ctx.fillText(S.L.face, 0, 3);
    ctx.fillStyle = SUITS[S.L.suit].color; ctx.font = '700 12px Fredoka, sans-serif'; ctx.fillText(RANKS[S.L.rank], -15, -21);
    ctx.textBaseline = 'alphabetic'; ctx.restore();
    if (!S.endT) for (let i = 0; i < q.hp; i++) disc(ctx, q.x + (i - (q.hp - 1) / 2) * 13, q.y + 44, 5, '#ffe27a');
  }
  function drawVault(charge, open) {
    const { x, y } = VAULT, r = VAULT.r + (S && S.tapT > 0 ? S.taps * 2.6 + 8 : 0);
    if (open) for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + clock * 0.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r + 20 + Math.sin(clock * 8) * 4, a, a + 0.26); ctx.fillStyle = '#ffe27a'; ctx.fill();
    }
    disc(ctx, x, y, r + 1, '#3a0a5e');
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - 7, 0, TAU); ctx.clip();
    if (img.complete && img.naturalWidth) ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
    if (!open) { ctx.fillStyle = 'rgba(58,10,94,.45)'; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    ctx.restore();
    ctx.lineCap = 'butt'; ctx.lineWidth = 7; ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, r - 4, -Math.PI / 2, -Math.PI / 2 + TAU * (open ? S.tapT > 0 ? S.tapT / TUNE.tapTime : 1 : charge)); ctx.stroke();
  }

  // ---------- Loop ----------
  let prev = 0;
  function loop(t) { const dt = Math.min(0.034, (t - prev) / 1000 || 0); prev = t; step(dt); draw(); requestAnimationFrame(loop); }
  new ResizeObserver(resize).observe($('stage'));
  resize(); menu();
  const test = new URLSearchParams(location.search).has('teste');
  if (test) window.__pj = { save, finish, target, dashBall, menu, tap, start, step, press, dash, draw, flips, get S() { return S; }, get mode() { return mode; } };
  if (!test) requestAnimationFrame(loop);
})();
