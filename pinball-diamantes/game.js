// Pinball Diamantes: núcleo (pinball, cofre, fases). Peças: blocks.js. Fases: levels.js. Economia: meta.js. Telas: screens.js.
(() => {
  const $ = (id) => document.getElementById(id);
  const W = 400, H = 640, R = 7.5, TAU = Math.PI * 2;
  const VAULT = { x: 200, y: 238, r: 29 };
  const SAVE = 'pinball_diamantes_v1';   // trocar o número zera o progresso de todos

  // ---------- Ajustes de duração e dificuldade ----------
  const TUNE = {
    ballSave: 9,       // segundos em que a bola perdida volta de graça
    gemSave: 6,        // cada diamante protege a bola por mais alguns segundos
    rage: 35,          // depois deste tempo na rodada, e 6 s sem diamante, qualquer batida quebra tudo, até aço
    help: 40,          // segundos sem diamante até o Coelho soltar um: nenhuma fase fica sem fim
    assist: 0.6,       // quanto o flipper corrige a mira para um diamante próximo (0 desliga)
    tapTime: 2.8,      // duração do toque rápido no jackpot
    tapMax: 16,        // toques para o jackpot máximo
    turbo: 5,
    hold: 1.25,        // pausa após o jackpot: os efeitos somem antes de a bola voltar
    gravity: 600
  };

  const { THEMES, LIST, RARITY } = Cards;
  const { disc, poly, metal, cash, note } = Scene;
  const WORDS = ['Boa!', 'Ótimo!', 'Incrível!', 'Que lucro!', 'Tá rico!', 'Que fortuna!', 'Milionário!', 'MAGNATA!'];
  const HOME = [200, 238];
  const { PER } = Levels;
  const WALLS = [
    [10, 80, 10, 490], [390, 80, 390, 490], [80, 10, 320, 10],
    [10, 80, 30, 38], [30, 38, 80, 10], [390, 80, 370, 38], [370, 38, 320, 10],
    [10, 490, 118, 570], [390, 490, 282, 570]
  ];

  // ---------- Dados salvos ----------
  // own[i]: cópias da carta; done[estágio]: fases vencidas; miss[carta]: fugas seguidas; runs e votes: dados do teste por combinação.
  let save = { stage: 0, phase: 0, done: {}, all: false, own: {}, miss: {}, eq: null, lab: 'bloco', runs: [], votes: {} };
  try {
    save = { ...save, ...JSON.parse(localStorage.getItem(SAVE) || '{}') };
  } catch (_) {}
  const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (_) {} };

  // Movimento mínimo: pedido pelo aparelho ou ligado em Teste.
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches || !!save.still; document.documentElement.classList.toggle('still', REDUCED);
  const meta = Meta(save, persist);

  // ---------- Estado ----------
  const flips = [
    { x: 118, y: 572, dir: 1, a: 0.46, on: false, w: 0 },
    { x: 282, y: 572, dir: -1, a: 0.46, on: false, w: 0 }
  ];
  const FL = 70, FR = 7.5, REST = 0.46, UP = -0.5;
  let S = null, mode = 'menu';
  let parts = [], floats = [], flying = [], rings = [], bolts = [], words = [], clock = 0;

  // O Coelho muda de lugar a cada fase. Depois de um jackpot, desliza até o lugar novo.
  function place(q, glide) {
    const [x, y] = q.v || HOME; if (S) { S.v = [x, y]; if (q.tab) S.tab = TAB.make(q); S.glide = glide ? [VAULT.x, VAULT.y] : null; }
    if (!glide) { VAULT.x = x; VAULT.y = y; }
  }
  function start(lab = false) {
    meta.refresh(); const lv = lab ? meta.RULES.levels[0] : meta.level(), boost = lab ? 0 : Math.min(3, meta.m.streak);
    const st = save.stage, ph = lab ? 4 : save.phase, P = lab ? { plan: [0, 1].map(() => Levels.any(save.lab)), card: st * 6 + Math.floor(Math.random() * 6), boss: false } : Levels.phase(st, ph), list = P.plan;
    S = {
      lab, stage: st, theme: st, phase: ph, boss: P.boss, plan: list, rounds: list.length, key: [...new Set(list.map((q) => q.t))].join(' '), prize: P.card, act: 0, score: 0, combo: 0, comboT: 0, mult: 1,
      ballsLeft: lv.balls - 1, balls: [], launchT: 0.7, saveT: 0, time: 0, roundT: 0,
       goals: [], pot: 0, openT: 0, gems: 0, broken: 0, fill: 0, open: false, slow: 0, hold: 0, ease: 0, mark: 0, rage: false, ready: '', readyT: 0, intro: null, tapT: 0, taps: 0, turboT: 0, freeze: 0, endT: 0, won: false,
      pet: null, caught: false, mega: 0, gem: 0, lv, boost, top: 1, shown: 0, launched: false, cont: false, sum: null
    };
    parts = []; floats = []; flying = []; rings = []; bolts = []; words = [];
    round(); sky = null; scenery(S.theme, 0);
    // Vitórias seguidas: o primeiro cofre já começa com diamantes.
    for (let n = Math.ceil(total() * meta.RULES.streakFill[boost]), i = 0; n > 0; n--, i++) { const q = S.goals[i % S.goals.length]; if (q.got < q.n - 1) q.got++; } S.fill = share();
    flips.forEach((f) => { f.on = false; f.a = REST; });
    mode = 'play';
    ui.hide(); if (!window.__noHud) { $('prize').textContent = lv.x > 1 ? `×${lv.x}` : ''; $('prize').setAttribute('aria-label', lv.x > 1 ? `${lv.name}, prêmio ×${lv.x}` : ''); }
    banner(lab ? 'Laboratório' : S.boss ? 'Fase final!' : `${THEMES[st].name} ${ph + 1}`);
    hud();
  }
  const total = () => S.goals.reduce((a, q) => a + q.n, 0), share = () => S.goals.reduce((a, q) => a + q.got, 0) / total(), missing = () => S.goals.reduce((a, q) => a + q.n - q.got, 0);
  function round() {
    const spec = S.plan[S.act]; M.init(S, spec); place(spec, S.act > 0); S.goals = spec.need.map((q) => ({ ...q, got: 0 })); S.pot = 1000 * (S.act + 1); S.dry = 0;
    const left = S.rounds - S.act, b = Scene.BUILD[S.theme], what = S.prize < 0 ? 'vencer a fase' : 'ganhar a carta', where = (q) => Levels.place(q, spec);
    S.intro = S.act ? { title: `Jackpot ${S.act} de ${S.rounds}!`, built: `${b[Scene.levelOf(S.act - 1, S.rounds)]} virou ${b[levelNow()]}. Próxima mesa: ${spec.name}`, need: S.goals, where, goal: `${left > 1 ? `Faltam ${left} jackpots` : 'Falta 1 jackpot'} para ${what}.` }
      : { title: spec.name, small: S.lab ? M.MATS[spec.t].name : `${THEMES[S.stage].name} ${S.phase + 1}`, need: S.goals, where, news: S.lab ? '' : newsOf(S.stage, S.phase), goal: left > 1 ? `Pegue os diamantes. São ${left} jackpots para ${what}.` : `Pegue os diamantes, abra o cofre e ${S.prize < 0 ? 'vença a fase' : 'ganhe a carta'}.` };
    S.fill = 0; S.open = false; S.rage = false; S.roundT = 0;
  }
  const newsOf = (st, ph) => Levels.news(st, ph, M.MATS);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // A proteção vale uma vez por bola: a relançada de graça não ganha outra.
  // A bola sempre espera um toque para voltar: no lançamento, na perda e depois do jackpot.
  function wait(kind) { S.ready = kind; S.readyT = 0; showReady(); }
  function releaseBall() {
    if (!S.ready || S.readyT < (S.ready === 'vault' ? 0.35 : 0.12)) return;
    const k = S.ready; S.ready = ''; S.intro = null; showReady();
    if (k === 'vault') { giveBack(); return; }
    if (!S.launched) { S.launched = true; if (S.boost) banner(`Sequência ${meta.m.streak}: bônus!`); if (S.boost === 3) fire(4); }
    launch();
  }
  function launch() {
    const R = S.tab.side; S.balls.push({ x: R ? 378 : 22, y: 400, vx: (R ? -1 : 1) * (20 + Math.random() * 40), vy: -860, trail: [], still: 0, ghost: 0 });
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
    if (points >= 60 && !quiet && floats.length < 4) floats.push({ x, y, t: 0, s: `+${points * m}` });
    if (!quiet) sound(S.combo % 10);
  }
  // A câmera nunca se mexe: sem tremor, zoom ou clarão (davam enjoo). O impacto aparece na própria peça e na vibração.
  // Diamante solto: voa para o cofre, aumenta o jackpot e, se a fase pede a cor, conta para abrir.
  function collect(c, x, y) {
    S.gems++; S.pot += 250; S.dry = 0; if (!S.pet) { S.saveT = Math.max(S.saveT, TUNE.gemSave); S.saved = false; } flying.push({ x, y, t: 0, c }); hit(100, x, y, true); Sfx.gem(Math.min(10, S.goals.reduce((a, q) => a + q.got, 0)));
    const q = S.goals.find((z) => z.c === c && z.got < z.n); if (!q || S.open || S.pet) return;
    q.got++; S.fill = share(); q.pop = true;
    if (S.fill < 1) { const n = missing(); if (n === 1 && total() > 3) banner('Falta 1 diamante!'); return; }
    S.open = true; S.freeze = 0.12; S.slow = 0.5; S.later = []; coinsOut(16, 260); banner('Cofre aberto!'); Sfx.seal(5);
  }
  // Força da carta em uso: raridade + nível.
  const level = (i) => Cards.levelOf(save.own[i] || 0);
  const strength = (i) => (i == null ? 1 : LIST[i].rarity + level(i));
  function usePower(x, y) {
    const i = save.eq, n = strength(i), t = i == null ? 1 : LIST[i].theme;
    word(`${THEMES[t].power}!`, 200, 470, 34); Sfx.upgrade(); rings.push({ x, y, t: 0, r: 60 });
    if (t === 0) { S.saveT = Math.max(S.saveT, 8 + n * 2); S.saved = false; }
    if (t === 1) { rings.push({ x, y, t: 0, r: 60 + n * 8 }); M.blast(S, x, y, 60 + n * 8); }
    if (t === 2) fire(2 + n * 0.5);
    if (t === 3) zap(Math.ceil(n / 2), x, y);
    if (t === 4) { coinsOut(40, 330); S.pot += 500 * n; }
  }
  const fire = (t) => { S.turboT = Math.max(S.turboT, t); S.saveT = Math.max(S.saveT, t); S.saved = false; };
  function zap(n, x, y) {
    shuffle(targets().slice()).slice(0, n).forEach((q, i) => { bolts.push({ x, y, x2: q.x, y2: q.y, t: -i * 0.25 }); aimed(q); });
    Sfx.burst();
  }
  function word(txt, x, y, size, color = '#fff') { words = words.filter((w) => Math.abs(w.y - y) > 60); words.push({ txt, x, y, size, color, t: 0, rot: 0 }); if (words.length > 2) words.shift(); }

  // Bola entrou no cofre: o jogador toca rápido para aumentar o prêmio.
  function enterVault(b) {
    S.slow = 0; S.open = false; S.tapT = TUNE.tapTime; S.taps = 0; S.held = b;
    b.x = VAULT.x; b.y = VAULT.y; b.vx = b.vy = 0; b.trail = [];
    $('banner').classList.remove('on'); Sfx.seal(3);
  }
  function tap() {
    if (mode !== 'play' || !(S.tapT > 0) || S.taps >= TUNE.tapMax) return;
    S.taps++; S.pot = Math.round(S.pot * 1.06 / 10) * 10;
    coinsOut(5, 240); Sfx.pegHit(Math.min(9, S.taps >> 1));
    // Elogio a cada dois toques, cada vez maior e mais quente.
    const lv = Math.min(WORDS.length, Math.ceil(S.taps / 2)) - 1;
    if (S.taps % 2) { words = []; word(WORDS[lv], 200, VAULT.y > 250 ? VAULT.y - 90 : 372, 30 + lv * 2, ['#fff', '#a8f3ff', '#7dffb0', '#ffe98a', '#f7bb2c', '#ff9f1a', '#ff8fc0', '#ffe98a'][lv]); }
    if (S.taps >= TUNE.tapMax) S.tapT = Math.min(S.tapT, 0.5);
  }
  function coinsOut(n, v0) {
    for (let i = 0; i < Math.ceil(n * 0.2) && parts.length < 60; i++) {
      const a = Math.random() * TAU, v = v0 * (0.4 + Math.random());
      parts.push({ x: VAULT.x, y: VAULT.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, t: 0, life: 0.55 + Math.random() * 0.55, coin: true, r: 6 + Math.random() * 6 });
    }
  }
  const notes = (n, x = VAULT.x, y = VAULT.y) => { for (let i = 0; i < Math.ceil(n * 0.12) && parts.length < 60; i++) { const a = Math.random() * TAU, v = 90 + Math.random() * 200; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 220, t: 0, life: 1.1 + Math.random() * 0.9, r: 9 + Math.random() * 5, flat: 1 + Math.random() * 9 }); } };
  function jackpot() {
    const b = S.held, max = S.taps >= TUNE.tapMax, final = S.act === S.rounds - 1;
    S.tapT = 0; S.hold = TUNE.hold; S.final = final;
    S.score += S.pot; S.freeze = 0.25;
    banner(max ? 'MEGA JACKPOT!' : 'JACKPOT!'); S.gem = 1; Sfx.jackpot(); pop('acts');
    notes(max ? 110 : 60); coinsOut(max ? 130 : 60, 380); rings.push({ x: VAULT.x, y: VAULT.y, t: 0, r: 120 });
    S.act++; S.saved = false; S.mega += max ? 1 : 0; S.balls = [b]; b.x = VAULT.x; b.y = VAULT.y; b.vx = b.vy = 0;
    if (final) S.won = true; else round();
    scenery(S.theme, levelNow(), true); word(final ? S.prize < 0 ? 'Fase vencida!' : 'Carta liberada!' : `${S.act} de ${S.rounds}`, 200, VAULT.y > 280 ? 200 : 400, final ? 40 : 54, '#ffe98a');
  }
  // Os efeitos já sumiram: o cofre devolve a bola devagar, com destaque, para ninguém perdê-la de vista.
  function giveBack() {
    const b = S.held; S.held = null; S.hold = 0; parts = parts.filter((p) => !p.coin);
    b.x = 200; b.y = 440; b.vx = (Math.random() < 0.5 ? -1 : 1) * 120; b.vy = -560; b.trail = []; b.ghost = 0;
    S.ease = 1.3; S.mark = 2; rings.push({ x: b.x, y: b.y, t: 0, r: 70 }); Sfx.place();
    if (!S.final) { S.turboT = TUNE.turbo; S.saveT = Math.max(S.saveT, 9); S.saved = false; return; }
    const id = S.prize, k = LIST[id];
    loadPet(id);
    S.pet = { x: VAULT.x, y: VAULT.y, t: 0, left: M.time, miss: S.lab ? 0 : Math.min(3, save.miss[id] || 0), hit: 0, spin: 0, cd: 0 };
    M.capture(S, S.pet); S.tab = TAB.clear(S.tab, S.pet.x, S.pet.y);
    banner('Ganhe a carta!'); word(k.rarity ? `Carta ${RARITY[k.rarity].name.toLowerCase()}!` : 'Carta comum!', 200, 470, 34, ['#fff', '#a8f3ff', '#dfe8ff', '#ffd54a'][k.rarity]);
  }
  // Avanço na captura (cadeado, empurrão, pedaço).
  function petHit(txt) {
    const q = S.pet; if (S.endT) return;
    q.hit = 1; q.spin = 1; S.freeze = 0.06; burst(q.x, q.y, '#ffd54a', 12); hit(400, q.x, q.y - 40); Sfx.burst(); if (txt) word(txt, 200, 470, 32);
  }
  function caught() {
    if (S.endT || S.caught) return;
    S.caught = true; S.endT = 2.2; words = []; banner('Carta conquistada!'); Sfx.card(); Sfx.jackpot(); notes(80); coinsOut(50, 340);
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
  const size = () => R;
  const targets = () => (S.open ? [VAULT] : S.pet ? M.targets(S) : TAB.targets(S, S.tab, M.targets(S)));
  const aimed = (q) => (q.part ? TAB.strike(S, S.tab, q) : M.strike(S, q)), all = () => (S && S.tab ? [...flips, ...S.tab.flips] : flips);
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
  const tip = (f) => [f.x + Math.cos(f.a) * (f.len || FL) * f.dir, f.y + Math.sin(f.a) * (f.len || FL)];

  // Ajuda de mira: o tiro que já ia perto de um diamante pedido vira um pouco na direção dele.
  // Depois de alguns segundos sem achar nenhum, a ajuda cresce e o tiro sai mais forte: ninguém fica preso no último diamante.
  function assist(b) {
    const lost = S.dry > 7, v = Math.max(Math.hypot(b.vx, b.vy), lost ? 820 : 560); if (b.vy > -160 || S.open || !TUNE.assist) return;
    const now = Math.atan2(b.vx, -b.vy), L = targets().filter((q) => S.pet || TAB.sees(S.tab, b.x, b.y, q.x, q.y)).map((q) => Math.atan2(q.x - b.x, b.y - q.y) - now).filter((a) => Math.abs(a) < (lost ? 0.8 : 0.3)).sort((a, c) => Math.abs(a) - Math.abs(c));
    const a = now + (L.length ? L[0] * (lost ? 0.9 : TUNE.assist) : 0); b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v;
  }
  function sub(dt) {
    for (const f of all()) {
      const target = f.on ? UP : REST, max = (f.on ? 19 : 11) * dt, old = f.a;
      f.a += Math.max(-max, Math.min(max, target - f.a));
      f.w = (f.a - old) / dt;
    }
    for (const b of S.balls) {
      if (b === S.held || TAB.carry(S, b, dt)) continue;
      b.vy += TUNE.gravity * dt; const sp = Math.hypot(b.vx, b.vy), cap = 920; b.ghost = Math.max(0, (b.ghost || 0) - dt);
      if (sp > cap) { b.vx *= cap / sp; b.vy *= cap / sp; }
      b.x += b.vx * dt; b.y += b.vy * dt;

      for (const [ax, ay, bx, by] of WALLS) {
        const [qx, qy] = nearest(b.x, b.y, ax, ay, bx, by), dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy);
        if (d < R && d > 0) { b.x = qx + dx / d * R; b.y = qy + dy / d * R; bounce(b, dx / d, dy / d, 0.45); }
      }
      if (b.y < 490) b.x = Math.max(10 + R, Math.min(W - 10 - R, b.x));
      b.y = Math.max(10 + R, b.y);

      for (const f of all()) {
        const [tx, ty] = tip(f), [qx, qy] = nearest(b.x, b.y, f.x, f.y, tx, ty);
        const dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy);
        if (d >= R + FR || d === 0) continue;
        const nx = dx / d, ny = dy / d, w = f.w * f.dir;
        const sx = -(qy - f.y) * w, sy = (qx - f.x) * w;
        b.x = qx + nx * (R + FR); b.y = qy + ny * (R + FR);
        b.vx -= sx; b.vy -= sy; bounce(b, nx, ny, 0.3); b.vx += sx; b.vy += sy; if (f.on && !b.aided) { b.aided = 0.25; assist(b); }
      }
      if (!S.endT) TAB.ball(S, S.tab, b, dt); if (b.rail || b.hole) continue;
      if (!S.open && !S.endT && !b.ghost) M.ball(S, b, S.turboT > 0);
      if (S.open) {   // cofre aberto puxa a bola que passa perto, cada vez de mais longe
        const far = 170 + Math.max(0, S.openT - 5) * 40;
        const dx = VAULT.x - b.x, dy = VAULT.y - b.y, d = Math.hypot(dx, dy);
        if (S.openT > 9) b.ghost = 0.1;   // demorou: vem por cima das barreiras
        if (d < far && d > 1 && (S.openT > 9 || TAB.sees(S.tab, b.x, b.y, VAULT.x, VAULT.y))) { b.vx += dx / d * 1700 * dt; b.vy += dy / d * 1700 * dt; }
      }
      if (!S.pet && circle(b, VAULT, 0.6, 330)) {
        if (S.open) { enterVault(b); return; }
        hit(50, VAULT.x, VAULT.y - 44); burst(b.x, b.y, '#ffd54a', 5);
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
    const g = (S.slow > 0 ? 0.3 : S.ease > 0 ? 1 - S.ease * 0.45 : 1) * dt;

    if (S.tapT > 0) { S.tapT -= dt; if (S.tapT <= 0) jackpot(); hud(); return; }
    if (S.hold > 0) { S.hold -= dt; if (S.glide) { const k = Math.min(1, Math.max(0, 1.15 - S.hold / TUNE.hold)), e = k * k * (3 - 2 * k), [x, y] = S.glide; VAULT.x = x + (S.v[0] - x) * e; VAULT.y = y + (S.v[1] - y) * e; if (S.hold <= 0) S.glide = null; } M.step(S, dt); if (S.hold <= 0 && S.final && S.prize < 0) { S.endT = 0.5; hud(); return; } if (S.hold <= 0) { parts = parts.filter((p) => !p.coin); if (S.final) { const b = Scene.BUILD[S.theme]; S.intro = { title: 'Agora, a carta!', built: `${b[Scene.levelOf(S.rounds - 1, S.rounds)]} virou ${b[3]}`, how: M.goal }; } wait('vault'); } hud(); return; }
    if (S.ready) { S.readyT += dt; M.step(S, dt); hud(); return; }
    S.mark = Math.max(0, S.mark - dt); S.ease = Math.max(0, S.ease - dt);
    S.slow = Math.max(0, S.slow - dt);
    if (!S.open && !S.pet && S.balls.length) { S.roundT += g; S.dry += g; const rage = S.rage || (S.roundT > TUNE.rage && S.dry > 6); if (rage && !S.rage) banner('Martelo: tudo quebra!'); S.rage = rage; if (S.dry > TUNE.help) { S.dry = TUNE.help - 8; banner('Ajuda do Coelho!'); zap(1, VAULT.x, VAULT.y); } }
    for (const b of S.balls) b.aided = Math.max(0, (b.aided || 0) - g);
    TAB.step(S, S.tab, g); M.step(S, g); S.openT = S.open ? S.openT + g : 0;
    if (S.pet) {
      const q = S.pet;
      q.cd = Math.max(0, q.cd - g); q.hit = Math.max(0, q.hit - dt * 4); q.spin = Math.max(0, q.spin - dt * 1.8); S.saveT = 1; S.saved = false;
      if (!S.endT) {
        q.t += g; q.left -= g;
        if (q.left <= 0) { S.endT = 1.4; banner('A carta escapou!'); Sfx.hurt(); }
      } else { const k = Math.min(1, dt * 5), up = S.caught ? 290 : -120; q.x += (200 - q.x) * k; q.y += (up - q.y) * k; }
    }
    S.turboT = Math.max(0, S.turboT - g);
    if (S.launchT > 0) { S.launchT -= dt; if (S.launchT <= 0) wait('launch'); }
    S.saveT = Math.max(0, S.saveT - g);
    if (S.comboT > 0) { S.comboT -= g; if (S.comboT <= 0) { S.combo = 0; S.mult = 1; } }

    const n = Math.max(1, Math.ceil(g * 300));
    for (let i = 0; i < n && !(S.tapT > 0); i++) sub(g / n);

    for (const b of S.balls) {
      b.trail.push([b.x, b.y]); if (b.trail.length > 8) b.trail.shift();
      b.still = !b.rail && !b.hole && Math.hypot(b.vx, b.vy) < 22 && !flips.some((f) => f.on) ? b.still + g : 0;
      // Bola aninhada no eixo do flipper: dá para segurar um pouco e mirar, mas não para sempre.
      const side = b.x < 200 ? 1 : -1; b.nest = b.y > 520 && Math.abs(b.x - flips[b.x < 200 ? 0 : 1].x) < 24 ? (b.nest || 0) + g : 0;
      if (b.nest > 1.8) { b.vx = side * 150; b.vy = -460; b.nest = 0; }
      // Presa num canto da mesa: depois de 3,5 s rodando no mesmo lugar, sai por cima das barreiras em direção ao centro.
      if (b.rail || b.hole || !b.at || Math.hypot(b.x - b.at[0], b.y - b.at[1]) > 58) { b.at = [b.x, b.y]; b.loop = 0; } else if (b.y < 520) b.loop += g;
      if (b.loop > 3.5) { const a = Math.atan2(200 - b.x, 90); b.vx = Math.sin(a) * 330; b.vy = b.y > 300 ? -330 : 120; b.ghost = 0.45; b.loop = 0; }
      if (b.still > 1.2) { b.vy = -380; b.vx = (Math.random() - 0.5) * 260; b.still = 0; }
    }
    S.balls = S.balls.filter((b) => b.y < H + 30);
    if (!S.balls.length && S.launchT <= 0 && !S.ready && !S.endT) lostBall();
    hud();
  }
  function lostBall() {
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
    S.ballsLeft = 0; S.balls = []; S.launchT = 0.4; S.endT = 0; S.saveT = 0; S.saved = false;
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
    if (!S.lab) S.sum = meta.finish({ won: S.won, caught: S.caught, boss: S.boss, phase: ph, key: `${st}:${ph}`, act: S.act, mega: S.mega, mult: S.top, uses: S.broken, gems: S.gems, score: S.score, x: S.lv.x, guard }), meta.log(S.lv.name);
    showReady(); persist();
  }
  function endPhase(guard) { settle(guard); ui.result(S); }
  // Sair antes de lançar não custa nada; depois, conta como derrota (ou vitória, se os cofres já foram abertos).
  function quit() {
    if (S.lab) { ui.lab(); return; }
    if (!S.launched) { ui.home(); return; }
    settle(false); ui.home();
  }
  const hintNow = () => (S.pet ? M.goal : [...S.goals.filter((q) => q.got < q.n).map((q) => (q.src === '#' ? M.MATS[S.mat].hint : Levels.TELL[q.src]))].slice(0, 2).join(' '));
  function pause() {
    if (mode !== 'play') return;
    mode = 'pause'; flips.forEach((_, i) => press(i, false)); ui.pause(S, hintNow());
  }
  $('btn-pause').onclick = pause;
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  function pop(id) { const e = $(id); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  function banner(s) { const e = $('banner'); e.textContent = s; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  function showReady() {
    if (window.__noHud) return;
    const e = $('ready'), q = S && S.intro, on = S && S.ready && mode === 'play'; e.hidden = !on; if (!on) return;
    e.innerHTML = `${q ? `<div>${q.small ? `<small>${q.small}</small>` : ''}<b>${q.title}</b>${Scene.way(S.act, S.rounds, false, S.prize >= 0)}${q.built ? `<p class="built">${q.built}</p>` : ''}${q.need ? Gems.list(q.need, q.where) : ''}${q.how ? `<p>${q.how}</p>` : ''}${q.news ? `<p>${q.news}</p>` : ''}${q.goal ? `<p class="aim">${q.goal}</p>` : ''}</div>` : ''}<strong>${S.ready === 'vault' ? 'Toque para soltar a bola' : 'Toque para lançar'}</strong>`;
  }
  const last = {};
  const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
  function hud() {
    if (window.__noHud) return;
    put('score', ui.fmt(S.shown)); put('mult', S.turboT > 0 ? 'TURBO' : `x${S.mult}`);
    const acts = S.pet ? 'c' : `${S.act}:${S.goals.map((q) => q.got)}`;
    if (last.acts !== acts) {
      last.acts = acts; $('goal').classList.toggle('cap', !!S.pet); $('goal').setAttribute('aria-label', S.pet ? 'Tempo para ganhar a carta' : `Jackpot ${Math.min(S.act + 1, S.rounds)} de ${S.rounds}. ${S.goals.map((q) => (q.got < q.n ? `Faltam ${Gems.say(q.c, q.n - q.got)}` : '')).filter(Boolean).join(', ')}`);
      $('acts').innerHTML = S.pet ? '<span class="now"><u></u></span><i>★</i>' : S.goals.map((q) => `<span class="need${q.got >= q.n ? ' ok' : ''}${q.pop ? ' pop' : ''}">${Gems.svg(q.c)}<b>${q.got >= q.n ? '✓' : q.n - q.got}</b></span>`).join('');
      for (const q of S.goals) q.pop = false;
    }
    if (S.pet) $('acts').querySelector('.now u').style.transform = `scaleX(${Math.max(0, S.pet.left / M.time)})`;
    const dots = `${S.ballsLeft}/${S.lv.balls}`; if (last.balls !== dots) {
      last.balls = dots;
      $('balls').innerHTML = Array.from({ length: S.lv.balls - 1 }, (_, i) => `<i class="${i < S.ballsLeft ? '' : 'off'}"></i>`).join('');
    }
  }

  // ---------- Controles ----------
  function press(i, on) {
    if (on && mode !== 'play') return;
    if (on && S.tapT > 0) { tap(); return; }
    if (on && S.ready) { releaseBall(); return; }
    if (on && !flips[i].on) Sfx.tick();
    if (on && S.tab && !flips[i].on) TAB.shift(S.tab, i);
    for (const f of all()) if ((f.side ?? (f.dir > 0 ? 0 : 1)) === i) f.on = on; $(i ? 'btn-r' : 'btn-l').classList.toggle('on', on);
  }
  ['btn-l', 'btn-r'].forEach((id, i) => {
    const e = $(id);
    e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); e.setPointerCapture(ev.pointerId); press(i, true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, () => press(i, false));
    e.addEventListener('contextmenu', (ev) => ev.preventDefault());
  });
  const KEYS = { ArrowLeft: 0, a: 0, ArrowRight: 1, d: 1 };
  addEventListener('keydown', (e) => {
    if (e.key === ' ' && mode === 'play') { e.preventDefault(); if (!e.repeat) { if (S.tapT > 0) tap(); else if (S.ready) releaseBall(); else for (const i of [0, 1]) press(i, true); } return; }
    if (e.key in KEYS && !e.repeat) press(KEYS[e.key], true);
    if (e.key === 'Escape') pause();
  });
  addEventListener('keyup', (e) => { if (e.key === ' ') { if (mode === 'play') e.preventDefault(); for (const i of [0, 1]) press(i, false); } if (e.key in KEYS) press(KEYS[e.key], false); });
  addEventListener('blur', () => { for (const i of [0, 1]) press(i, false); });

  // A mesa também é botão: metade esquerda e metade direita movem o flipper de cada lado.
  const cv = $('cv'), ctx = cv.getContext('2d'), fingers = new Map();
  $('stage').addEventListener('pointerdown', (e) => {
    if (mode !== 'play') return;
    if (S.tapT > 0) { tap(); return; }
    if (S.ready) { releaseBall(); return; }
    const i = e.clientX < innerWidth / 2 ? 0 : 1; $('stage').setPointerCapture(e.pointerId); fingers.set(e.pointerId, i); press(i, true);
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('stage').addEventListener(t, (e) => { if (fingers.has(e.pointerId)) { press(fingers.get(e.pointerId), false); fingers.delete(e.pointerId); } });

  // ---------- Efeitos ----------
  function burst(x, y, color, n) {
    for (let i = 0; i < Math.ceil(n * 0.35) && parts.length < 60; i++) {
      const a = Math.random() * TAU, v = 50 + Math.random() * 110;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.35 + Math.random() * 0.3, color, r: 2 + Math.random() * 3 });
    }
  }
  function vfx(dt) {
    S.shown += (S.score - S.shown) * Math.min(1, dt * 9); if (S.score - S.shown < 1) S.shown = S.score;
    for (const p of parts) { p.t += dt; if (p.flat) { p.vx *= 1 - 1.6 * dt; p.vy += (190 - p.vy) * 2.2 * dt; } else p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    parts = parts.filter((p) => p.t < p.life);
    for (const f of floats) f.t += dt; floats = floats.filter((f) => f.t < 0.8);
    for (const f of flying) f.t += dt * 2; flying = flying.filter((f) => f.t < 1);
    for (const q of rings) q.t += dt * 2; rings = rings.filter((q) => q.t < 1);
    for (const q of bolts) q.t += dt * 3.5; bolts = bolts.filter((q) => q.t < 1);
    for (const w of words) w.t += dt; words = words.filter((w) => w.t < 0.9);
    grow = Math.min(1, grow + dt / 1.1); if (S) S.gem = Math.max(0, S.gem - dt * 1.4);
  }

  // ---------- Desenho ----------
  const cardImg = { front: new Image(), back: new Image() };
  function loadPet(i) { const t = Cards.table(i); cardImg.front.src = t.front; cardImg.back.src = t.back; }
  let scale = 1, bg = false, lite = false, lamps = [], coinSpr = null, ringSpr = []; const props = {};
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
    coinSpr = sprite(24, (g) => { disc(g, 0, 0, 10.8, '#7a4408'); disc(g, 0, -0.4, 10, metal(g, 10)); disc(g, 0, 0, 7.8, '#b8700f'); disc(g, 0, 0.4, 7.4, '#f7bb2c'); cash(g, 0, 0.6, 0.62, '#8a4a08'); cash(g, 0, 0, 0.62, '#fff3b8'); disc(g, -4.6, -5.4, 1.5, '#fff'); });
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
    drawFace();
    lamps = THEMES.map((_, t) => sprite(20, (g) => Scene.bulb(g, t, true))); sky = null; bg = true;
  }
  // ---------- Cenário: uma tela pronta por estágio e nível; a nova sobe por cima da antiga depois de cada jackpot ----------
  const levelNow = () => (S ? S.won ? 3 : Scene.levelOf(S.act, S.rounds) : 3);
  let sky = null, old = null, grow = 1, paged = -1;
  function scenery(t, lv, build) {
    const key = `${t}:${lv}:${cv.width}`; if (!bg || (sky && sky.key === key)) return;
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.scale(scale, scale);
    Scene.board(g, t, lv, THEMES[t], WALLS.slice(-2)); for (const [x, y] of BULBS) { g.save(); g.translate(x, y); Scene.bulb(g, t, false); g.restore(); } c.key = key;
    old = build && !REDUCED ? sky : null; grow = old ? 0 : 1; sky = c; if (paged !== t) Scene.page(paged = t);
  }
  const BULBS = [];
  for (let x = 30; x <= 370; x += 34) BULBS.push([x, 5]);
  for (let y = 38; y <= 480; y += 34) BULBS.push([395, y]);
  for (let y = 480; y >= 38; y -= 34) BULBS.unshift([5, y]);

  function spr(s, x, y, size, k = 1) { ctx.drawImage(s, x - size * k / 2, y - size * k / 2, size * k, size * k); }
  function draw() {
    if (!bg) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); const place = S ? S.theme : save.stage; if (!sky || !S) scenery(place, levelNow());
    ctx.drawImage(old || sky, 0, 0);
    if (old) { ctx.globalAlpha = grow; ctx.drawImage(sky, 0, 0); ctx.globalAlpha = 1; if (grow >= 1) old = null; }   // o cenário novo aparece aos poucos
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const open = S && S.open;
    const hot = open || (S && (S.turboT > 0 || S.tapT > 0 || S.hold > 0 || S.pet));
    const tick = Math.floor(clock * (REDUCED ? 0 : hot ? 1.6 : 0.8));
    BULBS.forEach(([x, y], i) => { if ((i + tick) % 3 === 0) spr(lamps[place], x, y, 20); });   // as apagadas já estão no fundo
    if (!S) { drawVault(0, false); return; }

    TAB.under(S, S.tab, ctx, cv.width, cv.height, REDUCED ? 0 : clock); M.draw(S, ctx); if (S.pet) drawPet(S.pet); else drawVault(S.fill, open);
    ctx.strokeStyle = '#fff';
    for (const q of rings) { ctx.globalAlpha = (1 - q.t) * 0.55; ctx.lineWidth = 5 * (1 - q.t) + 1; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 - (1 - q.t) ** 2), 0, TAU); ctx.stroke(); }
    for (const q of bolts) {
      if (q.t < 0) continue;
      ctx.globalAlpha = 1 - q.t; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(q.x, q.y);
      ctx.lineTo((q.x + q.x2) / 2 + 9, (q.y + q.y2) / 2 - 9); ctx.lineTo((q.x + q.x2) / 2 - 7, (q.y + q.y2) / 2 + 7); ctx.lineTo(q.x2, q.y2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (S.saveT > 0) { ctx.globalAlpha = S.saveT < 3 && tick % 2 ? 0.35 : 1; ctx.fillStyle = '#9be8ff'; ctx.beginPath(); ctx.roundRect(150, 622, 100, 7, 4); ctx.fill(); ctx.globalAlpha = 1; }

    ctx.lineCap = 'round';
    for (const f of all()) {
      const [tx, ty] = tip(f);
      for (const [w, c] of [[FR * 2 + 5, '#2b0a4a'], [FR * 2, '#c9780e'], [FR * 2 - 4, '#ffdc50'], [5, '#5a1f9a']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(tx, ty); ctx.stroke(); }
    }
    for (const p of parts) {
      if (p.coin) spr(coinSpr, p.x, p.y, 24, p.r / 9);
      else if (p.flat) { const z = p.flat + p.t * 7; ctx.globalAlpha = Math.min(1, (p.life - p.t) * 4); ctx.save(); ctx.translate(p.x + Math.sin(z) * 5, p.y); ctx.rotate(Math.sin(z * 0.6) * 0.9); ctx.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(z))); note(ctx, p.r, p.r * 0.5); ctx.restore(); ctx.globalAlpha = 1; }
      else { ctx.globalAlpha = 1 - p.t / p.life; disc(ctx, p.x, p.y, p.r, p.color); ctx.globalAlpha = 1; }
    }
    for (const f of flying) if (f.t > 0) { const e = f.t * f.t; ctx.save(); ctx.translate(f.x + (VAULT.x - f.x) * e, f.y + (VAULT.y - f.y) * e - Math.sin(f.t * Math.PI) * 26); Gems.draw(ctx, f.c, 1.05 - e * 0.45); ctx.restore(); }
    ctx.textAlign = 'center'; ctx.font = '700 17px Fredoka, sans-serif'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    for (const f of floats) { ctx.globalAlpha = 1 - f.t / 0.8; ctx.strokeStyle = '#3a0d60'; ctx.fillStyle = '#fff'; ctx.strokeText(f.s, f.x, f.y - f.t * 40); ctx.fillText(f.s, f.x, f.y - f.t * 40); ctx.globalAlpha = 1; }
    drawBalls(false); TAB.over(S, S.tab, ctx, REDUCED ? 0 : clock); drawBalls(true);
    if (S.ready) {   // a bola espera o toque, pulsando
      const [x, y] = S.ready === 'vault' ? [VAULT.x, VAULT.y] : [S.tab.side ? 378 : 22, 400], k = (clock * 1.3) % 1;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(x, y, 14 + k * 34, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
      drawBall(ctx, x, y, R + 2, skinOf(), false);
    }
    if (S.tapT > 0) {
      ctx.fillStyle = 'rgba(43,10,74,.78)'; ctx.fillRect(-20, -20, W + 40, H + 40);
      drawVault(0, true);
      for (const p of parts) if (p.coin) spr(coinSpr, p.x, p.y, 24, p.r / 9);
      ctx.lineWidth = 12; ctx.strokeStyle = '#2b0a4a'; ctx.fillStyle = '#fff';
      const k = 1 + (REDUCED ? 0 : Math.sin(clock * 6) * 0.02);
      ctx.save(); ctx.translate(200, 420); ctx.scale(k, k); ctx.font = '700 44px Fredoka, sans-serif'; ctx.fillStyle = '#ffdc50'; ctx.strokeText('TOQUE RÁPIDO!', 0, 0); ctx.fillText('TOQUE RÁPIDO!', 0, 0); ctx.restore();
      ctx.fillStyle = '#3a0d60'; ctx.beginPath(); ctx.roundRect(60, 446, 280, 30, 15); ctx.fill();
      ctx.fillStyle = '#f7bb2c'; ctx.beginPath(); ctx.roundRect(65, 451, Math.max(20, 270 * S.taps / TUNE.tapMax), 20, 10); ctx.fill();
      ctx.font = '700 30px Fredoka, sans-serif'; ctx.lineWidth = 9; ctx.strokeStyle = '#2b0a4a'; ctx.fillStyle = '#fff'; ctx.strokeText(ui.fmt(S.pot), 200, 516); ctx.fillText(ui.fmt(S.pot), 200, 516);
    }
    drawWords();
  }
  function drawWords() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const w of words) {
      const k = REDUCED ? 1 : Math.min(1, 0.8 + w.t * 2);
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
  function drawBalls(high) {
    const hot = S.turboT > 0;
    for (const b of S.balls) {
      if (b === S.held || !!b.rail !== high) continue; if (b.hole) { ctx.globalAlpha = Math.max(0, b.hole.t * 1.6 - 0.2); drawBall(ctx, b.x, b.y, R * 0.7, skinOf(), false); ctx.globalAlpha = 1; continue; }
      const fire = hot;
      b.trail.forEach(([x, y], i) => { const n = b.trail.length; ctx.globalAlpha = i / n * (fire ? 0.6 : 0.35); disc(ctx, x, y, R * i / n * (fire ? 1.25 : 1), fire ? ['#ff3d5f', '#ff9f1a', '#ffe98a'][Math.min(2, Math.floor(i / n * 3))] : skinOf().trail); }); ctx.globalAlpha = 1;
      if (S.mark > 0) { ctx.globalAlpha = Math.min(1, S.mark * 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(b.x, b.y, 18 + ((S.mark * 2) % 1) * 22, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      drawBall(ctx, b.x, b.y, R, skinOf(), fire);
    }
  }
  // A carta que saiu do cofre: verso para cima, gira a cada avanço e só vira quando é conquistada.
  function drawPet(q) {
    const k = LIST[S.prize], done = S.caught ? Math.min(1, (2.2 - S.endT) * 2.2) : 0, grow = Math.min(1, 0.2 + q.t * 2), z = grow * (1 + q.hit * 0.15 + done * 1.2);
    const turn = S.caught ? done * Math.PI : (1 - (1 - q.spin) ** 2) * TAU * Math.sign(q.spin), cos = Math.cos(turn), face = S.caught && cos < 0;
    const glow = ['#fff', '#a8f3ff', '#dfe8ff', '#ffd54a'][k.rarity];
    ctx.save(); ctx.translate(q.x, q.y);
    if (S.caught || k.rarity > 1) for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + clock * 0.2; ctx.globalAlpha = 0.25; ctx.fillStyle = glow; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, (S.caught ? 150 : 86) * grow, a, a + 0.24); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.rotate(S.caught ? 0 : Math.sin(clock * 3) * 0.09); ctx.scale(z * Math.max(0.04, Math.abs(cos)), z);
    ctx.fillStyle = glow; ctx.globalAlpha = 0.6 + Math.sin(clock * 8) * 0.2; ctx.beginPath(); ctx.roundRect(-q.w / 2 - 5, -q.h / 2 - 5, q.w + 10, q.h + 10, 11); ctx.fill(); ctx.globalAlpha = 1;
    const im = face ? cardImg.front : cardImg.back; if (im.complete && im.naturalWidth) ctx.drawImage(im, -q.w / 2, -q.h / 2, q.w, q.h);
    if (face) { ctx.textAlign = 'center'; ctx.fillStyle = '#24103a'; ctx.font = '700 7.5px Fredoka, sans-serif'; ctx.fillText(k.name, 0, -q.h / 2 + 14.5, 60); ctx.font = '600 6px Fredoka, sans-serif'; ctx.fillText(RARITY[k.rarity].name, 0, q.h / 2 - 9.5); }
    ctx.restore();
  }
  function drawVault(charge, open) {
    const { x, y } = VAULT, r = VAULT.r + (S && S.tapT > 0 ? S.taps * 0.9 + 6 : S && S.hold > 0 ? (S.hold < 0.45 ? 3 : 2) : 0);
    if (open) for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + clock * 0.25;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r + 16, a, a + 0.26); ctx.fillStyle = '#ffe98a'; ctx.fill();
    }
    const lv = levelNow(), k = r / 36;
    spr(ringSpr[lv ? lv === 3 ? 2 : 1 : 0], x, y, 112, k);
    if (faceSpr) spr(faceSpr, x, y, 72, (r - 7) / 36 * (open && !REDUCED ? 1 + Math.sin(clock * 5) * 0.03 : 1));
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
    W, VAULT, TAU, get S() { return S; }, hit, word, burst, circle, rect, size, power: usePower, sfx: (k) => Sfx.table(k), badge: (g, t, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); Scene.badge(g, t); g.restore(); }, disc, collect, petHit, caught, sprite, put: spr, scale: () => scale,
    ring: (x, y, r) => rings.push({ x, y, t: 0, r }), fx: (k, broke, n) => Sfx.smash(k, broke, n), poly: (pts, f) => poly(ctx, pts, f), gem: (c, x, y, k) => { ctx.save(); ctx.translate(x, y); Gems.draw(ctx, c, k); ctx.restore(); },
    coinPop: (x, y, n = 1) => { for (let i = 0; i < Math.ceil(n * 0.2) && parts.length < 60; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2, v = 90 + Math.random() * 90; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.35 + Math.random() * 0.35, coin: true, r: 6 + Math.random() * 3 }); } }
  };
  const TAB = Table(API), M = Blocks(API);

  const ui = Screens({
    save, persist, meta, MATS: M.MATS, missing, REDUCED, newsOf, level, start, extraBall, endPhase, quit, ballPic,
    toMenu() { mode = 'menu'; S = null; place({}); showReady(); }, resume() { mode = 'play'; ui.hide(); }, wipe() { localStorage.removeItem(SAVE); location.reload(); }
  });

  // ---------- Loop ----------
  let prev = 0, avg = 16, seen = 0;
  // Aparelho que não acompanha: modo leve, sem efeitos de fundo e com menos pixels.
  function pace(ms) { if (lite || mode !== 'play' || ms > 250) return; avg += (ms - avg) * 0.02; if (++seen > 150 && avg > 25) { lite = true; resize(); } }
  function loop(t) { const ms = t - prev || 0, dt = Math.min(0.034, ms / 1000); prev = t; pace(ms); step(dt); draw(); requestAnimationFrame(loop); }
  new ResizeObserver(resize).observe($('stage'));
  resize(); ui.home(); document.fonts?.ready.then(() => { delete pics[4]; });
  const test = new URLSearchParams(location.search).has('teste');
  if (test) window.__pj = { TUNE, M, TAB, missing, collect, vault: () => VAULT, round(r) { S.act = r; round(); S.glide = null; VAULT.x = S.v[0]; VAULT.y = S.v[1]; }, power: usePower, save, finish, targets, releaseBall, ui, meta, tap, start, step, press, draw, flips, get S() { return S; }, get mode() { return mode; }, get lite() { return lite; }, pace };
  if (!test) requestAnimationFrame(loop);
  history.pushState(1, ''); addEventListener('popstate', () => {
    if (mode === 'play') pause(); else if (!ui.back(mode)) { history.back(); return; }
    history.pushState(1, '');
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
