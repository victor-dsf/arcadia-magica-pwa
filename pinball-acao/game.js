(() => {
  const STORAGE_META_KEY = 'arcadia_pinball_acao_meta_v1';
  const STORAGE_ALBUM_KEY = 'pinball_encantado_album_v1';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM refs
  const btnSound = document.getElementById('btn-sound');
  const modeTabs = Array.from(document.querySelectorAll('.mode-tab'));
  const startModeTabs = Array.from(document.querySelectorAll('.start-tab'));
  const goModeBtns = Array.from(document.querySelectorAll('.go-mode-btn'));
  const btnAlbum = document.getElementById('btn-album');
  const btnShop = document.getElementById('btn-shop');
  const albumCountEl = document.getElementById('album-count');
  const startAlbumCountEl = document.getElementById('start-album-count');
  const coinsValEl = document.getElementById('coins-val');
  const startCoinsCountEl = document.getElementById('start-coins-count');
  const scoreValEl = document.getElementById('score-val');

  const btnHeroQuick = document.getElementById('btn-hero-quick');
  const hudHeroImg = document.getElementById('hud-hero-img');
  const hudHeroBadge = document.getElementById('hud-hero-badge');
  const hudModeChip = document.getElementById('hud-mode-chip');
  const hudBiomeChip = document.getElementById('hud-biome-chip');
  const hudComboChip = document.getElementById('hud-combo-chip');
  const hudHint = document.getElementById('hud-hint');
  const heartsBar = document.getElementById('hearts-bar');
  const ballsBar = document.getElementById('balls-bar');
  const hudDashIco = document.getElementById('hud-dash-ico');
  const hudDashFill = document.getElementById('hud-dash-fill');
  const hudDashTxt = document.getElementById('hud-dash-txt');
  const eventBanner = document.getElementById('event-banner');

  const btnLeft = document.getElementById('btn-left');
  const btnRight = document.getElementById('btn-right');
  const btnCenter = document.getElementById('btn-center');
  const centerIco = document.getElementById('center-ico');
  const centerTitle = document.getElementById('center-title');
  const centerSub = document.getElementById('center-sub');

  const modalStart = document.getElementById('modal-start');
  const modalAlbum = document.getElementById('modal-album');
  const modalShop = document.getElementById('modal-shop');
  const modalBiome = document.getElementById('modal-biome');
  const modalGameOver = document.getElementById('modal-gameover');

  const startTitle = document.getElementById('start-title');
  const startSubtitle = document.getElementById('start-subtitle');
  const startHowto = document.getElementById('start-howto');
  const startBestNote = document.getElementById('start-best-note');
  const heroOpts = Array.from(document.querySelectorAll('.hero-opt'));

  const albumGridEl = document.getElementById('album-grid');
  const albumBonusSummary = document.getElementById('album-bonus-summary');
  const shopCoinsEl = document.getElementById('shop-coins');
  const shopListEl = document.getElementById('shop-list');
  const biomeChoiceList = document.getElementById('biome-choice-list');

  // --- Mode Definitions (Models A, B, C) ---
  const MODES = {
    a: {
      id: 'a',
      chip: 'MODELO A',
      title: 'Modelo A: Escudo + Toque no Alvo',
      subtitle: 'Botão central defende golpes inimigos; toque direto no alvo para disparar Dash Cometa!',
      btnClass: 'mode-a',
      btnIco: '🛡️',
      btnTitle: 'PARRY',
      hintDefault: '🛡️ PARRY rebate tiros • Toque no alvo p/ Dash!',
      howto: [
        { ico: '🛡️', html: '<strong>Botão Central (PARRY):</strong> aperte quando um tiro vermelho entrar no arco dourado para <strong>rebater na cara do inimigo</strong>, atordoar e ganhar +1 Dash!' },
        { ico: '🎯', html: '<strong>Dash por Toque no Alvo:</strong> com Dash carregado, <strong>toque direto em qualquer inimigo ou chefe</strong> na tela para sua bolinha disparar como um Cometa!' },
        { ico: '⚡', html: '<strong>Flippers + Combo:</strong> use <strong>◀ ESQ</strong> e <strong>DIR ▶</strong> para manter a bola viva, destruir ondas e derrotar o Chefe do Bioma!' }
      ]
    },
    b: {
      id: 'b',
      chip: 'MODELO B',
      title: 'Modelo B: Arco Tátil + Botão Dash',
      subtitle: 'Toque direto na área do escudo (ou no golpe) para rebater; botão central dispara Dash automático!',
      btnClass: 'mode-b',
      btnIco: '☄️',
      btnTitle: 'DASH',
      hintDefault: 'Toque no Arco/Tiro p/ rebater • ☄️ DASH ataca!',
      howto: [
        { ico: '✋', html: '<strong>Arco Mágico de Defesa:</strong> quando o golpe vermelho entrar na faixa brilhante acima dos flippers, <strong>toque direto no tiro ou no arco</strong> para rebater de volta!' },
        { ico: '☄️', html: '<strong>Botão Central (DASH):</strong> quando chegar em 100%, aperte <strong>☄️ DASH</strong> para lançar a bolinha automaticamente no Chefe ou salvar a bola perto do fundo!' },
        { ico: '🔥', html: '<strong>Contra-Ataque Rápido:</strong> cada tiro rebatido atordoa o inimigo (dano ×2!) e carrega <strong>+45%</strong> do seu Dash na hora!' }
      ]
    },
    c: {
      id: 'c',
      chip: 'MODELO C',
      title: 'Modelo C: Pulso Multiball + Super Dash',
      subtitle: 'Converta rajadas de tiros inimigos em mini-bolinhas douradas aliadas (Multiball) e libere o Super Dash!',
      btnClass: 'mode-c',
      btnIco: '✨',
      btnTitle: 'REFLETIR',
      hintDefault: '✨ REFLETIR vira MULTIBALL • 100% = Super Dash!',
      howto: [
        { ico: '✨', html: '<strong>Pulso Conversor (REFLETIR):</strong> aperte o botão central (ou toque o anel mágico) quando os tiros vermelhos chegarem perto para <strong>transformá-los em mini-bolas aliadas</strong>!' },
        { ico: '🌟', html: '<strong>Caos de Multiball:</strong> rebata várias orbes de uma rajada para criar <strong>3–5 bolinhas ao mesmo tempo</strong> destruindo a arena!' },
        { ico: '☄️', html: '<strong>Super Dash Perfurante:</strong> ao encher 100%, toque no Chefe (ou no botão) para disparar um <strong>Super Cometa</strong> que atravessa tudo!' }
      ]
    }
  };

  // --- Heroes (Reusing existing Coelho Mágico & Gato Bruxo assets!) ---
  const HEROES = {
    rabbit: {
      id: 'rabbit',
      name: 'Coelho Mágico',
      badge: '🎩',
      img: '../assets/plink-mascot.jpg',
      dashMult: 1.85,
      parryWindowMult: 1.0,
      scoreMult: 1.15
    },
    cat: {
      id: 'cat',
      name: 'Gato Bruxo',
      badge: '🐱',
      img: '../assets/miau-mascot.jpg',
      dashMult: 1.2,
      parryWindowMult: 1.28,
      scoreMult: 1.05
    }
  };

  // --- 4 Biomes, 12 Creatures & 4 Biome Bosses ---
  const BIOMES = [
    {
      id: 'bosque', name: '🌿 Bosque', fullName: 'Bosque Brilhante',
      desc: 'Sentinelas da floresta • Chefe Corujão Sombrio',
      bg1: '#1d5c4c', bg2: '#123836', bg3: '#091f24', accent: '#2fd67b',
      boss: { emoji: '🦉', name: 'Corujão Sombrio', hp: 16 },
      creatures: [
        { id: 'sapo', emoji: '🐸', name: 'Sapo Cristal' },
        { id: 'raposa', emoji: '🦊', name: 'Raposa Folha' },
        { id: 'coruja', emoji: '🦉', name: 'Coruja Estrela' }
      ]
    },
    {
      id: 'lagoa', name: '🌊 Lagoa', fullName: 'Lagoa Safira',
      desc: 'Guardiões aquáticos • Chefe Polvo Kraken',
      bg1: '#174f8a', bg2: '#102e5e', bg3: '#091938', accent: '#32d2db',
      boss: { emoji: '🐙', name: 'Polvo Kraken', hp: 20 },
      creatures: [
        { id: 'lontra', emoji: '🦦', name: 'Lontra Bolha' },
        { id: 'peixe', emoji: '🐠', name: 'Peixe-Lua' },
        { id: 'polvo', emoji: '🐙', name: 'Polvo Pérola' }
      ]
    },
    {
      id: 'vulcao', name: '🔥 Vulcão', fullName: 'Vulcão Caramelo',
      desc: 'Feras flamejantes • Chefe Dragão Caramelo',
      bg1: '#7d2044', bg2: '#4d1130', bg3: '#29071a', accent: '#ff7b29',
      boss: { emoji: '🐲', name: 'Dragão Caramelo', hp: 24 },
      creatures: [
        { id: 'dragao', emoji: '🐲', name: 'Dragãozinho' },
        { id: 'leao', emoji: '🦁', name: 'Leão Brasa' },
        { id: 'fenix', emoji: '🦜', name: 'Fênix Doce' }
      ]
    },
    {
      id: 'astral', name: '✨ Astral', fullName: 'Castelo Astral',
      desc: 'Lendários raros • Chefe Mago Eclipse',
      bg1: '#59208c', bg2: '#35105e', bg3: '#1d0738', accent: '#ffd24c',
      boss: { emoji: '🦄', name: 'Guardião Eclipse', hp: 28 },
      creatures: [
        { id: 'unicornio', emoji: '🦄', name: 'Unicórnio Luz' },
        { id: 'gato', emoji: '🐱', name: 'Gato Cósmico' },
        { id: 'borboleta', emoji: '🦋', name: 'Fada Solar' }
      ]
    }
  ];

  const ALL_CREATURES = BIOMES.flatMap((b) => b.creatures.map((c) => ({ ...c, biome: b.name })));

  // --- Permanent Upgrades ---
  const UPGRADES = [
    { id: 'power', name: '☄️ Força do Cometa', desc: '+22% dano em Dash e Pinball', baseCost: 25, maxLvl: 5 },
    { id: 'shield', name: '🛡️ Escudo Amplo', desc: '+16% janela e alcance de Parry', baseCost: 25, maxLvl: 5 },
    { id: 'charge', name: '⚡ Recarga Turbo', desc: '+20% velocidade de carga do Dash', baseCost: 30, maxLvl: 5 },
    { id: 'vitality', name: '❤️ Barreira Extra', desc: '+1 Coração de Escudo (até 5)', baseCost: 40, maxLvl: 2 }
  ];

  function loadMeta() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_META_KEY) || '{}');
      return {
        coins: raw.coins || 0,
        hero: raw.hero === 'cat' ? 'cat' : 'rabbit',
        upgrades: {
          power: raw.upgrades?.power || 0,
          shield: raw.upgrades?.shield || 0,
          charge: raw.upgrades?.charge || 0,
          vitality: raw.upgrades?.vitality || 0
        },
        best: {
          a: raw.best?.a || 0,
          b: raw.best?.b || 0,
          c: raw.best?.c || 0
        }
      };
    } catch (_) {
      return { coins: 0, hero: 'rabbit', upgrades: { power: 0, shield: 0, charge: 0, vitality: 0 }, best: { a: 0, b: 0, c: 0 } };
    }
  }

  function saveMeta() {
    localStorage.setItem(STORAGE_META_KEY, JSON.stringify(meta));
    updateMetaUI();
  }

  function loadAlbum() {
    try { return JSON.parse(localStorage.getItem(STORAGE_ALBUM_KEY) || '{}'); }
    catch (_) { return {}; }
  }
  function saveAlbum() {
    localStorage.setItem(STORAGE_ALBUM_KEY, JSON.stringify(album));
    updateAlbumUI();
  }

  let meta = loadMeta();
  let album = loadAlbum();

  // Determine initial mode from URL query (?mode=a|b|c)
  function getModeFromUrl() {
    const p = new URLSearchParams(window.location.search).get('mode');
    return (p === 'b' || p === 'c') ? p : 'a';
  }
  let currentMode = getModeFromUrl();

  function getAlbumStats() {
    const caughtIds = Object.keys(album).filter((k) => album[k] > 0);
    const totalStars = caughtIds.reduce((sum, k) => sum + Math.min(3, album[k]), 0);
    return { uniqueCount: caughtIds.length, totalStars, bonusMult: 1 + totalStars * 0.06 };
  }

  function recordCatch(creature) {
    const prev = album[creature.id] || 0;
    const next = Math.min(3, prev + 1);
    album[creature.id] = next;
    saveAlbum();
    return { isNew: prev === 0, evolved: prev > 0 && next > prev, stars: next };
  }

  function updateAlbumUI() {
    const { uniqueCount } = getAlbumStats();
    const label = `${uniqueCount}/${ALL_CREATURES.length}`;
    albumCountEl.textContent = label;
    startAlbumCountEl.textContent = label;
  }

  function updateMetaUI() {
    coinsValEl.textContent = meta.coins;
    startCoinsCountEl.textContent = meta.coins;
    shopCoinsEl.textContent = `${meta.coins} 🪙`;

    const h = HEROES[meta.hero];
    hudHeroImg.src = h.img;
    hudHeroBadge.textContent = h.badge;
    document.getElementById('go-hero-img').src = h.img;
    heroOpts.forEach((btn) => btn.classList.toggle('active', btn.dataset.hero === meta.hero));
  }

  function renderAlbumModal() {
    const { uniqueCount, totalStars, bonusMult } = getAlbumStats();
    const pct = Math.round((bonusMult - 1) * 100);
    albumBonusSummary.textContent = `${uniqueCount}/12 capturados • ${totalStars}★ • Bônus permanente: +${pct}% pontos!`;
    albumGridEl.innerHTML = '';
    ALL_CREATURES.forEach((cr) => {
      const lvl = album[cr.id] || 0;
      const card = document.createElement('div');
      card.className = 'creature-card ' + (lvl > 0 ? 'caught' : 'locked');
      card.innerHTML = `
        <div class="creature-emoji">${lvl > 0 ? cr.emoji : '❓'}</div>
        <div class="creature-name">${lvl > 0 ? cr.name : '???'}</div>
        <div class="creature-stars">${lvl > 0 ? '★'.repeat(lvl) + '☆'.repeat(3 - lvl) : cr.biome}</div>
      `;
      albumGridEl.appendChild(card);
    });
  }

  function renderShopModal() {
    shopCoinsEl.textContent = `${meta.coins} 🪙`;
    shopListEl.innerHTML = '';
    UPGRADES.forEach((u) => {
      const lvl = meta.upgrades[u.id] || 0;
      const maxed = lvl >= u.maxLvl;
      const cost = Math.round(u.baseCost * Math.pow(1.6, lvl));
      const row = document.createElement('div');
      row.className = 'shop-item';
      row.innerHTML = `
        <div class="shop-item-info">
          <strong>${u.name} <small style="color:#8b5cb8">Nv.${lvl}/${u.maxLvl}</small></strong>
          <span>${u.desc}</span>
        </div>
        <button class="shop-buy-btn" ${maxed || meta.coins < cost ? 'disabled' : ''}>
          ${maxed ? 'MÁX' : `${cost} 🪙`}
        </button>
      `;
      const btn = row.querySelector('button');
      btn.addEventListener('click', () => {
        if (maxed || meta.coins < cost) return;
        meta.coins -= cost;
        meta.upgrades[u.id] = lvl + 1;
        saveMeta();
        MagicAudio.upgrade();
        if (state && u.id === 'vitality') {
          state.maxHearts = 3 + meta.upgrades.vitality;
          state.hearts = Math.min(state.maxHearts, state.hearts + 1);
          updateHud();
        }
        renderShopModal();
      });
      shopListEl.appendChild(row);
    });
  }

  // --- Geometry & Runtime State ---
  let tbl = { x: 7, y: 7, w: 320, h: 480, cw: 340, ch: 500, defenseY: 390 };
  let state = null;
  let animTime = 0;
  let hitStopTimer = 0;
  let shakeTimer = 0;
  let shakeAmp = 0;
  let bannerTimer = 0;

  let particles = [];
  let floatingTexts = [];
  let shockwaves = [];
  let beams = [];
  let coinDrops = [];

  const input = { left: false, right: false };
  const activeLeftPointers = new Set();
  const activeRightPointers = new Set();

  function isAnyModalOpen() {
    return (
      !modalStart.classList.contains('hidden') ||
      !modalAlbum.classList.contains('hidden') ||
      !modalShop.classList.contains('hidden') ||
      !modalBiome.classList.contains('hidden') ||
      !modalGameOver.classList.contains('hidden')
    );
  }

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = 7;
    const w = Math.max(220, rect.width - pad * 2);
    const h = Math.max(290, rect.height - pad * 2);
    const fy = pad + h - 48;
    tbl = {
      x: pad, y: pad, w, h,
      cw: rect.width, ch: rect.height,
      fy,
      defenseY: fy - Math.max(44, h * 0.115)
    };
    if (state) layoutTableElements();
  }

  function layoutTableElements() {
    const { x, y, w, h, fy } = tbl;
    const flen = w * 0.255;
    const pivotOffset = w * 0.205;
    const restDeg = 27 * (Math.PI / 180);
    const upDeg = -32 * (Math.PI / 180);

    state.flippers = [
      { side: 'left', px: x + pivotOffset, py: fy, len: flen, r: 9.5, restAngle: restDeg, upAngle: upDeg, angle: restDeg, omega: 0 },
      { side: 'right', px: x + w - pivotOffset, py: fy, len: flen, r: 9.5, restAngle: Math.PI - restDeg, upAngle: Math.PI - upDeg, angle: Math.PI - restDeg, omega: 0 }
    ];

    const railTopY = fy - h * 0.135;
    state.rails = [
      { ax: x + 8, ay: railTopY, bx: state.flippers[0].px - 2, by: fy - 2 },
      { ax: x + w - 8, ay: railTopY, bx: state.flippers[1].px + 2, by: fy - 2 },
      { ax: x + 8, ay: y + 46, bx: x + 46, ay: y + 8 },
      { ax: x + w - 8, ay: y + 46, bx: x + w - 46, ay: y + 8 }
    ];

    state.bumpers = [
      { id: 0, x: x + w * 0.20, y: y + h * 0.16, r: Math.max(16, w * 0.052), flash: 0 },
      { id: 1, x: x + w * 0.50, y: y + h * 0.11, r: Math.max(17, w * 0.054), flash: 0 },
      { id: 2, x: x + w * 0.80, y: y + h * 0.16, r: Math.max(16, w * 0.052), flash: 0 }
    ];

    // Keep living enemies inside resized bounds
    state.enemies.forEach((e) => {
      e.baseX = clamp(e.baseX, x + 44, x + w - 44);
      e.y = clamp(e.y, y + 66, tbl.defenseY - 76);
    });
  }

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }

  function showBanner(text, duration = 1.45) {
    eventBanner.textContent = text;
    eventBanner.classList.add('show');
    bannerTimer = duration;
  }

  function spawnParticles(x, y, color, count = 14, speed = 220) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = speed * (0.35 + Math.random() * 0.85);
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.5 + Math.random() * 4,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7
      });
    }
  }

  function spawnFloat(x, y, text, color = '#ffe57a', size = 15) {
    floatingTexts.push({ x, y, text, color, size, vy: -52, life: 0.85, maxLife: 0.85 });
  }

  function spawnShockwave(x, y, color, maxR = 72) {
    shockwaves.push({ x, y, r: 10, maxR, color, life: 0.32, maxLife: 0.32 });
  }

  function triggerShake(amp = 7, dur = 0.2) {
    shakeAmp = Math.max(shakeAmp, amp);
    shakeTimer = Math.max(shakeTimer, dur);
  }

  // --- Mode Sync & UI ---
  function syncModeUI() {
    const cfg = MODES[currentMode];
    modeTabs.forEach((b) => {
      const active = b.dataset.mode === currentMode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    startModeTabs.forEach((b) => b.classList.toggle('active', b.dataset.mode === currentMode));
    goModeBtns.forEach((b) => b.classList.toggle('current', b.dataset.mode === currentMode));

    hudModeChip.textContent = cfg.chip;
    hudHint.textContent = cfg.hintDefault;

    btnCenter.classList.remove('mode-a', 'mode-b', 'mode-c');
    btnCenter.classList.add(cfg.btnClass);
    centerIco.textContent = cfg.btnIco;
    centerTitle.textContent = cfg.btnTitle;

    // Briefing modal content
    startTitle.textContent = cfg.title;
    startSubtitle.textContent = cfg.subtitle;
    startHowto.innerHTML = cfg.howto.map((item) => `<li><span class="howto-ico">${item.ico}</span><span>${item.html}</span></li>`).join('');
    startBestNote.textContent = `🏆 Seu recorde no ${cfg.chip}: ${meta.best[currentMode] || 0} pts`;

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('mode', currentMode);
      window.history.replaceState({}, '', url.toString());
    } catch (_) {}
  }

  function switchMode(newMode, openBriefing = true) {
    if (!MODES[newMode]) return;
    currentMode = newMode;
    syncModeUI();
    initGameState();
    if (openBriefing) {
      modalGameOver.classList.add('hidden');
      modalBiome.classList.add('hidden');
      modalStart.classList.remove('hidden');
    } else {
      modalStart.classList.add('hidden');
      modalGameOver.classList.add('hidden');
      launchMainBall();
      showBanner(`${MODES[currentMode].chip} ATIVADO!`, 1.4);
    }
    updateHud();
  }

  // --- Game State Initialization ---
  function initGameState() {
    const maxHearts = 3 + (meta.upgrades.vitality || 0);
    state = {
      mode: currentMode,
      biomeIdx: 0,
      wave: 1, // odd = minion squad, even = Biome Boss!
      bossesDefeated: 0,
      parriesLanded: 0,
      score: 0,
      runCoins: 0,
      combo: 0,
      comboTimer: 0,
      hearts: maxHearts,
      maxHearts,
      ballsLeft: 3,
      bridgeTimer: 6.5,
      hurtInvuln: 0,
      flipperStun: 0,
      // Parry / Defense states
      parryActiveTimer: 0,
      parryCooldown: 0,
      parryFlashX: 0,
      parryFlashY: 0,
      // Dash states:
      // Model A: 0..2.0 charges (starts at 1.0 ready)
      // Model B & C: 0..100 gauge (starts at 100 ready!)
      dashCharge: currentMode === 'a' ? 1.0 : 100,
      balls: [],
      flippers: [],
      rails: [],
      bumpers: [],
      enemies: [],
      enemyShots: [],
      reflectedShots: []
    };
    particles = [];
    floatingTexts = [];
    shockwaves = [];
    beams = [];
    coinDrops = [];

    layoutTableElements();
    spawnWave();
    updateHud();
  }

  function launchMainBall() {
    const { x, y, w, h } = tbl;
    const dir = Math.random() < 0.5 ? -1 : 1;
    state.balls.push({
      x: x + w * 0.5 + dir * 24,
      y: y + h * 0.62,
      vx: dir * (130 + Math.random() * 60),
      vy: -470,
      r: 10,
      isMini: false,
      ttl: 9999,
      cometTimer: 0,
      pierce: false,
      trail: []
    });
    state.bridgeTimer = Math.max(state.bridgeTimer, 5.5);
    MagicAudio.burst();
  }

  function spawnWave() {
    const biome = BIOMES[state.biomeIdx];
    const { x, y, w, h } = tbl;
    state.enemies = [];
    state.enemyShots = [];

    const isBossWave = state.wave % 2 === 0;
    const difficultyScale = 1 + state.bossesDefeated * 0.22;

    if (!isBossWave) {
      // 3 lively biome sentinels patrolling upper-mid arena
      const positions = [
        { rx: 0.25, ry: 0.31, phase: 0.0 },
        { rx: 0.50, ry: 0.26, phase: 2.1 },
        { rx: 0.75, ry: 0.31, phase: 4.2 }
      ];
      positions.forEach((pos, idx) => {
        const cr = biome.creatures[idx % biome.creatures.length];
        const maxHp = Math.round((4 + idx % 2) * difficultyScale);
        state.enemies.push({
          id: `e_${Date.now()}_${idx}`,
          isBoss: false,
          creature: cr,
          emoji: cr.emoji,
          name: cr.name,
          baseX: x + w * pos.rx,
          x: x + w * pos.rx,
          y: y + h * pos.ry,
          r: Math.max(20, w * 0.062),
          hp: maxHp,
          maxHp,
          phase: pos.phase,
          patrolAmp: 22,
          patrolSpeed: 1.5 + idx * 0.2,
          // Staggered first attack so user tests Parry within ~2.2 seconds!
          attackTimer: 1.9 + idx * 1.45,
          telegraphTimer: 0,
          stunTimer: 0,
          flash: 0
        });
      });
      showBanner(`${biome.name} • Onda ${state.wave}!`, 1.4);
    } else {
      // Biome Boss + 1 quick flanker in Model C for juicy multiball barrages
      const bossHp = Math.round(biome.boss.hp * difficultyScale);
      state.enemies.push({
        id: `boss_${Date.now()}`,
        isBoss: true,
        creature: biome.creatures[2],
        emoji: biome.boss.emoji,
        name: biome.boss.name,
        baseX: x + w * 0.50,
        x: x + w * 0.50,
        y: y + h * 0.31,
        r: Math.max(30, w * 0.092),
        hp: bossHp,
        maxHp: bossHp,
        phase: 0,
        patrolAmp: w * 0.19,
        patrolSpeed: 1.25,
        attackTimer: 1.6,
        telegraphTimer: 0,
        stunTimer: 0,
        flash: 0
      });
      showBanner(`👑 CHEFE: ${biome.boss.name.toUpperCase()}!`, 1.9);
      MagicAudio.seal(4);
    }
    updateHud();
  }

  // --- Combat Helpers ---
  function getDamageMultiplier() {
    return 1 + (meta.upgrades.power || 0) * 0.22;
  }

  function getParryWindowMultiplier() {
    const heroMult = HEROES[meta.hero].parryWindowMult;
    const upgMult = 1 + (meta.upgrades.shield || 0) * 0.16;
    return heroMult * upgMult;
  }

  function getChargeMultiplier() {
    return 1 + (meta.upgrades.charge || 0) * 0.20;
  }

  function addDashEnergy(amount) {
    const scaled = amount * getChargeMultiplier();
    if (state.mode === 'a') {
      state.dashCharge = Math.min(2.0, state.dashCharge + scaled);
    } else {
      state.dashCharge = Math.min(100, state.dashCharge + scaled);
    }
  }

  function addScore(basePoints, x, y, labelColor = '#ffe57a') {
    const { bonusMult } = getAlbumStats();
    const heroMult = HEROES[meta.hero].scoreMult;
    const comboMult = 1 + Math.min(8, state.combo) * 0.25;
    const pts = Math.round(basePoints * bonusMult * heroMult * comboMult);
    state.score += pts;
    if (x !== undefined) {
      spawnFloat(x, y, `+${pts}`, labelColor, 13);
    }
    return pts;
  }

  function awardCoins(amount, x, y) {
    state.runCoins += amount;
    meta.coins += amount;
    saveMeta();
    for (let i = 0; i < Math.min(5, amount); i++) {
      coinDrops.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 90,
        vy: -120 - Math.random() * 80,
        life: 0.7
      });
    }
  }

  function damageEnemy(enemy, rawDmg, source = 'ball', hitX = enemy.x, hitY = enemy.y) {
    if (!enemy || enemy.hp <= 0) return;
    let mult = getDamageMultiplier();
    if (enemy.stunTimer > 0) mult *= 2.0; // Stunned enemies take DOUBLE damage!
    if (source === 'dash') mult *= HEROES[meta.hero].dashMult;

    const dmg = Math.max(1, Math.round(rawDmg * mult));
    enemy.hp -= dmg;
    enemy.flash = 1.0;

    state.combo += 1;
    state.comboTimer = 3.2;

    const isCrit = enemy.stunTimer > 0 || source === 'parry' || source === 'dash';
    spawnFloat(hitX, hitY - enemy.r - 6, isCrit ? `💥 -${dmg}!` : `-${dmg}`, isCrit ? '#2ae8ff' : '#fff', isCrit ? 18 : 14);
    spawnParticles(hitX, hitY, isCrit ? '#2ae8ff' : '#ffd24c', isCrit ? 18 : 10, isCrit ? 260 : 180);
    addScore(enemy.isBoss ? 120 * dmg : 70 * dmg);

    if (source === 'ball') {
      MagicAudio.pegHit(Math.min(9, state.combo));
      addDashEnergy(state.mode === 'a' ? 0.12 : 12);
    }

    if (enemy.hp <= 0) {
      onEnemyDefeated(enemy);
    }
  }

  function onEnemyDefeated(enemy) {
    spawnParticles(enemy.x, enemy.y, '#ffd24c', enemy.isBoss ? 36 : 22, 300);
    spawnShockwave(enemy.x, enemy.y, '#ffd24c', enemy.isBoss ? 120 : 75);
    triggerShake(enemy.isBoss ? 11 : 6, enemy.isBoss ? 0.35 : 0.18);

    const coinReward = enemy.isBoss ? 12 + state.biomeIdx * 4 : 3;
    awardCoins(coinReward, enemy.x, enemy.y);

    // Capture into persistent Album!
    if (enemy.creature) {
      const res = recordCatch(enemy.creature);
      if (res.isNew) {
        showBanner(`✨ NOVO NO ÁLBUM: ${enemy.creature.emoji} ${enemy.creature.name}!`, 2.0);
      } else if (res.evolved) {
        showBanner(`⭐ ${enemy.creature.emoji} EVOLUIU PARA ${'★'.repeat(res.stars)}!`, 1.8);
      }
    }

    // Remove enemy
    state.enemies = state.enemies.filter((e) => e.id !== enemy.id);

    if (enemy.isBoss) {
      state.bossesDefeated += 1;
      addScore(1500, enemy.x, enemy.y - 20, '#ffe066');
      MagicAudio.jackpot();
      // Open Biome Travel modal if all enemies cleared
      if (state.enemies.length === 0) {
        openBiomeTravelModal();
      }
    } else {
      MagicAudio.seal(3);
      if (state.enemies.length === 0) {
        state.wave += 1;
        setTimeout(() => {
          if (state && state.ballsLeft > 0) spawnWave();
        }, 550);
      }
    }
    updateHud();
  }

  function openBiomeTravelModal() {
    state.ballsLeft = Math.min(5, state.ballsLeft + 1);
    state.hearts = state.maxHearts;
    state.enemyShots = [];

    biomeChoiceList.innerHTML = '';
    BIOMES.forEach((b, idx) => {
      if (idx === state.biomeIdx) return;
      const btn = document.createElement('button');
      btn.className = 'biome-choice-btn';
      btn.innerHTML = `<strong>${b.name} — ${b.fullName}</strong><span>${b.desc}</span>`;
      btn.addEventListener('click', () => {
        MagicAudio.upgrade();
        state.biomeIdx = idx;
        state.wave += 1;
        modalBiome.classList.add('hidden');
        spawnWave();
        if (state.balls.filter((ball) => !ball.isMini).length === 0) launchMainBall();
      });
      biomeChoiceList.appendChild(btn);
    });
    modalBiome.classList.remove('hidden');
  }

  // --- Enemy Attack Firing ---
  function fireEnemyAttack(enemy) {
    const { x, w, defenseY } = tbl;
    const targetX = clamp(enemy.x + (Math.random() - 0.5) * w * 0.34, x + 36, x + w - 36);
    const baseSpeed = (enemy.isBoss ? 225 : 190) + state.bossesDefeated * 18;

    // Model C & Bosses love multi-orb barrages!
    let count = 1;
    if (enemy.isBoss) {
      count = state.mode === 'c' ? 3 : 2;
    } else if (state.mode === 'c' && Math.random() < 0.42) {
      count = 2;
    }

    for (let i = 0; i < count; i++) {
      const spreadOffset = (i - (count - 1) / 2) * 52;
      const tx = clamp(targetX + spreadOffset, x + 30, x + w - 30);
      const dx = tx - enemy.x;
      const dy = defenseY - enemy.y;
      const len = Math.hypot(dx, dy) || 1;
      state.enemyShots.push({
        x: enemy.x + spreadOffset * 0.2,
        y: enemy.y + enemy.r * 0.65,
        vx: (dx / len) * baseSpeed,
        vy: (dy / len) * baseSpeed,
        r: enemy.isBoss ? 11.5 : 10,
        ownerId: enemy.id,
        inZone: false,
        pulse: 0
      });
    }
    MagicAudio.tick();
  }

  function isShotInParryZone(shot) {
    const winMult = getParryWindowMultiplier();
    const topEdge = tbl.defenseY - 56 * winMult;
    const botEdge = tbl.defenseY + 30 * winMult;
    return shot.y >= topEdge && shot.y <= botEdge;
  }

  // --- PARRY EXECUTION (Distinct per Model A, B, C!) ---
  function triggerParry(tapX = tbl.x + tbl.w * 0.5, tapY = tbl.defenseY) {
    if (!state || isAnyModalOpen()) return false;
    if (state.parryCooldown > 0) return false;

    const winMult = getParryWindowMultiplier();
    state.parryActiveTimer = 0.28 * winMult;
    state.parryFlashX = tapX;
    state.parryFlashY = tbl.defenseY;

    // Find enemy shots currently eligible to be parried!
    const candidates = state.enemyShots.filter((shot) => {
      if (!isShotInParryZone(shot)) return false;
      // Model B checks horizontal proximity to where user tapped on the arc (generous radius!)
      if (state.mode === 'b') {
        const horizRadius = 96 * winMult;
        return Math.abs(shot.x - tapX) <= horizRadius || dist(shot.x, shot.y, tapX, tapY) <= 105 * winMult;
      }
      return true;
    });

    if (candidates.length > 0) {
      resolveParrySuccess(candidates, tapX);
      return true;
    }

    // Also allow brief active buffer (in case player pressed slightly early) — short whiff cooldown
    state.parryCooldown = 0.44;
    MagicAudio.tap();
    spawnShockwave(tapX, tbl.defenseY, 'rgba(255,255,255,0.45)', 48);
    return false;
  }

  function resolveParrySuccess(caughtShots, flashX) {
    state.parryCooldown = 0; // Zero cooldown on successful parry for chain deflections!
    state.parriesLanded += caughtShots.length;
    state.combo += caughtShots.length;
    state.comboTimer = 3.5;
    hitStopTimer = 0.048;
    triggerShake(7.5, 0.2);
    MagicAudio.seal(4);

    // Remove parried shots from enemyShots
    const caughtSet = new Set(caughtShots);
    state.enemyShots = state.enemyShots.filter((s) => !caughtSet.has(s));

    if (state.mode === 'c') {
      // MODEL C: CONVERT EVERY PARRIED SHOT INTO AN ALLIED GOLDEN MINI-PINBALL (MULTIBALL)!
      caughtShots.forEach((shot, i) => {
        const angle = -Math.PI * 0.5 + (i - (caughtShots.length - 1) / 2) * 0.36 + (Math.random() - 0.5) * 0.16;
        const speed = 580;
        state.balls.push({
          x: shot.x,
          y: shot.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 8.5,
          isMini: true,
          ttl: 8.5,
          cometTimer: 0.45,
          pierce: false,
          trail: []
        });
        spawnParticles(shot.x, shot.y, '#ffe066', 16, 260);
        spawnShockwave(shot.x, shot.y, '#ffe066', 78);
      });
      addDashEnergy(36 * caughtShots.length);
      addScore(200 * caughtShots.length, flashX, tbl.defenseY - 24, '#ffe066');
      const totalBalls = state.balls.length;
      showBanner(caughtShots.length > 1
        ? `✨ +${caughtShots.length} BOLAS! MULTIBALL ×${totalBalls}!`
        : `✨ CONVERTIDO! MULTIBALL ×${totalBalls}!`, 1.45);
    } else {
      // MODEL A & B: REFLECT SHOT STRAIGHT BACK AT ATTACKER (3× CRIT + STUN + DASH CHARGE!)
      caughtShots.forEach((shot) => {
        const target = state.enemies.find((e) => e.id === shot.ownerId) || state.enemies[0];
        const tx = target ? target.x : tbl.x + tbl.w * 0.5;
        const ty = target ? target.y : tbl.y + 80;
        const dx = tx - shot.x;
        const dy = ty - shot.y;
        const len = Math.hypot(dx, dy) || 1;
        state.reflectedShots.push({
          x: shot.x,
          y: shot.y,
          vx: (dx / len) * 760,
          vy: (dy / len) * 760,
          r: 11,
          targetId: target ? target.id : null,
          trail: []
        });
        spawnParticles(shot.x, shot.y, '#2ae8ff', 18, 280);
        spawnShockwave(shot.x, shot.y, '#2ae8ff', 82);
      });

      if (state.mode === 'a') {
        addDashEnergy(1.0 * caughtShots.length);
        showBanner('🛡️ PARRY PERFEITO! +1 DASH ☄️', 1.35);
      } else {
        addDashEnergy(46 * caughtShots.length);
        showBanner('✋ REBATIDA PERFEITA! +45% DASH!', 1.35);
      }
      addScore(220 * caughtShots.length, flashX, tbl.defenseY - 24, '#2ae8ff');
    }

    updateHud();
  }

  // --- DASH EXECUTION (Distinct per Model A, B, C!) ---
  function getMainBall() {
    return state.balls.find((b) => !b.isMini) || state.balls[0] || null;
  }

  function hasDashReady() {
    if (!state) return false;
    return state.mode === 'a' ? state.dashCharge >= 1.0 : state.dashCharge >= 100;
  }

  function executeCometDash(targetX, targetY, isSuperPierce = false) {
    const ball = getMainBall();
    if (!ball || !hasDashReady()) return false;

    if (state.mode === 'a') {
      state.dashCharge = Math.max(0, state.dashCharge - 1.0);
    } else {
      state.dashCharge = 0;
    }

    const dx = targetX - ball.x;
    const dy = targetY - ball.y;
    const len = Math.hypot(dx, dy) || 1;
    const dashSpeed = isSuperPierce ? 860 : 760;

    ball.vx = (dx / len) * dashSpeed;
    ball.vy = (dy / len) * dashSpeed;
    ball.cometTimer = isSuperPierce ? 0.85 : 0.65;
    ball.pierce = isSuperPierce;

    beams.push({
      ax: ball.x, ay: ball.y,
      bx: targetX, by: targetY,
      color: isSuperPierce ? '#ff66ff' : '#2ae8ff',
      life: 0.28, maxLife: 0.28
    });
    spawnParticles(ball.x, ball.y, '#2ae8ff', 20, 260);
    spawnShockwave(targetX, targetY, '#ffd24c', 62);
    hitStopTimer = 0.038;
    triggerShake(6.5, 0.18);
    MagicAudio.burst();
    showBanner(isSuperPierce ? '☄️ SUPER COMETA PERFURANTE!' : '☄️ DASH COMETA!', 1.1);
    updateHud();
    return true;
  }

  function pickAutoDashTarget() {
    // Priority: Stunned enemy/boss -> Active Boss -> Closest living enemy -> Center bumper
    const stunned = state.enemies.find((e) => e.stunTimer > 0);
    if (stunned) return { x: stunned.x, y: stunned.y };
    const boss = state.enemies.find((e) => e.isBoss);
    if (boss) return { x: boss.x, y: boss.y };
    if (state.enemies.length > 0) {
      const ball = getMainBall();
      let best = state.enemies[0];
      if (ball) {
        let bestD = Infinity;
        state.enemies.forEach((e) => {
          const d = dist(ball.x, ball.y, e.x, e.y);
          if (d < bestD) { bestD = d; best = e; }
        });
      }
      return { x: best.x, y: best.y };
    }
    return { x: tbl.x + tbl.w * 0.5, y: tbl.y + tbl.h * 0.22 };
  }

  // --- Center Button Action ---
  function onCenterButtonPress() {
    MagicAudio.unlock();
    if (!state || isAnyModalOpen()) return;

    if (state.mode === 'a') {
      // Model A: Center button is ALWAYS Shield Parry!
      triggerParry(tbl.x + tbl.w * 0.5, tbl.defenseY);
    } else if (state.mode === 'b') {
      // Model B: Center button is ALWAYS Smart Auto-Target Comet Dash!
      if (hasDashReady()) {
        const t = pickAutoDashTarget();
        executeCometDash(t.x, t.y, false);
      } else {
        MagicAudio.tick();
        spawnFloat(tbl.x + tbl.w * 0.5, tbl.defenseY - 12, `Dash ${Math.floor(state.dashCharge)}%`, '#ffd875', 13);
      }
    } else if (state.mode === 'c') {
      // Model C: If any enemy shot is near/in the zone, prioritize Conversion Pulse!
      // Otherwise if Super Dash is 100% ready, unleash Super Comet Dash!
      const shotReady = state.enemyShots.some((s) => isShotInParryZone(s));
      if (shotReady || !hasDashReady()) {
        triggerParry(tbl.x + tbl.w * 0.5, tbl.defenseY);
      } else {
        const t = pickAutoDashTarget();
        executeCometDash(t.x, t.y, true);
      }
    }
  }

  // --- Canvas Direct Touch Handler (Different per Mode!) ---
  function onCanvasPointerDown(e) {
    MagicAudio.unlock();
    if (!state || isAnyModalOpen()) return;

    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (state.mode === 'a') {
      // MODEL A: Tap anywhere on an enemy/boss/arena to fire Tap-to-Target Comet Dash!
      if (!hasDashReady()) {
        spawnFloat(px, py - 10, 'Dê Parry p/ carregar Dash!', '#ffd875', 12);
        MagicAudio.tick();
        return;
      }
      // Magnetic snap to nearby enemy/boss (generous 62px radius for thumb accuracy!)
      let targetX = px;
      let targetY = py;
      let bestDist = 66;
      state.enemies.forEach((en) => {
        const d = dist(px, py, en.x, en.y);
        if (d < en.r + bestDist) {
          bestDist = d - en.r;
          targetX = en.x;
          targetY = en.y;
        }
      });
      executeCometDash(targetX, targetY, false);
    } else if (state.mode === 'b') {
      // MODEL B: Tapping the Defense Arc OR directly tapping an enemy orb parries/deflects it!
      const nearShot = state.enemyShots.find((s) => dist(px, py, s.x, s.y) <= 72);
      const inArcBand = py >= tbl.defenseY - 78 && py <= tbl.defenseY + 58;
      if (nearShot || inArcBand) {
        triggerParry(nearShot ? nearShot.x : px, nearShot ? nearShot.y : tbl.defenseY);
      } else {
        // Helpful feedback if user tapped way up top
        spawnFloat(px, py, 'Toque no Arco ou no Tiro!', '#2ae8ff', 12);
        MagicAudio.tick();
      }
    } else if (state.mode === 'c') {
      // MODEL C: Tap lower conversion ring -> Pulse; Tap enemy/boss when Super Dash ready -> Hyper Comet!
      const inPulseZone = py >= tbl.defenseY - 68;
      if (inPulseZone) {
        triggerParry(px, tbl.defenseY);
      } else if (hasDashReady()) {
        let targetX = px;
        let targetY = py;
        state.enemies.forEach((en) => {
          if (dist(px, py, en.x, en.y) < en.r + 68) {
            targetX = en.x;
            targetY = en.y;
          }
        });
        executeCometDash(targetX, targetY, true);
      } else {
        // Still allow triggering conversion pulse if a shot is in zone
        if (state.enemyShots.some((s) => isShotInParryZone(s))) {
          triggerParry(px, tbl.defenseY);
        } else {
          spawnFloat(px, py, `Super Dash ${Math.floor(state.dashCharge)}%`, '#e2a3ff', 12);
        }
      }
    }
  }

  // --- Physics Helpers ---
  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const abLenSq = abx * abx + aby * aby || 1;
    const t = clamp(((px - ax) * abx + (py - ay) * aby) / abLenSq, 0, 1);
    return { x: ax + abx * t, y: ay + aby * t, t };
  }

  function onPlayerHitByEnemyShot(shot) {
    if (state.hurtInvuln > 0) return;
    state.hearts -= 1;
    state.hurtInvuln = 0.85;
    state.flipperStun = 0.22;
    state.combo = 0;
    triggerShake(9, 0.28);
    spawnParticles(shot.x, tbl.defenseY, '#ff3366', 20, 240);
    spawnFloat(shot.x, tbl.defenseY - 14, '💔 ESCUDO -1!', '#ff5c8a', 15);
    MagicAudio.hurt();

    if (state.hearts <= 0) {
      state.ballsLeft -= 1;
      if (state.ballsLeft <= 0) {
        triggerGameOver();
        return;
      }
      state.hearts = state.maxHearts;
      state.bridgeTimer = 5.0;
      showBanner('💔 ESCUDO QUEBROU! -1 BOLA', 1.6);
    }
    updateHud();
  }

  function triggerGameOver() {
    MagicAudio.gameover();
    const isNewBest = state.score > (meta.best[currentMode] || 0);
    if (isNewBest) {
      meta.best[currentMode] = state.score;
      saveMeta();
    }
    MagicDaily.saveBest(`pinball_acao_${currentMode}`, state.score);

    document.getElementById('go-title').textContent = isNewBest ? '🏆 Novo Recorde!' : 'Batalha Encerrada!';
    document.getElementById('go-subtitle').textContent = `${MODES[currentMode].chip} • +${state.runCoins}🪙 coletadas para a Oficina!`;
    document.getElementById('go-score').textContent = state.score;
    document.getElementById('go-best').textContent = meta.best[currentMode];
    document.getElementById('go-parries').textContent = state.parriesLanded;
    document.getElementById('go-bosses').textContent = state.bossesDefeated;
    document.getElementById('share-feedback').textContent = '';

    goModeBtns.forEach((b) => b.classList.toggle('current', b.dataset.mode === currentMode));
    modalGameOver.classList.remove('hidden');
  }

  // --- Main Physics Step ---
  function stepPhysics(dt) {
    if (!state || isAnyModalOpen()) return;

    if (hitStopTimer > 0) {
      hitStopTimer = Math.max(0, hitStopTimer - dt);
      return;
    }

    if (state.bridgeTimer > 0) state.bridgeTimer = Math.max(0, state.bridgeTimer - dt);
    if (state.hurtInvuln > 0) state.hurtInvuln = Math.max(0, state.hurtInvuln - dt);
    if (state.flipperStun > 0) state.flipperStun = Math.max(0, state.flipperStun - dt);
    if (state.parryActiveTimer > 0) state.parryActiveTimer = Math.max(0, state.parryActiveTimer - dt);
    if (state.parryCooldown > 0) state.parryCooldown = Math.max(0, state.parryCooldown - dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // Active Parry Buffer: if shield/pulse is currently glowing, auto-catch shots entering during its active frames!
    if (state.parryActiveTimer > 0) {
      const winMult = getParryWindowMultiplier();
      const autoCaught = state.enemyShots.filter((s) => {
        if (!isShotInParryZone(s)) return false;
        if (state.mode === 'b') return Math.abs(s.x - state.parryFlashX) <= 96 * winMult;
        return true;
      });
      if (autoCaught.length > 0) {
        resolveParrySuccess(autoCaught, state.parryFlashX);
      }
    }

    // Update Bumpers flash
    state.bumpers.forEach((b) => { if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3.8); });

    // Update Living Enemies (patrol + telegraph + attack!)
    state.enemies.forEach((e) => {
      if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 4);
      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        return; // Stunned enemies don't move or attack!
      }
      e.phase += dt * e.patrolSpeed;
      e.x = e.baseX + Math.sin(e.phase) * e.patrolAmp;

      if (e.telegraphTimer > 0) {
        e.telegraphTimer -= dt;
        if (e.telegraphTimer <= 0) {
          fireEnemyAttack(e);
          const baseCd = e.isBoss ? (state.mode === 'c' ? 2.6 : 2.9) : (state.mode === 'c' ? 3.2 : 3.7);
          e.attackTimer = baseCd + Math.random() * 1.1;
        }
      } else {
        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          e.telegraphTimer = e.isBoss ? 0.92 : 0.98;
        }
      }
    });

    // Update Enemy Shots
    for (let i = state.enemyShots.length - 1; i >= 0; i--) {
      const s = state.enemyShots[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.pulse += dt * 12;
      s.inZone = isShotInParryZone(s);

      // Reached past the Defense Arc -> hits player shield!
      if (s.y >= tbl.defenseY + 34) {
        state.enemyShots.splice(i, 1);
        onPlayerHitByEnemyShot(s);
        if (!state || state.ballsLeft <= 0) return;
      }
    }

    // Update Reflected Counter-Shots (Models A & B)
    for (let i = state.reflectedShots.length - 1; i >= 0; i--) {
      const rs = state.reflectedShots[i];
      const target = state.enemies.find((e) => e.id === rs.targetId) || state.enemies[0];
      if (target) {
        const dx = target.x - rs.x;
        const dy = target.y - rs.y;
        const len = Math.hypot(dx, dy) || 1;
        rs.vx = (dx / len) * 820;
        rs.vy = (dy / len) * 820;
      }
      rs.x += rs.vx * dt;
      rs.y += rs.vy * dt;
      rs.trail.push({ x: rs.x, y: rs.y });
      if (rs.trail.length > 9) rs.trail.shift();

      let hit = false;
      for (const en of state.enemies) {
        if (dist(rs.x, rs.y, en.x, en.y) <= rs.r + en.r + 6) {
          en.stunTimer = Math.max(en.stunTimer, meta.hero === 'cat' ? 3.2 : 2.6);
          en.telegraphTimer = 0; // Interrupts enemy attack!
          damageEnemy(en, 4, 'parry', rs.x, rs.y);
          spawnFloat(en.x, en.y + en.r + 14, '⚡ ATORDOADO!', '#2ae8ff', 13);
          hit = true;
          break;
        }
      }
      if (hit || rs.y < tbl.y - 20 || rs.y > tbl.y + tbl.h + 20) {
        state.reflectedShots.splice(i, 1);
      }
    }

    // Sub-stepped Pinball Physics (6 sub-steps = crisp, zero tunneling)
    const subSteps = 6;
    const subDt = dt / subSteps;
    const gravity = 760;

    for (let s = 0; s < subSteps; s++) {
      // Update flippers
      const canFlip = state.flipperStun <= 0;
      state.flippers.forEach((f) => {
        const pressed = canFlip && (f.side === 'left' ? input.left : input.right);
        const targetAngle = pressed ? f.upAngle : f.restAngle;
        const prev = f.angle;
        const speed = pressed ? 25 : 14;
        const diff = targetAngle - f.angle;
        const step = clamp(diff, -speed * subDt, speed * subDt);
        f.angle += step;
        f.omega = (f.angle - prev) / subDt;
      });

      // Update each ball
      for (let bi = state.balls.length - 1; bi >= 0; bi--) {
        const ball = state.balls[bi];
        if (ball.isMini) {
          ball.ttl -= subDt;
          if (ball.ttl <= 0) {
            spawnParticles(ball.x, ball.y, '#ffe066', 6, 120);
            state.balls.splice(bi, 1);
            continue;
          }
        }
        if (ball.cometTimer > 0) {
          ball.cometTimer = Math.max(0, ball.cometTimer - subDt);
          if (ball.cometTimer <= 0) ball.pierce = false;
        }

        // Reduced gravity while blazing as a Comet Dash
        const gravScale = ball.cometTimer > 0 ? 0.28 : 1.0;
        ball.vy += gravity * gravScale * subDt;

        // Clamp max speed
        const maxSpd = ball.cometTimer > 0 ? 920 : 720;
        const spd = Math.hypot(ball.vx, ball.vy);
        if (spd > maxSpd) {
          ball.vx = (ball.vx / spd) * maxSpd;
          ball.vy = (ball.vy / spd) * maxSpd;
        }

        ball.x += ball.vx * subDt;
        ball.y += ball.vy * subDt;

        // Table walls
        const minX = tbl.x + ball.r + 3;
        const maxX = tbl.x + tbl.w - ball.r - 3;
        const minY = tbl.y + ball.r + 3;
        if (ball.x < minX) { ball.x = minX; ball.vx = Math.abs(ball.vx) * 0.88; }
        if (ball.x > maxX) { ball.x = maxX; ball.vx = -Math.abs(ball.vx) * 0.88; }
        if (ball.y < minY) { ball.y = minY; ball.vy = Math.abs(ball.vy) * 0.88; }

        // Magic Bridge safety net between flippers
        if (state.bridgeTimer > 0 && ball.y + ball.r > tbl.fy + 22 && ball.vy > 0) {
          ball.y = tbl.fy + 22 - ball.r;
          ball.vy = -Math.max(460, Math.abs(ball.vy) * 0.95);
          ball.vx += (Math.random() - 0.5) * 90;
          MagicAudio.tap();
          spawnParticles(ball.x, tbl.fy + 22, '#2ae8ff', 8, 150);
        }

        // Rails collision
        for (const r of state.rails) {
          const cp = closestPointOnSegment(ball.x, ball.y, r.ax, r.ay, r.bx, r.by);
          const dx = ball.x - cp.x;
          const dy = ball.y - cp.y;
          const d = Math.hypot(dx, dy);
          const minDist = ball.r + 5;
          if (d < minDist && d > 0.0001) {
            const nx = dx / d;
            const ny = dy / d;
            ball.x = cp.x + nx * minDist;
            ball.y = cp.y + ny * minDist;
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) {
              ball.vx -= 1.82 * vn * nx;
              ball.vy -= 1.82 * vn * ny;
            }
          }
        }

        // Flippers collision
        for (const f of state.flippers) {
          const tipX = f.px + Math.cos(f.angle) * f.len;
          const tipY = f.py + Math.sin(f.angle) * f.len;
          const cp = closestPointOnSegment(ball.x, ball.y, f.px, f.py, tipX, tipY);
          const dx = ball.x - cp.x;
          const dy = ball.y - cp.y;
          const d = Math.hypot(dx, dy);
          const minDist = ball.r + f.r;
          if (d < minDist && d > 0.0001) {
            const nx = dx / d;
            const ny = dy / d;
            ball.x = cp.x + nx * minDist;
            ball.y = cp.y + ny * minDist;

            // Lever arm velocity from flipper angular motion
            const arm = cp.t * f.len;
            const surfVx = -Math.sin(f.angle) * f.omega * arm;
            const surfVy = Math.cos(f.angle) * f.omega * arm;
            const relVx = ball.vx - surfVx;
            const relVy = ball.vy - surfVy;
            const vn = relVx * nx + relVy * ny;
            if (vn < 0) {
              const boost = Math.abs(f.omega) > 2 ? 1.18 : 0.78;
              ball.vx -= (1 + boost) * vn * nx;
              ball.vy -= (1 + boost) * vn * ny;
              if (Math.abs(f.omega) > 2) {
                // Crisp upward arcade kick!
                ball.vy = Math.min(ball.vy, -510 - cp.t * 150);
                ball.vx += (f.side === 'left' ? 1 : -1) * (cp.t - 0.35) * 180;
                MagicAudio.tap();
                spawnParticles(cp.x, cp.y, '#ffe066', 6, 140);
              }
            }
          }
        }

        // Bumpers collision
        for (const b of state.bumpers) {
          const dx = ball.x - b.x;
          const dy = ball.y - b.y;
          const d = Math.hypot(dx, dy);
          const minDist = ball.r + b.r;
          if (d < minDist && d > 0.0001) {
            const nx = dx / d;
            const ny = dy / d;
            ball.x = b.x + nx * minDist;
            ball.y = b.y + ny * minDist;
            const kick = Math.max(410, Math.hypot(ball.vx, ball.vy) * 1.05);
            ball.vx = nx * kick;
            ball.vy = ny * kick;
            b.flash = 1.0;
            addScore(45, b.x, b.y - b.r, '#ffe066');
            addDashEnergy(state.mode === 'a' ? 0.08 : 8);
            MagicAudio.pegHit(Math.min(9, state.combo));
            spawnParticles(b.x + nx * b.r, b.y + ny * b.r, BIOMES[state.biomeIdx].accent, 8, 160);
          }
        }

        // Enemies & Boss collision
        for (let ei = state.enemies.length - 1; ei >= 0; ei--) {
          const en = state.enemies[ei];
          const dx = ball.x - en.x;
          const dy = ball.y - en.y;
          const d = Math.hypot(dx, dy);
          const minDist = ball.r + en.r;
          if (d < minDist && d > 0.0001) {
            const nx = dx / d;
            const ny = dy / d;
            const isComet = ball.cometTimer > 0;

            if (!ball.pierce) {
              ball.x = en.x + nx * minDist;
              ball.y = en.y + ny * minDist;
              const kick = isComet ? 470 : Math.max(360, Math.hypot(ball.vx, ball.vy) * 1.02);
              ball.vx = nx * kick;
              ball.vy = ny * kick;
            } else {
              // Piercing Hyper-Comet passes right through minions!
              if (en.isBoss) {
                ball.pierce = false;
                ball.vx = nx * 460;
                ball.vy = ny * 460;
              }
            }

            if (isComet) {
              // Avoid double-hitting same enemy across sub-steps in 1 frame
              if (!en._cometHitCd || en._cometHitCd <= 0) {
                en._cometHitCd = 0.16;
                damageEnemy(en, ball.pierce ? 5 : 3.5, 'dash', ball.x, ball.y);
                triggerShake(8, 0.22);
                spawnShockwave(en.x, en.y, '#2ae8ff', 76);
                if (!ball.pierce) ball.cometTimer = 0.08;
              }
            } else {
              if (!en._ballHitCd || en._ballHitCd <= 0) {
                en._ballHitCd = 0.12;
                damageEnemy(en, ball.isMini ? 1.5 : 1.4, 'ball', ball.x, ball.y);
              }
            }
          }
        }
      }

      // Tick enemy hit cooldowns
      state.enemies.forEach((en) => {
        if (en._cometHitCd > 0) en._cometHitCd -= subDt;
        if (en._ballHitCd > 0) en._ballHitCd -= subDt;
      });
    }

    // Trail & Drain Check
    for (let bi = state.balls.length - 1; bi >= 0; bi--) {
      const ball = state.balls[bi];
      ball.trail.push({ x: ball.x, y: ball.y, comet: ball.cometTimer > 0 });
      if (ball.trail.length > (ball.cometTimer > 0 ? 14 : 7)) ball.trail.shift();

      if (ball.y - ball.r > tbl.y + tbl.h + 14) {
        state.balls.splice(bi, 1);
        if (!ball.isMini) {
          // Check if any main ball remains
          const mainLeft = state.balls.some((b) => !b.isMini);
          if (!mainLeft) {
            state.ballsLeft -= 1;
            state.combo = 0;
            MagicAudio.hurt();
            triggerShake(8, 0.22);
            if (state.ballsLeft <= 0) {
              triggerGameOver();
              return;
            }
            showBanner(`🔮 BOLA PERDIDA! Restam ${state.ballsLeft}`, 1.4);
            launchMainBall();
          }
        }
      }
    }

    updateHud();
  }

  function updateVfx(dt) {
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) eventBanner.classList.remove('show');
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const f = floatingTexts[i];
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) floatingTexts.splice(i, 1);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      const prog = 1 - sw.life / sw.maxLife;
      sw.r = 10 + (sw.maxR - 10) * prog;
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }

    for (let i = beams.length - 1; i >= 0; i--) {
      beams[i].life -= dt;
      if (beams[i].life <= 0) beams.splice(i, 1);
    }

    for (let i = coinDrops.length - 1; i >= 0; i--) {
      const c = coinDrops[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 380 * dt;
      c.life -= dt;
      if (c.life <= 0) coinDrops.splice(i, 1);
    }
  }

  // --- HUD Sync ---
  function updateHud() {
    if (!state) return;
    const biome = BIOMES[state.biomeIdx];
    scoreValEl.textContent = state.score;
    hudBiomeChip.textContent = `${biome.name} • Onda ${state.wave}`;

    if (state.combo >= 2) {
      hudComboChip.textContent = `×${(1 + Math.min(8, state.combo) * 0.25).toFixed(1)}`;
      hudComboChip.classList.remove('hidden');
    } else {
      hudComboChip.classList.add('hidden');
    }

    // Hearts & Balls
    let heartsHtml = '';
    for (let i = 0; i < state.maxHearts; i++) {
      heartsHtml += i < state.hearts ? '❤️' : '🖤';
    }
    heartsBar.textContent = heartsHtml;
    ballsBar.textContent = '🔮'.repeat(Math.max(0, state.ballsLeft));

    // Dash meter
    if (state.mode === 'a') {
      const pct = Math.min(100, (state.dashCharge / 2) * 100);
      hudDashFill.style.width = `${pct}%`;
      hudDashTxt.textContent = `${Math.floor(state.dashCharge)}/2`;
    } else {
      const pct = Math.min(100, Math.floor(state.dashCharge));
      hudDashFill.style.width = `${pct}%`;
      hudDashTxt.textContent = `${pct}%`;
    }

    // Dynamic Center Button states & urgent cues!
    const shotInZone = state.enemyShots.some((s) => s.inZone);
    const dashReady = hasDashReady();

    btnCenter.classList.remove('alert-pulse', 'ready-glow', 'cooling');

    if (state.mode === 'a') {
      centerIco.textContent = '🛡️';
      centerTitle.textContent = 'PARRY';
      if (shotInZone) {
        centerSub.textContent = 'APERTE AGORA!';
        btnCenter.classList.add('alert-pulse');
      } else if (state.parryCooldown > 0) {
        centerSub.textContent = 'RECARGA';
        btnCenter.classList.add('cooling');
      } else {
        centerSub.textContent = dashReady ? `DASH ${Math.floor(state.dashCharge)}× PRONTO` : 'DEFENDER';
      }
    } else if (state.mode === 'b') {
      centerIco.textContent = '☄️';
      centerTitle.textContent = 'DASH';
      if (dashReady) {
        centerSub.textContent = 'DISPARAR!';
        btnCenter.classList.add('ready-glow');
      } else {
        centerSub.textContent = `${Math.floor(state.dashCharge)}%`;
        btnCenter.classList.add('cooling');
      }
    } else if (state.mode === 'c') {
      if (shotInZone) {
        centerIco.textContent = '✨';
        centerTitle.textContent = 'REFLETIR!';
        centerSub.textContent = 'VIRA MULTIBALL!';
        btnCenter.classList.add('alert-pulse');
      } else if (dashReady) {
        centerIco.textContent = '☄️';
        centerTitle.textContent = 'SUPER DASH';
        centerSub.textContent = '100% PRONTO!';
        btnCenter.classList.add('ready-glow');
      } else {
        centerIco.textContent = '✨';
        centerTitle.textContent = 'REFLETIR';
        centerSub.textContent = state.parryCooldown > 0 ? 'RECARGA' : `DASH ${Math.floor(state.dashCharge)}%`;
        if (state.parryCooldown > 0) btnCenter.classList.add('cooling');
      }
    }
  }

  // --- Rendering ---
  function draw() {
    if (!state) return;
    const { x, y, w, h, cw, ch, fy, defenseY } = tbl;
    const biome = BIOMES[state.biomeIdx];

    ctx.save();
    if (shakeTimer > 0) {
      const mag = shakeAmp * (shakeTimer / 0.25);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Background Gradient per Biome
    const bg = ctx.createLinearGradient(0, 0, 0, ch);
    bg.addColorStop(0, biome.bg1);
    bg.addColorStop(0.55, biome.bg2);
    bg.addColorStop(1, biome.bg3);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);

    // Subtle decorative starfield / magical tiles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let i = 0; i < 16; i++) {
      const sx = x + ((i * 79) % Math.max(1, Math.floor(w - 20))) + 10;
      const sy = y + ((i * 113 + Math.floor(animTime * 10)) % Math.max(1, Math.floor(h - 40))) + 10;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) + 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Table Border Glow
    ctx.strokeStyle = 'rgba(255, 210, 76, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);

    // --- Defense / Parry Zone Arc (Tailored clearly per Model!) ---
    drawDefenseZone(x, w, defenseY);

    // Magic Safety Bridge (if active)
    if (state.bridgeTimer > 0) {
      const alpha = state.bridgeTimer < 1.5 ? 0.35 + 0.5 * Math.abs(Math.sin(animTime * 14)) : 0.85;
      ctx.save();
      ctx.strokeStyle = `rgba(42, 232, 255, ${alpha})`;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.25, fy + 22);
      ctx.lineTo(x + w * 0.75, fy + 22);
      ctx.stroke();
      ctx.restore();
    }

    // Rails
    ctx.lineCap = 'round';
    state.rails.forEach((r) => {
      ctx.strokeStyle = '#ffd24c';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(r.ax, r.ay);
      ctx.lineTo(r.bx, r.by);
      ctx.stroke();

      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(r.ax, r.ay);
      ctx.lineTo(r.bx, r.by);
      ctx.stroke();
    });

    // Bumpers
    state.bumpers.forEach((b) => {
      const scale = 1 + b.flash * 0.22;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(scale, scale);

      const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, b.r);
      g.addColorStop(0, '#fff7d6');
      g.addColorStop(0.55, b.flash > 0.1 ? '#ffffff' : biome.accent);
      g.addColorStop(1, '#311052');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffd24c';
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 1);
      ctx.restore();
    });

    // Dash Beams
    beams.forEach((bm) => {
      const a = bm.life / bm.maxLife;
      ctx.save();
      ctx.strokeStyle = bm.color;
      ctx.globalAlpha = a * 0.85;
      ctx.lineWidth = 9 * a;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bm.ax, bm.ay);
      ctx.lineTo(bm.bx, bm.by);
      ctx.stroke();
      ctx.restore();
    });

    // Enemies & Bosses (with Telegraphs, Stun Rings & Model A Tap-Target Reticle!)
    const showTapReticle = (state.mode === 'a' || state.mode === 'c') && hasDashReady();
    state.enemies.forEach((en) => {
      // Attack Telegraph Laser & Warning Ring!
      if (en.telegraphTimer > 0) {
        const pulse = 0.5 + 0.5 * Math.sin(animTime * 28);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 56, 108, ${0.4 + pulse * 0.5})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(en.x, en.y + en.r);
        ctx.lineTo(en.x, defenseY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = `rgba(255, 66, 118, ${0.7 + pulse * 0.3})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.r + 7 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Tap-to-Dash Target Ring (Model A / charged Model C)
      if (showTapReticle) {
        const rot = animTime * 2.5;
        ctx.save();
        ctx.translate(en.x, en.y);
        ctx.rotate(rot);
        ctx.strokeStyle = state.mode === 'c' ? 'rgba(255, 130, 255, 0.85)' : 'rgba(42, 232, 255, 0.82)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, en.r + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Enemy Body
      ctx.save();
      ctx.translate(en.x, en.y);
      const scale = 1 + en.flash * 0.16;
      ctx.scale(scale, scale);

      const bodyGrad = ctx.createRadialGradient(-5, -6, 3, 0, 0, en.r);
      if (en.stunTimer > 0) {
        bodyGrad.addColorStop(0, '#c8ffff');
        bodyGrad.addColorStop(0.6, '#22b8e6');
        bodyGrad.addColorStop(1, '#0d4f7a');
      } else if (en.isBoss) {
        bodyGrad.addColorStop(0, '#ffe89c');
        bodyGrad.addColorStop(0.5, '#ff477e');
        bodyGrad.addColorStop(1, '#5c0a33');
      } else {
        bodyGrad.addColorStop(0, '#fff3cf');
        bodyGrad.addColorStop(0.55, '#9d4edd');
        bodyGrad.addColorStop(1, '#3b1066');
      }
      ctx.fillStyle = en.flash > 0.25 ? '#ffffff' : bodyGrad;
      ctx.beginPath();
      ctx.arc(0, 0, en.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = en.isBoss ? 4 : 2.8;
      ctx.strokeStyle = en.stunTimer > 0 ? '#2ae8ff' : '#ffd24c';
      ctx.stroke();

      ctx.font = `${Math.round(en.r * 1.12)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(en.emoji, 0, 2);

      // Telegraph '!' badge
      if (en.telegraphTimer > 0) {
        ctx.fillStyle = '#ff2a5f';
        ctx.beginPath();
        ctx.arc(en.r * 0.72, -en.r * 0.72, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px Fredoka, sans-serif';
        ctx.fillText('!', en.r * 0.72, -en.r * 0.72 + 1);
      }
      ctx.restore();

      // HP Bar above enemy
      const barW = en.isBoss ? 78 : 42;
      const barH = en.isBoss ? 8 : 5.5;
      const bx = en.x - barW / 2;
      const by = en.y - en.r - (en.isBoss ? 17 : 12);
      ctx.fillStyle = 'rgba(18, 4, 34, 0.78)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      const hpRatio = clamp(en.hp / en.maxHp, 0, 1);
      ctx.fillStyle = en.stunTimer > 0 ? '#2ae8ff' : (en.isBoss ? '#ff477e' : '#2fd67b');
      ctx.fillRect(bx, by, barW * hpRatio, barH);

      if (en.isBoss) {
        ctx.fillStyle = '#fff5cc';
        ctx.font = '700 11px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`👑 ${en.name}`, en.x, by - 6);
      }
    });

    // Enemy Shots (Crimson/Magenta glowing threat orbs!)
    state.enemyShots.forEach((s) => {
      ctx.save();
      // Urgent Golden/Cyan Parry-Now ring when inside Parry Zone!
      if (s.inZone) {
        const p = 0.5 + 0.5 * Math.sin(s.pulse * 1.6);
        ctx.strokeStyle = state.mode === 'c' ? '#ffe066' : '#2ae8ff';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r + 6 + p * 6, 0, Math.PI * 2);
        ctx.stroke();

        if (state.mode === 'b') {
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 10px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('TOQUE!', s.x, s.y - s.r - 12);
        }
      }

      const sg = ctx.createRadialGradient(s.x - 2, s.y - 2, 1, s.x, s.y, s.r + 3);
      sg.addColorStop(0, '#fff');
      sg.addColorStop(0.4, '#ff2a6d');
      sg.addColorStop(1, 'rgba(180, 0, 60, 0.2)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r + 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffccd9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r - 1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Reflected Homing Bolts (Models A & B)
    state.reflectedShots.forEach((rs) => {
      for (let i = 0; i < rs.trail.length; i++) {
        const t = rs.trail[i];
        const a = (i + 1) / rs.trail.length;
        ctx.fillStyle = `rgba(42, 232, 255, ${a * 0.55})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, rs.r * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(rs.x, rs.y, rs.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2ae8ff';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Flippers
    state.flippers.forEach((f) => {
      const tipX = f.px + Math.cos(f.angle) * f.len;
      const tipY = f.py + Math.sin(f.angle) * f.len;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = state.flipperStun > 0 ? '#9c7ab8' : '#ffd24c';
      ctx.lineWidth = f.r * 2.1;
      ctx.beginPath();
      ctx.moveTo(f.px, f.py);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      ctx.strokeStyle = '#fff6cf';
      ctx.lineWidth = f.r * 0.85;
      ctx.beginPath();
      ctx.moveTo(f.px, f.py);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.arc(f.px, f.py, f.r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Balls (Main Pinball + Golden Allied Mini-Balls in Model C!)
    state.balls.forEach((ball) => {
      // Trail
      for (let i = 0; i < ball.trail.length; i++) {
        const pt = ball.trail[i];
        const a = (i + 1) / ball.trail.length;
        ctx.fillStyle = pt.comet
          ? (ball.pierce ? `rgba(255, 102, 255, ${a * 0.65})` : `rgba(42, 232, 255, ${a * 0.65})`)
          : (ball.isMini ? `rgba(255, 224, 102, ${a * 0.45})` : `rgba(255, 255, 255, ${a * 0.35})`);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ball.r * (0.4 + 0.6 * a), 0, Math.PI * 2);
        ctx.fill();
      }

      const bgBall = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, ball.r);
      if (ball.cometTimer > 0) {
        bgBall.addColorStop(0, '#ffffff');
        bgBall.addColorStop(0.55, ball.pierce ? '#ff66ff' : '#2ae8ff');
        bgBall.addColorStop(1, '#3c096c');
      } else if (ball.isMini) {
        bgBall.addColorStop(0, '#fffce0');
        bgBall.addColorStop(0.6, '#ffd24c');
        bgBall.addColorStop(1, '#d47300');
      } else {
        bgBall.addColorStop(0, '#ffffff');
        bgBall.addColorStop(0.55, '#ffe082');
        bgBall.addColorStop(1, '#ff7b29');
      }
      ctx.fillStyle = bgBall;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    });

    // Shockwaves
    shockwaves.forEach((sw) => {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Coin Drops & Particles
    coinDrops.forEach((c) => {
      ctx.fillStyle = '#ffd24c';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Floating Texts
    floatingTexts.forEach((f) => {
      ctx.save();
      ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
      ctx.font = `700 ${f.size}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(28, 6, 48, 0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    });

    ctx.restore();
  }

  function drawDefenseZone(x, w, defenseY) {
    const shotInZone = state.enemyShots.some((s) => s.inZone);
    const activeGlow = state.parryActiveTimer > 0;
    const pulse = 0.5 + 0.5 * Math.sin(animTime * 14);

    ctx.save();
    // Soft translucent band indicating Parry timing window
    const bandColor = activeGlow
      ? (state.mode === 'c' ? 'rgba(255, 224, 102, 0.34)' : 'rgba(42, 232, 255, 0.34)')
      : (shotInZone ? `rgba(255, 71, 126, ${0.14 + pulse * 0.14})` : 'rgba(255, 255, 255, 0.05)');
    ctx.fillStyle = bandColor;
    ctx.fillRect(x + 12, defenseY - 40, w - 24, 58);

    // Main luminous Defense Line / Arc
    ctx.beginPath();
    ctx.moveTo(x + 18, defenseY + 6);
    ctx.quadraticCurveTo(x + w * 0.5, defenseY - 14, x + w - 18, defenseY + 6);
    ctx.lineWidth = activeGlow ? 6 : (shotInZone ? 4.5 : 2.8);
    ctx.strokeStyle = activeGlow
      ? (state.mode === 'c' ? '#ffe066' : '#2ae8ff')
      : (shotInZone
          ? '#ff5688'
          : (state.mode === 'b' ? 'rgba(42, 232, 255, 0.65)' : (state.mode === 'c' ? 'rgba(216, 130, 255, 0.6)' : 'rgba(255, 210, 76, 0.55)')));
    ctx.stroke();

    // Clear short zone label so each model feels immediately readable on mobile!
    ctx.font = '700 10.5px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = shotInZone ? '#ffffff' : 'rgba(255, 245, 220, 0.72)';
    const label = state.mode === 'a'
      ? (shotInZone ? '🛡️ APERTE PARRY AGORA!' : 'ZONA DE PARRY (BOTÃO CENTRAL)')
      : (state.mode === 'b'
          ? (shotInZone ? '✋ TOQUE NO GOLPE / ARCO!' : '🛡️ ARCO DE DEFESA — TOQUE AQUI P/ REBATER')
          : (shotInZone ? '✨ REFLETIR -> VIRA MULTIBALL!' : '✨ ZONA DE CONVERSÃO MULTIBALL'));
    ctx.fillText(label, x + w * 0.5, defenseY - 22);

    // Model B localized slash flash where user tapped!
    if (activeGlow && state.mode === 'b') {
      ctx.strokeStyle = '#2ae8ff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(state.parryFlashX, defenseY, 44, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- Controls Binding (Multi-touch safe!) ---
  function bindFlipper(btn, side, set) {
    const onDown = (e) => {
      e.preventDefault();
      MagicAudio.unlock();
      set.add(e.pointerId);
      input[side] = true;
      btn.classList.add('pressed');
    };
    const onUp = (e) => {
      set.delete(e.pointerId);
      if (set.size === 0) {
        input[side] = false;
        btn.classList.remove('pressed');
      }
    };
    btn.addEventListener('pointerdown', onDown);
    btn.addEventListener('pointerup', onUp);
    btn.addEventListener('pointercancel', onUp);
    btn.addEventListener('pointerleave', onUp);
  }
  bindFlipper(btnLeft, 'left', activeLeftPointers);
  bindFlipper(btnRight, 'right', activeRightPointers);

  btnCenter.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    btnCenter.classList.add('pressed');
    onCenterButtonPress();
  });
  const releaseCenter = () => btnCenter.classList.remove('pressed');
  btnCenter.addEventListener('pointerup', releaseCenter);
  btnCenter.addEventListener('pointercancel', releaseCenter);
  btnCenter.addEventListener('pointerleave', releaseCenter);

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    onCanvasPointerDown(e);
  });

  // Keyboard support (great for quick desktop testing too!)
  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { input.left = true; btnLeft.classList.add('pressed'); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { input.right = true; btnRight.classList.add('pressed'); }
    if (e.code === 'Space' && !e.repeat) { e.preventDefault(); onCenterButtonPress(); }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { input.left = false; btnLeft.classList.remove('pressed'); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { input.right = false; btnRight.classList.remove('pressed'); }
  });

  // Mode Switchers
  modeTabs.forEach((b) => b.addEventListener('click', () => {
    MagicAudio.tap();
    switchMode(b.dataset.mode, true);
  }));
  startModeTabs.forEach((b) => b.addEventListener('click', () => {
    MagicAudio.tap();
    switchMode(b.dataset.mode, true);
  }));
  goModeBtns.forEach((b) => b.addEventListener('click', () => {
    MagicAudio.tap();
    switchMode(b.dataset.mode, false);
  }));

  // Hero Selector
  heroOpts.forEach((btn) => btn.addEventListener('click', () => {
    MagicAudio.tap();
    meta.hero = btn.dataset.hero === 'cat' ? 'cat' : 'rabbit';
    saveMeta();
  }));
  btnHeroQuick.addEventListener('click', () => {
    MagicAudio.tap();
    meta.hero = meta.hero === 'rabbit' ? 'cat' : 'rabbit';
    saveMeta();
    showBanner(`${HEROES[meta.hero].badge} ${HEROES[meta.hero].name} ativo!`, 1.1);
  });

  // Modals & Buttons
  btnSound.textContent = MagicAudio.isMuted() ? '🔇' : '🔊';
  btnSound.addEventListener('click', () => {
    const m = MagicAudio.toggleMute();
    btnSound.textContent = m ? '🔇' : '🔊';
  });

  document.getElementById('btn-play').addEventListener('click', () => {
    MagicAudio.unlock();
    MagicAudio.burst();
    modalStart.classList.add('hidden');
    initGameState();
    launchMainBall();
  });

  document.getElementById('btn-restart').addEventListener('click', () => {
    MagicAudio.unlock();
    MagicAudio.burst();
    modalGameOver.classList.add('hidden');
    initGameState();
    launchMainBall();
  });

  function openAlbum() {
    MagicAudio.tap();
    renderAlbumModal();
    modalAlbum.classList.remove('hidden');
  }
  function openShop() {
    MagicAudio.tap();
    renderShopModal();
    modalShop.classList.remove('hidden');
  }

  btnAlbum.addEventListener('click', openAlbum);
  document.getElementById('btn-open-album-start').addEventListener('click', openAlbum);
  document.getElementById('btn-close-album').addEventListener('click', () => modalAlbum.classList.add('hidden'));

  btnShop.addEventListener('click', openShop);
  document.getElementById('btn-open-shop-start').addEventListener('click', openShop);
  document.getElementById('btn-go-shop').addEventListener('click', openShop);
  document.getElementById('btn-close-shop').addEventListener('click', () => modalShop.classList.add('hidden'));

  document.getElementById('btn-share').addEventListener('click', async () => {
    const txt = `🎮 Arcadia Pinball Ação (${MODES[currentMode].chip})\n🏆 ${state.score} pts • 🛡️ ${state.parriesLanded} Parries • 👑 ${state.bossesDefeated} Chefes!\nJogue offline no celular!`;
    const res = await MagicDaily.shareResult(txt);
    document.getElementById('share-feedback').textContent =
      res === 'shared' ? 'Compartilhado! ✨' : (res === 'copied' ? 'Copiado para colar! 📋' : '');
  });

  // Main Animation Loop
  let lastTs = 0;
  function loop(ts) {
    const dt = lastTs ? Math.min(0.033, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    animTime += dt;

    stepPhysics(dt);
    updateVfx(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Boot
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  updateAlbumUI();
  updateMetaUI();
  syncModeUI();
  initGameState();
  requestAnimationFrame(loop);
})();
