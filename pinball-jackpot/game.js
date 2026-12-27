// Pinball Jackpot: núcleo comum (pinball, cofre, fases, telas). As mesas ficam em modes.js e as ações do dedo em actions.js.
(() => {
  const $ = (id) => document.getElementById(id);
  const W = 400, H = 640, R = 9, TAU = Math.PI * 2;
  const VAULT = { x: 200, y: 238, r: 36 };
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SAVE = 'pinball_jackpot_v6';

  // ---------- Ajustes de duração e dificuldade ----------
  const TUNE = {
    balls: 4,          // bolas por fase
    ballSave: 10,      // segundos em que a bola perdida volta de graça
    rounds: [1, 2, 2, 2, 2, 3],   // cofres em cada fase do estágio
    chips: 2.7,        // segundos entre fichas no Contra-ataque
    bossChips: 6,      // idem na fase do chefe, por cima da ação do estágio
    rage: 50,          // após este tempo na rodada a carga vale em dobro
    tapTime: 2.8,      // duração do toque rápido no jackpot
    tapMax: 16,        // toques para o jackpot máximo
    turbo: 5,
    hold: 1.25,        // pausa após o jackpot: os efeitos somem antes de a bola voltar
    aimMax: 3.5,       // tempo real para mirar o Golpe
    comet: 1.05,       // duração do Golpe
    gravity: 600
  };

  const { THEMES, LIST, RARITY } = Cards;
  const WORDS = ['Boa!', 'Ótimo!', 'Demais!', 'Incrível!', 'Fantástico!', 'Espetacular!', 'Surreal!', 'LENDÁRIO!'];
  const GEM_COLORS = [['#12bfe6', '#a8f3ff', '#0780b8'], ['#ffb800', '#fff0a8', '#c25e00'], ['#2ed573', '#c4ffd9', '#0c8f43'], ['#ff3d7f', '#ffc0d6', '#b50e4e']];

  const COINS = [
    ...Array.from({ length: 7 }, (_, i) => [104 + i * 32, 508 - Math.sin(i / 6 * Math.PI) * 24]),
    [60, 66], [100, 46], [150, 38], [250, 38], [300, 46], [340, 66]
  ];
  const BUMPERS = [[112, 122], [288, 122], [200, 92]].map(([x, y]) => ({ x, y, r: 22, hit: 0 }));
  const WALLS = [
    [10, 80, 10, 490], [390, 80, 390, 490], [80, 10, 320, 10],
    [10, 80, 30, 38], [30, 38, 80, 10], [390, 80, 370, 38], [370, 38, 320, 10],
    [10, 490, 118, 570], [390, 490, 282, 570]
  ];

  // ---------- Dados salvos ----------
  // own[i]: cópias da carta; done[estágio]: fases vencidas; miss[carta]: fugas seguidas; runs e votes: dados do teste por combinação.
  let save = { stage: 0, phase: 0, done: {}, all: false, own: {}, miss: {}, eq: null, lab: ['a', 'golpe'], runs: [], votes: {} };
  try {
    const old = JSON.parse(localStorage.getItem('pinball_jackpot_v5') || '{}');   // as cartas da versão anterior continuam
    save = { ...save, own: old.own || {}, eq: old.eq ?? null, ...JSON.parse(localStorage.getItem(SAVE) || '{}') };
  } catch (_) {}
  const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (_) {} };

  // ---------- Estado ----------
  const flips = [
    { x: 118, y: 572, dir: 1, a: 0.46, on: false, w: 0 },
    { x: 282, y: 572, dir: -1, a: 0.46, on: false, w: 0 }
  ];
  const FL = 64, FR = 8, REST = 0.46, UP = -0.5;
  let S = null, M = null, mode = 'menu';
  let parts = [], floats = [], flying = [], rings = [], bolts = [], words = [], zoom = 1, focus = null, shake = 0, clock = 0, aim = null;

  // Pares [mesa, ação] de cada rodada da fase.
  const plan = (st, ph) => (STAGES[st].mix ? STAGES[st].mix[ph] : Array(TUNE.rounds[ph]).fill([STAGES[st].table, STAGES[st].act]));
  function start(lab = false) {
    const st = save.stage, ph = lab ? 3 : save.phase, list = lab ? [save.lab, save.lab] : plan(st, ph);
    S = {
      lab, stage: st, theme: st, phase: ph, f: lab ? 4 : STAGES[st].mix ? Math.min(5, ph + 2) : ph, boss: !lab && ph === 5, plan: list, rounds: list.length, key: [...new Set(list.map((q) => q.join('+')))].join(' '), prize: st * 6 + (lab ? Math.floor(Math.random() * 6) : ph), act: 0, score: 0, combo: 0, comboT: 0, mult: 1,
      ballsLeft: TUNE.balls - 1, balls: [], launchT: 0.7, saveT: 0, time: 0, roundT: 0, energy: 2,
      fill: 0, need: 1, open: false, slow: 0, hold: 0, ease: 0, mark: 0, rage: false, ready: '', readyT: 0, intro: null, chips: [], chipT: 3, parry: 0, tapT: 0, taps: 0, turboT: 0, freeze: 0, endT: 0, won: false,
      pet: null, caught: false, mega: 0, coinsOn: COINS.map(([x, y]) => ({ x, y, dead: 0 }))
    };
    parts = []; floats = []; flying = []; rings = []; bolts = []; words = []; aim = null; drag = null; zoom = 1; focus = null; ACTS.reset();
    round();
    flips.forEach((f) => { f.on = false; f.a = REST; });
    mode = 'play';
    $('modal').hidden = true;
    banner(lab ? 'Laboratório' : S.boss ? 'Chefe: a Casa!' : `${THEMES[st].name} ${ph + 1}`);
    hud();
  }
  function round() {
    const [m, a] = S.plan[S.act], was = S.action, wasM = M;
    M = S.M = MODES[m]; S.action = ACTS.list[a]; ACTS.reset(); S.chips = []; S.chipT = 3; S.parry = 0;
    if (!S.act || was !== S.action || wasM !== M) S.intro = { title: `${M.name} + ${S.action.name}`, how: S.action.how, news: S.act || S.lab ? '' : newsOf(S.stage, S.phase) };
    S.fill = 0; S.need = M.need(S.phase, S.act); S.open = false; S.roundT = 0; M.init(S);
    if (a === 'rebate') S.energy = 0;
    if (!window.__noHud) $('act').textContent = S.action.label;
  }
  function newsOf(st, ph) {
    if (ph === 5) return 'O chefe: a Casa também joga fichas. Toque nelas para rebater.';
    if (STAGES[st].mix) return ph ? 'Outra combinação de mesa e ação a cada cofre.' : 'As mesas voltam com as ações trocadas.';
    const n = MODES[STAGES[st].table].news[ph]; return n ? `Novo: ${n}.` : MODES[STAGES[st].table].hint;
  }
  const actions = () => S.boss || S.action.id === 'rebate';   // há fichas em jogo
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // A proteção vale uma vez por bola: a relançada de graça não ganha outra.
  // A bola sempre espera um toque para voltar: no lançamento, na perda e depois do jackpot.
  function wait(kind) { S.ready = kind; S.readyT = 0; aim = null; drag = null; ACTS.reset(); showReady(); }
  function releaseBall() {
    if (!S.ready || S.readyT < (S.ready === 'vault' ? 0.35 : 0.12)) return;
    const k = S.ready; S.ready = ''; S.intro = null; showReady();
    if (k === 'vault') giveBack(); else launch();
  }
  function launch() {
    S.balls.push({ x: 378, y: 420, vx: -20 - Math.random() * 40, vy: -860, trail: [], still: 0, ghost: 0.75 });
    S.mark = 0.8;
    S.saveT = S.saved ? 0 : TUNE.ballSave; S.saved = false;
    MagicAudio.place();
  }

  // ---------- Pontuação ----------
  let lastSound = 0;
  function sound(n) { const t = performance.now(); if (t - lastSound < 38) return; lastSound = t; MagicAudio.pegHit(Math.max(0, Math.min(9, Math.floor(n)))); }
  function hit(points, x, y, quiet) {
    S.combo++; S.comboT = 2.2;
    const m = Math.min(5, 1 + Math.floor(S.combo / 8));
    if (m > S.mult) banner(`Combo x${m}`);
    S.mult = m; S.score += points * m;
    if (S.action.id !== 'rebate') S.energy = Math.min(2, S.energy + (quiet ? 0.01 : 0.06));
    if (points >= 40 && !quiet && floats.length < 14) floats.push({ x, y, t: 0, s: `+${points * m}` });
    sound(S.combo % 10);
  }
  const quake = (n) => { if (!REDUCED) shake = Math.max(shake, n); };
  // Carrega o cofre.
  function gain(n, x, y, quiet) {
    if (S.open || S.pet || S.endT || S.tapT > 0) return;
    if (!quiet) { pop('goal'); for (let i = 0; i < Math.min(4, n) && flying.length < 24; i++) flying.push({ x: x + i * 6, y: y - i * 6, t: -i * 0.12 }); }
    S.fill = Math.min(1, S.fill + n * (S.rage ? 2 : 1) / S.need);
    if (S.fill < 1) return;
    S.open = true; S.freeze = 0.12; S.slow = 0.5; focus = { x: VAULT.x, y: VAULT.y }; quake(12); coinsOut(16, 260);
    S.chips = []; banner('Cofre aberto!'); MagicAudio.seal(5); M.clear(S);
  }
  // Força da carta em uso: raridade + nível.
  const level = (i) => Cards.levelOf(save.own[i] || 0);
  const strength = (i) => (i == null ? 1 : LIST[i].rarity + level(i));
  function usePower(x, y) {
    const i = save.eq, n = strength(i), t = i == null ? 1 : LIST[i].theme;
    word(`${THEMES[t].power}!`, 200, 400, 38); quake(8); MagicAudio.upgrade(); rings.push({ x, y, t: 0, r: 60 });
    if (t === 0) { S.energy = Math.min(2, S.energy + 1 + n * 0.2); pop('dash'); gain(S.need * 0.05, x, y); }
    if (t === 1) { rings.push({ x, y, t: 0, r: 100 + n * 14 }); M.blast(S, x, y, 95 + n * 14); }
    if (t === 2) fire(3 + n * 0.8);
    if (t === 3) zap(1 + Math.ceil(n / 2), x, y);
    if (t === 4) { coinsOut(40, 330); gain(S.need * (0.08 + n * 0.025), x, y); }
  }
  const fire = (t) => { S.turboT = Math.max(S.turboT, t); S.saveT = Math.max(S.saveT, t); S.saved = false; };
  function zap(n, x, y) {
    shuffle(targets().slice()).slice(0, n).forEach((q, i) => { bolts.push({ x, y, x2: q.x, y2: q.y, t: -i * 0.25 }); M.strike(S, q); });
    MagicAudio.burst();
  }
  function word(txt, x, y, size, color = '#fff') { words = words.filter((w) => Math.abs(w.y - y) > 60); words.push({ txt, x, y, size, color, t: 0, rot: (Math.random() - 0.5) * 0.24 }); if (words.length > 4) words.shift(); }

  // Bola entrou no cofre: o jogador toca rápido para aumentar o prêmio.
  function enterVault(b) {
    S.slow = 0; zoom = 1; S.open = false; S.tapT = TUNE.tapTime; S.taps = 0; S.held = b; aim = null;
    b.x = VAULT.x; b.y = VAULT.y; b.vx = b.vy = b.comet = 0; b.trail = []; ACTS.reset();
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
      parts.push({ x: VAULT.x, y: VAULT.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, t: 0, life: 0.55 + Math.random() * 0.55, coin: true, r: 6 + Math.random() * 6 });
    }
  }
  function jackpot() {
    const b = S.held, max = S.taps >= TUNE.tapMax, final = S.act === S.rounds - 1;
    S.tapT = 0; S.hold = TUNE.hold; S.final = final;
    S.score += (2000 + 500 * S.taps) * (S.act + 1); S.freeze = 0.25;
    banner(max ? 'MEGA JACKPOT!' : 'JACKPOT!'); MagicAudio.jackpot(); quake(14); pop('acts');
    coinsOut(max ? 130 : 60, 380); rings.push({ x: VAULT.x, y: VAULT.y, t: 0, r: 330 });
    S.act++; S.saved = false; S.energy = S.action.id === 'rebate' ? 0 : 2; S.mega += max ? 1 : 0; S.balls = [b]; b.x = VAULT.x; b.y = VAULT.y; b.vx = b.vy = 0;
    if (final) S.won = true; else round();
  }
  // Os efeitos já sumiram: o cofre devolve a bola devagar, com destaque, para ninguém perdê-la de vista.
  function giveBack() {
    const b = S.held; S.held = null; S.hold = 0; parts = parts.filter((p) => !p.coin);
    b.y = VAULT.y - VAULT.r - R - 2; b.vx = (Math.random() < 0.5 ? -1 : 1) * 130; b.vy = -330; b.trail = []; b.ghost = 0.5;
    S.ease = 1.3; S.mark = 2; rings.push({ x: b.x, y: b.y, t: 0, r: 70 }); MagicAudio.place();
    if (!S.final) { S.turboT = TUNE.turbo; S.saveT = Math.max(S.saveT, 9); S.saved = false; return; }
    const id = S.prize, k = LIST[id];
    loadPet(id);
    S.pet = { x: VAULT.x, y: VAULT.y, w: 74, h: 104, r: 44, t: 0, left: M.time, miss: S.lab ? 0 : Math.min(3, save.miss[id] || 0), hit: 0, spin: 0, cd: 0, hide: false };
    M.capture(S, S.pet); S.chips = [];
    banner('Ganhe a carta!'); word(k.rarity ? `Carta ${RARITY[k.rarity].name.toLowerCase()}!` : 'Carta comum!', 200, 470, 34, ['#fff', '#a8f3ff', '#dfe8ff', '#ffd23f'][k.rarity]);
  }
  // Avanço na captura (cadeado, empurrão, pedaço).
  function petHit(txt) {
    const q = S.pet; if (S.endT) return;
    q.hit = 1; q.spin = 1; S.freeze = 0.06; quake(7); burst(q.x, q.y, '#ffd23f', 12); hit(400, q.x, q.y - 40); MagicAudio.burst(); if (txt) word(txt, 200, 470, 32);
  }
  function caught() {
    if (S.endT || S.caught) return;
    S.caught = true; S.endT = 2.2; words = []; S.chips = []; ACTS.reset(); aim = null; banner('Carta conquistada!'); MagicAudio.jackpot(); quake(14); coinsOut(50, 340);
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
  const size = (b) => (b.comet > 0 ? 12 : R);
  const targets = () => (S.open ? [VAULT] : M.targets(S));
  // Colisão com retângulo de centro (x, y).
  function rect(b, q, rest, kick) {
    const px = Math.max(q.x - q.w / 2, Math.min(q.x + q.w / 2, b.x)), py = Math.max(q.y - q.h / 2, Math.min(q.y + q.h / 2, b.y));
    if (px === b.x && py === b.y) { const top = b.y < q.y; b.y = q.y + (top ? -1 : 1) * (q.h / 2 + size(b) + 1); bounce(b, 0, top ? -1 : 1, rest, kick); return true; }
    return circle(b, { x: px, y: py, r: 0 }, rest, kick);
  }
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
      if (b === S.held || b.rail) continue;
      const comet = b.comet > 0;
      if (comet) { b.comet -= dt; if (b.comet <= 0) cometEnd(b); } else b.vy += TUNE.gravity * dt;
      const sp = Math.hypot(b.vx, b.vy);
      b.railCd = Math.max(0, (b.railCd || 0) - dt); b.ghost = Math.max(0, (b.ghost || 0) - dt);
      const R = size(b);
      const cap = comet ? 1150 : 920;
      if (sp > cap || (comet && sp > 1)) { b.vx *= cap / sp; b.vy *= cap / sp; }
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
      for (const m of BUMPERS) if (circle(b, m, 0.6, 430)) { m.hit = 1; hit(25, m.x, m.y - 26); }
      const strong = comet || S.turboT > 0;
      if (!S.open && !S.endT && !b.ghost) M.ball(S, b, strong);
      if (b.rail) continue;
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
    const g = (aim ? 0.04 : S.slow > 0 ? 0.3 : S.ease > 0 ? 1 - S.ease * 0.45 : 1) * dt;

    if (S.tapT > 0) { S.tapT -= dt; if (S.tapT <= 0) jackpot(); hud(); return; }
    if (S.hold > 0) { S.hold -= dt; if (M.idle) M.step(S, dt); if (S.hold <= 0) { parts = parts.filter((p) => !p.coin); if (S.final) S.intro = { title: 'Ganhe a carta!', how: M.goal }; wait('vault'); } hud(); return; }
    if (S.ready) { S.readyT += dt; if (M.idle && !S.pet) M.step(S, dt); hud(); return; }
    if (aim) { aim.t += dt; if (aim.t > TUNE.aimMax) { dash(aim.dx, aim.dy); aim = null; } }
    S.mark = Math.max(0, S.mark - dt); S.ease = Math.max(0, S.ease - dt);
    S.slow = Math.max(0, S.slow - dt); zoom += ((S.slow > 0 && !REDUCED ? 1.3 : 1) - zoom) * Math.min(1, dt * 9);
    if (!S.open && !S.pet && S.balls.length) { S.roundT += g; const rage = S.roundT > TUNE.rage; if (rage && !S.rage) banner('Carga em dobro!'); S.rage = rage; }
    M.step(S, g);
    if (S.action.step && !S.endT) S.action.step(g);
    if (actions() && !S.endT) ACTS.chips.step(g, S.action.id === 'rebate' ? TUNE.chips : TUNE.bossChips);
    if (S.pet) {
      const q = S.pet;
      q.cd = Math.max(0, q.cd - g); q.hit = Math.max(0, q.hit - dt * 4); q.spin = Math.max(0, q.spin - dt * 1.8); S.saveT = 1; S.saved = false;
      if (!S.endT) {
        q.t += g; q.left -= g;
        if (q.left <= 0) { q.hide = false; S.chips = []; ACTS.reset(); S.endT = 1.4; banner('A carta escapou!'); MagicAudio.hurt(); }
      } else { const k = Math.min(1, dt * 5), up = S.caught ? 290 : -120; q.x += (200 - q.x) * k; q.y += (up - q.y) * k; }
    }
    S.turboT = Math.max(0, S.turboT - g);
    if (S.launchT > 0) { S.launchT -= dt; if (S.launchT <= 0) wait('launch'); }
    S.saveT = Math.max(0, S.saveT - g);
    if (S.comboT > 0) { S.comboT -= g; if (S.comboT <= 0) { S.combo = 0; S.mult = 1; } }
    for (const c of S.coinsOn) c.dead = Math.max(0, c.dead - g);

    const n = Math.max(1, Math.ceil(g * 300));
    for (let i = 0; i < n && !(S.tapT > 0); i++) sub(g / n);

    for (const b of S.balls) {
      b.trail.push([b.x, b.y]); if (b.trail.length > (b.comet > 0 ? 18 : 12)) b.trail.shift();
      b.still = Math.hypot(b.vx, b.vy) < 22 && !flips.some((f) => f.on) && !b.rail ? b.still + g : 0;
      if (b.still > 1.2) { b.vy = -380; b.vx = (Math.random() - 0.5) * 260; b.still = 0; }
    }
    S.balls = S.balls.filter((b) => b.y < H + 30);
    if (!S.balls.length && S.launchT <= 0 && !S.ready && !S.endT) lostBall();
    hud();
  }
  function lostBall() {
    aim = null; ACTS.reset();
    if (S.saveT > 0) { S.saved = !S.pet; S.saveT = 0; S.launchT = 0.5; banner('Bola salva!'); return; }
    if (S.ballsLeft > 0) { S.ballsLeft--; S.launchT = 0.9; S.combo = 0; S.mult = 1; MagicAudio.hurt(); return; }
    S.endT = 0.8; MagicAudio.gameover();
  }

  function finish() {
    mode = 'end';
    save.runs.push({ k: S.key, e: S.lab ? 0 : S.stage + 1, f: S.lab ? 0 : S.phase + 1, v: S.won ? 1 : 0, c: S.caught ? 1 : 0, s: Math.round(S.time) }); save.runs = save.runs.slice(-400);
    S.card = null;
    if (S.won && !S.lab) {
      save.done[S.stage] = Math.max(save.done[S.stage] || 0, S.phase + 1);
      const i = S.prize;
      if (S.caught) {   // Mega Jackpot em todos os cofres: a carta conta em dobro
        const was = level(i), n = S.mega >= S.rounds ? 2 : 1;
        save.own[i] = (save.own[i] || 0) + n; delete save.miss[i];
        S.card = { i, was, now: level(i), n }; if (save.eq == null) save.eq = i;
      } else save.miss[i] = Math.min(3, (save.miss[i] || 0) + 1);
    }
    showReady(); persist(); result();
  }

  // ---------- Telas ----------
  const fmt = (n) => Math.round(n).toLocaleString('pt-BR');
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const box = $('modal');
  function screen(html, on = {}) {
    box.hidden = false; box.innerHTML = html; box.scrollTop = 0;
    for (const [sel, f] of Object.entries(on)) box.querySelectorAll(sel).forEach((e, i) => { e.onclick = () => { MagicAudio.unlock(); f(e, i); }; });
  }
  const soundLabel = () => `Som: ${MagicAudio.isMuted() ? 'desligado' : 'ligado'}`;
  const owned = () => Object.values(save.own).filter(Boolean).length;

  const stageOpen = (i) => save.all || !i || (save.done[i - 1] || 0) >= 6;
  const phaseOpen = (i, p) => stageOpen(i) && (save.all || p <= (save.done[i] || 0));
  const comboName = (k) => k.split(' ').map((q) => { const [m, a] = q.split('+'); return `${MODES[m].name} + ${ACTS.list[a].name}`; }).join(', ');
  const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor"/></svg>';
  function home() {
    mode = 'menu'; S = null; showReady();
    const st = save.stage, open = stageOpen(st), done = save.done[st] || 0, g = STAGES[st];
    if (!phaseOpen(st, save.phase)) save.phase = Math.min(5, open ? done : 0);
    const ph = save.phase, k = LIST[st * 6 + ph], n = save.own[k.i];
    screen(`<div class="card"><h1>Pinball Jackpot</h1>
<div class="themes">${THEMES.map((t, i) => `<button class="${i === st ? 'sel' : ''}" style="--c:${t.color}" aria-label="Estágio ${i + 1}, ${t.name}${stageOpen(i) ? '' : ', bloqueado'}"><img src="${Cards.sprite(i * 6 + 5)}" alt="" />${stageOpen(i) ? '' : LOCK}${t.name}<small>${save.done[i] || 0}/6</small></button>`).join('')}</div>
<p><b>Estágio ${st + 1}: ${THEMES[st].full}</b>${g.mix ? 'Mesas e ações misturadas' : `Mesa: ${MODES[g.table].name}. Ação: ${ACTS.list[g.act].name}`}</p>
<div class="path" style="--c:${THEMES[st].color}">${Array.from({ length: 6 }, (_, p) => { const i = st * 6 + p, ok = phaseOpen(st, p); return `<button class="${p === ph ? 'sel ' : ''}${p < done ? 'done' : ''}" ${ok ? '' : 'disabled'} aria-label="${p === 5 ? 'Chefe' : `Fase ${p + 1}`}${ok ? '' : ', bloqueada'}">${save.own[i] ? `<img src="${Cards.sprite(i)}" alt="" />` : ok ? `<span>${p + 1}</span>` : LOCK}<small>${p === 5 ? 'Chefe' : save.own[i] ? p + 1 : ''}</small></button>`; }).join('')}</div>
<p>${open ? `${newsOf(st, ph)}\nCarta: ${n ? `${k.name}, ${RARITY[k.rarity].name.toLowerCase()} (${n} cópia${n > 1 ? 's' : ''})` : `${RARITY[k.rarity].name}, ainda não encontrada`}` : `Vença o chefe do estágio ${st} para abrir.`}</p>
<button class="primary" id="go" ${open ? '' : 'disabled'}>${open ? `Jogar ${ph === 5 ? 'o chefe' : `fase ${ph + 1}`}` : 'Bloqueado'}</button>
<div class="row"><button class="ghost" id="col">Coleção ${owned()}/${LIST.length}</button><button class="ghost" id="lab">Laboratório</button><button class="ghost" id="snd">${soundLabel()}</button></div>
<details><summary>Dados do teste</summary><p>${stats()}</p><div class="row"><button class="ghost" id="all">${save.all ? 'Fases liberadas' : 'Liberar todas as fases'}</button><button class="ghost" id="cp">Copiar dados</button></div></details></div>`, {
      '.themes button': (_, i) => { save.stage = i; save.phase = Math.min(5, save.done[i] || 0); persist(); MagicAudio.tap(); home(); },
      '.path button': (_, i) => { save.phase = i; persist(); MagicAudio.tap(); home(); },
      '#go': () => start(), '#col': () => album(), '#lab': () => lab(), '#snd': (e) => { MagicAudio.toggleMute(); e.textContent = soundLabel(); },
      '#all': () => { save.all = !save.all; persist(); MagicAudio.tap(); home(); },
      '#cp': async (e) => { const t = JSON.stringify({ runs: save.runs, votes: save.votes }); try { await navigator.clipboard.writeText(t); e.textContent = 'Copiado'; } catch (_) { box.querySelector('details p').textContent = t; } }
    });
  }
  // Qualquer mesa com qualquer ação, para descobrir quais pares divertem.
  function lab() {
    const [m, a] = save.lab, opt = (o, sel) => Object.values(o).map((q) => `<button class="ghost${q.id === sel ? ' sel' : ''}" data-id="${q.id}">${q.name}</button>`).join('');
    screen(`<div class="card"><h1>Laboratório</h1><p>Combine uma mesa com uma ação. Aqui a carta não entra na coleção.</p>
<p><b>Mesa</b>${MODES[m].hint}</p><div class="opts" id="om">${opt(MODES, m)}</div><p><b>Ação</b>${ACTS.list[a].how}</p><div class="opts" id="oa">${opt(ACTS.list, a)}</div>
<button class="primary" id="go">Testar</button><button class="ghost" id="hm">Voltar</button></div>`, {
      '#om button': (e) => { save.lab = [e.dataset.id, a]; persist(); MagicAudio.tap(); lab(); }, '#oa button': (e) => { save.lab = [m, e.dataset.id]; persist(); MagicAudio.tap(); lab(); },
      '#go': () => start(true), '#hm': () => home()
    });
  }
  const stats = () => [...new Set(save.runs.map((x) => x.k))].map((k) => {
    const q = save.runs.filter((x) => x.k === k), t = q.map((x) => x.s).sort((a, b) => a - b), v = save.votes[k] || [0, 0, 0];
    return `${comboName(k)}: ${q.length}x, ${mmss(t[t.length >> 1])}, ${Math.round(q.filter((x) => x.v).length / q.length * 100)}% vitórias. Votos: ${v[2]} divertida, ${v[1]} mais ou menos, ${v[0]} chata`;
  }).join('\n') || 'Jogue uma fase para ver os números.';

  function result() {
    const won = S.won, v = save.votes, key = S.key, c = S.card, k = c && LIST[c.i], isLab = S.lab, last = S.stage === 4 && S.phase === 5, left = S.rounds - S.act;
    const title = c ? (!c.was ? 'Nova carta!' : c.now > c.was ? `Subiu para o nível ${c.now}!` : k.name) : isLab && S.caught ? 'Carta conquistada!' : won ? 'A carta escapou' : 'Quase lá!';
    const text = c ? (c.n > 1 ? 'Mega Jackpot: valeu por duas cópias.' : c.now < 3 ? `${save.own[c.i]} cópia${save.own[c.i] > 1 ? 's' : ''}. Próximo nível com ${c.now === 1 ? 2 : 4}.` : 'Nível máximo.')
      : isLab ? comboName(key) : won ? 'Fase vencida. Se voltar, a carta estará mais fácil.' : `Faltou abrir ${left} cofre${left > 1 ? 's' : ''}.`;
    const next = won && !isLab && !last, boss = won && S.boss;
    screen(`<div class="card end"><h1>${title}</h1>${c ? `<div class="cc zoom won g${RARITY[k.rarity].id}">${Cards.face(c.i, c.now)}</div>` : ''}<p>${boss ? `<b>Estágio ${S.stage + 1} completo!</b>` : ''}${text}\n${fmt(S.score)} pontos</p>
<button class="primary" id="go">${next ? (boss ? 'Próximo estágio' : 'Próxima fase') : 'Jogar de novo'}</button>${next ? `<button class="ghost" id="re">${c ? 'Repetir a fase' : 'Tentar a carta de novo'}</button>` : ''}
<div class="row vote" role="group" aria-label="O que achou desta combinação?"><button class="ghost">Chata</button><button class="ghost">Mais ou menos</button><button class="ghost">Divertida</button></div>
<div class="row"><button class="ghost" id="hm">${isLab ? 'Laboratório' : 'Mapa'}</button><button class="ghost" id="col">Coleção ${owned()}/${LIST.length}</button></div></div>`, {
      '#go': () => { if (next) { if (boss) { save.stage++; save.phase = 0; } else save.phase++; persist(); } start(isLab); }, '#re': () => start(), '#hm': () => (isLab ? lab() : home()), '#col': () => album(),
      '.vote button': (e, i) => { if (box.querySelector('.vote .sel')) return; e.classList.add('sel'); (v[key] = v[key] || [0, 0, 0])[i]++; persist(); MagicAudio.tap(); }
    });
  }
  function album(theme = save.stage) {
    mode = 'menu';
    screen(`<div class="card"><h1>Coleção ${owned()}/${LIST.length}</h1><div class="themes">${THEMES.map((t, i) => `<button class="${i === theme ? 'sel' : ''}" style="--c:${t.color}">${t.name}</button>`).join('')}</div>
<div class="grid">${LIST.filter((k) => k.theme === theme).map((k) => { const n = level(k.i); return `<button class="cc mini${n ? '' : ' miss'}${save.eq === k.i ? ' eq' : ''}" data-i="${k.i}" ${n ? '' : 'disabled'} aria-label="${n ? k.name : 'Carta não encontrada'}">${n ? Cards.face(k.i, n) : Cards.back(theme)}</button>`; }).join('')}</div>
<button class="primary" id="hm">Voltar</button></div>`, {
      '.themes button': (_, i) => { MagicAudio.tap(); album(i); }, '#hm': () => home(), '.grid button': (e) => detail(+e.dataset.i)
    });
  }
  function detail(i) {
    const n = save.own[i], lv = level(i);
    screen(`<div class="pack"><div class="cc zoom tilt">${Cards.face(i, lv)}</div><p>${lv < 3 ? `${n} cópia${n > 1 ? 's' : ''}. Próximo nível com ${lv === 1 ? 2 : 4}.` : `Nível máximo, ${n} cópias`}</p>
<div class="card"><button class="primary" id="eq">${save.eq === i ? 'Em uso' : 'Usar este poder'}</button><button class="ghost" id="bk">Voltar</button></div></div>`, {
      '#eq': () => { save.eq = i; persist(); MagicAudio.upgrade(); album(LIST[i].theme); }, '#bk': () => album(LIST[i].theme)
    });
    // Inclina com o dedo e move o brilho.
    const e = box.querySelector('.tilt');
    e.style.touchAction = 'none';
    e.onpointermove = (ev) => { const q = e.getBoundingClientRect(), x = (ev.clientX - q.left) / q.width, y = (ev.clientY - q.top) / q.height; e.style.setProperty('--px', x * 100); if (!REDUCED) e.style.transform = `perspective(700px) rotateY(${(x - 0.5) * 26}deg) rotateX(${(0.5 - y) * 22}deg)`; };
    e.onpointerleave = () => { e.style.transform = ''; };
  }
  function pause() {
    if (mode !== 'play') return;
    mode = 'pause'; aim = null; drag = null; ACTS.reset(); flips.forEach((_, i) => press(i, false));
    screen(`<div class="card"><h1>Pausado</h1><p>${S.pet ? M.goal : M.hint}\n${S.action.how}</p><button class="primary" id="go">Continuar</button><div class="row"><button class="ghost" id="hm">Sair</button><button class="ghost" id="snd">${soundLabel()}</button></div></div>`, {
      '#go': () => { mode = 'play'; box.hidden = true; }, '#hm': () => home(), '#snd': (e) => { MagicAudio.toggleMute(); e.textContent = soundLabel(); }
    });
  }
  $('btn-pause').onclick = pause;
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  function pop(id) { const e = $(id); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  function banner(s) { const e = $('banner'); e.textContent = s; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  function showReady() {
    if (window.__noHud) return;
    const e = $('ready'), q = S && S.intro, on = S && S.ready && mode === 'play'; e.hidden = !on; if (!on) return;
    e.innerHTML = `${q ? `<div><b>${q.title}</b><p>${q.how}</p>${q.news ? `<p>${q.news}</p>` : ''}</div>` : ''}<strong>${S.ready === 'vault' ? 'Toque para soltar a bola' : 'Toque para lançar'}</strong>`;
  }
  const last = {};
  const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
  function hud() {
    if (window.__noHud) return;
    put('score', fmt(S.score)); put('mult', S.turboT > 0 ? 'TURBO' : `x${S.mult}`);
    const acts = `${S.act}/${S.rounds}`;
    if (last.acts !== acts) { last.acts = acts; $('acts').innerHTML = Array.from({ length: S.rounds }, (_, i) => `<i class="${i < S.act ? 'done' : ''}"></i>`).join(''); }
    $('fill').style.transform = `scaleX(${S.pet ? Math.max(0, S.pet.left / M.time) : S.open || S.tapT > 0 ? 1 : S.fill})`;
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
    if (on && S.ready) { releaseBall(); return; }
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

  // A mesa é só da ação da fase; os flippers ficam só nos botões.
  const cv = $('cv'), ctx = cv.getContext('2d');
  let drag = null;
  const at = (e) => { const q = cv.getBoundingClientRect(); return { x: (e.clientX - q.left) / q.width * W, y: (e.clientY - q.top) / q.height * H }; };
  $('stage').addEventListener('pointerdown', (e) => {
    if (mode !== 'play') return;
    if (S.tapT > 0) { tap(); return; }
    if (S.ready) { releaseBall(); return; }
    const p = at(e); if (S.hold > 0 || S.endT || (actions() && ACTS.chips.parry(p)) || drag) return;
    $('stage').setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (S.action.down) S.action.down(p);
  });
  $('stage').addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || mode !== 'play' || S.tapT > 0) return;
    if (S.action.id !== 'golpe') { if (S.action.move) S.action.move(at(e)); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, d = Math.hypot(dx, dy);
    if (d > 14 && !aim) {
      if (S.energy >= 1 && S.balls.length && !S.hold && !dashBall().rail) { aim = { t: 0 }; MagicAudio.tick(); }
      else if (!drag.warned) { drag.warned = true; pop('dash'); }
    }
    if (aim && d > 4) { aim.dx = dx / d; aim.dy = dy / d; }
  });
  const release = (e, fire) => {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null; if (S && S.action.up) S.action.up();
    if (aim) { if (fire) dash(aim.dx, aim.dy); aim = null; }
  };
  $('stage').addEventListener('pointerup', (e) => release(e, true));
  $('stage').addEventListener('pointercancel', (e) => release(e, false));
  // A bola mais baixa é a que precisa de ajuda.
  const dashBall = () => S.balls.reduce((a, b) => (!a || b.y > a.y ? b : a), null);
  // Golpe: mira com o tempo quase parado. Trava no alvo mais próximo da direção do dedo.
  function target(b, dx, dy) {
    const list = targets();
    let best = null, score = 0.3;
    for (const q of list) {
      const a = Math.abs(Math.atan2(dx * (q.y - b.y) - dy * (q.x - b.x), dx * (q.x - b.x) + dy * (q.y - b.y)));
      if (a < score) { score = a; best = q; }
    }
    return best;
  }
  function dash(dx, dy) {
    const b = dashBall(); if (!b || S.energy < 1 || mode !== 'play' || S.tapT > 0 || S.hold > 0 || S.ready || b.rail || dx == null) return;
    const q = target(b, dx, dy);
    if (q) { const d = Math.hypot(q.x - b.x, q.y - b.y) || 1; dx = (q.x - b.x) / d; dy = (q.y - b.y) / d; }
    S.energy -= 1; b.vx = dx * 1150; b.vy = dy * 1150; b.comet = TUNE.comet; b.grab = 4; b.ghost = 0; b.trail = [];
    S.freeze = 0.07; quake(9); rings.push({ x: b.x, y: b.y, t: 0, r: 90 }); burst(b.x, b.y, '#ffd23f', 26); MagicAudio.burst(); MagicAudio.haptic([15, 20, 45]);
  }
  // O Golpe termina em explosão, que também vale como batida.
  function cometEnd(b) {
    b.comet = 0; b.vx *= 0.35; b.vy *= 0.35; S.mark = 0.8;
    rings.push({ x: b.x, y: b.y, t: 0, r: 110 }); burst(b.x, b.y, '#ff9f1a', 26); quake(8); MagicAudio.burst();
    if (!S.open && !S.pet) M.blast(S, b.x, b.y, 85);
  }
  // Trajetória do Golpe com até dois ricochetes nas paredes.
  function preview(b, dx, dy, stop) {
    const pts = [[b.x, b.y]]; let x = b.x, y = b.y, left = stop || 760;
    for (let k = 0; k < 3 && left > 0; k++) {
      const tx = dx > 0 ? (W - 22 - x) / dx : dx < 0 ? (22 - x) / dx : 1e9, ty = dy > 0 ? (560 - y) / dy : dy < 0 ? (22 - y) / dy : 1e9, t = Math.min(tx, ty, left);
      x += dx * t; y += dy * t; pts.push([x, y]); left -= t; if (tx < ty) dx = -dx; else dy = -dy;
    }
    return pts;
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
    for (const f of flying) f.t += dt * 2.6; flying = flying.filter((f) => f.t < 1);
    for (const q of rings) q.t += dt * 2; rings = rings.filter((q) => q.t < 1);
    for (const q of bolts) q.t += dt * 3.5; bolts = bolts.filter((q) => q.t < 1);
    for (const w of words) w.t += dt; words = words.filter((w) => w.t < 0.9);
    for (const m of BUMPERS) m.hit = Math.max(0, m.hit - dt * 5);
  }

  // ---------- Desenho ----------
  const SKIES = THEMES.flatMap((q) => q.sky);
  const cardImg = { front: new Image(), back: new Image() };
  function loadPet(i) { const t = Cards.table(i); cardImg.front.src = t.front; cardImg.back.src = t.back; }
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
    gemSpr = GEM_COLORS.map(([m, l, d]) => sprite(64, (g) => {
      g.scale(1.6, 1.6);
      poly(g, [[-9, -14], [9, -14], [17, -4], [0, 16], [-17, -4]], '#fff'); poly(g, [[-8, -12], [8, -12], [14, -4], [0, 13], [-14, -4]], m);
      poly(g, [[-8, -12], [8, -12], [5, -4], [-5, -4]], l); poly(g, [[5, -4], [14, -4], [0, 13]], d); poly(g, [[-8, -12], [-5, -4], [-14, -4]], '#fff');
    }));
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
    ctx.setTransform(1, 0, 0, 1, 0, 0); const sky = bg[S ? S.theme * 2 + (S.act % 2) : save.stage * 2];
    const z = S && focus ? zoom : 1, fx = focus ? focus.x : 200, fy = focus ? focus.y : 320;
    ctx.setTransform(z, 0, 0, z, fx * scale * (1 - z), fy * scale * (1 - z)); ctx.drawImage(sky, 0, 0);
    ctx.setTransform(scale * z, 0, 0, scale * z, fx * scale * (1 - z) + (Math.random() - 0.5) * shake * scale, fy * scale * (1 - z) + (Math.random() - 0.5) * shake * scale);
    const open = S && S.open;
    const hot = open || (S && (S.turboT > 0 || S.tapT > 0 || S.hold > 0 || S.pet));
    const tick = Math.floor(clock * (REDUCED ? 1 : hot ? 9 : 3));
    BULBS.forEach(([x, y], i) => disc(ctx, x, y, 3.4, (i + tick) % 3 ? '#a35c00' : '#ffe27a'));
    if (!S) { drawVault(0, false); return; }

    for (const c of S.coinsOn) if (!c.dead) spr(coinSpr, c.x, c.y, 24);
    for (const m of BUMPERS) {
      const r = m.r + m.hit * 4;
      disc(ctx, m.x, m.y + 4, r, '#5a129a'); disc(ctx, m.x, m.y, r, '#fff'); disc(ctx, m.x, m.y, r - 4, m.hit > 0.2 ? '#ffe27a' : '#ff8a00');
      disc(ctx, m.x, m.y, r - 11, '#fff');
    }
    drawVault(S.pet ? 0 : S.fill, open);
    if (S.pet) { if (!S.pet.hide) drawPet(S.pet); if (!S.endT) M.draw(S, ctx); } else M.draw(S, ctx);
    ACTS.chips.draw(ctx);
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
    for (const p of parts) {
      if (p.coin) spr(coinSpr, p.x, p.y, 24, p.r / 9);
      else { ctx.globalAlpha = 1 - p.t / p.life; disc(ctx, p.x, p.y, p.r, p.color); ctx.globalAlpha = 1; }
    }
    for (const f of flying) if (f.t > 0) { const e = f.t * f.t; spr(coinSpr, f.x + (VAULT.x - f.x) * e, f.y + (VAULT.y - f.y) * e, 24, 1.1 - e * 0.5); }
    ctx.textAlign = 'center'; ctx.font = '700 17px Fredoka, sans-serif'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    for (const f of floats) { ctx.globalAlpha = 1 - f.t / 0.8; ctx.strokeStyle = '#3a0a5e'; ctx.fillStyle = '#fff'; ctx.strokeText(f.s, f.x, f.y - f.t * 40); ctx.fillText(f.s, f.x, f.y - f.t * 40); ctx.globalAlpha = 1; }
    if (S.action.draw) S.action.draw(ctx);
    drawBalls(tick);
    if (S.ready) {   // a bola espera o toque, pulsando
      const [x, y] = S.ready === 'vault' ? [VAULT.x, VAULT.y] : [378, 420], k = (clock * 1.3) % 1;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(x, y, 14 + k * 34, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
      disc(ctx, x, y, R + 4, '#260442'); disc(ctx, x, y, R + 2, '#fff'); disc(ctx, x + 1.5, y + 2, R - 1, '#aebcd8'); disc(ctx, x - 3, y - 3, 3.5, '#fff');
    }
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
  function drawBalls(tick) {
    const hot = S.turboT > 0;
    if (aim && aim.dx != null) {
      const b = dashBall();
      if (b) {
        ctx.fillStyle = 'rgba(38,4,66,.5)'; ctx.fillRect(-40, -40, W + 80, H + 80);
        const q = target(b, aim.dx, aim.dy), d = q ? Math.hypot(q.x - b.x, q.y - b.y) || 1 : 0, dx = q ? (q.x - b.x) / d : aim.dx, dy = q ? (q.y - b.y) / d : aim.dy;
        const pts = preview(b, dx, dy, d);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const [w, c, dash] of [[16, 'rgba(255,184,0,.45)', []], [5, '#fff', [2, 14]]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.setLineDash(dash); ctx.lineDashOffset = -clock * 70; ctx.beginPath(); pts.forEach((p) => ctx.lineTo(...p)); ctx.stroke(); }
        ctx.setLineDash([]);
        if (q) { const z = (q.r || 14) + 10 + Math.sin(clock * 14) * 3; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(q.x, q.y, z, clock * 3 + i * TAU / 4, clock * 3 + i * TAU / 4 + 1); ctx.stroke(); } }
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(b.x, b.y, 22, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - aim.t / TUNE.aimMax)); ctx.stroke();
      }
    }
    for (const b of S.balls) {
      if (b === S.held) continue;
      const R = size(b) * (b.rail ? 1.2 : 1), comet = b.comet > 0, fire = comet || hot;
      b.trail.forEach(([x, y], i) => { const n = b.trail.length; ctx.globalAlpha = i / n * (fire ? 0.85 : 0.45); disc(ctx, x, y, R * i / n * (comet ? 1.5 : fire ? 1.25 : 1), fire ? ['#ff3d5f', '#ff9f1a', '#ffe27a'][Math.min(2, Math.floor(i / n * 3))] : '#fff'); }); ctx.globalAlpha = 1;
      if (S.mark > 0) { ctx.globalAlpha = Math.min(1, S.mark * 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(b.x, b.y, 18 + ((S.mark * 2) % 1) * 22, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      disc(ctx, b.x, b.y, R + 2, '#260442'); disc(ctx, b.x, b.y, R, fire ? '#ffd23f' : '#fff'); disc(ctx, b.x + 1.5, b.y + 2, R - 3, fire ? '#ff9f1a' : '#aebcd8'); disc(ctx, b.x - 3, b.y - 3, 3, '#fff');
    }
  }
  // A carta que saiu do cofre: verso para cima, gira a cada avanço e só vira quando é conquistada.
  function drawPet(q) {
    const k = LIST[S.prize], done = S.caught ? Math.min(1, (2.2 - S.endT) * 2.2) : 0, grow = Math.min(1, 0.2 + q.t * 2), z = grow * (1 + q.hit * 0.15 + done * 1.2);
    const turn = S.caught ? done * Math.PI * 3 : (1 - (1 - q.spin) ** 2) * TAU * Math.sign(q.spin), cos = Math.cos(turn), face = S.caught && cos < 0;
    const glow = ['#fff', '#a8f3ff', '#dfe8ff', '#ffd23f'][k.rarity];
    ctx.save(); ctx.translate(q.x, q.y);
    if (S.caught || k.rarity > 1) for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + clock * 0.7; ctx.globalAlpha = 0.45; ctx.fillStyle = glow; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, (S.caught ? 190 : 86) * grow, a, a + 0.24); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.rotate(S.caught ? 0 : Math.sin(clock * 3) * 0.09); ctx.scale(z * Math.max(0.04, Math.abs(cos)), z);
    ctx.fillStyle = glow; ctx.globalAlpha = 0.6 + Math.sin(clock * 8) * 0.2; ctx.beginPath(); ctx.roundRect(-q.w / 2 - 5, -q.h / 2 - 5, q.w + 10, q.h + 10, 11); ctx.fill(); ctx.globalAlpha = 1;
    const im = face ? cardImg.front : cardImg.back; if (im.complete && im.naturalWidth) ctx.drawImage(im, -q.w / 2, -q.h / 2, q.w, q.h);
    if (face) { ctx.textAlign = 'center'; ctx.fillStyle = '#24103a'; ctx.font = '700 7.5px Fredoka, sans-serif'; ctx.fillText(k.name, 0, -q.h / 2 + 14.5, 60); ctx.font = '600 6px Fredoka, sans-serif'; ctx.fillText(RARITY[k.rarity].name, 0, q.h / 2 - 9.5); }
    ctx.restore();
  }
  function drawVault(charge, open) {
    const { x, y } = VAULT, r = VAULT.r + (S && S.tapT > 0 ? S.taps * 2.6 + 8 : S && S.hold > 0 ? (S.hold < 0.45 ? Math.sin(clock * 50) * 3 + 5 : 2) : 0);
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

  // O que as mecânicas podem usar do núcleo.
  const API = {
    W, VAULT, TAU, BUMPERS, GEMS: GEM_COLORS, get S() { return S; }, clock: () => clock,
    hit, gain, quake, word, burst, circle, rect, size, sound, power: usePower, fire, disc,
    ring: (x, y, r) => rings.push({ x, y, t: 0, r }), mark: (t) => { S.mark = Math.max(S.mark, t); }, freeze: (t) => { S.freeze = Math.max(S.freeze, t); },
    lockSound: (n) => { MagicAudio.place(); MagicAudio.pegHit(n * 3); }, fanfare: () => MagicAudio.jackpot(),
    coin: (x, y, k) => spr(coinSpr, x, y, 24, k), gem: (c, x, y, k) => spr(gemSpr[c], x, y, 40, k), poly: (pts, f) => poly(ctx, pts, f),
    coinPop: (x, y, n = 1) => { for (let i = 0; i < n && parts.length < 420; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2, v = 90 + Math.random() * (n > 1 ? 260 : 90); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.35 + Math.random() * 0.35, coin: true, r: 6 + Math.random() * 3 }); } },
    star: (x, y, r, f = '#260442') => poly(ctx, Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), f),
    petHit, caught, targets, ball: () => dashBall(), place: () => MagicAudio.place(), tick: () => MagicAudio.tick(), hurt: () => MagicAudio.hurt(), empty: () => pop('dash'),
    bolt: (x, y, x2, y2) => { bolts.push({ x, y, x2, y2, t: 0 }); },
    lock(x, y, open) {
      ctx.lineCap = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#260442'; const up = open ? 5 : 0;
      for (const [w, c] of [[9, '#260442'], [4, '#fff']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, y - 7 - up, 6, Math.PI, open ? TAU * 0.92 : TAU); ctx.stroke(); }
      ctx.fillStyle = '#260442'; ctx.beginPath(); ctx.roundRect(x - 12, y - 7, 24, 19, 5); ctx.fill(); ctx.fillStyle = open ? '#2ed573' : '#ffb800'; ctx.beginPath(); ctx.roundRect(x - 9, y - 4, 18, 13, 3); ctx.fill();
    },
    piece(i, x, y) { const im = cardImg.front; if (im.complete && im.naturalWidth) { const k = im.naturalWidth / 100; ctx.drawImage(im, 0, (i * 46.6) * k, 100 * k, 46.6 * k, x - 31, y - 14.5, 62, 29); } }
  };
  const MODES = Modes(API), ACTS = Actions(API);

  // ---------- Loop ----------
  let prev = 0;
  function loop(t) { const dt = Math.min(0.034, (t - prev) / 1000 || 0); prev = t; step(dt); draw(); requestAnimationFrame(loop); }
  new ResizeObserver(resize).observe($('stage'));
  resize(); home();
  const test = new URLSearchParams(location.search).has('teste');
  if (test) window.__pj = { power: usePower, save, finish, target, targets, releaseBall, lab, MODES, ACTS, dashBall, home, album, detail, tap, start, step, press, dash, draw, flips, get S() { return S; }, get mode() { return mode; } };
  if (!test) requestAnimationFrame(loop);
})();
