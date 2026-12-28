// Pinball Diamantes: núcleo (pinball, cofre, fases). Peças: blocks.js. Fases: levels.js. Economia: meta.js. Telas: screens.js.
(() => {
  const $ = (id) => document.getElementById(id);
  const W = 400, H = 720, R = 7.5, PAD = 26, TAU = Math.PI * 2;
  const VAULT = { x: 200, y: 238, r: 38.5, pic: 27 };   // r: colisão, igual ao aro desenhado; pic: medida base do desenho
  const SAVE = 'pinball_diamantes_v1';   // trocar o número zera o progresso de todos

  // ---------- Ajustes de duração e dificuldade ----------
  const TUNE = {
    ballSave: 7,       // segundos em que a bola perdida volta de graça
    gemSave: 3.5,      // cada diamante protege a bola por mais alguns segundos
    loose: 9,          // segundos sem diamante até o último se soltar e flutuar pela mesa (com mais de um, 12 a mais)
    meter: [3300, 0.5], // pontos para o primeiro jackpot e quanto cada um seguinte pede a mais
    assist: 0.6,       // quanto o flipper corrige a mira para um diamante próximo (0 desliga)
    tapTime: 2.8,      // duração do toque rápido no jackpot
    tapMax: 16,        // toques para o jackpot máximo
    turbo: 5,
    hold: 1.25,        // pausa após o jackpot: os efeitos somem antes de a bola voltar
    party: 2.1,        // festa do jackpot, antes de os canhões esperarem o toque
    gravity: 600
  };

  const { THEMES, LIST, RARITY } = Cards;
  const { disc, poly, metal, cash, note } = Scene;
  const WORDS = ['Boa!', 'Ótimo!', 'Incrível!', 'Que lucro!', 'Tá rico!', 'Que fortuna!', 'Milionário!', 'MAGNATA!'];
  const HOME = [200, 238], MEDALS = 3;
  const { PER } = Levels;
  const WALLS = [
    [10, 80, 10, 570], [390, 80, 390, 570], [80, 10, 320, 10],
    [10, 80, 30, 38], [30, 38, 80, 10], [390, 80, 370, 38], [370, 38, 320, 10],
    [10, 570, 118, 650], [390, 570, 282, 650]
  ];

  // Quinas de cima como limites: [ponto x, y, direção para dentro x, y]. Uma bola que escape para fora volta para a mesa.
  const CORNERS = WALLS.slice(3, 7).map(([a, b, c, d]) => { const l = Math.hypot(c - a, d - b), nx = (b - d) / l, ny = (c - a) / l, s = nx * (200 - a) + ny * (300 - b) < 0 ? -1 : 1; return [a, b, nx * s, ny * s]; });

  // ---------- Dados salvos ----------
  // deck[fase]: carta da Cidade (1 comum, 2 foil); hero: personagem no centro da mesa; heroes: atalho de teste que libera todos.
  // own[i]: cópias da carta; done[estágio]: fases vencidas; miss[carta]: fugas seguidas; stars[fase] e hard[fase]: melhor marca no Normal e no Difícil; pick[fase]: carta já pega ali (2: foil); foil[carta]: tem a versão foil; runs e votes: dados do teste por combinação.
  let save = { stage: 0, phase: 0, done: {}, all: false, own: {}, miss: {}, stars: {}, hard: {}, pick: {}, foil: {}, hero: 0, heroes: false, lab: 'bloco', runs: [], votes: {} };
  try {
    save = { ...save, ...JSON.parse(localStorage.getItem(SAVE) || '{}') };
  } catch (_) {}
  if (!save.deck) { save.deck = {}; for (let p = 0; p < 14; p++) if ((save.done[0] || 0) > p) save.deck[p] = save.hard[`0:${p}`] ? 2 : 1; }   // quem já venceu a Cidade recebe as cartas
  const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (_) {} };

  // Movimento mínimo: pedido pelo aparelho ou ligado em Teste. Câmera 3D suave ativa por padrão (alternável em Teste).
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches || !!save.still; document.documentElement.classList.toggle('still', REDUCED);
  const applyCam = () => { document.documentElement.classList.toggle('cam3d', save.cam3d !== false); if (bg) resize(); };
  document.documentElement.classList.toggle('cam3d', save.cam3d !== false);
  const meta = Meta(save, persist); Quadros.bind(save, persist, meta); Mesa.bind(meta);

  // ---------- Estado ----------
  const flips = [
    { x: 118, y: 652, dir: 1, a: 0.46, on: false, w: 0 },
    { x: 282, y: 652, dir: -1, a: 0.46, on: false, w: 0 }
  ];
  const FL = 70, FR = 7.5, REST = 0.46, UP = -0.5;
  let S = null, mode = 'menu';
  let parts = [], floats = [], flying = [], rings = [], bolts = [], words = [], glows = [], clock = 0, zoom = 1, shake = 0, flash = 0, punchT = 0;

  // O Coelho muda de lugar a cada fase. Depois de um jackpot, desliza até o lugar novo.
  function place(q, glide) {
    const [x, y] = q.v || HOME; if (S) { S.v = [x, y]; if (q.tab) S.tab = TAB.make(q); S.glide = glide ? [VAULT.x, VAULT.y] : null; }
    if (!glide) { VAULT.x = x; VAULT.y = y; }
  }
  // Na Cidade, o Difícil abre ao vencer a fase; nos outros estágios, com as 3 estrelas do Normal. `all` é o atalho da aba Teste.
  const hardOpen = (st, ph) => save.all || (!st ? (save.done[0] || 0) > ph : (save.stars[`${st}:${ph}`] || 0) > 2);
  const heroOpen = (i) => !i || save.heroes || (save.done[i - 1] || 0) >= PER;
  function start(lab = false, hard = false) {
    hard = hard && !lab && hardOpen(save.stage, save.phase); meta.refresh(); const lv = meta.RULES.levels[+hard], boost = lab ? 0 : Math.min(3, meta.m.streak);
    const exp = typeof lab === 'string' ? Mecs.find(lab) : null;   // fase de teste de mecânica
    const st = exp ? exp.st : save.stage, ph = lab ? 4 : save.phase, P = exp ? { plan: Mecs.plan(exp), card: -1, boss: false } : lab ? { plan: [Levels.any(save.lab)], card: st * 6 + Math.floor(Math.random() * 6), boss: false } : Levels.phase(st, ph), list = P.plan;
    S = {
      lab, stage: st, theme: st, phase: ph, P, boss: P.boss, plan: list, rounds: list.length, x: null, tone: st, key: exp ? `x:${exp.id}` : !lab && !st ? `c:${ph}` : [...new Set(list.map((q) => q.t))].join(' '), prize: P.card, act: 0, score: 0, combo: 0, comboT: 0, mult: 1,
      ballsLeft: lv.balls - 1, balls: [], launchT: 0.7, saveT: 0, time: 0, roundT: 0,
       goals: [], pot: 0, jacks: 0, meter: 0, need: TUNE.meter[0], extra: 0, over: 0, show: 0, fin: null, loose: null, party: false, rain: 0, win: 0, kick: [0, 0], comet: 0, gun: 0, gunT: 0, stars: 0, starT: 0, starFx: null, marks: Levels.marks(st, ph, hard), hard, gems: 0, broken: 0, fill: 0, open: false, endJack: false, waitVaultTap: false, waitVaultT: 0, slow: 0, hold: 0, ease: 0, mark: 0, ready: '', readyT: 0, intro: null, tapT: 0, taps: 0, turboT: 0, freeze: 0, endT: 0, won: false,
      caught: false, mega: 0, gem: 0, lv, boost, top: 1, shown: 0, launched: false, cont: hard, first: false, sum: null
    };
    parts = []; floats = []; flying = []; rings = []; bolts = []; words = []; glows = []; zoom = 1; shake = flash = punchT = 0;
    round(); sky = null; skies = {}; for (const r of list) if (r.x) [r, ...r.floors].forEach((p, i) => { S.tone = r.x.tones ? r.x.tones[i] : p.st; scenery(p.st, levelNow(p.st)); }); S.tone = S.x ? S.tone0 : st; scenery(S.theme, levelNow()); document.documentElement.classList.toggle('mec', !!exp || S.prize < 0); face(exp ? 0 : save.hero);
    // Vitórias seguidas: o jackpot já começa com pontos.
    S.need *= crowd(); S.meter = S.need * Math.max(P.fill || 0, meta.RULES.streakFill[boost]); S.fill = S.meter / S.need; if (S.prize >= 0) loadPet(S.prize);
    flips.forEach((f) => { f.on = false; f.a = REST; });
    mode = 'play';
    ui.hide();
    if (S.intro.list && !hard && !S.boss) $('banner').classList.remove('on');   // na Cidade o cartão de entrada já diz a fase: a faixa taparia a mesa
    else banner(exp ? exp.name : lab ? 'Laboratório' : hard ? 'Modo Difícil!' : S.boss ? 'Fase final!' : `${THEMES[st].name} ${ph + 1}`);
    hud();
  }
  // Conta os diamantes e o objetivo da mecânica (bichos, gols, golpes) juntos: a fase acaba quando não falta nada.
  const total = () => S.goals.reduce((a, q) => a + q.n, 0) + ((S.x && S.x.need) || 0), gems = () => S.goals.reduce((a, q) => a + q.n - q.got, 0), missing = () => gems() + (S.x ? Math.max(0, S.x.need - S.x.got) : 0), share = () => 1 - missing() / total();
  function round() {
    const spec = S.plan[S.act]; S.x = spec.x ? { q: spec.x, plan: [spec, ...spec.floors] } : null; M.init(S, spec); place(spec, S.act > 0); S.goals = spec.need.map((q) => ({ ...q, got: 0 })); S.dry = 0; S.loose = null; S.over = 0;
    const more = S.act < S.rounds - 1, where = (q) => Levels.place(q, spec), goal = more ? 'Pegue os diamantes para abrir a próxima mesa.' : S.prize < 0 && !S.lab ? S.hard ? 'Uma bola só. Vença para ganhar a carta foil.' : 'Pegue todos os diamantes para ganhar a carta.' : S.hard ? 'Uma bola só. Com 3 estrelas, você tenta a carta foil no final.' : 'Pegue todos os diamantes. Com 3 estrelas, você tenta a carta no final.';
    S.intro = S.act ? { title: spec.name, small: `Mesa ${S.act + 1} de ${S.rounds}`, need: S.goals, where, goal }
      : { title: spec.name, small: S.lab ? M.MATS[spec.t].name : `${THEMES[S.stage].name} ${S.phase + 1}${S.hard ? ', Difícil' : ''}`, need: S.goals, where, news: S.lab ? '' : newsOf(S.stage, S.phase), goal };
    if (S.boss && S.act && !S.stage && !S.hard && !S.lab) S.ballsLeft = Math.max(1, S.ballsLeft);   // no primeiro chefe, ninguém chega sem uma bola de reserva
    if (S.x) { MEC.setup(S); S.tone0 = S.tone; } else S.tone = S.stage;
    // Na Cidade o jogador lê o nome, o que pegar e uma frase curta. O resto ele aprende jogando.
    if (spec.how && !S.lab) S.intro = { title: spec.title, small: S.act ? `Mesa ${S.act + 1} de ${S.rounds}` : `${THEMES[S.stage].name} ${S.phase + 1}${S.hard ? ', Difícil' : ''}`, list: Mecs.needs(spec), need: S.goals, how: spec.how, goal: S.hard && !S.act ? 'Uma bola só. Vença para ganhar a carta foil.' : '' };
    if (S.x && S.lab) { const n = Mecs.L.indexOf(S.x.q) + 1; S.intro = { title: S.x.q.name, small: `Teste ${n} de ${Mecs.L.length}: ${S.x.q.g}`, need: S.goals.length ? S.goals : null, how: S.x.q.how }; }
  }
  const newsOf = (st, ph) => Levels.news(st, ph, M.MATS);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // A proteção vale uma vez por bola: a relançada de graça não ganha outra.
  // A bola sempre espera um toque para voltar: no lançamento, na perda e depois do jackpot.
  function wait(kind) { S.ready = kind; S.readyT = 0; showReady(); }
  // O lado tocado escolhe o canhão que dispara.
  function releaseBall(i = S.tab.side) {
    if (!S.ready || S.readyT < (S.ready === 'vault' ? 0.35 : 0.12)) return;
    const back = S.ready === 'vault', b = (back && (S.held || S.balls[0])) || newBall(); S.ready = ''; S.intro = null; S.held = null; S.hold = 0; showReady();
    if (!S.launched) { S.launched = true; if (S.boost) banner(`Sequência ${meta.m.streak}: bônus!`); if (S.boost === 3) fire(4); }
    S.lastSide = i; if (S.x) { S.x.back = 0.5; b.tint = null; }
    if (!back) { S.balls.push(b); S.saveT = S.saved ? 0 : S.P.safe || TUNE.ballSave; } else { S.balls = [b]; S.saveT = Math.max(S.saveT, 9); if (S.party) S.turboT = TUNE.turbo; }
    S.saved = false; S.party = false; cannon(i, b);
  }
  // Trilhos externos laterais de lançamento: a bola sobe pelo tubo de vidro na lateral do gabinete e entra pelo arco superior sem atravessar o mapa.
  const CHUTE_X = (i) => (i ? W + 13 : -13);
  const MOUTH = (i) => [CHUTE_X(i), 542];
  function chuteAt(i, t) {
    const cx = CHUTE_X(i);
    if (t <= 0.76) {
      const u = t / 0.76;
      return [cx, 542 + (72 - 542) * u];
    }
    const u = (t - 0.76) / 0.24, o = 1 - u;
    const x0 = cx, y0 = 72, x1 = cx, y1 = 14, x2 = i ? 378 : 22, y2 = 6, x3 = i ? 320 : 80, y3 = 22;
    return [
      o * o * o * x0 + 3 * o * o * u * x1 + 3 * o * u * u * x2 + u * u * u * x3,
      o * o * o * y0 + 3 * o * o * u * y1 + 3 * o * u * u * y2 + u * u * u * y3
    ];
  }
  function smoke(x, y, n, up = 40) { for (let k = 0; k < n; k++) parts.push({ x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 14, vx: (Math.random() - 0.5) * 80, vy: -up - Math.random() * 60, t: 0, life: 0.4 + Math.random() * 0.35, r: 6 + Math.random() * 6, smoke: true }); }
  function cannon(i, b) {
    const [x, y] = MOUTH(i), d = i ? -1 : 1; b.x = x; b.y = y; b.vx = 0; b.vy = -850; b.trail = []; b.up = true; b.chute = { i, t: 0 }; b.ghost = 0; b.rail = b.hole = null; b.loop = b.still = 0;
    S.kick[i] = 1; S.comet = 1; S.mark = 0; S.gun = 1; S.gunT = 0.45;
    for (let k = 0; k < 8; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 140, t: 0, life: 0.45 + Math.random() * 0.35, r: 6 + Math.random() * 6, smoke: true });
    for (let k = 0; k < 18; k++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.55, v = 220 + Math.random() * 380; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.28 + Math.random() * 0.32, color: ['#fff', '#ffe98a', '#ffb02e', '#ff5a3d'][k % 4], r: 2 + Math.random() * 2.5, spark: true }); }
    for (let k = 0; k < 6; k++) parts.push({ x: i ? 386 : 14, y: 530, vx: d * 40 + (Math.random() - 0.5) * 140, vy: -150 - Math.random() * 200, t: 0, life: 0.65 + Math.random() * 0.35, coin: true, r: 6 + Math.random() * 3 });
    rings.push({ x, y, t: 0, r: 64, color: '#ffe47a' }, { x, y, t: 0.2, r: 38, color: '#fff' }); glow(x, y, 70, '#ffcf48'); punch(2.2); word('BUM!', i ? 330 : 70, 470, 38, '#ffe98a'); Sfx.cannon();
  }

  // ---------- Pontuação ----------
  // Estrelas: só dependem dos pontos. As três liberam a chance de pegar a carta no fim da fase.
  const starsOf = () => S.marks.filter((n) => S.score >= n).length;
  function award(dt) {
    S.starT = Math.max(0, S.starT - dt); if (S.starFx && (S.starFx.t += dt) > 1.15) S.starFx = null;
    if (S.stars > 2 || S.starT > 0 || S.tapT > 0 || S.show > 0 || S.score < S.marks[S.stars]) return;
    S.stars++; S.starT = 1.2; S.starFx = { n: S.stars, t: 0 }; Sfx.star(S.stars); punch(3.0, 0.03); blink(0.28);
    rings.push({ x: 200, y: 150, t: 0, r: 120, color: '#ffe066' }); glow(200, 150, 130, '#ffe47a');
    sparks(200, 150, '#ffe98a', 18, 280, true);
    if (S.stars === 3) banner(S.x || S.prize < 0 ? '3 estrelas!' : '3 estrelas: carta liberada!');
    for (let k = 0; k < 16 && room(); k++) { const a = k * TAU / 16; parts.push({ x: 200, y: 150, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210 - 60, t: 0, life: 0.65, color: k % 2 ? '#ffe98a' : '#fff', r: 4, star: true }); }
  }
  let lastSound = 0, lastPop = 0;
  function sound(n, kind = 'pegHit') { const t = performance.now(); if (t - lastSound < 38) return; lastSound = t; Sfx[kind](Math.max(0, Math.min(9, Math.floor(n)))); }
  function hit(points, x, y, quiet) {
    S.combo++; S.comboT = 2.4;
    const prevM = S.mult, m = Math.min(5, 1 + Math.floor(S.combo / 7)), n = points * m * (S.x ? S.x.boost : 1);
    S.mult = m; S.top = Math.max(S.top, m); S.score += n;
    // Batidas juntas somam no mesmo número, para a tela não encher.
    const f = floats.find((q) => q.t < 0.22 && Math.hypot(q.x - x, q.y - y) < 46);
    if (f) { f.n += n; f.t = Math.min(f.t, 0.06); f.pop = 1; }
    else { if (floats.length > 6) floats.shift(); floats.push({ x, y: y - 8, t: 0, n, pop: 1 }); }
    const now = performance.now();
    if (n >= 100 && now - lastPop > 140) { lastPop = now; pop('score'); }
    if (m > prevM && !S.fin) {
      const cols = ['#fff', '#7ef4ff', '#7dffb0', '#ffe066', '#ff80d5'];
      word(m === 5 ? 'FEBRE x5!' : `COMBO x${m}!`, 200, 486, m === 5 ? 42 : 34, cols[m - 1]);
      rings.push({ x, y, t: 0, r: 58 + m * 10, color: cols[m - 1] }); glow(x, y, 76, cols[m - 1]);
      sparks(x, y, cols[m - 1], 10 + m * 2, 280, true); pop('mult'); Sfx.comboUp(m); punch(1.8 + m * 0.3);
      if (m === 3 && !S.stage && !S.lab && S.phase > 3) { fire(4); word('BOLA EM CHAMAS!', 200, 486, 34, '#ffb02e'); }   // na Cidade, da fase 5 em diante, combo x3 põe fogo na bola: ela atravessa os blocos
    } else if (S.combo % 12 === 0 && !S.fin) {
      word(WORDS[Math.min(WORDS.length - 1, S.combo / 12 - 1)], 200, 520, 32, ['#fff', '#a8f3ff', '#7dffb0', '#ffe98a'][Math.min(3, S.combo / 12 - 1)]);
    }
    if (m >= 2 && !REDUCED) {
      const sc = ['', '#7ef4ff', '#7dffb0', '#ffe98a', '#ff92d8'][m - 1];
      sparks(x, y, sc, m >= 4 ? 5 : 3, 210 + m * 16, m >= 3);
    }
    if (!quiet) sound(S.combo % 10); charge(n);
  }
  // Todo ponto enche o jackpot. Cheio, o cofre do Coelho abre. É um bônus: não depende dos diamantes nem termina a fase.
  function charge(n) {
    if (S.open || S.fin || S.over || S.tapT > 0 || S.hold > 0) return; S.meter += n; S.fill = Math.min(1, S.meter / S.need); if (S.fill < 1) return;
    S.open = true; S.slow = 0.55; S.freeze = 0.09; blink(0.55); punch(3.5); coinsOut(28, 290);
    rings.push({ x: VAULT.x, y: VAULT.y, t: 0, r: 115, color: '#ffe47a' }, { x: VAULT.x, y: VAULT.y, t: 0.16, r: 72, color: '#fff' });
    glow(VAULT.x, VAULT.y, 130, '#ffd854'); sparks(VAULT.x, VAULT.y, '#ffe98a', 18, 300, true);
    banner('Jackpot liberado!'); word(`Acerte ${who().hit}!`, 200, 520, 32, '#ffe98a'); Sfx.seal(5); pop('meter');
  }
  // Diamante solto: voa para o alto da tela com rastro de brilho e conta para o objetivo da fase.
  function collect(c, x, y) {
    S.gems++; if (S.fin) { hit(250, x, y, true); return; }
    const gc = Gems.COLORS[c][0], gl = Gems.COLORS[c][1];
    S.saveT = Math.max(S.saveT, TUNE.gemSave); S.saved = false;
    flying.push({ x, y, t: 0, c, to: [54 + S.goals.findIndex((z) => z.c === c) * 44, -20] });
    rings.push({ x, y, t: 0, r: 62, color: gc }, { x, y, t: 0.12, r: 36, color: '#fff' });
    glow(x, y, 76, gc); sparks(x, y, gl, 14, 270, true); punch(2.4, 0.028); pop('goal');
    Sfx.gem(Math.min(10, S.goals.reduce((a, q) => a + q.got, 0)));
    const q = S.goals.find((z) => z.c === c && z.got < z.n); hit(q ? 500 : 250, x, y, true); if (!q || S.over) return;
    q.got++; q.pop = true; S.dry = 0; if (S.loose && S.loose.c === c && q.got >= q.n) S.loose = null; const n = missing();
    if (!n) {
      const keepJack = (S.open || S.fill >= 1) && S.act === S.rounds - 1;
      S.over = 0.7; S.slow = 0.7; S.loose = null;
      if (keepJack) { S.endJack = true; S.open = true; banner('Jackpot ativo!'); }
      else S.open = false;
      rings.push({ x, y, t: 0, r: 120, color: '#ffe47a' }); glow(x, y, 130, '#ffe98a'); sparks(x, y, '#ffe98a', 22, 340, true); punch(3.5, 0.04); blink(0.35); Sfx.upgrade(); return;
    }
    if (n === 1 && !S.stage && !S.lab) lastCall(); else if (n === 1 && gems() && total() > 2) banner('Último diamante!');
  }
  // Todos pegos: abre a próxima mesa, resgata Jackpot ativo no Coelho (se houver) ou começa o final da fase.
  function done() {
    if (S.act < S.rounds - 1) { S.act++; S.held = S.balls[0] || newBall(); S.held.rail = S.held.hole = S.held.chute = null; S.balls = [S.held]; S.held.vx = S.held.vy = 0; S.hold = TUNE.hold; round(); banner('Mesa completa!'); word(`Mesa ${S.act + 1} de ${S.rounds}`, 200, 470, 40, '#ffe98a'); blink(0.45); punch(3.2); Sfx.jackpot(); notes(60); return; }
    if (S.endJack) {
      S.waitVaultTap = true; S.waitVaultT = 0; S.open = true; S.slow = 0; S.balls = [];
      S.held = newBall(); S.held.x = VAULT.x; S.held.y = VAULT.y;
      banner(`Jackpot ativo! Toque ${who().at}!`);
      rings.push({ x: VAULT.x, y: VAULT.y, t: 0, r: 120, color: '#ffe47a' }); glow(VAULT.x, VAULT.y, 135, '#ffd854');
      Sfx.seal(5); return;
    }
    if (S.x && S.lab) { S.open = false; MEC.win(S); return; }
    S.won = true; S.open = false; S.turboT = 0; S.held = null; FIN.start(S); blink(0.5); punch(3.5); Sfx.jackpot(); notes(90); coinsOut(65, 380);
  }
  // Ninguém fica preso no último: ele se solta e passeia no meio da mesa, fácil de acertar.
  function setFree() {
    const q = S.goals.find((z) => z.got < z.n), from = targets().find((z) => z.gem === q.c || (z.part && z.part.k === q.src)) || VAULT;
    S.loose = { c: q.c, x: from.x, y: from.y, t: 0 }; banner('Diamante solto!'); rings.push({ x: from.x, y: from.y, t: 0, r: 66, color: Gems.COLORS[q.c][0] }); glow(from.x, from.y, 70, Gems.COLORS[q.c][1]); Sfx.gem(8);
  }
  function drift(g) {
    const q = S.loose; q.t += g; const x = 200 + Math.sin(q.t * 0.55) * 95, y = 340 + Math.sin(q.t * 0.9) * 62, k = Math.min(1, g * 2.4); q.x += (x - q.x) * k; q.y += (y - q.y) * k;
  }
  // Chegou ao topo: a partir daqui a bola bate, quebra e pontua.
  // Trilho lateral: a bola que cai na canaleta sobe pelo mesmo tubo do lançamento e volta por cima dos blocos.
  function lift(i, b) {
    b.vx = b.vy = 0; b.trail = []; b.up = true; b.chute = { i, t: 0.08 }; b.ghost = 0; b.at = b.zone = null; b.loop = b.still = b.pen = 0; const x = i ? 376 : 24;
    hit(150, x, 480, true); rings.push({ x, y: 508, t: 0, r: 58, color: '#7dffb0' }); glow(x, 508, 60, '#7dffb0'); sparks(x, 500, '#b8ffd6', 12, 300, true); Sfx.table('ramp'); punch(1.4);
  }
  function land(b) { b.up = false; b.chute = null; S.comet = 0.35; S.mark = 0.7; rings.push({ x: b.x, y: b.y, t: 0, r: 70, color: '#ffe98a' }); glow(b.x, b.y, 60, '#fff2b0'); sparks(b.x, b.y, '#ffe98a', 10, 220); Sfx.table('lane'); }
  const newBall = () => ({ x: 200, y: 520, vx: 0, vy: 0, trail: [], still: 0, ghost: 0 });
  const level = (i) => Cards.levelOf(save.own[i] || 0);
  // Poder da peça com raio: é do estágio. As cartas são só aparência.
  function usePower(x, y) {
    const n = 2, t = S.stage;
    word(`${THEMES[t].power}!`, 200, 540, 34); Sfx.upgrade(); rings.push({ x, y, t: 0, r: 60 });
    if (t === 0) { S.saveT = Math.max(S.saveT, 8 + n * 2); S.saved = false; }
    if (t === 1) { rings.push({ x, y, t: 0, r: 60 + n * 8 }); M.blast(S, x, y, 60 + n * 8); }
    if (t === 2) fire(2 + n * 0.5);
    if (t === 3) zap(Math.ceil(n / 2), x, y);
    if (t === 4) { coinsOut(40, 330); charge(S.need * (0.2 + n * 0.08)); }
  }
  const fire = (t) => { S.turboT = Math.max(S.turboT, t); S.saveT = Math.max(S.saveT, t); S.saved = false; };
  function zap(n, x, y) {
    shuffle(targets().slice()).slice(0, n).forEach((q, i) => { bolts.push({ x, y, x2: q.x, y2: q.y, t: -i * 0.25 }); aimed(q); });
    Sfx.burst();
  }
  // Raio do Coelho (Cidade): nas fases com `ray`, cada batida nele quebra blocos em volta dos alvos. Quando falta um só, vale em todas: o raio vai direto no último.
  function ray() {
    if (S.stage || S.lab || S.open || S.over || S.endT || S.fin || S.rayT > S.time) return; S.rayT = S.time + 0.4;
    const last = missing() === 1, T = targets().filter((q) => q === S.loose || q.hp != null); let L = last ? T.slice(0, 1) : [];
    if (!last && S.P.ray && T.length) { const far = (p) => Math.min(...T.map((q) => Math.hypot(q.x - p.x, q.y - p.y))); L = S.blocks.filter((p) => !p.out && p.gem < 0 && p.pet == null && p.kind !== 'steel' && !p.lock).sort((a, b) => far(a) - far(b)).slice(0, S.P.ray); }
    if (!L.length) return; for (const q of L) { if (last) q.ice = 0; bolts.push({ x: VAULT.x, y: VAULT.y, x2: q.x, y2: q.y, t: 0 }); glow(q.x, q.y, 60, '#a8f3ff'); aimed(q); } Sfx.burst(); punch(2.2, 0.025);
  }
  const lastCall = () => { if (!S.stage && !S.lab && missing() === 1 && total() > 1 && !S.over && S.x?.q.obj !== 'boss') { banner(`Falta um! Acerte ${who().hit}!`); S.gem = 1; } };
  function word(txt, x, y, size, color = '#fff', hold = 0) { words = words.filter((w) => Math.abs(w.y - y) > 60); const big = S.tapT > 0 || S.party; words.push({ txt, x, y, size, color, t: 0, rot: big ? (Math.random() - 0.5) * 0.24 : 0, hold, big }); if (words.length > 3) words.shift(); }

  // Bola entrou no cofre: o jogador toca rápido livremente durante todo o tempo; o teto de pontuação é calculado por baixo dos panos.
  function enterVault(b) {
    S.slow = 0; S.open = false; S.waitVaultTap = false; S.over = 0; S.tapT = TUNE.tapTime; S.taps = 0; S.held = b; S.pot = 3000 * (S.jacks + 1);
    b.x = VAULT.x; b.y = VAULT.y; b.vx = b.vy = 0; b.trail = [];
    $('banner').classList.remove('on'); blink(0.4); Sfx.seal(3);
  }
  function tap() {
    if (mode !== 'play' || !(S.tapT > 0)) return;
    S.taps++;
    if (S.taps <= TUNE.tapMax) S.pot = Math.round(S.pot * 1.08 / 10) * 10;
    const capT = Math.min(S.taps, TUNE.tapMax);
    coinsOut(4 + capT, 240 + capT * 14); quake(1.5 + capT * 0.3);
    sparks(VAULT.x, VAULT.y, S.taps > TUNE.tapMax ? '#ff92d8' : '#ffe98a', 8, 280, true);
    glow(VAULT.x, VAULT.y, 90 + capT * 3, S.taps > TUNE.tapMax ? '#ff80d5' : '#ffd854');
    Sfx.pegHit(Math.min(9, S.taps >> 1));
    rings.push({ x: VAULT.x, y: VAULT.y, t: 0, r: 60 + capT * 8, color: S.taps > TUNE.tapMax ? '#ff92d8' : '#ffe98a' });
    // Elogio a cada dois toques, cada vez maior e mais quente (continua vibrando mesmo após o teto interno).
    const lv = Math.min(WORDS.length, Math.ceil(S.taps / 2)) - 1;
    if (S.taps % 2) { words = words.filter((w) => w.t > 0.12); word(WORDS[lv], 200 + (S.taps % 4 === 1 ? -1 : 1) * Math.max(0, 40 - lv * 6), VAULT.y > 250 ? VAULT.y - 96 : 360, 32 + lv * 4, ['#fff', '#a8f3ff', '#7dffb0', '#ffe98a', '#f7bb2c', '#ff9f1a', '#ff8fc0', '#ffe98a'][lv]); }
  }
  // Efeitos fortes ficam no jackpot, e só ele treme a tela. Movimento mínimo desliga todos.
  const blink = (n) => { if (!REDUCED) flash = Math.max(flash, n); }, quake = (n) => { if (!REDUCED) shake = Math.max(shake, Math.min(11, n)); }, room = () => parts.length < (lite || REDUCED ? 90 : 340);
  function coinsOut(n, v0) {
    for (let i = 0; i < n && room(); i++) {
      const a = Math.random() * TAU, v = v0 * (0.4 + Math.random());
      parts.push({ x: VAULT.x, y: VAULT.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, t: 0, life: 0.55 + Math.random() * 0.55, coin: true, r: 6 + Math.random() * 6 });
    }
  }
  const notes = (n, x = VAULT.x, y = VAULT.y) => { for (let i = 0; i < n * 0.6 && room(); i++) { const a = Math.random() * TAU, v = 120 + Math.random() * 380; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 220, t: 0, life: 1.1 + Math.random() * 0.9, r: 9 + Math.random() * 5, flat: 1 + Math.random() * 9 }); } };
  // Chuva de moedas e notas do alto, durante a festa do jackpot.
  function pour(dt) { S.rain -= dt; for (let i = 0; i < (Math.random() < dt * 90 ? 2 : 1) && room(); i++) parts.push(Math.random() < 0.72 ? { x: 14 + Math.random() * 372, y: -14, vx: (Math.random() - 0.5) * 40, vy: 160 + Math.random() * 200, t: 0, life: 1.7, coin: true, r: 7 + Math.random() * 6 } : { x: 14 + Math.random() * 372, y: -14, vx: 0, vy: 150, t: 0, life: 2, r: 10 + Math.random() * 5, flat: 1 + Math.random() * 9 }); }
  const crowd = () => (S.x?.q.multi && !S.lab ? 2 : 1);   // com várias bolas os pontos vêm mais rápido: o jackpot pede mais, para não virar rotina
  function jackpot() {
    const b = S.held, max = S.taps >= TUNE.tapMax; S.tapT = 0; S.hold = TUNE.party; S.party = true; S.rain = Mesa.on('jack') ? 0 : 1.4; S.win = S.pot;
    S.score += S.pot; S.freeze = 0.12; blink(0.9); quake(max ? 11 : 8); S.jacks++; S.meter = 0; S.fill = 0; S.need = Math.round(TUNE.meter[0] * crowd() * (1 + S.jacks * TUNE.meter[1] * (S.x?.q.multi ? 2 : 1))); S.extra += max ? 8 : 5;
    words = []; word(max ? 'MEGA JACKPOT!' : 'JACKPOT!', 200, 300, 66, '#ffe98a', 1.1); S.gem = 1; Sfx.jackpot(); Sfx.boom(); pop('meter');
    notes(max ? 110 : 60); coinsOut(max ? 130 : 60, 380); for (const [t, r] of [[0, 330], [0.15, 220], [0.3, 130]]) rings.push({ x: VAULT.x, y: VAULT.y, t, r });
    if (S.x) { const more = S.balls.length - 1; if (!S.x.q.two) S.x.owed = more; else if (more > 0) { S.x.pend = 1; S.x.was = 1; } }   // as outras bolas voltam depois do jackpot, sem custar vida
    S.saved = false; S.mega += max ? 1 : 0; S.balls = [b]; b.x = VAULT.x; b.y = VAULT.y; b.vx = b.vy = 0;
    S.intro = S.endJack ? null : { title: `+${ui.fmt(S.pot)}`, small: `Jackpot ${S.jacks}` };
  }
  // Carta conquistada: o jogo para um instante, ela cresce, vira e a bola continua de onde estava.
  function gotCard(x, y) {
    if (S.caught) return; S.caught = true; S.show = 1.9; S.from = [x, y]; words = []; banner('Carta conquistada!'); Sfx.card(); Sfx.upgrade(); notes(60, x, y); S.score += 5000;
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
  // Fim da fase com 3 estrelas: a carta está na mesa e os flippers voltam a valer.
  const inCard = () => !!(S && S.fin && S.fin.k === 'card');
  const size = () => R;
  const targets = () => (inCard() ? [S.fin.card] : S.loose ? [S.loose] : S.x ? MEC.targets(S, TAB.targets(S, S.tab, M.targets(S))) : TAB.targets(S, S.tab, M.targets(S)));
  const aimed = (q) => (q === S.loose ? takeLoose() : q.part ? TAB.strike(S, S.tab, q) : M.strike(S, q)), all = () => (S && S.fin && !inCard() ? [] : S && S.tab ? [...flips, ...S.tab.flips] : flips);
  const takeLoose = () => { const q = S.loose; S.loose = null; collect(q.c, q.x, q.y); };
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
    const lost = S.dry > 7 && !(S.x && S.x.q.loose === 'alvo'), v = Math.max(Math.hypot(b.vx, b.vy), lost ? 900 : S.stage || S.lab ? 600 : 780); if (b.vy > -160 || !TUNE.assist) return;
    const now = Math.atan2(b.vx, -b.vy), L = targets().filter((q) => TAB.sees(S.tab, b.x, b.y, q.x, q.y)).map((q) => Math.atan2(q.x - b.x, b.y - q.y) - now).filter((a) => Math.abs(a) < (lost ? 0.8 : 0.3)).sort((a, c) => Math.abs(a) - Math.abs(c));
    const a = now + (L.length ? L[0] * (lost ? 0.9 : TUNE.assist) : 0); b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v;
  }
  function sub(dt) {
    for (const f of all()) {
      const target = f.on ? UP : REST, max = (f.on ? 19 : 11) * dt, old = f.a;
      f.a += Math.max(-max, Math.min(max, target - f.a));
      f.w = (f.a - old) / dt;
    }
    for (const b of S.balls) {
      if (b === S.held || TAB.carry(S, b, dt) || (S.x && MEC.carry(S, b, dt))) continue;
      if (b.chute) {
        b.chute.t += dt * 2.15;
        const [cx, cy] = chuteAt(b.chute.i, Math.min(1, b.chute.t));
        b.x = cx; b.y = cy;
        if (b.chute.t >= 1) {
          const side = b.chute.i ? -1 : 1;
          b.vx = side * (175 + Math.random() * 85); b.vy = 75 + Math.random() * 45;
          land(b);
        }
        continue;
      }
      b.vy += TUNE.gravity * dt; const sp = Math.hypot(b.vx, b.vy), cap = 950; b.ghost = Math.max(0, (b.ghost || 0) - dt);
      if (sp > cap) { b.vx *= cap / sp; b.vy *= cap / sp; }
      b.x += b.vx * dt; b.y += b.vy * dt;

      for (const [ax, ay, bx, by] of WALLS) {
        const [qx, qy] = nearest(b.x, b.y, ax, ay, bx, by), dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy);
        if (d < R && d > 0) { b.x = qx + dx / d * R; b.y = qy + dy / d * R; bounce(b, dx / d, dy / d, 0.45); }
      }
      if (b.y < 570) b.x = Math.max(10 + R, Math.min(W - 10 - R, b.x));
      b.y = Math.max(10 + R, b.y);
      if (b.y < 100) for (const [x, y, nx, ny] of CORNERS) { const d = (b.x - x) * nx + (b.y - y) * ny; if (d < R - 0.5) { b.x += (R - d) * nx; b.y += (R - d) * ny; bounce(b, nx, ny, 0.45); } }

      if (b.up) { if (b.y > 62 && b.vy < -60) continue; land(b); }

      for (const f of all()) {
        const [tx, ty] = tip(f), [qx, qy] = nearest(b.x, b.y, f.x, f.y, tx, ty);
        const dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy);
        if (d >= R + FR || d === 0) continue;
        const nx = dx / d, ny = dy / d, w = f.w * f.dir;
        const sx = -(qy - f.y) * w, sy = (qx - f.x) * w;
        b.x = qx + nx * (R + FR); b.y = qy + ny * (R + FR);
        b.vx -= sx; b.vy -= sy; bounce(b, nx, ny, 0.3); b.vx += sx; b.vy += sy;
        if (f.on && !b.aided) {
          b.aided = 0.25; assist(b);
          sparks(qx, qy, '#ffe98a', 7, 230); glow(qx, qy, 34, '#ffdc50'); Sfx.flipHit();
        }
      }
      if (S.fin) { TAB.ball(S, S.tab, b, dt); if (FIN.ball(S, b)) return; if (circle(b, VAULT, 0.6, 260)) { hit(100, VAULT.x, VAULT.y - 40); rings.push({ x: VAULT.x, y: VAULT.y, t: 0, r: 58, color: '#ffe47a' }); glow(VAULT.x, VAULT.y, 72, '#ffd854'); sparks(b.x, b.y, '#ffe98a', 9, 250); } if (b.y < 570) b.x = Math.max(10 + R, Math.min(W - 10 - R, b.x)); continue; }
      if (!S.endT) TAB.ball(S, S.tab, b, dt); if (b.rail || b.hole) continue;
      if (S.x && MEC.ball(S, b)) continue;
      if (S.loose && Math.hypot(S.loose.x - b.x, S.loose.y - b.y) < 30) takeLoose();
      if (!S.endT && !b.ghost) M.ball(S, b, S.turboT > 0);
      if (circle(b, VAULT, 0.6, 330)) {
        if (S.x && MEC.vault(S, b)) return;
        if (S.open && !S.over) { enterVault(b); return; }
        ray(); hit(100, VAULT.x, VAULT.y - 44); burst(b.x, b.y, '#ffd54a', 8);
        rings.push({ x: VAULT.x, y: VAULT.y, t: 0, r: 62, color: '#ffe47a' }); glow(VAULT.x, VAULT.y, 78, '#ffd854');
        sparks(b.x, b.y, '#fff2a8', 9, 250); punch(1.6);
      }
    }
  }

  function step(dt) {
    clock += dt;
    if (mode !== 'play') return;
    if (S.freeze > 0) { S.freeze -= dt; vfx(dt); return; }
    vfx(dt); award(dt);
    if (S.show > 0) { S.show = Math.max(0, S.show - dt); hud(); return; }   // a carta está sendo mostrada
    if (S.endT > 0) {
      S.endT -= dt;
      if (S.endT <= 0) { finish(); return; }
    } else if (!S.ready && !S.fin && !S.waitVaultTap) S.time += dt;
    if (S.fin) { if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) { S.combo = 0; S.mult = 1; } } TAB.step(S, S.tab, dt); M.step(S, dt); if (S.ready) S.readyT += dt; else for (const k of ['saveT', 'comet', 'mark']) S[k] = Math.max(0, S[k] - dt); for (const b of S.balls) b.aided = Math.max(0, (b.aided || 0) - dt); FIN.step(S, dt); hud(); return; }
    const g = (S.slow > 0 ? 0.3 : S.ease > 0 ? 1 - S.ease * 0.45 : 1) * dt;

    if (S.tapT > 0) { S.tapT -= dt; if (S.tapT <= 0) jackpot(); hud(); return; }
    if (S.hold > 0) {
      S.hold -= dt; if (S.rain > 0) pour(dt); if (S.glide) { const k = Math.min(1, Math.max(0, 1.15 - S.hold / TUNE.hold)), e = k * k * (3 - 2 * k), [x, y] = S.glide; VAULT.x = x + (S.v[0] - x) * e; VAULT.y = y + (S.v[1] - y) * e; if (S.hold <= 0) { VAULT.x = S.v[0]; VAULT.y = S.v[1]; S.glide = null; } }
      M.step(S, dt);
      if (S.hold <= 0) {
        parts = parts.filter((p) => !p.coin);
        if (S.endJack) { S.endJack = false; S.party = false; S.intro = null; done(); }
        else wait('vault');
      }
      hud(); return;
    }
    if (S.waitVaultTap) { S.waitVaultT += dt; hud(); return; }
    if (S.ready) { S.readyT += dt; M.step(S, dt); hud(); return; }
    if (S.over > 0) { S.over -= dt; if (S.over <= 0) { S.over = 0; done(); hud(); return; } }
    S.mark = Math.max(0, S.mark - dt); S.ease = Math.max(0, S.ease - dt);
    S.slow = Math.max(0, S.slow - dt);
    if (S.balls.length && !S.over && !S.endT) { S.dry += g; if (S.loose) drift(g); else if (S.x ? S.x.q.loose > 0 && MEC.canFree(S) && S.dry > S.x.q.loose + (missing() > 1 ? 12 : 0) : S.dry > (S.P.loose || TUNE.loose) + (missing() > 1 ? S.P.more || 12 : 0)) setFree(); if (S.x && S.lab && !S.goals.length) S.dry = 0; }
    for (const b of S.balls) b.aided = Math.max(0, (b.aided || 0) - g);
    TAB.step(S, S.tab, g); M.step(S, g); if (S.x) MEC.step(S, g); S.comet = Math.max(0, S.comet - g);
    S.turboT = Math.max(0, S.turboT - g);
    if (S.launchT > 0) { S.launchT -= dt; if (S.launchT <= 0) wait('launch'); }
    S.saveT = Math.max(0, S.saveT - g);
    if (S.comboT > 0) { S.comboT -= g; if (S.comboT <= 0) { S.combo = 0; S.mult = 1; } }
    roll(g);
    if (!S.balls.length && S.launchT <= 0 && !S.ready && !S.endT && !S.over) lostBall();
    hud();
  }
  // Move as bolas e solta as que ficaram presas.
  function roll(g) {
    const free = S.fin && !inCard(), n = Math.max(1, Math.ceil(g * 300)); for (let i = 0; i < n && !(S.tapT > 0) && !S.show; i++) sub(g / n);
    for (const b of S.balls) {
      b.trail.push([b.x, b.y]); if (b.trail.length > (S.mult >= 4 || S.turboT > 0 ? 12 : 9)) b.trail.shift();
      if (b.chute) continue;
      b.still = !b.rail && !b.hole && Math.hypot(b.vx, b.vy) < 22 && !flips.some((f) => f.on) ? b.still + g : 0;
      // Bola aninhada no eixo do flipper: dá para segurar um pouco e mirar, mas não para sempre.
      const side = b.x < 200 ? 1 : -1; b.nest = b.y > 600 && Math.abs(b.x - flips[b.x < 200 ? 0 : 1].x) < 24 ? (b.nest || 0) + g : 0;
      if (b.nest > 1.8) { b.vx = side * 150; b.vy = -460; b.nest = 0; }
      // Presa num canto da mesa: depois de 3,5 s rodando no mesmo lugar, sai por cima das barreiras em direção ao centro.
      if (b.rail || b.hole || !b.at || Math.hypot(b.x - b.at[0], b.y - b.at[1]) > 58) { b.at = [b.x, b.y]; b.loop = 0; } else if (b.y < 600) b.loop += g;
      if (b.loop > (free ? 1.4 : 3.5)) { const a = Math.atan2(200 - b.x, 90); b.vx = Math.sin(a) * 330; b.vy = b.y > 300 && !free ? -330 : 120; b.ghost = 0.45; b.loop = 0; }
      // Quicando há 8 s num bolso da mesa: sai do mesmo jeito, rumo aos flippers.
      if (b.rail || b.hole || !b.zone || Math.hypot(b.x - b.zone[0], b.y - b.zone[1]) > 125) { b.zone = [b.x, b.y]; b.pen = 0; } else if (b.y < 560) b.pen += g;
      if (b.pen > 8) { const a = Math.atan2(200 - b.x, 480 - b.y); b.vx = Math.sin(a) * 420; b.vy = Math.cos(a) * 420; b.ghost = 0.5; b.pen = 0; }
      if (b.still > (free ? 0.5 : 1.2)) { b.vy = free ? -160 : -380; b.vx = (Math.random() - 0.5) * 260; b.still = 0; }
    }
    if (S.x && !S.fin) MEC.drain(S);
    S.balls = S.balls.filter((b) => b.y < H + 30);
  }
  function lostBall() {
    if (S.x && MEC.lost(S)) return;
    if (S.saveT > 0) {
      S.saved = true; S.saveT = 0; S.launchT = 0.5; banner('Bola salva!');
      rings.push({ x: 200, y: H - 16, t: 0, r: 95, color: '#88f2ff' }); glow(200, H - 16, 100, '#88f2ff');
      sparks(200, H - 18, '#a8f8ff', 14, 240, true); punch(2.0); Sfx.table('gate'); return;
    }
    if (S.ballsLeft > 0) { S.ballsLeft--; S.launchT = 0.9; S.combo = 0; S.mult = 1; Sfx.hurt(); return; }
    S.endT = 0.8; Sfx.gameover();
  }

  // Fim: antes de fechar uma derrota, uma única oferta de bola extra, e só se havia algo a perder.
  const GIFT = 9;   // até aqui a primeira derrota vira bola de graça, sem oferta nem anúncio: cobre todas as estreias antes do primeiro pico
  function finish() {
    if (!S.won && !S.lab && !S.cont && !S.hard && !S.stage && S.phase < GIFT) { S.cont = true; extraBall(); banner('Presente do Coelho: mais uma bola!'); return; }
    if (!S.won && !S.lab && !S.cont && (share() >= 0.4 || S.act > 0 || meta.m.streak >= 2)) { S.cont = true; mode = 'offer'; showReady(); ui.offer(S); return; }
    endPhase(false);
  }
  function extraBall() {
    S.ballsLeft = 0; S.balls = []; S.launchT = 0.4; S.endT = 0; S.saveT = 0; S.saved = false;
    ui.hide(); mode = 'play'; hud();
  }
  function settle(guard) {
    mode = 'end'; S.card = null; const st = S.stage, ph = S.phase;
    save.runs.push({ k: S.key, e: S.lab ? 0 : st + 1, f: S.lab ? 0 : ph + 1, v: S.won ? 1 : 0, c: S.caught ? 1 : 0, s: Math.round(S.time), n: S.lv.name }); save.runs = save.runs.slice(-400);
    const boss = (save.done[st] || 0) >= PER;
    if (!S.lab) {
      if (S.won) { S.stars = Math.max(1, starsOf()); save.done[st] = Math.max(save.done[st] || 0, ph + 1); const L = S.hard ? save.hard : save.stars, id = `${st}:${ph}`; S.first = !S.hard && S.stars > 2 && !(L[id] > 2); L[id] = Math.max(L[id] || 0, S.stars); }
      if (S.won && !st) {   // Cidade: vencer dá a carta da fase; no Difícil, a foil
        const was = save.deck[ph] || 0, now = S.hard ? 2 : 1; S.first = !S.hard && !was;
        if (now > was) { save.deck[ph] = now; S.suit = { i: ph, foil: S.hard }; S.caught = true; }
      }
      const i = S.prize;
      if (i < 0) { /* sem carta de coleção */ } else if (S.caught) {   // dois Mega Jackpots na fase: a carta conta em dobro. A carta é do jogador mesmo se ele perder a fase.
        const was = level(i), n = S.mega >= 2 ? 2 : 1;
        save.own[i] = (save.own[i] || 0) + n; delete save.miss[i]; save.pick[`${st}:${ph}`] = Math.max(save.pick[`${st}:${ph}`] || 0, S.hard ? 2 : 1); const newFoil = S.hard && !save.foil[i]; if (S.hard) save.foil[i] = 1;
        S.card = { i, was, now: level(i), n, foil: S.hard, newFoil };
      } else if (S.won && S.stars > 2) save.miss[i] = Math.min(3, (save.miss[i] || 0) + 1);
    }
    if (!S.lab) S.sum = meta.finish({ won: S.won, caught: S.caught, boss: S.boss, phase: ph, key: `${st}:${ph}${S.hard ? ':d' : ''}`, act: S.jacks, mega: S.mega, extra: S.won ? S.extra : 0, mult: S.top, uses: S.broken, gems: S.gems, score: S.score, x: S.lv.x, guard }), meta.log(S.lv.name);
    if (!S.lab && !boss && (save.done[st] || 0) >= PER) S.newHero = st + 1;   // venceu a fase final pela primeira vez
    showReady(); persist();
  }
  function endPhase(guard) { settle(guard); ui.result(S); }
  // Sair antes de lançar não custa nada; depois, conta como derrota (ou vitória, se os cofres já foram abertos).
  function quit() {
    if (S.lab && S.x) { ui.mecs(); return; } if (S.lab) { ui.lab(); return; }
    if (!S.launched) { ui.home(); return; } if (S.fin) S.balls = [];
    settle(false); ui.home();
  }
  const hintNow = () => S.x ? S.x.q.how : S.plan[S.act].how ? S.plan[S.act].how : [...S.goals.filter((q) => q.got < q.n).map((q) => (q.src === '#' ? M.MATS[S.mat].hint : Levels.TELL[q.src])), ...(S.stars < 3 && S.prize >= 0 ? [`Com ${ui.fmt(S.marks[2])} pontos você ganha a terceira estrela, que libera a carta${S.hard ? ' foil' : ''}.`] : [])].slice(0, 3).join(' ');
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
    e.innerHTML = `${q ? `<div>${q.small ? `<small>${q.small}</small>` : ''}<b>${q.title}</b>${q.need && S.rounds > 1 ? Scene.way(S.act, S.rounds, false, S.prize >= 0 || !S.lab) : ''}${q.list || (q.need ? Gems.list(q.need, q.where) : '')}${q.how ? `<p>${q.how}</p>` : ''}${q.news ? `<p>${q.news}</p>` : ''}${q.goal ? `<p class="aim">${q.goal}</p>` : ''}</div>` : ''}<strong>${'Escolha o lado!'}</strong>`;
  }
  const last = {}, TOPS = 0.93, spotOf = (k) => S.marks[k] / S.marks[2] * TOPS;   // lugar de cada estrela na barra de pontos
  const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
  function hud() {
    if (window.__noHud) return;
    put('score', ui.fmt(S.shown));
    const mTxt = S.turboT > 0 ? 'TURBO' : S.mult > 1 ? `x${S.mult}` : '';
    const mCls = S.turboT > 0 ? 'turbo' : S.mult > 1 ? `hot${S.mult}` : '';
    put('mult', mTxt);
    if (last.mCls !== mCls) { last.mCls = mCls; $('mult').className = mCls; }
    const full = S.open || S.tapT > 0, bar = full ? 1 : Math.round(S.fill * 100) / 100, near = !full && bar >= 0.78;
    if (last.bar !== `${bar}${full}${near}`) {
      last.bar = `${bar}${full}${near}`; $('fill').style.transform = `scaleX(${bar})`;
      $('meter').classList.toggle('full', full); $('meter').classList.toggle('near', near);
      $('meter').setAttribute('aria-label', full ? 'Jackpot liberado' : `Jackpot em ${Math.round(bar * 100)}%`);
    }
    const acts = S.x ? MEC.hud(S) : `${S.act}:${S.goals.map((q) => q.got)}`;
    const fill = Math.round(Math.min(1, S.shown / S.marks[2]) * 200) / 200, mk = S.marks.join(); if (last.marks !== mk) { last.marks = mk; [...$('stars').querySelectorAll('i')].forEach((e, k) => { e.style.left = `${spotOf(k) * 100}%`; }); }
    if (last.stars !== `${fill}${S.stars}${S.hard}`) {
      last.stars = `${fill}${S.stars}${S.hard}`; $('sfill').style.transform = `scaleX(${fill * TOPS})`;
      [...$('stars').querySelectorAll('i')].forEach((e, k) => {
        const on = k < S.stars; e.classList.toggle('on', on);
        e.innerHTML = S.hard ? Scene.BLAZE : on ? Scene.STAR : Scene.STAR_OFF;
      });
      $('prize').classList.toggle('on', S.stars > 2); $('stars').setAttribute('aria-label', `${S.stars} de 3 estrelas`);
    }
    if (last.acts !== acts) {
      last.acts = acts; $('goal').setAttribute('aria-label', S.goals.map((q) => (q.got < q.n ? `Faltam ${Gems.say(q.c, q.n - q.got)}` : '')).filter(Boolean).join(', ') || 'Todos os diamantes');
      $('acts').innerHTML = S.x ? acts : S.goals.map((q) => `<span class="need${q.got >= q.n ? ' ok' : ''}${q.pop ? ' pop' : ''}">${Gems.svg(q.c)}<b>${q.got >= q.n ? '✓' : q.n - q.got}</b></span>`).join('');
      for (const q of S.goals) q.pop = false;
    }
    if (last.hard !== S.hard) { last.hard = S.hard; $('stars').classList.toggle('hot', S.hard); }
    const dots = `${S.ballsLeft}/${S.lv.balls}`; if (last.balls !== dots) {
      last.balls = dots;
      $('balls').innerHTML = S.hard ? '<em>Difícil</em>' : Array.from({ length: S.lv.balls - 1 }, (_, i) => `<i class="${i < S.ballsLeft ? '' : 'off'}"><img class="ball-ic" src="./assets/ball-chrome.png" alt="" /></i>`).join('');
    }
  }

  // ---------- Controles ----------
  function press(i, on) {
    if (on && mode !== 'play') return;
    if (on && S.tapT > 0) { tap(); return; }
    if (on && S.waitVaultTap) { if (S.waitVaultT > 0.15) enterVault(S.held || newBall()); return; }
    if (on && S.ready) { releaseBall(i); return; }
    if (S && S.fin && !inCard()) { if (on) FIN.tap(S); return; }
    if (on && S.x && !flips[i].on && !S.endT && MEC.press(S, i)) return;
    if (on && !flips[i].on) Sfx.tick();
    if (on && S.tab && !flips[i].on) TAB.shift(S.tab, i);
    for (const f of all()) if ((f.side ?? (f.dir > 0 ? 0 : 1)) === i) f.on = on;
  }
  const KEYS = { ArrowLeft: 0, a: 0, ArrowRight: 1, d: 1 };
  addEventListener('keydown', (e) => {
    if (e.key === ' ' && mode === 'play') { e.preventDefault(); if (!e.repeat) { if (S.tapT > 0) tap(); else if (S.waitVaultTap) enterVault(S.held || newBall()); else if (S.ready) releaseBall(); else if (S.fin && !inCard()) FIN.tap(S); else for (const i of [0, 1]) press(i, true); } return; }
    if (e.key in KEYS && !e.repeat) press(KEYS[e.key], true);
    if (e.key === 'Escape') pause();
  });
  addEventListener('keyup', (e) => { if (e.key === ' ') { if (mode === 'play') e.preventDefault(); for (const i of [0, 1]) press(i, false); } if (e.key in KEYS) press(KEYS[e.key], false); });
  addEventListener('blur', () => { for (const i of [0, 1]) press(i, false); });

  // A mesa é o botão: a metade esquerda e a direita movem o flipper de cada lado. Os cantos de baixo mostram onde tocar.
  let ctx = $('cv').getContext('2d');   // muda só durante um quadro da vitrine da Loja
  const cv = $('cv'), fingers = new Map();
  $('stage').addEventListener('pointerdown', (e) => {
    if (mode !== 'play') return;
    if (S.tapT > 0) { tap(); return; }
    if (S.waitVaultTap) {
      if (S.waitVaultT < 0.18) return;
      const r = cv.getBoundingClientRect();
      const mx = (e.clientX - r.left) / r.width * (W + PAD * 2) - PAD;
      const my = (e.clientY - r.top) / r.height * H;
      if (Math.hypot(mx - VAULT.x, my - VAULT.y) <= 95) {
        enterVault(S.held || newBall());
      } else {
        rings.push({ x: VAULT.x, y: VAULT.y, t: 0, r: 95, color: '#ffe47a' });
        glow(VAULT.x, VAULT.y, 100, '#ffd854'); Sfx.tap();
      }
      return;
    }
    if (S.ready) { releaseBall(e.clientX < innerWidth / 2 ? 0 : 1); return; }
    if (S.fin && !inCard()) { FIN.tap(S); return; }
    const i = e.clientX < innerWidth / 2 ? 0 : 1; $('stage').setPointerCapture(e.pointerId); fingers.set(e.pointerId, i); press(i, true);
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('stage').addEventListener(t, (e) => { if (fingers.has(e.pointerId)) { press(fingers.get(e.pointerId), false); fingers.delete(e.pointerId); } });

  // ---------- Efeitos (Motor de Dopamina & Impacto) ----------
  const glow = (x, y, r, color = '#ffe98a') => { if (REDUCED || glows.length > 16) return; glows.push({ x, y, r, color, t: 0 }); };
  const punch = (amt, freeze = 0) => {
    if (REDUCED) return;
    punchT = Math.max(punchT, Math.min(4.5, amt));
    if (freeze && S) S.freeze = Math.max(S.freeze, Math.min(0.045, freeze));
  };
  function burst(x, y, color, n) {
    const cap = lite || REDUCED ? 80 : 240, cnt = Math.max(3, Math.ceil(n * (lite ? 0.45 : 0.72)));
    for (let i = 0; i < cnt && parts.length < cap; i++) {
      const a = Math.random() * TAU, v = 65 + Math.random() * 145;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 35, t: 0, life: 0.34 + Math.random() * 0.28, color, r: 2.2 + Math.random() * 2.8 });
    }
  }
  function sparks(x, y, color, n = 8, speed = 240, stars = false) {
    if (REDUCED) return;
    const cap = lite ? 90 : 260, cnt = lite ? Math.ceil(n * 0.5) : n;
    for (let i = 0; i < cnt && parts.length < cap; i++) {
      const a = Math.random() * TAU, v = speed * (0.45 + Math.random() * 0.75);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, life: 0.24 + Math.random() * 0.24, color: i % 3 === 0 ? '#fff' : color, r: 2 + Math.random() * 2.5, spark: !(stars && i % 3 === 1), star: stars && i % 3 === 1 });
    }
  }
  function shards(x, y, tones, n = 6, bubble = false) {
    if (REDUCED) return;
    const cap = lite ? 90 : 260, cnt = lite ? Math.ceil(n * 0.5) : n;
    for (let i = 0; i < cnt && parts.length < cap; i++) {
      const a = Math.random() * TAU, v = 70 + Math.random() * 170;
      parts.push({
        x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 95,
        t: 0, life: 0.42 + Math.random() * 0.34,
        color: tones[i % tones.length], r: 3.2 + Math.random() * 3.4,
        rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 16,
        shard: !bubble, ringBit: bubble
      });
    }
  }
  function vfx(dt) {
    if (S.x) MEC.vfx(S, dt);
    S.shown += (S.score - S.shown) * Math.min(1, dt * 10); if (S.score - S.shown < 1) S.shown = S.score;
    for (const p of parts) {
      p.t += dt;
      if (p.flat) { p.vx *= 1 - 1.6 * dt; p.vy += (190 - p.vy) * 2.2 * dt; }
      else if (p.smoke) { p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; }
      else if (p.spark) { p.vx *= 1 - 4.2 * dt; p.vy *= 1 - 4.2 * dt; }
      else if (p.star) { p.vx *= 1 - 2.4 * dt; p.vy += 120 * dt; }
      else { p.vy += 540 * dt; if (p.rot != null) p.rot += p.vr * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    parts = parts.filter((p) => p.t < p.life);
    for (const f of floats) { f.t += dt; if (f.pop > 0) f.pop = Math.max(0, f.pop - dt * 5); }
    floats = floats.filter((f) => f.t < 0.82);
    for (const f of flying) {
      f.t += dt * 1.9;
      if (!REDUCED && Math.random() < dt * 28 && parts.length < 240) {
        const e = f.t * f.t, cx = f.x + (f.to[0] - f.x) * e, cy = f.y + (f.to[1] - f.y) * e;
        parts.push({ x: cx + (Math.random() - 0.5) * 6, y: cy + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 24, vy: 18 + Math.random() * 24, t: 0, life: 0.28, color: Gems.COLORS[f.c][1], r: 2.6, star: true });
      }
    }
    flying = flying.filter((f) => f.t < 1);
    for (const q of rings) q.t += dt * 2.3; rings = rings.filter((q) => q.t < 1);
    for (const g of glows) g.t += dt * 3.6; glows = glows.filter((g) => g.t < 1);
    for (const q of bolts) q.t += dt * 3.5; bolts = bolts.filter((q) => q.t < 1);
    for (const w of words) { if (w.hold > 0 && w.t > 0.4) w.hold -= dt; else w.t += dt; } words = words.filter((w) => w.t < 0.9);
    grow = Math.min(1, grow + dt / 1.1); shake = Math.max(0, shake - dt * 22); punchT = Math.max(0, punchT - dt * 32); flash = Math.max(0, flash - dt * 3.8); S.kick = S.kick.map((k) => Math.max(0, k - dt * 3));
    if (S.ready) S.gun = Math.min(1, S.gun + dt * 3.6); else if (S.gunT > 0) { S.gunT -= dt; if (S.gunT <= 0) for (const x of [24, 376]) smoke(x, 556, 7); } else S.gun = Math.max(0, S.gun - dt * 3);
    const near = REDUCED ? 1 : S.tapT > 0 ? 1.12 : S.slow > 0 && S.open ? 1.18 : 1; zoom += (near - zoom) * Math.min(1, dt * 8); if (Math.abs(zoom - 1) < 0.002) zoom = 1; if (S) S.gem = Math.max(0, S.gem - dt * 1.4);
  }

  // ---------- Desenho ----------
  const cardImg = { front: new Image(), back: new Image() };
  function loadPet(i) { const t = Cards.table(i); cardImg.front.src = t.front; cardImg.back.src = t.back; }
  let scale = 1, bg = false, lite = false, lamps = [], coinSpr = null, ringSpr = []; const props = {};
  // O personagem escolhido mora no centro da mesa. O Coelho é o primeiro; nas mecânicas em teste é sempre ele.
  let worn = -1; const who = () => Cards.HEROES[Math.max(0, worn)];
  function face(i) { i = Cards.HEROES[i] && heroOpen(i) ? i : 0; if (i === worn) return; worn = i; img.src = Cards.portrait(i); }
  const img = new Image(); let faceSpr = null; img.onload = () => { if (bg) drawFace(); };
  function drawFace() {
    faceSpr = sprite(72, (g) => {
      g.beginPath(); g.arc(0, 0, 35, 0, TAU); g.fillStyle = '#471482'; g.fill(); g.clip();
      if (img.complete && img.naturalWidth) g.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, -35, -35, 70, 70);
      // Brilho vítreo suave na parte superior do retrato
      const gl = g.createLinearGradient(0, -35, 0, -4);
      gl.addColorStop(0, 'rgba(255, 255, 255, .24)'); gl.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = gl; g.beginPath(); g.ellipse(0, -21, 28, 16, 0, 0, TAU); g.fill();
    });
  }
  function sprite(size, draw) {
    const c = document.createElement('canvas'); c.width = c.height = Math.ceil(size * scale);
    const g = c.getContext('2d'); g.scale(scale, scale); g.translate(size / 2, size / 2); draw(g); return c;
  }
  function resize() {
    const box = $('stage').getBoundingClientRect(); if (!box.width || !box.height) return;
    const is3d = save.cam3d !== false, dpr = Math.min(lite ? 1.5 : 2.5, devicePixelRatio || 1), TW = W + PAD * 2;
    let cw, ch, k, sy = 1;
    if (is3d) {
      // Lente telefoto 3D suave (6.5deg, perspective 1600px) em largura total incluindo os trilhos laterais (TW = W + PAD*2).
      const persp = 1600, rad = 6.5 * Math.PI / 180, py = box.height * 0.14, yBot = box.height - 14, topTarget = 2;
      const hEff = persp * Math.max(200, yBot - topTarget) / ((topTarget - py) * Math.sin(rad) + persp * Math.cos(rad));
      const fullW = Math.max(200, box.width - 2), natH = fullW * (H / TW);
      sy = hEff / natH;
      if (sy < 0.93) { sy = 0.93; ch = hEff / sy; k = ch / H; }
      else if (sy > 1.05) { sy = 1.05; ch = hEff / sy; k = Math.min(fullW / TW, ch / H); }
      else { k = fullW / TW; ch = natH; }
      cw = W * k;
    } else {
      k = Math.min((box.width - 4) / TW, box.height / H);
      cw = W * k; ch = H * k;
    }
    const padPx = PAD * k;
    cv.style.width = `${TW * k}px`; cv.style.height = `${ch}px`;
    cv.style.marginLeft = `${-padPx}px`;
    const cab = $('cabinet');
    if (cab) {
      cab.style.width = `${cw}px`; cab.style.height = `${ch}px`;
      cab.style.setProperty('--sy', sy.toFixed(4));
    }
    scale = k * dpr; cv.width = Math.round(TW * scale); cv.height = Math.round(H * scale);
    coinSpr = sprite(24, (g) => { if (!Sprites.draw(g, 'icon-coin', 0, 0, 22, 22)) { disc(g, 0, 0, 10.8, '#7a4408'); disc(g, 0, -0.4, 10, metal(g, 10)); cash(g, 0, 0, 0.62, '#fff6c4'); } });
    ringSpr = [0, 1, 2].map((tier) => sprite(136, (g) => {   // medalhão do Coelho com tambor 3D cilíndrico proporcional + aro esculpido
      const halo = g.createRadialGradient(0, 0, 38, 0, 0, 64);
      halo.addColorStop(0, tier === 2 ? 'rgba(255, 224, 110, .68)' : tier ? 'rgba(255, 214, 78, .52)' : 'rgba(226, 130, 255, .5)');
      halo.addColorStop(0.65, tier ? 'rgba(255, 190, 50, .2)' : 'rgba(180, 90, 255, .18)');
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = halo; g.beginPath(); g.arc(0, 0, 64, 0, TAU); g.fill();
      // Tambor cilíndrico 3D equilibrado
      disc(g, 0, 9.2, 52.8, 'rgba(6, 1, 18, .48)');
      const drum = g.createLinearGradient(-52, 0, 52, 0);
      drum.addColorStop(0, '#2c0852'); drum.addColorStop(0.24, '#8a4606'); drum.addColorStop(0.5, '#f2b028'); drum.addColorStop(0.78, '#7d3c06'); drum.addColorStop(1, '#20053d');
      disc(g, 0, 5.0, 52.4, '#200538');
      disc(g, 0, 4.2, 50.8, drum);
      if (Sprites.draw(g, 'vault-ring', 0, -2.0, 114, 114)) return;
      const M = tier ? undefined : ['#ffffff', '#e4d4ff', '#9c86c4', '#4e3c78'], dark = tier ? '#8c4806' : '#3e2766';
      disc(g, 0, -2.0, 49.5, '#24073d'); disc(g, 0, -2.0, 47.5, metal(g, 47, M));
      disc(g, 0, -2.0, 43.5, dark); disc(g, 0, -2.0, 42.2, metal(g, 42, M)); disc(g, 0, -2.0, 36.5, dark);
    }));
    // Soquetes 1-2-3 do medalhão com base cilíndrica 3D
    for (const id of ['now', 'wait', 'r', 'g', 'b']) props[id] = sprite(36, (g) => {
      const gem = id.length === 1;
      disc(g, 0, 4.4, 13.4, 'rgba(6, 1, 18, .44)');
      disc(g, 0, 2.2, 13.4, '#200538');
      disc(g, 0, 1.5, 12.2, '#7a3c06');
      if (!Sprites.draw(g, 'socket-now', 0, -1.2, 29, 29)) {
        disc(g, 0, -1.2, 13.8, '#24073d'); disc(g, 0, -1.2, 11.8, '#f0a61c'); disc(g, 0, -1.2, 9.2, '#40156e');
      } else if (id === 'wait') {
        g.fillStyle = 'rgba(20, 4, 38, .38)'; g.beginPath(); g.arc(0, -1.2, 13, 0, TAU); g.fill();
      }
      if (gem) Sprites.draw(g, { r: 'gem-pink', g: 'gem-green', b: 'gem-blue' }[id], 0, -1.2, 18, 18);
    });
    drawFace();
    lamps = THEMES.map((_, t) => sprite(22, (g) => Scene.bulb(g, t, true))); sky = null; bg = true;
  }
  Sprites.onLoad(() => { if (bg) { delete pics[0]; resize(); } });
  // ---------- Cenário: uma tela pronta por estágio e nível; a nova sobe por cima da antiga depois de cada jackpot ----------
  // Os cantos da mesa mostram o último quadro que o jogador terminou no estágio. Sem nenhum pronto (-1), só o desenho genérico: a mesa não entrega a surpresa.
  const levelNow = (t = S ? S.theme : save.stage) => Math.min(3, Quadros.built(t)) - 1;
  let sky = null, old = null, grow = 1, paged = -1, skies = {};   // skies: cenários prontos dos andares, para a troca não engasgar
  function scenery(t, lv, build) {
    const tone = S ? S.tone : t, id = `${t}.${tone}:`, key = `${id}${lv}:${cv.width}`; if (!bg || (sky && sky.key === key)) return;
    if (S && S.x && skies[key]) { sky = skies[key]; old = null; grow = 1; if (paged !== t) Scene.page(paged = t); return; }
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.scale(scale, scale);
    Scene.board(g, t, lv, THEMES[t], WALLS.slice(-2), tone); for (const [x, y] of BULBS) { g.save(); g.translate(x, y); Scene.bulb(g, t, false); g.restore(); } c.key = key;
    c.corners = [0, 1].map((m) => { const q = document.createElement('canvas'); q.width = Math.ceil(118 * scale); q.height = Math.ceil(140 * scale); const z = q.getContext('2d'); z.scale(scale, scale); z.translate(m ? -282 : 0, -580); Scene.corner(z, t, lv, m); return q; });
    old = build && !REDUCED ? sky : null; grow = old ? 0 : 1; sky = c; if (S && S.x) { for (const k in skies) if (k.startsWith(id)) delete skies[k]; skies[key] = c; } if (paged !== t) Scene.page(paged = t);
  }
  const BULBS = [];
  for (let x = 30; x <= 370; x += 34) BULBS.push([x, 5.5]);
  for (let y = 38; y <= 550; y += 34) BULBS.push([394.5, y]);
  for (let y = 548; y >= 38; y -= 34) BULBS.unshift([5.5, y]);

  function spr(s, x, y, size, k = 1) { ctx.drawImage(s, x - size * k / 2, y - size * k / 2, size * k, size * k); }
  // Flipper 3D cônico com corpo inferior extrudado + sprite Nano Banana no topo.
  function drawFlipper(f) {
    const L = f.len || FL, im = Mesa.flip(Sprites.get('flipper-gold')), r0 = FR + 3.2, r1 = FR - 1.4;
    const shape = (expand = 0) => {
      const a0 = r0 + expand, a1 = r1 + expand;
      ctx.beginPath();
      ctx.arc(0, 0, a0, Math.PI / 2, -Math.PI / 2, false);
      ctx.lineTo(L, -a1);
      ctx.arc(L, 0, a1, -Math.PI / 2, Math.PI / 2, false);
      ctx.closePath();
    };
    // 1. Sombra projetada sobre o feltro
    ctx.save(); ctx.translate(f.x, f.y + 7.6); ctx.scale(f.dir, 1); ctx.rotate(f.a);
    shape(2.0); ctx.fillStyle = 'rgba(6, 1, 18, .45)'; ctx.fill(); ctx.restore();
    // 2. Corpo lateral 3D extrudado
    ctx.save(); ctx.translate(f.x, f.y + 3.6); ctx.scale(f.dir, 1); ctx.rotate(f.a);
    shape(2.0); ctx.fillStyle = '#200538'; ctx.fill();
    shape(0.5); ctx.fillStyle = Mesa.side(); ctx.fill();
    ctx.restore();
    // 3. Face superior elevada
    ctx.save();
    ctx.translate(f.x, f.y - 1.6);
    ctx.scale(f.dir, 1);
    ctx.rotate(f.a);
    if (im) {
      const w = (L + 6) / 0.65, h = 30;
      ctx.drawImage(im, -w * 0.263, -h / 2, w, h);
      if (f.on) { ctx.globalAlpha = 0.22; shape(-0.5); ctx.fillStyle = '#fff6c4'; ctx.fill(); ctx.globalAlpha = 1; }
      ctx.restore();
      return;
    }
    shape(2.4); ctx.fillStyle = '#24073d'; ctx.fill();
    const bodyG = ctx.createLinearGradient(0, -r0, 0, r0);
    bodyG.addColorStop(0, '#a34de8'); bodyG.addColorStop(0.5, '#6821ad'); bodyG.addColorStop(1, '#3b0d6a');
    shape(0.2); ctx.fillStyle = bodyG; ctx.fill();
    disc(ctx, 0, 0, 6.2, '#24073d'); disc(ctx, 0, 0, 4.8, '#e69c18'); disc(ctx, 0, 0, 3.2, '#e4ecfa');
    ctx.restore();
  }
  function draw() {
    if (!bg) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); const place = S ? S.theme : save.stage; if (!sky || !S) scenery(place, levelNow());
    const sh = shake + punchT * 0.7;
    const zx = VAULT.x * scale * (1 - zoom) + (Math.random() - 0.5) * sh * 1.8 * scale, zy = VAULT.y * scale * (1 - zoom) + (Math.random() - 0.5) * sh * 1.8 * scale, z = S ? zoom * (1 + shake * 0.004) : 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    // Troca de andar: a tela inteira de antes sai e a nova entra, com a laje no meio. Com movimento mínimo, uma dissolve na outra.
    const sl = S && S.x && S.x.slide > 0 ? S.x : null, se = sl ? (1 - sl.slide) ** 2 * (1 + 2 * sl.slide) : 0, go = sl && !REDUCED ? 1 - se : 0, off = sl ? -sl.dy * go * cv.height : 0, offX = sl ? sl.dx * go * cv.width : 0;
    const ox = PAD * scale * z + (S ? VAULT.x * scale * (1 - zoom) + (Math.random() - 0.5) * sh * 1.8 * scale : 0) + offX;
    const oy = (S ? VAULT.y * scale * (1 - zoom) + (Math.random() - 0.5) * sh * 1.8 * scale : 0) + off;
    if (go) ctx.drawImage(sl.snap, offX - sl.dx * cv.width, off + sl.dy * cv.height);
    ctx.setTransform(z, 0, 0, z, ox, oy); ctx.drawImage(old || sky, 0, 0);
    if (old) { ctx.globalAlpha = grow; ctx.drawImage(sky, 0, 0); ctx.globalAlpha = 1; if (grow >= 1) old = null; }
    ctx.setTransform(scale * z, 0, 0, scale * z, ox, oy);
    drawChutes();
    for (const i of [0, 1]) corner(i, S && flips[i].on);
    const open = S && S.open;
    const fever = S && (S.mult >= 4 || S.turboT > 0);
    const hot = open || fever || (S && (S.tapT > 0 || S.hold > 0 || S.fin));
    const tick = Math.floor(clock * (REDUCED ? 0 : S && (S.tapT > 0 || S.party) ? 8 : fever ? 4.2 : hot ? 1.8 : 0.85));
    if (!Mesa.lamps(ctx, BULBS, REDUCED ? 0 : clock, hot)) BULBS.forEach(([x, y], i) => { if ((i + tick) % 3 === 0) spr(lamps[place], x, y, 22); });
    if (!S) { drawVault(0, false); drawChuteGlass(); return; }

    if (fever && !REDUCED) drawFever();
    drawGlows();
    TAB.under(S, S.tab, ctx, cv.width, cv.height, REDUCED ? 0 : clock); if (S.x && !S.fin) MEC.under(S, ctx, REDUCED ? 0 : clock); M.draw(S, ctx); if (S.x && !S.fin) MEC.over(S, ctx, REDUCED ? 0 : clock); drawVault(S.fill, open); if (S.loose) drawLoose();
    if (S.party && S.hold > 0) drawRays(); drawRings();
    for (const q of bolts) {
      if (q.t < 0) continue;
      ctx.globalAlpha = 1 - q.t; ctx.strokeStyle = '#9be8ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(q.x, q.y);
      ctx.lineTo((q.x + q.x2) / 2 + 9, (q.y + q.y2) / 2 - 9); ctx.lineTo((q.x + q.x2) / 2 - 7, (q.y + q.y2) / 2 + 7); ctx.lineTo(q.x2, q.y2); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (S.saveT > 0 && (!S.fin || inCard()) && !(S.x && MEC.below(S))) {
      const pulse = S.saveT < 3 && tick % 2 ? 0.35 : 0.92;
      ctx.save(); ctx.globalAlpha = pulse * 0.45; ctx.fillStyle = '#5ee8ff'; ctx.beginPath(); ctx.roundRect(144, H - 19, 112, 13, 6); ctx.fill();
      ctx.globalAlpha = pulse; ctx.fillStyle = '#b4f4ff'; ctx.beginPath(); ctx.roundRect(150, H - 16, 100, 7, 4); ctx.fill();
      ctx.restore();
    }
    if (S.combo >= 4 && S.comboT > 0 && !S.fin && !S.ready && !(S.tapT > 0) && !S.waitVaultTap) drawComboBadge();

    for (const f of all()) drawFlipper(f);
    if (S.ready) drawPath();
    if (S.gun > 0) for (const i of [0, 1]) drawCannon(i); drawParts();
    for (const f of flying) if (f.t > 0) { const e = f.t * f.t; ctx.save(); ctx.translate(f.x + (f.to[0] - f.x) * e, f.y + (f.to[1] - f.y) * e); Gems.draw(ctx, f.c, 1.15 - e * 0.32); ctx.restore(); }
    drawFloats();
    if (S.fin) FIN.draw(S, ctx, REDUCED ? 0 : clock, cardImg.back, glowOf());
    drawBalls(false); TAB.over(S, S.tab, ctx, REDUCED ? 0 : clock); drawBalls(true); if (S.x && !S.fin) MEC.onBall(S, ctx, REDUCED ? 0 : clock);
    drawChuteGlass();
    if (sl) { ctx.save(); if (REDUCED) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - se; ctx.drawImage(sl.snap, 0, 0); } else MEC.slab(S, ctx); ctx.restore(); }
    if (save.hits) drawHits();
    if (S.waitVaultTap) {
      ctx.fillStyle = 'rgba(28, 6, 52, .52)'; ctx.fillRect(-PAD - 20, -20, W + PAD * 2 + 40, H + 40);
      drawRays(); drawVault(1, true); drawRings();
      const pulse = REDUCED ? 0 : Math.sin(clock * 8) * 6;
      ctx.save();
      ctx.strokeStyle = '#ffe47a'; ctx.lineWidth = 4.5; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(VAULT.x, VAULT.y, 58 + pulse, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.arc(VAULT.x, VAULT.y, 68 + pulse * 1.3, 0, TAU); ctx.stroke();
      ctx.restore();
      const py = VAULT.y > 320 ? VAULT.y - 98 : VAULT.y + 106;
      const k = 1 + (REDUCED ? 0 : Math.sin(clock * 9) * 0.05);
      ctx.save(); ctx.translate(200, py); ctx.scale(k, k);
      big(`TOQUE ${who().at.toUpperCase()}!`, 0, 0, 32, '#ffe05a');
      ctx.restore();
      big('Resgate o Jackpot antes do bônus final!', 200, py + 28, 15.5, '#fff6d6');
    }
    if (S.tapT > 0) {
      ctx.fillStyle = 'rgba(43,10,74,.66)'; ctx.fillRect(-60 - PAD, -60, W + 120 + PAD * 2, H + 120);
      drawRays(); drawGlows(); drawVault(0, true); drawRings();
      drawParts();
      flat(); ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = '#2b0a4a'; ctx.fillStyle = '#fff';
      const k = 1 + (REDUCED ? 0 : Math.sin(clock * 22) * 0.06);
      ctx.save(); ctx.translate(200, 424); ctx.scale(k, k); ctx.font = '700 44px Fredoka, sans-serif'; ctx.fillStyle = '#ffdc50'; ctx.strokeText('TOQUE RÁPIDO!', 0, 0); ctx.fillText('TOQUE RÁPIDO!', 0, 0); ctx.restore();
      big(`+${ui.fmt(S.pot)}`, 200, 492, 36 + Math.min(S.taps, TUNE.tapMax) * 1.4, '#ffe98a');
    }
    if (S.hold > 0 && S.party) { flat(); const t = TUNE.party - S.hold; Mesa.party(ctx, REDUCED ? 0.8 : t, { x: VAULT.x, y: VAULT.y, h: H }); const k = Math.min(1, t / 1.1), v = S.win * (1 - (1 - k) ** 3); big(`+${ui.fmt(v)}`, 200, 392, REDUCED ? 52 : 44 + k * 16 + Math.abs(Math.sin(t * 14)) * (1 - k) * 8, '#ffdc50'); }
    drawWords(); if (S.starFx && !S.show) drawStar(); if (S.show > 0) { flat(); drawCard(); } drawFlash();
  }
  // Visor de colisão (aba Teste): em ciano, o que a bola toca de verdade.
  function drawHits() {
    const L = [...WALLS.map((s) => ['l', ...s, 0]), ...TAB.shapes(S.tab), ...M.live(S).map((p) => (p.mat === 'bolha' ? ['c', p.x, p.y, 12.5] : ['r', p.x, p.y, 26, 23])), ['c', VAULT.x, VAULT.y, VAULT.r], ...all().map((f) => ['l', f.x, f.y, ...tip(f), FR]), ...S.balls.map((b) => ['c', b.x, b.y, R]), ...(S.x ? MEC.shapes(S) : [])];
    ctx.lineCap = 'round'; ctx.lineWidth = 1.4; ctx.strokeStyle = '#00f6ff'; ctx.fillStyle = 'rgba(0, 246, 255, .22)';
    for (const [k, a, b, c, d, r] of L) {
      ctx.beginPath(); if (k === 'c') ctx.arc(a, b, c, 0, TAU); else if (k === 'r') ctx.rect(a - c / 2, b - d / 2, c, d);
      else { const t = Math.atan2(d - b, c - a); ctx.arc(a, b, r, t + Math.PI / 2, t - Math.PI / 2); ctx.arc(c, d, r, t - Math.PI / 2, t + Math.PI / 2); ctx.closePath(); }
      ctx.fill(); ctx.stroke();
    }
  }
  // Calhas/tubos 3D externos de lançamento nas laterais do gabinete.
  function traceChute(i) {
    const cx = CHUTE_X(i);
    ctx.beginPath();
    ctx.moveTo(cx, 578);
    ctx.lineTo(cx, 72);
    ctx.bezierCurveTo(cx, 14, i ? 378 : 22, 6, i ? 320 : 80, 22);
  }
  function drawChutes() {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const i of [0, 1]) {
      const cx = CHUTE_X(i), active = S && (S.ready || S.balls.some((b) => b.chute && b.chute.i === i));
      ctx.save(); ctx.translate(i ? 3 : -3, 5);
      traceChute(i); ctx.lineWidth = 24; ctx.strokeStyle = 'rgba(6, 1, 18, .48)'; ctx.stroke();
      ctx.restore();
      traceChute(i); ctx.lineWidth = 23; ctx.strokeStyle = '#24073d'; ctx.stroke();
      traceChute(i); ctx.lineWidth = 19.5; ctx.strokeStyle = '#a85a08'; ctx.stroke();
      traceChute(i); ctx.lineWidth = 17.5; ctx.strokeStyle = '#f2b22c'; ctx.stroke();
      traceChute(i); ctx.lineWidth = 13.5; ctx.strokeStyle = active ? '#320b5c' : '#20053b'; ctx.stroke();
      traceChute(i); ctx.lineWidth = 8.5; ctx.strokeStyle = active ? 'rgba(92, 34, 156, .65)' : 'rgba(54, 14, 96, .55)'; ctx.stroke();
      disc(ctx, cx, 578, 12.5, '#24073d'); disc(ctx, cx, 578, 10, '#d88814'); disc(ctx, cx, 578, 6.5, '#3b0d6e');
      const ex = i ? 320 : 80, ey = 22;
      disc(ctx, ex, ey, 11.5, '#24073d'); disc(ctx, ex, ey, 9.2, '#f2b22c'); disc(ctx, ex, ey, 6.4, '#1a0430');
    }
    ctx.restore();
  }
  function drawChuteGlass() {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const i of [0, 1]) {
      const cx = CHUTE_X(i);
      ctx.beginPath(); ctx.moveTo(cx - (i ? 3 : -3), 552); ctx.lineTo(cx - (i ? 3 : -3), 76);
      ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(255, 250, 225, .28)'; ctx.stroke();
      for (const y of [170, 310, 450]) {
        ctx.fillStyle = '#24073d'; ctx.fillRect(cx - 11.5, y - 3.5, 23, 7);
        ctx.fillStyle = '#ffd44d'; ctx.fillRect(cx - 10, y - 2, 20, 4);
        ctx.fillStyle = '#fff6c8'; ctx.fillRect(cx - 8, y - 1.5, 16, 1.4);
      }
    }
    ctx.restore();
  }
  const flat = () => ctx.setTransform(scale, 0, 0, scale, PAD * scale, 0);
  function big(t, x, y, size, c) { ctx.font = `700 ${size}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.3; ctx.strokeStyle = '#2b0a4a'; ctx.fillStyle = c; ctx.strokeText(t, x, y); ctx.fillText(t, x, y); }
  function drawFlash() { if (flash <= 0) return; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, flash) * 0.55; ctx.fillStyle = '#fff8dc'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1; }
  // Brilhos radiais de impacto sobre o feltro (efeito LED de fliperama real).
  function drawGlows() {
    if (!glows.length) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const q of glows) {
      const a = (1 - q.t) * (1 - q.t) * 0.62, rad = q.r * (0.48 + q.t * 0.75);
      const rg = ctx.createRadialGradient(q.x, q.y, 1, q.x, q.y, rad);
      rg.addColorStop(0, q.color); rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = a; ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(q.x, q.y, rad, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  // Aura pulsante nas bordas durante Combo x4/x5 ou Turbo.
  function drawFever() {
    const pulse = 0.5 + 0.5 * Math.sin(clock * 9), hot = S.turboT > 0 || S.mult >= 5;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hot ? '#ff72c8' : '#ffd854';
    ctx.globalAlpha = 0.16 + pulse * 0.16; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.roundRect(14, 14, W - 28, H - 28, 22); ctx.stroke();
    ctx.globalAlpha = 0.3 + pulse * 0.2; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  // Indicador discreto de ritmo de Combo na parte baixa da mesa (com barra de tempo).
  function drawComboBadge() {
    const frac = Math.max(0, Math.min(1, S.comboT / 2.4)), cols = ['#fff', '#7ef4ff', '#7dffb0', '#ffe066', '#ff80d5'];
    const c = S.turboT > 0 ? '#ff9d2e' : cols[Math.min(4, S.mult - 1)];
    ctx.save(); ctx.translate(200, 578);
    ctx.globalAlpha = Math.min(0.92, frac * 2.2);
    ctx.fillStyle = 'rgba(24, 5, 44, .72)'; ctx.beginPath(); ctx.roundRect(-62, -14, 124, 24, 12); ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = c; ctx.globalAlpha *= 0.32; ctx.beginPath(); ctx.roundRect(-58, 5, 116 * frac, 3, 1.5); ctx.fill();
    ctx.globalAlpha = Math.min(0.95, frac * 2.2);
    ctx.textAlign = 'center'; ctx.font = '700 13px Fredoka, sans-serif'; ctx.fillStyle = c;
    ctx.fillText(S.turboT > 0 ? `TURBO • ${S.combo} HITS` : `${S.combo} HITS • x${S.mult}`, 0, 1);
    ctx.restore();
  }
  function drawRings() {
    for (const q of rings) {
      ctx.strokeStyle = q.color || '#fff';
      ctx.globalAlpha = (1 - q.t) * (q.r > 100 ? 0.85 : 0.65);
      ctx.lineWidth = (q.r > 100 ? 9 : 4.8) * (1 - q.t) + 1.2;
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 - (1 - q.t) ** 2), 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // Raios de luz que saem do Coelho no jackpot.
  function drawRays() { ctx.fillStyle = '#ffe98a'; for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + (REDUCED ? 0 : clock * 0.8); ctx.globalAlpha = i % 2 ? 0.1 : 0.2; ctx.beginPath(); ctx.moveTo(VAULT.x, VAULT.y); ctx.arc(VAULT.x, VAULT.y, 640, a, a + 0.22); ctx.fill(); } ctx.globalAlpha = 1; }
  function drawParts() {
    for (const p of parts) {
      const k = p.t / p.life;
      if (p.coin) spr(coinSpr, p.x, p.y, 24, p.r / 9);
      else if (p.flat) { const z = p.flat + p.t * 7; ctx.globalAlpha = Math.min(1, (p.life - p.t) * 4); ctx.save(); ctx.translate(p.x + Math.sin(z) * 5, p.y); ctx.rotate(Math.sin(z * 0.6) * 0.9); ctx.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(z))); if (!Sprites.draw(ctx, 'fx-bill', 0, 0, p.r * 2.5, p.r * 1.55)) note(ctx, p.r, p.r * 0.5); ctx.restore(); ctx.globalAlpha = 1; }
      else if (p.smoke) { const r = p.r * (1 + k * 1.6); ctx.globalAlpha = (1 - k) * 0.65; if (!Sprites.draw(ctx, 'fx-smoke', p.x, p.y, r * 2.3, r * 2.3)) disc(ctx, p.x, p.y, r, '#fff'); ctx.globalAlpha = 1; }
      else if (p.spark) {
        ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1.5, p.r * (1 - k * 0.45)); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.052, p.y - p.vy * 0.052); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.1, p.r * 0.45 * (1 - k)), 0, TAU); ctx.fill();
        ctx.restore();
      }
      else if (p.star) {
        const s = p.r * (1.35 - k * 0.8);
        ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(p.x, p.y);
        if (!Sprites.draw(ctx, 'fx-spark-star', 0, 0, s * 3.4, s * 3.4)) {
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.moveTo(0, -s * 1.55); ctx.quadraticCurveTo(0, 0, s * 1.55, 0); ctx.quadraticCurveTo(0, 0, 0, s * 1.55); ctx.quadraticCurveTo(0, 0, -s * 1.55, 0); ctx.quadraticCurveTo(0, 0, 0, -s * 1.55); ctx.fill();
        }
        ctx.restore();
      }
      else if (p.shard) {
        ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0);
        ctx.fillStyle = '#24073d'; ctx.fillRect(-p.r - 1, -p.r * 0.6 - 1, p.r * 2 + 2, p.r * 1.2 + 2);
        ctx.fillStyle = p.color; ctx.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2);
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 0.35);
        ctx.restore();
      }
      else if (p.ringBit) {
        ctx.save(); ctx.globalAlpha = (1 - k) * 0.85; ctx.strokeStyle = p.color; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.8 + k * 0.9), 0, TAU); ctx.stroke(); ctx.restore();
      }
      else { ctx.globalAlpha = 1 - k; disc(ctx, p.x, p.y, p.r, p.color); ctx.globalAlpha = 1; }
    }
  }
  function drawFloats() {
    ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2b0a4a';
    for (const f of floats) {
      const z = f.n >= 1000 ? 24 : f.n >= 250 ? 19 : 15, t = `+${ui.fmt(f.n)}`;
      const popK = REDUCED ? 1 : f.t < 0.12 ? 0.55 + (f.t / 0.12) * 0.72 : 1 + Math.max(0, 0.27 - (f.t - 0.12) * 1.8) + (f.pop || 0) * 0.18;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (0.82 - f.t) * 4);
      ctx.translate(f.x, f.y - f.t * 38);
      ctx.scale(popK, popK);
      ctx.font = `700 ${z}px Fredoka, sans-serif`; ctx.lineWidth = z * 0.34;
      ctx.fillStyle = f.n >= 1000 ? '#ffdc50' : f.n >= 500 ? '#ffb838' : f.n >= 250 ? '#ffe98a' : '#fff';
      ctx.strokeText(t, 0, 0); ctx.fillText(t, 0, 0);
      ctx.restore();
    }
  }
  // Setas luminosas subindo dentro dos dois trilhos externos à espera do disparo.
  function drawPath() {
    ctx.save(); ctx.strokeStyle = '#ffe98a'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 2.4;
    for (const i of [0, 1]) {
      for (let k = 0; k < 8; k++) {
        const z = (k + (REDUCED ? 0.5 : (clock * 1.9) % 1)) / 8, t = 0.04 + z * 0.90;
        const [x, y] = chuteAt(i, t), [x2, y2] = chuteAt(i, Math.min(1, t + 0.02));
        const a = Math.atan2(y2 - y, x2 - x);
        ctx.save(); ctx.globalAlpha = Math.sin(z * Math.PI) * 0.9 * S.gun;
        ctx.translate(x, y); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(-4, -3.5); ctx.lineTo(2, 0); ctx.lineTo(-4, 3.5); ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  // Estrela ganha: cresce no alto da mesa e voa para a barra.
  function star(g, x, y, r, f, line) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - Math.PI / 2, q = i % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.lineJoin = 'round'; if (line) { g.lineWidth = line; g.strokeStyle = '#2b0a4a'; g.stroke(); } g.fillStyle = f; g.fill(); }
  // Labaredas atrás da estrela do Difícil.
  function flames(x, y, r) {
    for (const [k, c] of [[1.75, '#2b0a4a'], [1.62, '#ff4a1a'], [1.25, '#ffb02e']]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - r * k * 0.72, y + r * 0.35);
      for (let i = 0; i <= 4; i++) { const a = x + (i / 4 - 0.5) * r * k * 1.44, h = r * k * (i % 2 ? 0.45 : 0.95 + (REDUCED ? 0 : Math.sin(clock * 15 + i * 2.1) * 0.13)) * (i === 2 ? 1.18 : 0.9); ctx.quadraticCurveTo(a - r * 0.14, y - h * 0.5, a, y - h); }
      ctx.quadraticCurveTo(x + r * k * 0.85, y, x + r * k * 0.72, y + r * 0.35); ctx.arc(x, y + r * 0.35, r * k * 0.72, 0, Math.PI); ctx.fill();
    }
  }
  // Reflexo arco-íris sobre a carta foil, centrada na origem.
  function holo(g, w, h, time) {
    g.save(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * 0.1); g.clip(); const u = ((time * 0.45) % 1) * 2 - 1, q = g.createLinearGradient(-w * 1.2 + u * w, -h / 2, w * 1.2 + u * w, h / 2);
    ['#ff5fa8', '#ffe27a', '#5ff0c0', '#6aa8ff', '#d07aff', '#ff5fa8', '#ffe27a', '#5ff0c0'].forEach((c, i) => q.addColorStop(i / 7, c)); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.75; g.fillStyle = q; g.fillRect(-w, -h, w * 2, h * 2);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.4; g.fillStyle = '#fff'; const x = u * w * 1.5; g.beginPath(); g.moveTo(x - w * 0.12, h); g.lineTo(x + w * 0.38, -h); g.lineTo(x + w * 0.56, -h); g.lineTo(x + w * 0.06, h); g.fill();
    for (let i = 0; i < 7; i++) { const s = Math.max(0, Math.sin(time * 3.2 + i * 2.3)) * w * 0.075, a = (Math.sin(i * 12.9) * 0.42) * w, b = (Math.cos(i * 7.7) * 0.42) * h; g.globalAlpha = 0.95; g.beginPath(); g.moveTo(a, b - s); g.quadraticCurveTo(a, b, a + s, b); g.quadraticCurveTo(a, b, a, b + s); g.quadraticCurveTo(a, b, a - s, b); g.quadraticCurveTo(a, b, a, b - s); g.fill(); }
    g.restore();
  }
  function drawStar() {
    const { n, t } = S.starFx, u = Math.max(0, (t - 0.75) / 0.4), e = u * u, k = REDUCED ? 1 : t < 0.22 ? t / 0.22 * 1.25 : Math.max(1, 1.25 - (t - 0.22) * 2.5), x = 200 + (spotOf(n - 1) * 232 - 200) * e, y = 150 - 190 * e, r = 44 * k * (1 - e * 0.7); flat();
    const s = r * (S.hard ? 2.85 : 2.4);
    if (!Sprites.draw(ctx, S.hard ? 'star-blaze' : 'star-on', x, y, s, s)) {
      if (S.hard) flames(x, y, r);
      star(ctx, x, y, r, S.hard ? '#a81c0a' : '#c9780e', 12 * (1 - e * 0.5)); star(ctx, x, y - 2, r * 0.94, '#ffd54a'); star(ctx, x - r * 0.05, y - r * 0.08, r * 0.6, '#fff3b8');
    }
    if (!u) big(n === 3 ? '3 estrelas!' : n === 1 ? '1 estrela!' : '2 estrelas!', 200, 226, 28 * Math.min(1, k), '#ffe98a');
  }
  // Canhão acoplado na base de cada trilho lateral externo (dispara reto para cima pelo tubo).
  function drawCannon(i) {
    const m = i ? -1 : 1, load = !!S.ready && mode === 'play', p = load && !REDUCED ? 1 + Math.sin(clock * 6 + i * 3) * 0.06 : 1, [mx, my] = MOUTH(i), back = S.kick[i] ** 2 * 9, g1 = S.gun - 1, pop = Math.max(0, 1 + 2.7 * g1 ** 3 + 1.7 * g1 * g1);
    if (load) { const k = (clock * 1.3 + i * 0.5) % 1; ctx.strokeStyle = '#ffe98a'; ctx.lineWidth = 4; ctx.globalAlpha = (1 - k) * S.gun; ctx.beginPath(); ctx.arc(mx, my, 10 + k * 20, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    ctx.save(); ctx.translate(CHUTE_X(i), 578); ctx.scale(m * pop, pop); ctx.translate(0, back); ctx.scale(p, p);
    if (Sprites.get('cannon-gold')) {
      if (load) drawBall(ctx, 0, -34, R + 0.5, skinOf(), false);
      ctx.save(); ctx.shadowColor = 'rgba(10, 2, 22, .45)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 3;
      Sprites.draw(ctx, 'cannon-gold', 0, -10, 27, 42);
      ctx.restore();
      ctx.restore();
    } else {
      const box = (x, y, w, h, r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
      box(-10, -32, 20, 40, 6, '#24073d');
      const barG = ctx.createLinearGradient(-8, 0, 8, 0); barG.addColorStop(0, '#b578ff'); barG.addColorStop(0.35, '#7a2ed8'); barG.addColorStop(1, '#3b0c6e');
      box(-8, -30, 16, 36, 4.5, barG);
      if (load) drawBall(ctx, 0, -34, R + 0.5, skinOf(), false);
      box(-12, -35, 24, 9, 4.5, '#24073d'); box(-10, -33.2, 20, 5.5, 2.5, '#f2a81c'); ctx.restore();
    }
    if (S.kick[i] > 0.5) { ctx.globalAlpha = S.kick[i]; for (const [r, c] of [[26, '#ffb02e'], [17, '#ffe98a'], [9, '#fff']]) { ctx.fillStyle = c; ctx.beginPath(); for (let a = 0; a < 16; a++) { const q = a * TAU / 16, z = r * (a % 2 ? 0.5 : 1); ctx.lineTo(mx + Math.cos(q) * z, my - 6 + Math.sin(q) * z); } ctx.fill(); } ctx.globalAlpha = 1; }
  }
  function drawWords() {
    flat(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const w of words) {
      const k = REDUCED ? 1 : w.big ? (w.t < 0.1 ? 0.4 + w.t * 9 : 1.3 - Math.min(0.3, (w.t - 0.1) * 3)) : (w.t < 0.12 ? 0.65 + (w.t / 0.12) * 0.5 : Math.max(1, 1.15 - (w.t - 0.12) * 1.2));
      ctx.save(); ctx.globalAlpha = Math.min(1, (0.9 - w.t) * 4); ctx.translate(w.x, w.y - w.t * 16); ctx.rotate(w.rot * 0.6); ctx.scale(k, k);
      ctx.font = `700 ${w.size}px Fredoka, sans-serif`; const fit = Math.min(1, 330 / ctx.measureText(w.txt).width); ctx.scale(fit, fit); const q = ctx.createLinearGradient(0, -w.size * 0.75, 0, w.size * 0.1); q.addColorStop(0, '#fff'); q.addColorStop(0.45, w.color === '#fff' ? '#ffe98a' : w.color); q.addColorStop(1, w.color === '#fff' || w.color === '#ffe98a' ? '#c9780e' : w.color);
      for (const [z, k] of [[0.42, '#24073d'], [0.16, '#a8460a']]) { ctx.lineWidth = w.size * z; ctx.strokeStyle = k; ctx.strokeText(w.txt, 0, 0); } ctx.fillStyle = q; ctx.fillText(w.txt, 0, 0); ctx.restore();
    }
  }
  // Bola principal em sprite Nano Banana cromado; skins extras da loja preservadas. Em chamas, todas ficam douradas.
  const skinOf = () => meta.SKINS[Mesa.on('ball')];
  function drawBall(g, x, y, r, q, hot) {
    if (hot && Sprites.draw(g, 'ball-fire', x, y, r * 2.55, r * 2.55)) return;
    if (!hot && q.name === 'Prata' && Sprites.draw(g, 'ball-chrome', x, y, r * 2.26, r * 2.26)) return;
    disc(g, x, y, r + 1.8, hot ? '#24073d' : q.rim || '#24073d');
    if (hot) {
      const fg = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      fg.addColorStop(0, '#fffce0'); fg.addColorStop(0.45, '#ffd44d'); fg.addColorStop(1, '#e85d0c');
      disc(g, x, y, r, fg); disc(g, x - r / 3, y - r / 3, r * 0.3, '#fff'); return;
    }
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
    const spin = clock * 4, wedge = (n, f) => { for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, spin + i * TAU / n, spin + (i + 1) * TAU / n); g.fillStyle = f(i); g.fill(); } };
    if (q.kind === 'diamond') { wedge(8, (i) => ['#ffffff', '#9fd0f2', '#d9f0ff', '#6fb0de'][i % 4]); disc(g, x, y, r * 0.45, '#eaf7ff'); }
    else if (q.kind === 'rainbow') wedge(6, (i) => ['#ff5a6e', '#ffb02e', '#ffe95a', '#4be08a', '#4ab8ff', '#b06aff'][i]);
    else {
      const sp = g.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.08, x + r * 0.1, y + r * 0.15, r * 1.15);
      sp.addColorStop(0, '#ffffff');
      sp.addColorStop(0.28, q.main);
      sp.addColorStop(0.78, q.shade);
      sp.addColorStop(1, q.name === 'Prata' ? '#3d4c68' : q.shade);
      g.fillStyle = sp; g.fillRect(x - r, y - r, r * 2, r * 2);
      // Reflexo sutil do feltro/luz no lado inferior direito
      g.fillStyle = 'rgba(255, 250, 220, .22)'; g.beginPath(); g.arc(x + r * 0.34, y + r * 0.36, r * 0.34, 0, TAU); g.fill();
    }
    if (q.kind === 'eight') { disc(g, x, y, r * 0.52, '#fff'); g.fillStyle = '#120620'; g.font = `700 ${r * 0.95}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('8', x, y + r * 0.06); g.textBaseline = 'alphabetic'; }
    if (q.kind === 'cash') cash(g, x, y, r / 11, '#7a3c06');
    if (q.kind === 'ring') { g.strokeStyle = q.main; g.lineWidth = r * 0.22; g.beginPath(); g.arc(x, y, r * 0.42, 0, TAU); g.stroke(); }
    if (q.kind === 'tiger') { g.strokeStyle = '#2a1744'; g.lineWidth = r * 0.2; g.lineCap = 'round'; for (const k of [-0.55, 0, 0.55]) { g.beginPath(); g.moveTo(x + k * r, y - r); g.quadraticCurveTo(x + (k + 0.25) * r, y - r * 0.4, x + k * r, y); g.stroke(); } }
    g.restore();
    disc(g, x - r * 0.32, y - r * 0.32, r * 0.27, '#fff');
  }
  const pics = {};
  function ballPic(i) {
    if (i === 0) return './assets/ball-chrome.png';
    if (pics[i]) return pics[i]; const c = document.createElement('canvas'); c.width = c.height = 120; const g = c.getContext('2d'); g.scale(120 / 26, 120 / 26); const t = clock; clock = 0; drawBall(g, 13, 13, 10, meta.SKINS[i], false); clock = t; return (pics[i] = c.toDataURL());
  }
  function drawBalls(high) {
    const hot = S.turboT > 0 || S.comet > 0 || S.mult >= 4;
    for (const b of S.balls) {
      if (b === S.held || !!(b.rail || b.up) !== high) continue; if (b.hole) { ctx.globalAlpha = Math.max(0, b.hole.t * 1.6 - 0.2); drawBall(ctx, b.x, b.y, R * 0.7, skinOf(), false); ctx.globalAlpha = 1; continue; }
      const fire = hot, r = R * (b.up ? 1 + 0.45 * Math.sin(Math.min(1, Math.max(0, (536 - b.y) / 500)) * Math.PI) : 1);
      // Foco de luz dinâmico sob a bola sobre o feltro
      if (!b.up && !REDUCED) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const spR = fire ? 46 : 30, spG = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, spR);
        spG.addColorStop(0, fire ? 'rgba(255, 200, 70, .28)' : 'rgba(255, 246, 210, .14)');
        spG.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = spG; ctx.beginPath(); ctx.arc(b.x, b.y, spR, 0, TAU); ctx.fill();
        ctx.restore();
      }
      // Sombra de contato 3D no feltro (ou sombra projetada no voo)
      ctx.globalAlpha = b.up ? 0.34 : 0.42; disc(ctx, b.x + (b.up ? 8 : 1.6), b.y + (b.up ? 16 : 4.8), R * 1.0, '#090118'); ctx.globalAlpha = 1;
      if (!fire) Mesa.trail(ctx, b.trail, R, skinOf().trail, REDUCED ? 0 : clock);   // em chamas, o fogo aparece sempre: é aviso de jogo
      else b.trail.forEach(([x, y], i) => { const n = b.trail.length; ctx.globalAlpha = i / n * 0.72; disc(ctx, x, y, R * i / n * 1.28, ['#ff4286', '#ff9f1a', '#ffe98a'][Math.min(2, Math.floor(i / n * 3))]); }); ctx.globalAlpha = 1;
      if (S.mark > 0) { ctx.globalAlpha = Math.min(1, S.mark * 2); ctx.strokeStyle = '#fff6c4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(b.x, b.y, 18 + ((S.mark * 2) % 1) * 22, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      drawBall(ctx, b.x, b.y - (b.up ? 0 : 1.2), r, skinOf(), fire);
    }
  }
  // Vitrine da Loja: um pedaço da mesa de verdade, com a combinação escolhida. Luzes mostram o alto; o resto, os flippers.
  function demo(c, id) {
    const near = id === 'ball' || id === 'trail', w = near ? 250 : 400, h = w * 0.45, left = (400 - w) / 2, top = id === 'lamp' ? 0 : near ? 578 : 506, P = [], t0 = performance.now(), main = ctx, fs = [{ x: 118, y: 650, dir: 1 }, { x: 282, y: 650, dir: -1 }]; c.width = Math.round(w * scale); c.height = Math.round(h * scale); const g = c.getContext('2d');
    const at = (t) => { const k = t * 0.9, u = Math.abs((k % 2) - 1), p = (k * 2) % 1; return [104 + 192 * u, 640 - (id === 'lamp' ? 470 : 0) - (near ? 46 : 110) * 4 * p * (1 - p)]; };
    const frame = (now) => {
      if (!c.isConnected) return; const t = REDUCED ? 0.62 : (now - t0) / 1000; ctx = g;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); if (!sky) scenery(save.stage, levelNow()); g.drawImage(sky, -left * scale, -top * scale); g.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
      if (!Mesa.lamps(g, BULBS, REDUCED ? 0 : t, false)) BULBS.forEach(([x, y], i) => { if ((i + (REDUCED ? 0 : Math.floor(t * 1.8))) % 3 === 0) spr(lamps[save.stage], x, y, 22); });
      P.length = 0; for (let i = 0; i < 10; i++) P.push(at(t + 1 - (9 - i) * 0.02)); const [x, y] = P[9];
      if (id !== 'lamp') for (const f of fs) { f.on = Math.abs(x - 200 - (f.dir > 0 ? -60 : 60)) < 70 && y > 612; f.a = f.on ? -0.36 : 0.46; f.len = FL; drawFlipper(f); }
      if (id === 'jack') { g.setTransform(scale, 0, 0, scale, 0, 0); Mesa.party(g, REDUCED ? 0.8 : t % 2.6, { x: 200, y: 78, h }); if (!Mesa.on('jack')) for (let i = 0; i < 14; i++) spr(coinSpr, 30 + (i * 83) % 350, ((t * 150 + i * 61) % 250) - 20, 24); big('JACKPOT!', 200, 92, 44, '#ffe98a'); }
      else { Mesa.trail(g, P, R, skinOf().trail, t); drawBall(g, x, y, R, skinOf(), false); }
      ctx = main; if (!REDUCED) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  const glowOf = () => (S.hard ? `hsl(${REDUCED ? 45 : clock * 110 % 360} 95% 74%)` : S.prize < 0 ? '#fff' : ['#fff', '#a8f3ff', '#dfe8ff', '#ffd54a'][LIST[S.prize].rarity]);
  // O cenário do canto é o botão do flipper: afunda e acende enquanto está apertado.
  function corner(i, on) {
    const x = i ? 282 : 0, y = 580 + (on ? 5 : 0), put = (s) => s && ctx.drawImage(s.corners[i], x, y, s.corners[i].width / scale, s.corners[i].height / scale);
    if (old) { put(old); ctx.globalAlpha = grow; put(sky); ctx.globalAlpha = 1; } else put(sky);
    if (on) { ctx.save(); ctx.translate(0, 5); ctx.globalAlpha = 0.28; ctx.fillStyle = '#fff6c4'; Scene.cap(ctx, i); ctx.fill(); ctx.restore(); }
    if (S && S.ready) {   // setas douradas 3D (sprite Nano Banana) lembrando os lados de disparo
      const d = i ? 1 : -1, cx = i ? 340 : 60, k = REDUCED ? 0 : Math.sin(clock * 4) * 3;
      ctx.save(); ctx.translate(cx + d * k, 672); ctx.scale(d, 1);
      if (!Sprites.draw(ctx, 'arrow-gold', 0, 0, 40, 34)) {
        const P = (r, c) => poly(ctx, [[13 + r, 0], [-9 - r * 0.6, -14 - r], [-9 - r * 0.6, 14 + r]], c);
        P(5.5, '#24073d'); P(1.2, '#e69814'); P(-1.2, '#fff0a4');
      }
      ctx.restore();
    }
  }
  function drawLoose() {
    const q = S.loose, k = REDUCED ? 1 : 1 + Math.sin(clock * 5) * 0.08; ctx.fillStyle = Gems.COLORS[q.c][1]; for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + clock * 0.5; ctx.globalAlpha = 0.28; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.arc(q.x, q.y, 42, a, a + 0.3); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.save(); ctx.translate(q.x, q.y); Gems.draw(ctx, q.c, 1.5 * k); ctx.restore();
  }
  // A carta conquistada cresce no centro, vira e some no alto.
  function drawCard() {
    const q = LIST[S.prize], t = 1.9 - S.show, a = Math.min(1, t * 3), out = Math.max(0, (t - 1.55) / 0.35), turn = Math.min(1, t * 1.9) * Math.PI * 3, cos = Math.cos(turn), face = cos < 0, w = 60, h = 84, [fx, fy] = S.from;
    ctx.fillStyle = `rgba(36,7,61,${0.58 * Math.min(1, t * 4) * (1 - out)})`; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(fx + (200 - fx) * a, fy + (300 - fy) * a - out * 380); ctx.fillStyle = glowOf(); for (let i = 0; i < 12; i++) { const z = i * TAU / 12 + clock * 0.2; ctx.globalAlpha = 0.25 * (1 - out); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 170 * a, z, z + 0.24); ctx.fill(); }
    ctx.globalAlpha = 1; const z = (0.7 + a * 1.9) * (1 - out * 0.6); ctx.scale(z * Math.max(0.04, Math.abs(cos)), z); ctx.beginPath(); ctx.roundRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 7); ctx.fill();
    const im = face ? cardImg.front : cardImg.back; if (im.complete && im.naturalWidth) ctx.drawImage(im, -w / 2, -h / 2, w, h); if (S.hard) holo(ctx, w, h, REDUCED ? 0.6 : clock); ctx.restore();
    if (t > 0.6 && !out) { ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#24073d'; ctx.fillStyle = '#fff'; ctx.font = '700 30px Fredoka, sans-serif'; ctx.lineWidth = 9; ctx.strokeText(q.name, 200, 446); ctx.fillText(q.name, 200, 446); ctx.font = '700 18px Fredoka, sans-serif'; ctx.lineWidth = 7; ctx.fillStyle = glowOf(); ctx.strokeText(`Carta ${RARITY[q.rarity].name.toLowerCase()}${S.hard ? ' foil' : ''}`, 200, 472); ctx.fillText(`Carta ${RARITY[q.rarity].name.toLowerCase()}${S.hard ? ' foil' : ''}`, 200, 472); }
  }
  function drawVault(charge, open) {
    const { x, y } = VAULT, r = VAULT.pic + (S && S.tapT > 0 ? Math.min(S.taps, TUNE.tapMax) * 2 + 8 + (S.taps > TUNE.tapMax ? (S.taps % 2) * 3 : 0) : S && S.party ? 10 : 0);
    if (open) for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + clock * 0.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r + 22 + (REDUCED ? 0 : Math.sin(clock * 8) * 4), a, a + 0.26); ctx.fillStyle = '#ffe98a'; ctx.fill();
    }
    const lv = levelNow(), k = r / 36, ty = y - 2.0 * k;
    spr(ringSpr[lv ? lv === 3 ? 2 : 1 : 0], x, y, 136, k);
    if (faceSpr) spr(faceSpr, x, ty, 72, (r - 6) / 36 * (open && !REDUCED ? 1 + Math.sin(clock * 14) * 0.05 : 1));
    Sprites.draw(ctx, 'vault-ring', x, ty, 114 * k, 114 * k);
    const prog = open ? S.tapT > 0 ? S.tapT / TUNE.tapTime : 1 : charge;
    if (prog > 0.005) {
      const end = -Math.PI / 2 + TAU * prog, ar = r - 6;
      ctx.lineCap = 'round';
      ctx.lineWidth = 6; ctx.strokeStyle = '#24073d'; ctx.beginPath(); ctx.arc(x, ty, ar, -Math.PI / 2, end); ctx.stroke();
      ctx.lineWidth = 4; ctx.strokeStyle = open ? '#ffe05a' : '#58ff8a'; ctx.beginPath(); ctx.arc(x, ty, ar, -Math.PI / 2, end); ctx.stroke();
      ctx.lineWidth = 1.6; ctx.strokeStyle = '#e8fff0'; ctx.beginPath(); ctx.arc(x, ty, ar, -Math.PI / 2, end); ctx.stroke();
    }
    if (S && !S.fin) for (let i = 0; i < MEDALS; i++) {
      const a = Math.PI / 2 - (i - (MEDALS - 1) / 2) * 0.62, sx = x + Math.cos(a) * 43.5 * k, sy = y + Math.sin(a) * 43.5 * k, done = i < S.jacks, now = i === S.jacks, z = k * (done && i === S.jacks - 1 ? 1 + S.gem * 1.6 : now && !REDUCED ? 1 + Math.max(0, Math.sin(clock * 5)) * 0.12 : 1);
      spr(props[done ? 'rgb'[i] : now ? 'now' : 'wait'], sx, sy, 36, z);
      if (!done) { ctx.fillStyle = now ? '#fff6c8' : '#d5bdf2'; ctx.textAlign = 'center'; ctx.font = `700 ${14.5 * z}px Fredoka, sans-serif`; ctx.fillText(i + 1, sx, sy + 3.5 * z); }
    }
  }

  // O que as mecânicas podem usar do núcleo.
  const API = {
    lift, W, VAULT, TAU, get S() { return S; }, hit, word, burst, sparks, shards, glow, punch, circle, rect, size, power: usePower, sfx: (k) => Sfx.table(k), badge: (g, t, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); Scene.badge(g, t); g.restore(); }, disc, collect, sprite, far: (x, y, [a, b, c, d]) => { const [qx, qy] = nearest(x, y, a, b, c, d); return Math.hypot(x - qx, y - qy); }, sees: (a, b, c, d) => TAB.sees(S.tab, a, b, c, d), say: banner, card: () => Sfx.card(), gem: (n) => Sfx.gem(n), got: gotCard,
    put: spr, scale: () => scale,
    ring: (x, y, r, color = '#fff') => rings.push({ x, y, t: 0, r, color }), fx: (k, broke, n) => Sfx.smash(k, broke, n), poly: (pts, f) => poly(ctx, pts, f), gemAt: (c, x, y, k) => { ctx.save(); ctx.translate(x, y); Gems.draw(ctx, c, k); ctx.restore(); },
    coinPop: (x, y, n = 1) => { const cap = lite ? 80 : 240; for (let i = 0; i < Math.max(1, Math.ceil(n * 0.45)) && parts.length < cap; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8, v = 110 + Math.random() * 140; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.45 + Math.random() * 0.35, coin: true, r: 6.5 + Math.random() * 3 }); } }
  };
  const TAB = Table(API), M = Blocks(API);
  const MEC = Mecs.run(API, { lastCall,
    missing, M, TAB, newBall, cannon, setFree, pop: () => pop('goal'), hurt: () => Sfx.hurt(), scenery: (t) => scenery(t, levelNow()), calm: () => { parts = []; floats = []; rings = []; glows = []; },
    snapshot() { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); return c; },
    win() { S.stars = Math.max(1, starsOf()); banner('Mesa completa!'); word('Conseguiu!', 200, 330, 52, '#ffe98a', 0.6); blink(0.4); punch(3.5); Sfx.jackpot(); notes(60, 200, 300); }, over: () => Sfx.gameover()
  });
  const FIN = Final({
    holo, big: (t) => { words = []; word(t, 200, 330, 44, '#ffe98a'); words[0].hold = 0.9; }, pop: (p) => { if (!p.out) M.crash(S, p); hit(100, p.x, p.y, true); API.coinPop(p.x, p.y, 6); }, roll, circle, rarity: () => LIST[S.prize].rarity, hunts: () => S.prize >= 0, miss: () => (S.lab ? 0 : save.miss[S.prize] || 0), stars: starsOf, fmt: (n) => ui.fmt(n), wait, got: gotCard, far: API.far, sees: API.sees, hit, word, ring: API.ring, burst, coinPop: API.coinPop, disc, bad: () => Sfx.bad(), gem: (n) => Sfx.gem(n), show: () => { Sfx.card(); }, say: banner,
    drop: () => Sfx.place(), hold: (x, y) => drawBall(ctx, x, y, R + 2, skinOf(), false),
    prize(x, y, q, id) {
      hit(0, x, y, true); floats.pop();
      const big = id === 'x';
      word(`+${ui.fmt(q.pts)}`, Math.max(90, Math.min(310, x)), 466, big ? 54 : 38, big ? '#ffe98a' : '#fff');
      rings.push({ x, y, t: 0, r: big ? 130 : 80, color: big ? '#ffe066' : '#a8e6ff' }, { x, y, t: 0.14, r: big ? 84 : 46, color: '#fff' });
      glow(x, y, big ? 150 : 90, big ? '#ffd854' : '#7ef4ff');
      sparks(x, y, big ? '#ffe98a' : '#b8f0ff', big ? 28 : 14, big ? 360 : 260, true);
      punch(big ? 4.2 : 2.6, big ? 0.04 : 0.02);
      if (big) { blink(0.45); notes(45, x, y); }
      for (let i = 0; i < (big ? 16 : 7); i++) API.coinPop(x, y, 5);
      if (big) Sfx.jackpot(); else Sfx.upgrade();
    }
  });

  const ui = Screens({
    save, persist, meta, MATS: M.MATS, missing, left: () => Mecs.left(S), share, REDUCED, newsOf, hardOpen, heroOpen, face, level, start, extraBall, endPhase, quit, ballPic, demo, applyCam,
    toMenu() { mode = 'menu'; S = null; place({}); showReady(); }, resume() { mode = 'play'; ui.hide(); }, wipe() { localStorage.removeItem(SAVE); location.reload(); }
  });

  // ---------- Loop ----------
  let prev = 0, avg = 16, seen = 0;
  // Aparelho que não acompanha: modo leve, sem efeitos de fundo e com menos pixels.
  function pace(ms) { if (lite || mode !== 'play' || ms > 250) return; avg += (ms - avg) * 0.02; if (++seen > 150 && avg > 25) { lite = true; resize(); } }
  function loop(t) { const ms = t - prev || 0, dt = Math.min(0.034, ms / 1000); prev = t; pace(ms); step(dt); draw(); requestAnimationFrame(loop); }
  new ResizeObserver(resize).observe($('stage'));
  face(save.hero); resize(); const go = new URLSearchParams(location.search); if (go.has('quadros') || go.has('fortuna')) ui.quadros(); else if (go.has('mecanicas')) ui.mecs(); else ui.home(); document.fonts?.ready.then(() => { delete pics[4]; });
  const test = new URLSearchParams(location.search).has('teste');
  if (test) window.__pj = { TUNE, M, TAB, FIN, MEC, starsOf, land, takeLoose, setFree, missing, share, hit, got: gotCard, collect, vault: () => VAULT, round(r) { S.act = r; round(); S.glide = null; VAULT.x = S.v[0]; VAULT.y = S.v[1]; }, power: usePower, save, finish, targets, releaseBall, ui, meta, tap, start, step, press, draw, flips, get S() { return S; }, get mode() { return mode; }, get lite() { return lite; }, pace };
  if (!test) requestAnimationFrame(loop);
  history.pushState(1, ''); addEventListener('popstate', () => {
    if (mode === 'play') pause(); else if (!ui.back(mode)) { history.back(); return; }
    history.pushState(1, '');
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
