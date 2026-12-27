// Pinball Jackpot: núcleo comum (pinball, cofre, fases). Mesas: modes.js. Ações do dedo: actions.js. Economia: meta.js. Telas: screens.js.
(() => {
  const $ = (id) => document.getElementById(id);
  const W = 400, H = 640, R = 9, TAU = Math.PI * 2;
  const VAULT = { x: 200, y: 238, r: 36 };
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SAVE = 'pinball_jackpot_v7';   // trocar o número zera o progresso de todos

  // ---------- Ajustes de duração e dificuldade ----------
  const TUNE = {
    ballSave: 10,      // segundos em que a bola perdida volta de graça
    stones: 2.7,       // segundos entre pedras no Contra-ataque
    bossStones: 6,     // idem na fase do chefe, por cima da ação do estágio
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
  const { disc, poly, metal, cash, note } = Scene;
  const WORDS = ['Boa!', 'Ótimo!', 'Incrível!', 'Que lucro!', 'Tá rico!', 'Que fortuna!', 'Milionário!', 'MAGNATA!'];
  const GEM_COLORS = [['#12bfe6', '#a8f3ff', '#0780b8'], ['#ffb800', '#fff0a8', '#c25e00'], ['#2ed573', '#c4ffd9', '#0c8f43'], ['#ff3d7f', '#ffc0d6', '#b50e4e']];

  const COINS = [
    ...Array.from({ length: 7 }, (_, i) => [104 + i * 32, 508 - Math.sin(i / 6 * Math.PI) * 24]),
    [60, 66], [100, 46], [150, 38], [250, 38], [300, 46], [340, 66]
  ];
  const BUMPERS = [], HOME = { v: [200, 238], b: [[112, 122], [288, 122], [200, 92]] };   // refeitas pela planta de cada rodada
  const { PER } = Levels;
  const WALLS = [
    [10, 80, 10, 490], [390, 80, 390, 490], [80, 10, 320, 10],
    [10, 80, 30, 38], [30, 38, 80, 10], [390, 80, 370, 38], [370, 38, 320, 10],
    [10, 490, 118, 570], [390, 490, 282, 570]
  ];

  // ---------- Dados salvos ----------
  // own[i]: cópias da carta; done[estágio]: fases vencidas; miss[carta]: fugas seguidas; runs e votes: dados do teste por combinação.
  let save = { stage: 0, phase: 0, done: {}, all: false, own: {}, miss: {}, eq: null, lab: ['a', 'golpe'], runs: [], votes: {} };
  try {
    save = { ...save, ...JSON.parse(localStorage.getItem(SAVE) || '{}') };
  } catch (_) {}
  const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (_) {} };

  // Eram 6 fases por estágio, hoje são 14: quem já jogou volta na fase que dá a mesma carta.
  if (save.per !== PER) {
    if (!save.per && Object.keys(save.done).length + save.phase) {
      const to = (p) => Levels.CARDS[Math.min(5, p)]; for (const k in save.done) save.done[k] = save.done[k] ? to(save.done[k] - 1) + 1 : 0;
      save.phase = Math.min(PER - 1, save.done[save.stage] || 0); if (save.m && save.m.rec) save.m.rec = Object.fromEntries(Object.entries(save.m.rec).map(([k, v]) => { const [a, b] = k.split(':'); return [`${a}:${to(+b)}`, v]; }));
    }
    save.per = PER; persist();
  }
  const meta = Meta(save, persist);

  // ---------- Estado ----------
  const flips = [
    { x: 118, y: 572, dir: 1, a: 0.46, on: false, w: 0 },
    { x: 282, y: 572, dir: -1, a: 0.46, on: false, w: 0 }
  ];
  const FL = 64, FR = 8, REST = 0.46, UP = -0.5;
  let S = null, M = null, mode = 'menu';
  let parts = [], floats = [], flying = [], rings = [], bolts = [], words = [], zoom = 1, focus = null, shake = 0, flash = 0, clock = 0, aim = null;

  // Põe Coelho, pedras e obstáculos nos lugares da planta. Depois de um jackpot, o Coelho desliza até o lugar novo.
  function place(q, glide) {
    const L = q.L || HOME, [x, y] = L.v; BUMPERS.splice(0, 9, ...L.b.map(([x, y]) => ({ x, y, r: 22, hit: glide ? 1 : 0 })));
    if (S) { S.L = L; S.walk = q.walk; S.walkT = 0; S.obs = OBS.make(q); S.glide = glide ? [VAULT.x, VAULT.y] : null; }
    if (!glide) { VAULT.x = x; VAULT.y = y; }
  }
  function start(lab = false) {
    meta.refresh(); const lv = lab ? meta.RULES.levels[0] : meta.level(), boost = lab ? 0 : Math.min(3, meta.m.streak);
    const st = save.stage, ph = lab ? 4 : save.phase, P = lab ? { plan: [0, 1].map(() => Levels.any(...save.lab)), f: 4, card: st * 6 + Math.floor(Math.random() * 6), boss: false } : Levels.phase(st, ph), list = P.plan;
    S = {
      lab, stage: st, theme: st, phase: ph, f: P.f, hard: ph / (PER - 1) * 5, unit: 1, boss: P.boss, plan: list, rounds: list.length, key: [...new Set(list.map((q) => `${q.t}+${q.act}`))].join(' '), prize: P.card, act: 0, score: 0, combo: 0, comboT: 0, mult: 1,
      ballsLeft: lv.balls - 1, balls: [], launchT: 0.7, saveT: 0, time: 0, roundT: 0, energy: 2,
      fill: 0, need: 1, open: false, slow: 0, hold: 0, ease: 0, mark: 0, rage: false, ready: '', readyT: 0, intro: null, stones: [], stoneT: 3, parry: 0, tapT: 0, taps: 0, turboT: 0, freeze: 0, endT: 0, won: false,
      pet: null, caught: false, mega: 0, gem: 0, lv, boost, uses: 0, top: 1, shown: 0, launched: false, cont: false, sum: null, coinsOn: COINS.map(([x, y]) => ({ x, y, dead: 0 }))
    };
    parts = []; floats = []; flying = []; rings = []; bolts = []; words = []; aim = null; drag = null; zoom = 1; focus = null; ACTS.reset();
    round(); sky = null; scenery(S.theme, 0); S.fill = meta.RULES.streakFill[boost];   // vitórias seguidas: o primeiro cofre começa com carga
    flips.forEach((f) => { f.on = false; f.a = REST; });
    mode = 'play';
    ui.hide(); if (!window.__noHud) { $('prize').textContent = lv.x > 1 ? `×${lv.x}` : ''; $('prize').setAttribute('aria-label', lv.x > 1 ? `${lv.name}, prêmio ×${lv.x}` : ''); }
    banner(lab ? 'Laboratório' : S.boss ? 'Chefe: o Barão!' : `${THEMES[st].name} ${ph + 1}`);
    hud();
  }
  function round() {
    const spec = S.plan[S.act], { t: m, act: a } = spec, was = S.action, wasM = M;
    M = S.M = MODES[m]; S.mix = !!M.mix; place(spec, S.act > 0); S.action = ACTS.list[a]; ACTS.reset(); S.stones = []; S.stoneT = 3; S.parry = 0;
    const fresh = !S.act || was !== S.action || wasM !== M, left = S.rounds - S.act, b = Scene.BUILD[S.theme], what = S.prize < 0 ? 'vencer a fase' : 'ganhar a carta';
    S.intro = S.act ? { title: `Jackpot ${S.act} de ${S.rounds}!`, built: `${b[Scene.levelOf(S.act - 1, S.rounds)]} virou ${b[levelNow()]}`, how: `${left > 1 ? `Faltam ${left} jackpots` : 'Falta 1 jackpot'} para ${what}.`, news: fresh ? `Agora: ${M.name} + ${S.action.name}. ${S.action.how}` : '' }
      : { title: `${M.name} + ${S.action.name}`, how: S.action.how, news: S.lab ? '' : newsOf(S.stage, S.phase), goal: `Faça ${left} jackpot${left > 1 ? 's' : ''} para ${what}.` };
    S.fill = 0; S.need = M.need(S.hard, S.act) * (S.rounds > 1 || S.phase < 2 ? 1 : 1.45);   // fase de um jackpot só: cofre maior
    S.open = false; S.roundT = 0; M.init(S);
    if (a === 'rebate') S.energy = 0;
    if (!window.__noHud) $('act').textContent = S.action.label;
  }
  const newsOf = (st, ph) => Levels.news(st, ph, MODES);
  const actions = () => S.boss || S.action.id === 'rebate';   // há pedras em jogo
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // A proteção vale uma vez por bola: a relançada de graça não ganha outra.
  // A bola sempre espera um toque para voltar: no lançamento, na perda e depois do jackpot.
  function wait(kind) { S.ready = kind; S.readyT = 0; aim = null; drag = null; ACTS.reset(); showReady(); }
  function releaseBall() {
    if (!S.ready || S.readyT < (S.ready === 'vault' ? 0.35 : 0.12)) return;
    const k = S.ready; S.ready = ''; S.intro = null; showReady();
    if (k === 'vault') { giveBack(); return; }
    if (!S.launched) { S.launched = true; if (S.boost) banner(`Sequência ${meta.m.streak}: cofre ${Math.round(S.fill * 100)}% cheio`); if (S.boost === 3) fire(4); }
    launch();
  }
  function launch() {
    S.balls.push({ x: 378, y: 420, vx: -20 - Math.random() * 40, vy: -860, trail: [], still: 0, ghost: 0.75 });
    S.mark = 0.8;
    S.saveT = S.saved ? 0 : TUNE.ballSave; S.saved = false;
    Sfx.place();
  }

  // ---------- Pontuação ----------
  let lastSound = 0;
  function sound(n, kind = 'pegHit') { const t = performance.now(); if (t - lastSound < 38) return; lastSound = t; Sfx[kind](Math.max(0, Math.min(9, Math.floor(n)))); }
  function hit(points, x, y, quiet) {
    S.combo++; S.comboT = 2.2;
    const m = Math.min(5, 1 + Math.floor(S.combo / 8));
    if (m > S.mult) banner(`Combo x${m}`);
    S.mult = m; S.top = Math.max(S.top, m); S.score += points * m;
    if (points >= 150 && !quiet) S.freeze = Math.max(S.freeze, 0.034);   // dois quadros de pausa no impacto
    if (S.action.id !== 'rebate') S.energy = Math.min(2, S.energy + (quiet ? 0.01 : 0.06));
    if (points >= 40 && !quiet && floats.length < 14) floats.push({ x, y, t: 0, s: `+${points * m}` });
    sound(S.combo % 10);
  }
  const blink = (n) => { if (!REDUCED) flash = Math.max(flash, n); };   // clarão branco curto nos grandes prêmios
  const quake = (n) => { if (!REDUCED) shake = Math.max(shake, Math.min(10, n)); };
  // Carrega o cofre.
  function gain(n, x, y, quiet) {
    if (S.open || S.pet || S.endT || S.tapT > 0) return;
    if (!quiet) { pop('goal'); for (let i = 0; i < Math.min(4, n) && flying.length < 24; i++) flying.push({ x: x + i * 6, y: y - i * 6, t: -i * 0.12 }); }
    S.fill = Math.min(1, S.fill + n * (S.unit || 1) * (S.rage ? 2 : 1) / S.need);
    if (S.fill < 1) return;
    S.open = true; S.freeze = 0.12; S.slow = 0.5; focus = { x: VAULT.x, y: VAULT.y }; quake(12); blink(0.7); coinsOut(16, 260);
    S.stones = []; banner('Cofre aberto!'); Sfx.seal(5); M.clear(S);
  }
  // Força da carta em uso: raridade + nível.
  const level = (i) => Cards.levelOf(save.own[i] || 0);
  const strength = (i) => (i == null ? 1 : LIST[i].rarity + level(i));
  function usePower(x, y) {
    const i = save.eq, n = strength(i), t = i == null ? 1 : LIST[i].theme;
    word(`${THEMES[t].power}!`, 200, 400, 38); quake(8); Sfx.upgrade(); rings.push({ x, y, t: 0, r: 60 });
    if (t === 0) { S.energy = Math.min(2, S.energy + 1 + n * 0.2); pop('dash'); gain(S.need * 0.05, x, y); }
    if (t === 1) { rings.push({ x, y, t: 0, r: 100 + n * 14 }); M.blast(S, x, y, 95 + n * 14); }
    if (t === 2) fire(3 + n * 0.8);
    if (t === 3) zap(1 + Math.ceil(n / 2), x, y);
    if (t === 4) { coinsOut(40, 330); gain(S.need * (0.08 + n * 0.025), x, y); }
  }
  const fire = (t) => { S.turboT = Math.max(S.turboT, t); S.saveT = Math.max(S.saveT, t); S.saved = false; };
  function zap(n, x, y) {
    shuffle(targets().slice()).slice(0, n).forEach((q, i) => { bolts.push({ x, y, x2: q.x, y2: q.y, t: -i * 0.25 }); M.strike(S, q); });
    Sfx.burst();
  }
  function word(txt, x, y, size, color = '#fff') { words = words.filter((w) => Math.abs(w.y - y) > 60); words.push({ txt, x, y, size, color, t: 0, rot: (Math.random() - 0.5) * 0.24 }); if (words.length > 4) words.shift(); }

  // Bola entrou no cofre: o jogador toca rápido para aumentar o prêmio.
  function enterVault(b) {
    S.slow = 0; zoom = 1; S.open = false; S.tapT = TUNE.tapTime; S.taps = 0; S.held = b; aim = null;
    b.x = VAULT.x; b.y = VAULT.y; b.vx = b.vy = b.comet = 0; b.trail = []; ACTS.reset();
    $('banner').classList.remove('on'); Sfx.seal(3); quake(6);
  }
  function tap() {
    if (mode !== 'play' || !(S.tapT > 0) || S.taps >= TUNE.tapMax) return;
    S.taps++; S.score += 100 * S.taps; quake(3 + S.taps * 0.3);
    coinsOut(3 + S.taps, 240 + S.taps * 14); Sfx.pegHit(Math.min(9, S.taps >> 1));
    // Elogio a cada dois toques, cada vez maior e mais quente.
    const lv = Math.min(WORDS.length, Math.ceil(S.taps / 2)) - 1;
    if (S.taps % 2) { words = words.filter((w) => w.t > 0.12); word(WORDS[lv], 200 + (lv % 2 ? 1 : -1) * Math.max(0, 40 - lv * 8), lv % 2 ? 120 : 345, 30 + lv * 4, ['#fff', '#a8f3ff', '#7dffb0', '#ffe98a', '#f7bb2c', '#ff9f1a', '#ff8fc0', '#ffe98a'][lv]); }
    else floats.push({ x: 200 + (Math.random() - 0.5) * 180, y: 200, t: 0, s: `+${100 * S.taps}` });
    if (S.taps >= TUNE.tapMax) S.tapT = Math.min(S.tapT, 0.5);
  }
  function coinsOut(n, v0) {
    for (let i = 0; i < n && parts.length < 420; i++) {
      const a = Math.random() * TAU, v = v0 * (0.4 + Math.random());
      parts.push({ x: VAULT.x, y: VAULT.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, t: 0, life: 0.55 + Math.random() * 0.55, coin: true, r: 6 + Math.random() * 6 });
    }
  }
  const notes = (n, x = VAULT.x, y = VAULT.y) => { for (let i = 0; i < n && parts.length < 420; i++) { const a = Math.random() * TAU, v = 120 + Math.random() * 380; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 220, t: 0, life: 1.1 + Math.random() * 0.9, r: 9 + Math.random() * 5, flat: 1 + Math.random() * 9 }); } };
  function jackpot() {
    const b = S.held, max = S.taps >= TUNE.tapMax, final = S.act === S.rounds - 1;
    S.tapT = 0; S.hold = TUNE.hold; S.final = final;
    S.score += (2000 + 500 * S.taps) * (S.act + 1); S.freeze = 0.25;
    banner(max ? 'MEGA JACKPOT!' : 'JACKPOT!'); S.gem = 1; Sfx.jackpot(); quake(14); blink(1); pop('acts');
    notes(max ? 110 : 60); coinsOut(max ? 130 : 60, 380); rings.push({ x: VAULT.x, y: VAULT.y, t: 0, r: 330 });
    S.act++; S.saved = false; S.energy = S.action.id === 'rebate' ? 0 : 2; S.mega += max ? 1 : 0; S.balls = [b]; b.x = VAULT.x; b.y = VAULT.y; b.vx = b.vy = 0;
    if (final) S.won = true; else round();
    scenery(S.theme, levelNow(), true); word(final ? S.prize < 0 ? 'Fase vencida!' : 'Carta liberada!' : `${S.act} de ${S.rounds}`, 200, 345, final ? 40 : 54, '#ffe98a');
  }
  // Os efeitos já sumiram: o cofre devolve a bola devagar, com destaque, para ninguém perdê-la de vista.
  function giveBack() {
    const b = S.held; S.held = null; S.hold = 0; parts = parts.filter((p) => !p.coin);
    b.x = VAULT.x; b.y = VAULT.y - VAULT.r - R - 2; b.vx = (Math.random() < 0.5 ? -1 : 1) * 130; b.vy = -330; b.trail = []; b.ghost = 0.5;
    S.ease = 1.3; S.mark = 2; rings.push({ x: b.x, y: b.y, t: 0, r: 70 }); Sfx.place();
    if (!S.final) { S.turboT = TUNE.turbo; S.saveT = Math.max(S.saveT, 9); S.saved = false; return; }
    const id = S.prize, k = LIST[id];
    loadPet(id);
    S.pet = { x: VAULT.x, y: VAULT.y, w: 74, h: 104, r: 44, t: 0, left: M.time, miss: S.lab ? 0 : Math.min(3, save.miss[id] || 0), hit: 0, spin: 0, cd: 0, hide: false };
    S.obs = []; M.capture(S, S.pet); S.stones = [];
    banner('Ganhe a carta!'); word(k.rarity ? `Carta ${RARITY[k.rarity].name.toLowerCase()}!` : 'Carta comum!', 200, 470, 34, ['#fff', '#a8f3ff', '#dfe8ff', '#ffd54a'][k.rarity]);
  }
  // Avanço na captura (cadeado, empurrão, pedaço).
  function petHit(txt) {
    const q = S.pet; if (S.endT) return;
    q.hit = 1; q.spin = 1; S.freeze = 0.06; quake(7); burst(q.x, q.y, '#ffd54a', 12); hit(400, q.x, q.y - 40); Sfx.burst(); if (txt) word(txt, 200, 470, 32);
  }
  function caught() {
    if (S.endT || S.caught) return;
    S.caught = true; S.endT = 2.2; words = []; S.stones = []; ACTS.reset(); aim = null; banner('Carta conquistada!'); blink(0.8); Sfx.card(); Sfx.jackpot(); quake(14); notes(80); coinsOut(50, 340);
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
      for (const m of BUMPERS) if (circle(b, m, 0.6, 430)) { m.hit = 1; quake(3); sound(S.combo % 10, 'bump'); hit(25, m.x, m.y - 26); }
      if (!S.endT) OBS.ball(S.obs, b);
      const strong = comet || S.turboT > 0;
      if (!S.open && !S.endT && !b.ghost) M.ball(S, b, strong);
      if (b.rail) continue;
      if (S.open) {   // cofre aberto puxa a bola que passa perto
        const dx = VAULT.x - b.x, dy = VAULT.y - b.y, d = Math.hypot(dx, dy);
        if (d < 135 && d > 1) { b.vx += dx / d * 1700 * dt; b.vy += dy / d * 1700 * dt; }
      }
      if (!S.pet && circle(b, VAULT, 0.6, 330)) {
        if (S.open) { enterVault(b); return; }
        hit(50, VAULT.x, VAULT.y - 44); burst(b.x, b.y, '#ffd54a', 5);
      }
      for (const c of S.coinsOn) {
        if (c.dead || Math.abs(b.x - c.x) > 18 || Math.abs(b.y - c.y) > 18) continue;
        c.dead = 9; S.score += 10 * S.mult; Sfx.coin(); burst(c.x, c.y, '#ffd54a', 3);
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
    } else if (!S.ready) S.time += dt;
    const g = (aim ? 0.04 : S.slow > 0 ? 0.3 : S.ease > 0 ? 1 - S.ease * 0.45 : 1) * dt;

    if (S.tapT > 0) { S.tapT -= dt; if (S.tapT <= 0) jackpot(); hud(); return; }
    if (S.hold > 0) { S.hold -= dt; if (S.glide) { const k = Math.min(1, Math.max(0, 1.15 - S.hold / TUNE.hold)), e = k * k * (3 - 2 * k), [x, y] = S.glide; VAULT.x = x + (S.L.v[0] - x) * e; VAULT.y = y + (S.L.v[1] - y) * e; if (S.hold <= 0) S.glide = null; } if (M.idle) M.step(S, dt); if (S.hold <= 0 && S.final && S.prize < 0) { S.endT = 0.5; hud(); return; } if (S.hold <= 0) { parts = parts.filter((p) => !p.coin); if (S.final) { const b = Scene.BUILD[S.theme]; S.intro = { title: 'Agora, a carta!', built: `${b[Scene.levelOf(S.rounds - 1, S.rounds)]} virou ${b[3]}`, how: M.goal }; } wait('vault'); } hud(); return; }
    if (S.ready) { S.readyT += dt; if (M.idle && !S.pet) M.step(S, dt); hud(); return; }
    if (aim) { aim.t += dt; if (aim.q && S.balls.length) toward(aim.q, dashBall()); if (aim.t > TUNE.aimMax) { dash(aim.dx, aim.dy); aim = null; } }
    S.mark = Math.max(0, S.mark - dt); S.ease = Math.max(0, S.ease - dt);
    S.slow = Math.max(0, S.slow - dt); zoom += ((S.slow > 0 && !REDUCED ? 1.3 : 1) - zoom) * Math.min(1, dt * 9);
    if (!S.open && !S.pet && S.balls.length) { S.roundT += g; const rage = S.roundT > TUNE.rage; if (rage && !S.rage) banner('Carga em dobro!'); S.rage = rage; }
    if (S.walk && !S.open && !S.pet && S.balls.length) { S.walkT += g; VAULT.x = S.L.v[0] + Math.sin(S.walkT * 0.9) * S.walk; }
    OBS.step(S.obs, g); M.step(S, g);
    if (S.action.step && !S.endT) S.action.step(g);
    if (actions() && !S.endT) ACTS.stones.step(g, S.action.id === 'rebate' ? TUNE.stones : TUNE.bossStones);
    if (S.pet) {
      const q = S.pet;
      q.cd = Math.max(0, q.cd - g); q.hit = Math.max(0, q.hit - dt * 4); q.spin = Math.max(0, q.spin - dt * 1.8); S.saveT = 1; S.saved = false;
      if (!S.endT) {
        q.t += g; q.left -= g;
        if (q.left <= 0) { q.hide = false; S.stones = []; ACTS.reset(); S.endT = 1.4; banner('A carta escapou!'); Sfx.hurt(); }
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
    if (S.ballsLeft > 0) { S.ballsLeft--; S.launchT = 0.9; S.combo = 0; S.mult = 1; Sfx.hurt(); return; }
    S.endT = 0.8; Sfx.gameover();
  }

  // Fim: antes de fechar uma derrota, uma única oferta de bola extra, e só se havia algo a perder.
  function finish() {
    if (!S.won && !S.lab && !S.cont && (S.fill >= 0.4 || S.act > 0 || meta.m.streak >= 2)) { S.cont = true; mode = 'offer'; showReady(); ui.offer(S); return; }
    endPhase(false);
  }
  function extraBall() {
    S.ballsLeft = 0; S.balls = []; S.launchT = 0.4; S.endT = 0; S.saveT = 0; S.saved = false; if (S.action.id !== 'rebate') S.energy = 2;
    ui.hide(); mode = 'play'; hud();
  }
  function settle(guard) {
    mode = 'end'; S.card = null; const st = S.stage, ph = S.phase;
    save.runs.push({ k: S.key, e: S.lab ? 0 : st + 1, f: S.lab ? 0 : ph + 1, v: S.won ? 1 : 0, c: S.caught ? 1 : 0, s: Math.round(S.time), n: S.lv.name }); save.runs = save.runs.slice(-400);
    if (S.won && !S.lab) {
      save.done[st] = Math.max(save.done[st] || 0, ph + 1);
      const i = S.prize;
      if (S.caught) {   // Mega Jackpot em todos os cofres: a carta conta em dobro
        const was = level(i), n = S.mega >= S.rounds ? 2 : 1;
        save.own[i] = (save.own[i] || 0) + n; delete save.miss[i];
        S.card = { i, was, now: level(i), n }; if (save.eq == null) save.eq = i;
      } else if (i >= 0) save.miss[i] = Math.min(3, (save.miss[i] || 0) + 1);
    }
    if (!S.lab) S.sum = meta.finish({ won: S.won, caught: S.caught, boss: S.boss, phase: ph, key: `${st}:${ph}`, act: S.act, mega: S.mega, mult: S.top, uses: S.uses, score: S.score, x: S.lv.x, guard }), meta.log(S.lv.name);
    showReady(); persist();
  }
  function endPhase(guard) { settle(guard); ui.result(S); }
  // Sair antes de lançar não custa nada; depois, conta como derrota (ou vitória, se os cofres já foram abertos).
  function quit() {
    if (S.lab) { ui.lab(); return; }
    if (!S.launched) { ui.home(); return; }
    settle(false); ui.home();
  }
  const hintNow = () => `${S.pet ? M.goal : M.hint}\n${S.action.how}`;
  function pause() {
    if (mode !== 'play') return;
    mode = 'pause'; aim = null; drag = null; ACTS.reset(); flips.forEach((_, i) => press(i, false)); ui.pause(S, hintNow());
  }
  $('btn-pause').onclick = pause;
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  function pop(id) { const e = $(id); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  function banner(s) { const e = $('banner'); e.textContent = s; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  function showReady() {
    if (window.__noHud) return;
    const e = $('ready'), q = S && S.intro, on = S && S.ready && mode === 'play'; e.hidden = !on; if (!on) return;
    e.innerHTML = `${q ? `<div><b>${q.title}</b>${Scene.way(S.act, S.rounds, false, S.prize >= 0)}${q.built ? `<p class="built">${q.built}</p>` : ''}<p>${q.how}</p>${q.news ? `<p>${q.news}</p>` : ''}${q.goal ? `<p class="aim">${q.goal}</p>` : ''}</div>` : ''}<strong>${S.ready === 'vault' ? 'Toque para soltar a bola' : 'Toque para lançar'}</strong>`;
  }
  const last = {};
  const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
  function hud() {
    if (window.__noHud) return;
    put('score', ui.fmt(S.shown)); put('mult', S.turboT > 0 ? 'TURBO' : `x${S.mult}`);
    const acts = `${S.act}/${S.rounds}${S.pet ? 'c' : ''}`;
    if (last.acts !== acts) {
      last.acts = acts; $('goal').classList.toggle('cap', !!S.pet); $('goal').setAttribute('aria-label', S.pet ? 'Tempo para ganhar a carta' : `Jackpot ${Math.min(S.act + 1, S.rounds)} de ${S.rounds}`);
      $('acts').innerHTML = (S.pet ? '<span class="now"><u></u></span>' : Array.from({ length: S.rounds }, (_, i) => `<span class="${i < S.act ? 'done' : i === S.act ? 'now' : ''}"><u></u><b>${i < S.act ? '✓' : i + 1}</b></span>`).join('')) + '<i>★</i>';
    }
    const seg = $('acts').querySelector('.now u'); if (seg) seg.style.transform = `scaleX(${S.pet ? Math.max(0, S.pet.left / M.time) : S.open || S.tapT > 0 ? 1 : S.fill})`;
    const dots = `${S.ballsLeft}/${S.lv.balls}`; if (last.balls !== dots) {
      last.balls = dots;
      $('balls').innerHTML = Array.from({ length: S.lv.balls - 1 }, (_, i) => `<i class="${i < S.ballsLeft ? '' : 'off'}"></i>`).join('');
    }
    for (const i of [0, 1]) $(`pip${i}`).firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, S.energy - i))})`;
  }

  // ---------- Controles ----------
  function press(i, on) {
    if (on && mode !== 'play') return;
    if (on && S.tapT > 0) { tap(); return; }
    if (on && S.ready) { releaseBall(); return; }
    if (on && !flips[i].on) Sfx.tick();
    flips[i].on = on; $(i ? 'btn-r' : 'btn-l').classList.toggle('on', on);
  }
  ['btn-l', 'btn-r'].forEach((id, i) => {
    const e = $(id);
    e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); e.setPointerCapture(ev.pointerId); press(i, true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, () => press(i, false));
    e.addEventListener('contextmenu', (ev) => ev.preventDefault());
  });
  const KEYS = { ArrowLeft: 0, a: 0, ArrowRight: 1, d: 1 };
  // Teclado: a barra de espaço faz o papel do dedo na mesa. Sem dedo para apontar, ela escolhe o alvo mais perto da bola.
  let space = false;
  const toward = (q, b) => { const d = Math.hypot(q.x - b.x, q.y - b.y) || 1; aim.q = q; aim.dx = (q.x - b.x) / d; aim.dy = (q.y - b.y) / d; };
  const closest = (b) => targets().filter((q) => !q.lock).sort((m, n) => Math.hypot(m.x - b.x, m.y - b.y) - Math.hypot(n.x - b.x, n.y - b.y))[0];
  function spaceDown() {
    if (S.tapT > 0) { tap(); return; }
    if (S.ready) { releaseBall(); return; }
    if (S.hold > 0 || S.endT || drag) return;
    const only = S.action.id === 'rebate', c = actions() && S.stones.filter((z) => z.back == null && z.t > (only ? 0.18 : 0.5)).sort((m, n) => n.t - m.t)[0];
    if (c && ACTS.stones.parry(c)) return;
    const b = dashBall(); if (!b || only) return;
    space = true;
    if (S.action.id === 'golpe') { const q = closest(b); if (S.energy >= 1 && !b.rail && q) { aim = { t: 0 }; toward(q, b); Sfx.tick(); } else pop('dash'); return; }
    const q = S.action.id === 'impulso' ? b : closest(b); if (q) S.action.down({ x: q.x, y: q.y });
  }
  function spaceUp() {
    if (!space) return; space = false; if (!S) return;
    if (S.action.up) S.action.up();
    if (aim && aim.q) { if (mode === 'play') dash(aim.dx, aim.dy); aim = null; }
  }
  // Mirando o Golpe com o espaço, as setas trocam de alvo.
  function nextAim(d) { const b = dashBall(), L = targets().slice().sort((m, n) => m.x - n.x); if (!b || !L.length) return; toward(L[(L.indexOf(aim.q) + d + L.length) % L.length], b); Sfx.tick(); }
  addEventListener('keydown', (e) => {
    if (e.key === ' ' && mode === 'play') { e.preventDefault(); if (!e.repeat) spaceDown(); return; }
    if (e.key in KEYS && !e.repeat) { if (aim && aim.q) nextAim(KEYS[e.key] ? 1 : -1); else press(KEYS[e.key], true); }
    if (e.key === 'Escape') pause();
  });
  addEventListener('keyup', (e) => { if (e.key === ' ') { if (mode === 'play') e.preventDefault(); spaceUp(); } if (e.key in KEYS) press(KEYS[e.key], false); });
  addEventListener('blur', () => { spaceUp(); for (const i of [0, 1]) press(i, false); });

  // A mesa é só da ação da fase; os flippers ficam só nos botões.
  const cv = $('cv'), ctx = cv.getContext('2d');
  let drag = null;
  const at = (e) => { const q = cv.getBoundingClientRect(); return { x: (e.clientX - q.left) / q.width * W, y: (e.clientY - q.top) / q.height * H }; };
  $('stage').addEventListener('pointerdown', (e) => {
    if (mode !== 'play') return;
    if (S.tapT > 0) { tap(); return; }
    if (S.ready) { releaseBall(); return; }
    const p = at(e); if (S.hold > 0 || S.endT || (actions() && ACTS.stones.parry(p)) || drag) return;
    $('stage').setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (S.action.down) S.action.down(p);
  });
  $('stage').addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || mode !== 'play' || S.tapT > 0) return;
    if (S.action.id !== 'golpe') { if (S.action.move) S.action.move(at(e)); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, d = Math.hypot(dx, dy);
    if (d > 14 && !aim) {
      if (S.energy >= 1 && S.balls.length && !S.hold && !dashBall().rail) { aim = { t: 0 }; Sfx.tick(); }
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
    S.uses++; S.energy -= 1; b.vx = dx * 1150; b.vy = dy * 1150; b.comet = TUNE.comet; b.grab = 4; b.ghost = 0; b.trail = [];
    S.freeze = 0.07; quake(9); rings.push({ x: b.x, y: b.y, t: 0, r: 90 }); burst(b.x, b.y, '#ffd54a', 26); Sfx.burst(); Sfx.haptic([15, 20, 45]);
  }
  // O Golpe termina em explosão, que também vale como batida.
  function cometEnd(b) {
    b.comet = 0; b.vx *= 0.35; b.vy *= 0.35; S.mark = 0.8;
    rings.push({ x: b.x, y: b.y, t: 0, r: 110 }); burst(b.x, b.y, '#ff9f1a', 26); quake(8); Sfx.burst();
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
    shake = Math.max(0, shake - dt * 26); flash = Math.max(0, flash - dt * 7); S.shown += (S.score - S.shown) * Math.min(1, dt * 9); if (S.score - S.shown < 1) S.shown = S.score;
    for (const p of parts) { p.t += dt; if (p.flat) { p.vx *= 1 - 1.6 * dt; p.vy += (190 - p.vy) * 2.2 * dt; } else p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    parts = parts.filter((p) => p.t < p.life);
    for (const f of floats) f.t += dt; floats = floats.filter((f) => f.t < 0.8);
    for (const f of flying) f.t += dt * 2.6; flying = flying.filter((f) => f.t < 1);
    for (const q of rings) q.t += dt * 2; rings = rings.filter((q) => q.t < 1);
    for (const q of bolts) q.t += dt * 3.5; bolts = bolts.filter((q) => q.t < 1);
    for (const w of words) w.t += dt; words = words.filter((w) => w.t < 0.9);
    for (const m of BUMPERS) m.hit = Math.max(0, m.hit - dt * 5);
    grow = Math.min(1, grow + dt / 1.1); if (S) S.gem = Math.max(0, S.gem - dt * 1.4);
  }

  // ---------- Desenho ----------
  const SKIES = THEMES.flatMap((q) => q.sky);
  const cardImg = { front: new Image(), back: new Image() };
  function loadPet(i) { const t = Cards.table(i); cardImg.front.src = t.front; cardImg.back.src = t.back; }
  let scale = 1, bg = false, lite = false, lamps = [], gemSpr = [], coinSpr = null, bumpSpr = [], ringSpr = []; const props = {};
  // O Coelho de cartola mora no centro da mesa.
  const img = new Image(); let faceSpr = null; img.onload = () => { if (bg) drawFace(); }; img.src = '../assets/plink-mascot.jpg';
  function drawFace() {
    faceSpr = sprite(72, (g) => { g.beginPath(); g.arc(0, 0, 35, 0, TAU); g.fillStyle = '#5a1f9a'; g.fill(); g.clip(); if (img.complete && img.naturalWidth) g.drawImage(img, 42, 0, 400, 400, -35, -35, 70, 70); });
  }
  function sprite(size, draw) {
    const c = document.createElement('canvas'); c.width = c.height = Math.ceil(size * scale);
    const g = c.getContext('2d'); g.scale(scale, scale); g.translate(size / 2, size / 2); draw(g); return c;
  }
  function resize() {
    const box = $('stage').getBoundingClientRect(); if (!box.width || !box.height) return;
    const k = Math.min(box.width / W, box.height / H), dpr = Math.min(lite ? 1.5 : 2.5, devicePixelRatio || 1);
    cv.style.width = `${W * k}px`; cv.style.height = `${H * k}px`;
    scale = k * dpr; cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
    gemSpr = GEM_COLORS.map(([m, l, d]) => sprite(64, (g) => {
      g.scale(1.6, 1.6);
      poly(g, [[-9, -14], [9, -14], [17, -4], [0, 16], [-17, -4]], '#fff'); poly(g, [[-8, -12], [8, -12], [14, -4], [0, 13], [-14, -4]], m);
      poly(g, [[-8, -12], [8, -12], [5, -4], [-5, -4]], l); poly(g, [[5, -4], [14, -4], [0, 13]], d); poly(g, [[-8, -12], [-5, -4], [-14, -4]], '#fff');
    }));
    coinSpr = sprite(24, (g) => { disc(g, 0, 0, 10.8, '#7a4408'); disc(g, 0, -0.4, 10, metal(g, 10)); disc(g, 0, 0, 7.8, '#b8700f'); disc(g, 0, 0.4, 7.4, '#f7bb2c'); cash(g, 0, 0.6, 0.62, '#8a4a08'); cash(g, 0, 0, 0.62, '#fff3b8'); disc(g, -4.6, -5.4, 1.5, '#fff'); });
    bumpSpr = [['#ff9aa8', '#e8274f', '#8a0a2c'], ['#9df5b4', '#19a854', '#05592c'], ['#a5dcff', '#2478e6', '#0c3a94']].flatMap(([l, m, d]) => [false, true].map((lit) => sprite(66, (g) => {   // pedra lapidada em aro de ouro
      disc(g, 0, 6, 25, 'rgba(28,6,48,.35)'); disc(g, 0, 0, 25, '#2b0a4a'); disc(g, 0, 0, 23.5, metal(g, 23)); disc(g, 0, 0, 18.5, '#7a4408');
      const at = (i, r) => [Math.cos((i + 0.5) * TAU / 8) * r, Math.sin((i + 0.5) * TAU / 8) * r];
      for (let i = 0; i < 8; i++) { const q = [at(i, 18), at(i + 1, 18), at(i + 1, 10), at(i, 10)], u = [d, m, d, m, l, m, l, m][(i + 6) % 8]; poly(g, q, lit ? (i % 2 ? '#fff' : '#ffe98a') : u); }
      poly(g, Array.from({ length: 8 }, (_, i) => at(i, 10.5)), lit ? '#fff' : m); poly(g, [at(4, 10.5), at(5, 10.5), at(6, 10.5), at(7, 3)], lit ? '#fff' : l);
      poly(g, [[-13, -15], [-11.6, -11.6], [-8, -10], [-11.6, -8.6], [-13, -5], [-14.4, -8.6], [-18, -10], [-14.4, -11.6]], '#fff');
    })));
    ringSpr = [0, 1, 2].map((tier) => sprite(112, (g) => {   // moedão do Coelho: prata, ouro, ouro com diamantes
      const M = tier ? undefined : ['#ffffff', '#d8dff0', '#99a5c4', '#59658a'], dark = tier ? '#9a5a0c' : '#4d5878';
      disc(g, 0, 4, 48, 'rgba(28,6,48,.35)'); disc(g, 0, 0, 49, '#2b0a4a'); disc(g, 0, 0, 47.5, metal(g, 47, M));
      g.strokeStyle = tier ? 'rgba(122,68,8,.6)' : 'rgba(60,70,110,.6)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 72; i++) { const a = i * TAU / 72; g.moveTo(Math.cos(a) * 44, Math.sin(a) * 44); g.lineTo(Math.cos(a) * 47.5, Math.sin(a) * 47.5); } g.stroke();
      disc(g, 0, 0, 43.5, dark); disc(g, 0, 0, 42.5, metal(g, 42, M));
      if (tier < 2) for (let i = 0; i < 36; i++) { const a = (i + 0.5) * TAU / 36; disc(g, Math.cos(a) * 39.6, Math.sin(a) * 39.6, 1.5, '#fff8d8'); }
      else for (let i = 0; i < 18; i++) { const a = (i + 0.5) * TAU / 18; g.save(); g.rotate(a); g.translate(0, -41); poly(g, [[-4.6, 0], [0, -4.6], [4.6, 0], [0, 4.6]], '#2b0a4a'); poly(g, [[-3.4, 0], [0, -3.4], [3.4, 0], [0, 3.4]], '#bfeaff'); poly(g, [[-3.4, 0], [0, -3.4], [0, 0]], '#fff'); g.restore(); }
      disc(g, 0, 0, 36.5, dark);
    }));
    for (const id of ['now', 'wait', 'r', 'g', 'b']) props[id] = sprite(30, (g) => { const gem = id.length === 1; disc(g, 0, 0, 13.5, '#2b0a4a'); disc(g, 0, 0, 11.4, gem ? '#fff3b8' : id === 'now' ? '#ffcf3a' : '#a9791c'); disc(g, 0, 0, 9, gem ? '#6a2bb0' : '#2b0a4a'); if (gem) Scene.jewel(g, 0, -0.3, 0.6, id); });   // soquetes do medalhão
    for (const id of ['safe', 'open']) props[id] = sprite(108, (g) => {   // porta de caixa-forte: aço, aro de ouro
      disc(g, 0, 0, 51.5, '#2b0a4a'); disc(g, 0, 0, 50, metal(g, 50)); disc(g, 0, 0, 45, '#7a4408');
      const q = g.createLinearGradient(-30, -44, 30, 44); (id === 'open' ? ['#fff8d8', '#ffcf3a', '#c9780e'] : ['#e8eefc', '#98a4c4', '#4d587c']).forEach((c, k) => q.addColorStop(k / 2, c)); disc(g, 0, 0, 43.5, q);
      if (id === 'open') { disc(g, 0, 0, 27, '#b8700f'); disc(g, 0, 0, 25, metal(g, 25)); cash(g, 0, 1.2, 2, '#8a4a08'); cash(g, 0, 0, 2, '#fff8d8'); return; }
      disc(g, 0, 0, 29.5, '#39426a'); disc(g, 0, 0, 28, '#6f7ba0'); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(-34, -27); g.lineTo(-12, -42); g.lineTo(36, 24); g.lineTo(18, 39); g.fill();
    });
    drawFace();
    lamps = THEMES.map((_, t) => sprite(20, (g) => Scene.bulb(g, t, true))); sky = null; bg = true;
  }
  // ---------- Cenário: uma tela pronta por estágio e nível; a nova sobe por cima da antiga depois de cada jackpot ----------
  const levelNow = () => (S ? S.won ? 3 : Scene.levelOf(S.act, S.rounds) : 3);
  let sky = null, old = null, grow = 1, paged = -1;
  function scenery(t, lv, build) {
    const at = S ? S.L.v : HOME.v, key = `${t}:${lv}:${at}:${cv.width}`; if (!bg || (sky && sky.key === key)) return;
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.scale(scale, scale);
    Scene.board(g, t, lv, SKIES[t * 2 + (lv ? 1 : 0)], THEMES[t].dark, WALLS.slice(-2), at); for (const [x, y] of BULBS) { g.save(); g.translate(x, y); Scene.bulb(g, t, false); g.restore(); } c.key = key;
    old = build && !REDUCED ? sky : null; grow = old ? 0 : 1; sky = c; if (paged !== t) Scene.page(paged = t);
  }
  const SHINE = [[172, 212], [228, 262], [96, 108], [303, 108], [214, 76], [31, 40], [369, 40], [58, 527], [342, 527], [11, 250], [389, 330]];   // onde o dourado cintila
  const BULBS = [];
  for (let x = 30; x <= 370; x += 34) BULBS.push([x, 5]);
  for (let y = 38; y <= 480; y += 34) BULBS.push([395, y]);
  for (let y = 480; y >= 38; y -= 34) BULBS.unshift([5, y]);

  function spr(s, x, y, size, k = 1) { ctx.drawImage(s, x - size * k / 2, y - size * k / 2, size * k, size * k); }
  function draw() {
    if (!bg) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); const place = S ? S.theme : save.stage; if (!sky || !S) scenery(place, levelNow());
    const z = S && focus ? zoom : 1, fx = focus ? focus.x : 200, fy = focus ? focus.y : 320;
    ctx.setTransform(z, 0, 0, z, fx * scale * (1 - z), fy * scale * (1 - z)); ctx.drawImage(old || sky, 0, 0);
    if (old) { const h = Math.round(cv.height * grow), y = cv.height - h; if (h > 0) ctx.drawImage(sky, 0, y, cv.width, h, 0, y, cv.width, h); if (grow >= 1) old = null; }
    ctx.setTransform(scale * z, 0, 0, scale * z, fx * scale * (1 - z) + (Math.random() - 0.5) * shake * scale, fy * scale * (1 - z) + (Math.random() - 0.5) * shake * scale);
    const open = S && S.open;
    const hot = open || (S && (S.turboT > 0 || S.tapT > 0 || S.hold > 0 || S.pet));
    const tick = Math.floor(clock * (REDUCED ? 1 : hot ? 9 : 3));
    if (!lite) Scene.ambient(ctx, place, levelNow(), REDUCED ? 3 : clock);
    if (old) { const y = H * (1 - grow); ctx.globalAlpha = 0.8; ctx.fillStyle = '#fff3b8'; ctx.fillRect(12, y - 3, W - 24, 5); ctx.globalAlpha = 0.25; ctx.fillRect(12, y - 3, W - 24, 26); ctx.globalAlpha = 1; for (let i = 0; i < 9; i++) Scene.spark(ctx, 24 + i * 44, y, 6 + Math.sin(clock * 30 + i * 2) * 5); }
    BULBS.forEach(([x, y], i) => { if ((i + tick) % 3 === 0) spr(lamps[place], x, y, 20); });   // as apagadas já estão no fundo
    if (!S) { drawVault(0, false); return; }

    for (const c of S.coinsOn) if (!c.dead) spr(coinSpr, c.x, c.y, 24);
    for (const m of BUMPERS) {
      spr(bumpSpr[BUMPERS.indexOf(m) % 3 * 2 + (m.hit > 0.2 ? 1 : 0)], m.x, m.y, 66, 1 + m.hit * 0.22);
    }
    OBS.draw(S.obs, ctx, S.theme); drawVault(S.pet ? 0 : S.fill, open);
    if (S.pet) { if (!S.pet.hide) drawPet(S.pet); if (!S.endT) M.draw(S, ctx); } else M.draw(S, ctx);
    ACTS.stones.draw(ctx);
    ctx.strokeStyle = '#fff';
    for (const q of rings) { ctx.globalAlpha = 1 - q.t; ctx.lineWidth = 10 * (1 - q.t) + 1; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 - (1 - q.t) ** 2), 0, TAU); ctx.stroke(); }
    for (const q of bolts) {
      if (q.t < 0) continue;
      ctx.globalAlpha = 1 - q.t; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(q.x, q.y);
      ctx.lineTo((q.x + q.x2) / 2 + 9, (q.y + q.y2) / 2 - 9); ctx.lineTo((q.x + q.x2) / 2 - 7, (q.y + q.y2) / 2 + 7); ctx.lineTo(q.x2, q.y2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (S.saveT > 0) { ctx.globalAlpha = S.saveT < 3 && tick % 2 ? 0.35 : 1; ctx.fillStyle = '#9be8ff'; ctx.beginPath(); ctx.roundRect(150, 622, 100, 7, 4); ctx.fill(); ctx.globalAlpha = 1; }

    if (!REDUCED) SHINE.forEach(([x, y], i) => { const k = Math.sin(clock * 2.2 + i * 1.9) ** 9 * 10; if (k > 0.6) poly(ctx, [[x, y - k], [x + k * 0.22, y - k * 0.22], [x + k, y], [x + k * 0.22, y + k * 0.22], [x, y + k], [x - k * 0.22, y + k * 0.22], [x - k, y], [x - k * 0.22, y - k * 0.22]], '#fff'); });
    ctx.lineCap = 'round';
    for (const f of flips) {
      const [tx, ty] = tip(f);
      for (const [w, c] of [[FR * 2 + 5, '#2b0a4a'], [FR * 2, '#c9780e'], [FR * 2 - 4, '#ffdc50'], [5, '#5a1f9a']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(tx, ty); ctx.stroke(); }
    }
    for (const p of parts) {
      if (p.coin) spr(coinSpr, p.x, p.y, 24, p.r / 9);
      else if (p.flat) { const z = p.flat + p.t * 7; ctx.globalAlpha = Math.min(1, (p.life - p.t) * 4); ctx.save(); ctx.translate(p.x + Math.sin(z) * 5, p.y); ctx.rotate(Math.sin(z * 0.6) * 0.9); ctx.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(z))); note(ctx, p.r, p.r * 0.5); ctx.restore(); ctx.globalAlpha = 1; }
      else { ctx.globalAlpha = 1 - p.t / p.life; disc(ctx, p.x, p.y, p.r, p.color); ctx.globalAlpha = 1; }
    }
    for (const f of flying) if (f.t > 0) { const e = f.t * f.t; spr(coinSpr, f.x + (VAULT.x - f.x) * e, f.y + (VAULT.y - f.y) * e, 24, 1.1 - e * 0.5); }
    ctx.textAlign = 'center'; ctx.font = '700 17px Fredoka, sans-serif'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    for (const f of floats) { ctx.globalAlpha = 1 - f.t / 0.8; ctx.strokeStyle = '#3a0d60'; ctx.fillStyle = '#fff'; ctx.strokeText(f.s, f.x, f.y - f.t * 40); ctx.fillText(f.s, f.x, f.y - f.t * 40); ctx.globalAlpha = 1; }
    if (S.action.draw) S.action.draw(ctx);
    drawBalls(tick);
    if (S.ready) {   // a bola espera o toque, pulsando
      const [x, y] = S.ready === 'vault' ? [VAULT.x, VAULT.y] : [378, 420], k = (clock * 1.3) % 1;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(x, y, 14 + k * 34, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
      drawBall(ctx, x, y, R + 2, skinOf(), false);
    }
    if (S.tapT > 0) {
      ctx.fillStyle = 'rgba(43,10,74,.6)'; ctx.fillRect(-20, -20, W + 40, H + 40);
      drawVault(0, true);
      for (const p of parts) if (p.coin) spr(coinSpr, p.x, p.y, 24, p.r / 9);
      ctx.lineWidth = 12; ctx.strokeStyle = '#2b0a4a'; ctx.fillStyle = '#fff';
      const k = 1 + (REDUCED ? 0 : Math.sin(clock * 22) * 0.05);
      ctx.save(); ctx.translate(200, 420); ctx.scale(k, k); ctx.font = '700 44px Fredoka, sans-serif'; ctx.fillStyle = '#ffdc50'; ctx.strokeText('TOQUE RÁPIDO!', 0, 0); ctx.fillText('TOQUE RÁPIDO!', 0, 0); ctx.restore();
      ctx.fillStyle = '#3a0d60'; ctx.beginPath(); ctx.roundRect(60, 446, 280, 30, 15); ctx.fill();
      ctx.fillStyle = '#f7bb2c'; ctx.beginPath(); ctx.roundRect(65, 451, Math.max(20, 270 * S.taps / TUNE.tapMax), 20, 10); ctx.fill();
    }
    if (flash > 0) { ctx.globalAlpha = Math.min(1, flash) * 0.6; ctx.fillStyle = '#fff'; ctx.fillRect(-60, -60, W + 120, H + 120); ctx.globalAlpha = 1; }
    drawWords();
  }
  function drawWords() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const w of words) {
      const k = REDUCED ? 1 : w.t < 0.1 ? 0.4 + w.t * 9 : 1.3 - Math.min(0.3, (w.t - 0.1) * 3);
      ctx.save(); ctx.globalAlpha = Math.min(1, (0.9 - w.t) * 4); ctx.translate(w.x, w.y - w.t * 14); ctx.rotate(w.rot * 0.6); ctx.scale(k, k);
      ctx.font = `700 ${w.size}px Fredoka, sans-serif`; const fit = Math.min(1, 330 / ctx.measureText(w.txt).width); ctx.scale(fit, fit); const q = ctx.createLinearGradient(0, -w.size * 0.75, 0, w.size * 0.1); q.addColorStop(0, '#fff'); q.addColorStop(0.45, w.color === '#fff' ? '#ffe98a' : w.color); q.addColorStop(1, w.color === '#fff' || w.color === '#ffe98a' ? '#c9780e' : w.color);
      for (const [z, k] of [[0.42, '#2b0a4a'], [0.16, '#a8460a']]) { ctx.lineWidth = w.size * z; ctx.strokeStyle = k; ctx.strokeText(w.txt, 0, 0); } ctx.fillStyle = q; ctx.fillText(w.txt, 0, 0); ctx.restore();
    }
  }
  // Bolas da loja: só aparência. Em chamas, todas ficam douradas.
  const skinOf = () => meta.SKINS[meta.m.skin];
  function drawBall(g, x, y, r, q, hot) {
    disc(g, x, y, r + 2, hot ? '#2b0a4a' : q.rim || '#2b0a4a');
    if (hot) { disc(g, x, y, r, '#ffd54a'); disc(g, x + 1.5, y + 2, r - 3, '#ff9f1a'); disc(g, x - r / 3, y - r / 3, r / 3, '#fff'); return; }
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.fillStyle = q.main; g.fillRect(x - r, y - r, r * 2, r * 2);
    const spin = clock * 4, wedge = (n, f) => { for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, spin + i * TAU / n, spin + (i + 1) * TAU / n); g.fillStyle = f(i); g.fill(); } };
    if (q.kind === 'diamond') { wedge(8, (i) => ['#ffffff', '#9fd0f2', '#d9f0ff', '#6fb0de'][i % 4]); disc(g, x, y, r * 0.45, '#eaf7ff'); }
    else if (q.kind === 'rainbow') wedge(6, (i) => ['#ff5a6e', '#ffb02e', '#ffe95a', '#4be08a', '#4ab8ff', '#b06aff'][i]);
    else disc(g, x + r * 0.17, y + r * 0.22, r * 0.68, q.shade);
    if (q.kind === 'eight') { disc(g, x, y, r * 0.52, '#fff'); g.fillStyle = '#120620'; g.font = `700 ${r * 0.95}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('8', x, y + r * 0.06); g.textBaseline = 'alphabetic'; }
    if (q.kind === 'ring') { g.strokeStyle = q.main; g.lineWidth = r * 0.22; g.beginPath(); g.arc(x, y, r * 0.42, 0, TAU); g.stroke(); }
    if (q.kind === 'tiger') { g.strokeStyle = '#2a1744'; g.lineWidth = r * 0.2; g.lineCap = 'round'; for (const k of [-0.55, 0, 0.55]) { g.beginPath(); g.moveTo(x + k * r, y - r); g.quadraticCurveTo(x + (k + 0.25) * r, y - r * 0.4, x + k * r, y); g.stroke(); } }
    g.restore(); disc(g, x - r / 3, y - r / 3, r * 0.28, '#fff');
  }
  const pics = {};
  function ballPic(i) {
    if (pics[i]) return pics[i]; const c = document.createElement('canvas'); c.width = c.height = 120; const g = c.getContext('2d'); g.scale(120 / 26, 120 / 26); const t = clock; clock = 0; drawBall(g, 13, 13, 10, meta.SKINS[i], false); clock = t; return (pics[i] = c.toDataURL());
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
        if (q) { const z = (q.r || 14) + 10 + Math.sin(clock * 14) * 3; ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(q.x, q.y, z, clock * 3 + i * TAU / 4, clock * 3 + i * TAU / 4 + 1); ctx.stroke(); } }
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(b.x, b.y, 22, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - aim.t / TUNE.aimMax)); ctx.stroke();
      }
    }
    for (const b of S.balls) {
      if (b === S.held) continue;
      const R = size(b) * (b.rail ? 1.2 : 1), comet = b.comet > 0, fire = comet || hot;
      b.trail.forEach(([x, y], i) => { const n = b.trail.length; ctx.globalAlpha = i / n * (fire ? 0.85 : 0.45); disc(ctx, x, y, R * i / n * (comet ? 1.5 : fire ? 1.25 : 1), fire ? ['#ff3d5f', '#ff9f1a', '#ffe98a'][Math.min(2, Math.floor(i / n * 3))] : skinOf().trail); }); ctx.globalAlpha = 1;
      if (S.mark > 0) { ctx.globalAlpha = Math.min(1, S.mark * 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(b.x, b.y, 18 + ((S.mark * 2) % 1) * 22, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      drawBall(ctx, b.x, b.y, R, skinOf(), fire);
    }
  }
  // A carta que saiu do cofre: verso para cima, gira a cada avanço e só vira quando é conquistada.
  function drawPet(q) {
    const k = LIST[S.prize], done = S.caught ? Math.min(1, (2.2 - S.endT) * 2.2) : 0, grow = Math.min(1, 0.2 + q.t * 2), z = grow * (1 + q.hit * 0.15 + done * 1.2);
    const turn = S.caught ? done * Math.PI * 3 : (1 - (1 - q.spin) ** 2) * TAU * Math.sign(q.spin), cos = Math.cos(turn), face = S.caught && cos < 0;
    const glow = ['#fff', '#a8f3ff', '#dfe8ff', '#ffd54a'][k.rarity];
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
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r + 20 + Math.sin(clock * 8) * 4, a, a + 0.26); ctx.fillStyle = '#ffe98a'; ctx.fill();
    }
    const lv = levelNow(), k = r / 36;
    spr(ringSpr[lv ? lv === 3 ? 2 : 1 : 0], x, y, 112, k);
    if (faceSpr) spr(faceSpr, x, y, 72, (r - 7) / 36 * (open && !REDUCED ? 1 + Math.sin(clock * 16) * 0.05 : 1));
    ctx.lineCap = 'butt'; ctx.lineWidth = 7; ctx.strokeStyle = '#2b0a4a'; ctx.beginPath(); ctx.arc(x, y, r - 4, 0, TAU); ctx.stroke();
    ctx.lineCap = 'butt'; ctx.lineWidth = 5; ctx.strokeStyle = '#4dff6a'; ctx.beginPath(); ctx.arc(x, y, r - 4, -Math.PI / 2, -Math.PI / 2 + TAU * (open ? S.tapT > 0 ? S.tapT / TUNE.tapTime : 1 : charge)); ctx.stroke();
    if (S) for (let i = 0; i < S.rounds; i++) {   // vazio com número, aceso com joia; o da vez pulsa
      const a = Math.PI / 2 - (i - (S.rounds - 1) / 2) * 0.6, sx = x + Math.cos(a) * 43 * k, sy = y + Math.sin(a) * 43 * k, done = i < S.act, now = i === S.act, z = k * (done && i === S.act - 1 ? 1 + S.gem * 1.6 : now && !REDUCED ? 1 + Math.max(0, Math.sin(clock * 5)) * 0.12 : 1);
      spr(props[done ? 'rgb'[i] : now ? 'now' : 'wait'], sx, sy, 30, z);
      if (!done) { ctx.fillStyle = now ? '#fff3b8' : '#b79ad6'; ctx.textAlign = 'center'; ctx.font = `700 ${14 * z}px Fredoka, sans-serif`; ctx.fillText(i + 1, sx, sy + 5 * z); }
    }
  }

  // O que as mecânicas podem usar do núcleo.
  const API = {
    W, VAULT, TAU, BUMPERS, GEMS: GEM_COLORS, get S() { return S; }, clock: () => clock,
    hit, gain, quake, blink, used: () => { S.uses++; }, word, burst, circle, rect, size, sound, power: usePower, fire, disc, notes: (x, y, n) => notes(n, x, y), spr: (id, x, y, k) => spr(props[id], x, y, 108, k),
    ring: (x, y, r) => rings.push({ x, y, t: 0, r }), mark: (t) => { S.mark = Math.max(S.mark, t); }, freeze: (t) => { S.freeze = Math.max(S.freeze, t); },
    lockSound: (n) => { Sfx.place(); Sfx.pegHit(n * 3); }, fanfare: () => Sfx.jackpot(),
    coin: (x, y, k) => spr(coinSpr, x, y, 24, k), gem: (c, x, y, k) => spr(gemSpr[c], x, y, 40, k), poly: (pts, f) => poly(ctx, pts, f),
    coinPop: (x, y, n = 1) => { for (let i = 0; i < n && parts.length < 420; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2, v = 90 + Math.random() * (n > 1 ? 260 : 90); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.35 + Math.random() * 0.35, coin: true, r: 6 + Math.random() * 3 }); } },
    star: (x, y, r, f = '#2b0a4a') => poly(ctx, Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), f),
    free: (x, y, r) => Math.hypot(x - S.L.v[0], y - S.L.v[1]) > r + 50 && ![...BUMPERS, ...S.obs, ...[...(S.L.g || []), ...(S.L.s || [])].map(([x, y]) => ({ x, y, r: 45 })), ...(S.L.r || []).filter((q) => q[0] !== 'M').map((q) => ({ x: q[1], y: q[2], r: 27 }))].some((q) => Math.hypot(q.x - x, q.y - y) < r + (q.r || 14)), touch: (o, b, r) => OBS.touch(o, b, r),
    petHit, caught, targets, ball: () => dashBall(), place: () => Sfx.place(), tick: () => Sfx.tick(), gemSound: (n) => Sfx.gem(n), hurt: () => Sfx.hurt(), empty: () => pop('dash'),
    bolt: (x, y, x2, y2) => { bolts.push({ x, y, x2, y2, t: 0 }); },
    lock(x, y, open) {
      ctx.lineCap = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#2b0a4a'; const up = open ? 5 : 0;
      for (const [w, c] of [[9, '#2b0a4a'], [4, '#fff']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, y - 7 - up, 6, Math.PI, open ? TAU * 0.92 : TAU); ctx.stroke(); }
      ctx.fillStyle = '#2b0a4a'; ctx.beginPath(); ctx.roundRect(x - 12, y - 7, 24, 19, 5); ctx.fill(); ctx.fillStyle = open ? '#2ed573' : '#f7bb2c'; ctx.beginPath(); ctx.roundRect(x - 9, y - 4, 18, 13, 3); ctx.fill();
    },
    piece(i, x, y) { const im = cardImg.front; if (im.complete && im.naturalWidth) { const k = im.naturalWidth / 100; ctx.drawImage(im, 0, (i * 46.6) * k, 100 * k, 46.6 * k, x - 31, y - 14.5, 62, 29); } }
  };
  const OBS = Obstacles(API), MODES = Modes(API), ACTS = Actions(API);

  const ui = Screens({
    save, persist, meta, MODES, ACTS, REDUCED, newsOf, level, start, extraBall, endPhase, quit, ballPic,
    toMenu() { mode = 'menu'; S = null; place({ ob: '' }); showReady(); }, resume() { mode = 'play'; ui.hide(); }, wipe() { localStorage.removeItem(SAVE); location.reload(); }
  });

  // ---------- Loop ----------
  let prev = 0, avg = 16, seen = 0;
  // Aparelho que não acompanha: modo leve, sem efeitos de fundo e com menos pixels.
  function pace(ms) { if (lite || mode !== 'play' || ms > 250) return; avg += (ms - avg) * 0.02; if (++seen > 150 && avg > 25) { lite = true; resize(); } }
  function loop(t) { const ms = t - prev || 0, dt = Math.min(0.034, ms / 1000); prev = t; pace(ms); step(dt); draw(); requestAnimationFrame(loop); }
  new ResizeObserver(resize).observe($('stage'));
  resize(); ui.home(); document.fonts?.ready.then(() => { delete pics[4]; });
  const test = new URLSearchParams(location.search).has('teste');
  if (test) window.__pj = { vault: () => VAULT, round(r) { S.act = r; round(); S.glide = null; VAULT.x = S.L.v[0]; VAULT.y = S.L.v[1]; }, power: usePower, save, finish, target, targets, releaseBall, ui, meta, MODES, ACTS, dashBall, tap, start, step, press, dash, draw, flips, get S() { return S; }, get mode() { return mode; }, get lite() { return lite; }, pace };
  if (!test) requestAnimationFrame(loop);
  history.pushState(1, ''); addEventListener('popstate', () => {
    if (mode === 'play') pause(); else if (!ui.back(mode)) { history.back(); return; }
    history.pushState(1, '');
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
