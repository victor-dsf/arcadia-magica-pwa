(() => {
  const STORAGE_META_KEY = 'arcadia_pinball_v6_meta';
  const STORAGE_ALBUM_KEY = 'pinball_encantado_album_v1';
  const MAX_DASH_CHARGES = 2.0;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM refs
  const btnSound = document.getElementById('btn-sound');
  const btnHelp = document.getElementById('btn-help');
  const btnAlbum = document.getElementById('btn-album');
  const btnShop = document.getElementById('btn-shop');
  const albumCountEl = document.getElementById('album-count');
  const startAlbumCountEl = document.getElementById('start-album-count');
  const coinsValEl = document.getElementById('coins-val');
  const startCoinsCountEl = document.getElementById('start-coins-count');
  const hudBiomeMini = document.getElementById('hud-biome-mini');
  const scoreValEl = document.getElementById('score-val');

  const statusBanner = document.getElementById('status-banner');
  const btnHeroQuick = document.getElementById('btn-hero-quick');
  const hudHeroImg = document.getElementById('hud-hero-img');
  const hudHeroBadge = document.getElementById('hud-hero-badge');
  const missionTag = document.getElementById('mission-tag');
  const missionText = document.getElementById('mission-text');
  const multBadge = document.getElementById('mult-badge');
  const heartsBar = document.getElementById('hearts-bar');
  const ballsBar = document.getElementById('balls-bar');
  const missionFill = document.getElementById('mission-fill');
  const missionPct = document.getElementById('mission-pct');
  const dashFill = document.getElementById('dash-fill');
  const dashTxt = document.getElementById('dash-txt');
  const eventBanner = document.getElementById('event-banner');

  const btnLeft = document.getElementById('btn-left');
  const btnRight = document.getElementById('btn-right');
  const btnSuper = document.getElementById('btn-super');
  const superFillBg = document.getElementById('super-fill-bg');
  const superIco = document.getElementById('super-ico');
  const superTitle = document.getElementById('super-title');
  const superSub = document.getElementById('super-sub');

  const modalStart = document.getElementById('modal-start');
  const modalAlbum = document.getElementById('modal-album');
  const modalShop = document.getElementById('modal-shop');
  const modalBiome = document.getElementById('modal-biome');
  const modalGameOver = document.getElementById('modal-gameover');

  const heroOpts = Array.from(document.querySelectorAll('.hero-opt'));
  const startBestNote = document.getElementById('start-best-note');
  const albumGridEl = document.getElementById('album-grid');
  const albumBonusSummary = document.getElementById('album-bonus-summary');
  const shopCoinsEl = document.getElementById('shop-coins');
  const shopListEl = document.getElementById('shop-list');
  const biomeChoiceList = document.getElementById('biome-choice-list');

  // --- Heroes (Reusing Coelho Mágico & Gato Bruxo!) ---
  const HEROES = {
    rabbit: {
      id: 'rabbit',
      name: 'Coelho Mágico',
      badge: '🎩',
      img: './assets/plink-mascot.jpg',
      superName: 'CARTOLA MULTIBALL!',
      dashMult: 2.0,
      parryWindowMult: 1.0,
      scoreMult: 1.15
    },
    cat: {
      id: 'cat',
      name: 'Gato Bruxo',
      badge: '🐱',
      img: './assets/miau-mascot.jpg',
      superName: 'TEMPESTADE ASTRAL!',
      dashMult: 1.35,
      parryWindowMult: 1.26,
      scoreMult: 1.08
    }
  };

  // --- 4 Biomes, 12 Collectible Creatures & 4 Biome Bosses ---
  const BIOMES = [
    {
      id: 'bosque', name: '🌿 Bosque', short: '🌿 BOSQUE', fullName: 'Bosque Brilhante',
      desc: 'Bichos da floresta • Chefe Corujão Sombrio',
      bg1: '#1d5c4c', bg2: '#123836', bg3: '#091f24', accent: '#2fd67b',
      boss: { emoji: '🦉', name: 'Corujão Sombrio', hp: 18 },
      creatures: [
        { id: 'sapo', emoji: '🐸', name: 'Sapo Cristal' },
        { id: 'raposa', emoji: '🦊', name: 'Raposa Folha' },
        { id: 'coruja', emoji: '🦉', name: 'Coruja Estrela' }
      ]
    },
    {
      id: 'lagoa', name: '🌊 Lagoa', short: '🌊 LAGOA', fullName: 'Lagoa Safira',
      desc: 'Criaturas aquáticas • Chefe Polvo Kraken',
      bg1: '#174f8a', bg2: '#102e5e', bg3: '#091938', accent: '#32d2db',
      boss: { emoji: '🐙', name: 'Polvo Kraken', hp: 22 },
      creatures: [
        { id: 'lontra', emoji: '🦦', name: 'Lontra Bolha' },
        { id: 'peixe', emoji: '🐠', name: 'Peixe-Lua' },
        { id: 'polvo', emoji: '🐙', name: 'Polvo Pérola' }
      ]
    },
    {
      id: 'vulcao', name: '🔥 Vulcão', short: '🔥 VULCÃO', fullName: 'Vulcão Caramelo',
      desc: 'Feras flamejantes • Chefe Dragão Caramelo',
      bg1: '#7d2044', bg2: '#4d1130', bg3: '#29071a', accent: '#ff7b29',
      boss: { emoji: '🐲', name: 'Dragão Caramelo', hp: 26 },
      creatures: [
        { id: 'dragao', emoji: '🐲', name: 'Dragãozinho' },
        { id: 'leao', emoji: '🦁', name: 'Leão Brasa' },
        { id: 'fenix', emoji: '🦜', name: 'Fênix Doce' }
      ]
    },
    {
      id: 'astral', name: '✨ Astral', short: '✨ ASTRAL', fullName: 'Castelo Astral',
      desc: 'Lendários raros • Chefe Guardião Eclipse',
      bg1: '#59208c', bg2: '#35105e', bg3: '#1d0738', accent: '#ffd24c',
      boss: { emoji: '🦄', name: 'Guardião Eclipse', hp: 30 },
      creatures: [
        { id: 'unicornio', emoji: '🦄', name: 'Unicórnio Luz' },
        { id: 'gato', emoji: '🐱', name: 'Gato Cósmico' },
        { id: 'borboleta', emoji: '🦋', name: 'Fada Solar' }
      ]
    }
  ];

  const ALL_CREATURES = BIOMES.flatMap((b) => b.creatures.map((c) => ({ ...c, biome: b.name })));

  // --- Permanent Shop Upgrades ---
  const UPGRADES = [
    { id: 'power', name: '☄️ Força do Cometa', desc: '+22% dano em Dash e Pinball', baseCost: 25, maxLvl: 5 },
    { id: 'shield', name: '🛡️ Barra de Defesa Ampla', desc: '+16% janela de tempo de Parry', baseCost: 25, maxLvl: 5 },
    { id: 'charge', name: '⚡ Recarga Turbo', desc: '+20% velocidade de Dash & Super', baseCost: 30, maxLvl: 5 },
    { id: 'vitality', name: '❤️ Barreira Extra', desc: '+1 Coração de Escudo (até 5)', baseCost: 40, maxLvl: 2 }
  ];

  function loadMeta() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_META_KEY) || '{}');
      // Migrate coins if user played v5 earlier!
      let fallbackCoins = 0;
      if (raw.coins === undefined) {
        const old = JSON.parse(localStorage.getItem('arcadia_pinball_acao_meta_v1') || '{}');
        fallbackCoins = old.coins || 0;
      }
      return {
        coins: raw.coins !== undefined ? raw.coins : fallbackCoins,
        hero: raw.hero === 'cat' ? 'cat' : 'rabbit',
        bestScore: raw.bestScore || 0,
        upgrades: {
          power: raw.upgrades?.power || 0,
          shield: raw.upgrades?.shield || 0,
          charge: raw.upgrades?.charge || 0,
          vitality: raw.upgrades?.vitality || 0
        }
      };
    } catch (_) {
      return { coins: 0, hero: 'rabbit', bestScore: 0, upgrades: { power: 0, shield: 0, charge: 0, vitality: 0 } };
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

    const { uniqueCount } = getAlbumStats();
    startBestNote.textContent = `🏆 Recorde: ${meta.bestScore} pts • 📖 ${uniqueCount}/12 no Álbum`;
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
      row.querySelector('button').addEventListener('click', () => {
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
  let tbl = { x: 7, y: 7, w: 320, h: 480, cw: 340, ch: 500, fy: 440, defenseY: 388 };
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

  // Drag-to-Aim Comet Dash gesture state (with smooth Bullet-Time Slow-Mo!)
  let dashDrag = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    currX: 0,
    currY: 0,
    startedInBar: false,
    isDragging: false
  };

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

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = 7;
    const w = Math.max(220, rect.width - pad * 2);
    const h = Math.max(290, rect.height - pad * 2);
    const fy = pad + h - 46;
    tbl = {
      x: pad, y: pad, w, h,
      cw: rect.width, ch: rect.height,
      fy,
      defenseY: fy - Math.max(46, h * 0.115)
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

    // Top Tall-Grass / Magic Bumpers (Explore Mission!)
    state.bumpers = [
      { id: 0, x: x + w * 0.34, y: y + h * 0.14, r: Math.max(17, w * 0.053), flash: 0 },
      { id: 1, x: x + w * 0.66, y: y + h * 0.14, r: Math.max(17, w * 0.053), flash: 0 },
      { id: 2, x: x + w * 0.50, y: y + h * 0.23, r: Math.max(17, w * 0.053), flash: 0 }
    ];

    // Left Capture Portal & Right Berry ×2 Target (Stern 2026 Pinball layout!)
    state.catchPortal = { x: x + w * 0.15, y: y + h * 0.30, r: Math.max(19, w * 0.06), flash: 0 };
    state.berryTarget = { x: x + w * 0.85, y: y + h * 0.30, r: Math.max(18, w * 0.057), hits: state.berryTarget ? state.berryTarget.hits : 0, flash: 0 };

    // 3 Scan Gems for Capture Hurry-Up!
    const oldHit = state.scanTargets ? state.scanTargets.map((t) => t.hit) : [false, false, false];
    state.scanTargets = [
      { x: x + w * 0.21, y: y + h * 0.54, r: 14.5, hit: oldHit[0] || false, flash: 0 },
      { x: x + w * 0.50, y: y + h * 0.48, r: 15.5, hit: oldHit[1] || false, flash: 0 },
      { x: x + w * 0.79, y: y + h * 0.54, r: 14.5, hit: oldHit[2] || false, flash: 0 }
    ];

    if (state.boss) {
      state.boss.baseX = x + w * 0.5;
      state.boss.y = y + h * 0.37;
      state.boss.r = Math.max(29, w * 0.088);
    }
    if (state.wildCreature) {
      state.wildCreature.baseX = x + w * 0.5;
      state.wildCreature.y = y + h * 0.36;
    }
    state.sentinels.forEach((sn, idx) => {
      sn.baseX = x + w * (idx === 0 ? 0.28 : 0.72);
      sn.y = y + h * 0.37;
    });
  }

  function showBanner(text, duration = 1.55) {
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
        life: 0.34 + Math.random() * 0.34,
        maxLife: 0.68
      });
    }
  }

  function spawnFloat(x, y, text, color = '#ffe57a', size = 14.5) {
    floatingTexts.push({ x, y, text, color, size, vy: -52, life: 0.9, maxLife: 0.9 });
  }

  function spawnShockwave(x, y, color, maxR = 76) {
    shockwaves.push({ x, y, r: 10, maxR, color, life: 0.32, maxLife: 0.32 });
  }

  function triggerShake(amp = 7, dur = 0.2) {
    shakeAmp = Math.max(shakeAmp, amp);
    shakeTimer = Math.max(shakeTimer, dur);
  }

  // --- Stat Helpers ---
  function getDamageMultiplier() { return 1 + (meta.upgrades.power || 0) * 0.22; }
  function getParryWindowMultiplier() { return HEROES[meta.hero].parryWindowMult * (1 + (meta.upgrades.shield || 0) * 0.16); }
  function getChargeMultiplier() { return 1 + (meta.upgrades.charge || 0) * 0.20; }

  function addDashEnergy(amount) {
    state.dashCharge = Math.min(MAX_DASH_CHARGES, state.dashCharge + amount * getChargeMultiplier());
  }

  function addSuperEnergy(amount) {
    state.superCharge = Math.min(100, state.superCharge + amount * getChargeMultiplier());
  }

  function addScore(basePoints, x, y, color = '#ffe57a') {
    const { bonusMult } = getAlbumStats();
    const heroMult = HEROES[meta.hero].scoreMult;
    const berryMult = state.doubleTimer > 0 ? 2 : 1;
    const comboMult = 1 + Math.min(6, state.combo) * 0.2;
    const pts = Math.round(basePoints * bonusMult * heroMult * berryMult * comboMult);
    state.score += pts;
    if (x !== undefined) spawnFloat(x, y, `+${pts}`, color, 13);
    return pts;
  }

  function awardCoins(amount, x, y) {
    state.runCoins += amount;
    meta.coins += amount;
    saveMeta();
    for (let i = 0; i < Math.min(5, amount); i++) {
      coinDrops.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 90,
        vy: -120 - Math.random() * 80,
        life: 0.7
      });
    }
  }

  // --- Initialization & Mission Lifecycle ---
  function initGameState() {
    const maxHearts = 3 + (meta.upgrades.vitality || 0);
    state = {
      biomeIdx: 0,
      score: 0,
      runCoins: 0,
      runCatches: 0,
      biomeCatches: 0,
      parriesLanded: 0,
      bossesDefeated: 0,
      combo: 0,
      comboTimer: 0,
      hearts: maxHearts,
      maxHearts,
      ballsLeft: 3,
      bridgeTimer: 6.5,
      doubleTimer: 0,
      hurtInvuln: 0,
      flipperStun: 0,
      // Mission State: 'explore' -> 'catch' -> 'boss'
      mission: 'explore',
      exploreHits: 0,
      exploreNeed: 3,
      wildCreature: null,
      catchTimer: 0,
      boss: null,
      // Defense Bar states
      barActiveTimer: 0,
      barCooldown: 0,
      // Dash (0..2.0 charges) & Super (0..100%)
      dashCharge: MAX_DASH_CHARGES,
      superCharge: 40,
      // Entities
      balls: [],
      flippers: [],
      rails: [],
      bumpers: [],
      catchPortal: null,
      berryTarget: null,
      scanTargets: [],
      sentinels: [],
      projectiles: [], // 3 types: 'reflect' (red), 'shatter' (purple), 'bonus' (gold)
      reflectedShots: []
    };
    particles = [];
    floatingTexts = [];
    shockwaves = [];
    beams = [];
    coinDrops = [];
    dashDrag.active = false;
    dashDrag.isDragging = false;

    layoutTableElements();
    spawnBiomeSentinels();
    updateHud();
  }

  function launchMainBall() {
    const { x, y, w, h } = tbl;
    const dir = Math.random() < 0.5 ? -1 : 1;
    state.balls.push({
      x: x + w * 0.5 + dir * 22,
      y: y + h * 0.64,
      vx: dir * (135 + Math.random() * 55),
      vy: -480,
      r: 10,
      isMini: false,
      ttl: 9999,
      cometTimer: 0,
      trail: []
    });
    state.bridgeTimer = Math.max(state.bridgeTimer, 5.5);
    MagicAudio.burst();
  }

  function spawnBiomeSentinels() {
    const biome = BIOMES[state.biomeIdx];
    const { x, y, w, h } = tbl;
    state.sentinels = [
      {
        id: `sn_0_${Date.now()}`,
        emoji: biome.creatures[0].emoji,
        baseX: x + w * 0.28,
        x: x + w * 0.28,
        y: y + h * 0.37,
        r: Math.max(17, w * 0.052),
        hp: 4, maxHp: 4,
        phase: 0,
        attackTimer: 2.0, // First projectile arrives right away!
        telegraphTimer: 0,
        nextKind: 'reflect',
        stunTimer: 0,
        flash: 0
      },
      {
        id: `sn_1_${Date.now()}`,
        emoji: biome.creatures[1].emoji,
        baseX: x + w * 0.72,
        x: x + w * 0.72,
        y: y + h * 0.37,
        r: Math.max(17, w * 0.052),
        hp: 4, maxHp: 4,
        phase: 3.1,
        attackTimer: 3.8,
        telegraphTimer: 0,
        nextKind: 'shatter',
        stunTimer: 0,
        flash: 0
      }
    ];
  }

  function startCatchMission() {
    const biome = BIOMES[state.biomeIdx];
    // Favor uncaptured or lowest-star biome creature
    const sorted = [...biome.creatures].sort((a, b) => (album[a.id] || 0) - (album[b.id] || 0));
    const chosen = Math.random() < 0.7 ? sorted[0] : biome.creatures[Math.floor(Math.random() * biome.creatures.length)];

    state.mission = 'catch';
    state.catchTimer = 24;
    state.scanTargets.forEach((t) => { t.hit = false; t.flash = 0; });
    state.wildCreature = {
      ...chosen,
      baseX: tbl.x + tbl.w * 0.5,
      x: tbl.x + tbl.w * 0.5,
      y: tbl.y + tbl.h * 0.36,
      r: Math.max(22, tbl.w * 0.068),
      phase: 0,
      stunTimer: 0,
      flash: 0,
      attackTimer: 2.4,
      telegraphTimer: 0,
      nextKind: 'reflect'
    };

    showBanner(`✨ ${chosen.emoji} ${chosen.name} APARECEU! Acenda 3 Gemas!`, 2.0);
    MagicAudio.seal(3);
    updateHud();
  }

  function completeCreatureCatch() {
    if (!state.wildCreature) return;
    const cr = state.wildCreature;
    const res = recordCatch(cr);
    state.runCatches += 1;
    state.biomeCatches += 1;
    state.wildCreature = null;

    addScore(800, tbl.x + tbl.w * 0.5, tbl.y + tbl.h * 0.35, '#ffe066');
    awardCoins(6, tbl.x + tbl.w * 0.5, tbl.y + tbl.h * 0.35);
    addSuperEnergy(35);
    addDashEnergy(0.8);
    spawnParticles(tbl.x + tbl.w * 0.5, tbl.y + tbl.h * 0.35, '#ffd24c', 30, 290);
    spawnShockwave(tbl.x + tbl.w * 0.5, tbl.y + tbl.h * 0.35, '#ffd24c', 110);
    MagicAudio.jackpot();
    triggerShake(8, 0.25);

    if (res.isNew) {
      showBanner(`🎉 CAPTURADO! ${cr.emoji} ${cr.name} (NOVO!)`, 2.2);
    } else if (res.evolved) {
      showBanner(`⭐ ${cr.emoji} ${cr.name} EVOLUIU P/ ${'★'.repeat(res.stars)}!`, 2.2);
    } else {
      showBanner(`✨ ${cr.emoji} ${cr.name} CAPTURADO! +35% SUPER`, 1.9);
    }

    // After 2 catches in current biome -> BIOME BOSS!
    if (state.biomeCatches >= 2) {
      startBossMission();
    } else {
      state.mission = 'explore';
      state.exploreHits = 0;
      state.exploreNeed = 3;
      if (state.sentinels.length === 0) spawnBiomeSentinels();
    }
    updateHud();
  }

  function startBossMission() {
    const biome = BIOMES[state.biomeIdx];
    const scale = 1 + state.bossesDefeated * 0.25;
    const maxHp = Math.round(biome.boss.hp * scale);
    state.mission = 'boss';
    state.sentinels = [];
    state.boss = {
      id: `boss_${Date.now()}`,
      emoji: biome.boss.emoji,
      name: biome.boss.name,
      creature: biome.creatures[2],
      baseX: tbl.x + tbl.w * 0.5,
      x: tbl.x + tbl.w * 0.5,
      y: tbl.y + tbl.h * 0.37,
      r: Math.max(29, tbl.w * 0.088),
      hp: maxHp,
      maxHp,
      phase: 0,
      attackTimer: 1.7,
      telegraphTimer: 0,
      nextKind: 'reflect',
      magnetTimer: 0,
      stunTimer: 0,
      flash: 0
    };
    showBanner(`👑 CHEFE: ${biome.boss.name.toUpperCase()}!`, 2.2);
    MagicAudio.seal(5);
    updateHud();
  }

  function onBossDefeated() {
    const boss = state.boss;
    state.boss = null;
    state.bossesDefeated += 1;
    state.biomeCatches = 0;

    spawnParticles(boss.x, boss.y, '#ffd24c', 40, 320);
    spawnShockwave(boss.x, boss.y, '#ff477e', 135);
    triggerShake(11, 0.35);
    addScore(2000, boss.x, boss.y, '#ffe066');
    awardCoins(14 + state.biomeIdx * 4, boss.x, boss.y);
    addSuperEnergy(50);

    // Guaranteed rare biome creature catch!
    const res = recordCatch(boss.creature);
    state.runCatches += 1;
    MagicAudio.jackpot();

    // Restore shield & grant +1 ball, open Biome Travel modal!
    state.ballsLeft = Math.min(5, state.ballsLeft + 1);
    state.hearts = state.maxHearts;
    state.projectiles = [];

    biomeChoiceList.innerHTML = '';
    BIOMES.forEach((b, idx) => {
      if (idx === state.biomeIdx) return;
      const btn = document.createElement('button');
      btn.className = 'biome-choice-btn';
      btn.innerHTML = `<strong>${b.name} — ${b.fullName}</strong><span>${b.desc}</span>`;
      btn.addEventListener('click', () => {
        MagicAudio.upgrade();
        state.biomeIdx = idx;
        state.mission = 'explore';
        state.exploreHits = 0;
        state.exploreNeed = 3;
        modalBiome.classList.add('hidden');
        spawnBiomeSentinels();
        if (state.balls.filter((ball) => !ball.isMini).length === 0) launchMainBall();
        showBanner(`✨ BEM-VINDO A ${b.fullName.toUpperCase()}!`, 1.7);
        updateHud();
      });
      biomeChoiceList.appendChild(btn);
    });
    modalBiome.classList.remove('hidden');
    updateHud();
  }

  // --- 3-Type Projectile System (Reflect Red / Shatter Purple / Bonus Gold!) ---
  function pickProjectileKind(isBoss) {
    const r = Math.random();
    if (isBoss) {
      if (r < 0.48) return 'reflect';
      if (r < 0.80) return 'shatter';
      return 'bonus';
    }
    if (r < 0.45) return 'reflect';
    if (r < 0.74) return 'shatter';
    return 'bonus';
  }

  function spawnProjectile(originX, originY, kind, ownerId = null, isBoss = false) {
    const { x, w, defenseY } = tbl;
    const tx = clamp(originX + (Math.random() - 0.5) * w * 0.42, x + 32, x + w - 32);
    const dx = tx - originX;
    const dy = defenseY - originY;
    const len = Math.hypot(dx, dy) || 1;

    const speed = kind === 'shatter'
      ? 230 + state.bossesDefeated * 15
      : (kind === 'bonus' ? 168 : 196 + state.bossesDefeated * 14);

    // Bonus orb reward type
    const bonusTypes = ['coins', 'super', 'berry', 'heart'];
    let bonusType = bonusTypes[Math.floor(Math.random() * bonusTypes.length)];
    if (bonusType === 'heart' && state.hearts >= state.maxHearts) bonusType = 'coins';

    state.projectiles.push({
      x: originX,
      y: originY,
      vx: (dx / len) * speed,
      vy: (dy / len) * speed,
      r: isBoss ? 12 : (kind === 'bonus' ? 11.5 : 10.5),
      kind, // 'reflect' | 'shatter' | 'bonus'
      bonusType,
      ownerId,
      inZone: false,
      pulse: 0
    });

    if (kind !== 'bonus') MagicAudio.tick();
  }

  function isProjectileInDefenseZone(p) {
    const winMult = getParryWindowMultiplier();
    const topEdge = tbl.defenseY - 62 * winMult;
    const botEdge = tbl.defenseY + 32 * winMult;
    return p.y >= topEdge && p.y <= botEdge;
  }

  // --- FULL-WIDTH DEFENSE BAR EXECUTION (Click ANYWHERE on the entire bar!) ---
  function triggerFullDefenseBar() {
    if (!state || isAnyModalOpen()) return false;
    if (state.barCooldown > 0) return false;

    const winMult = getParryWindowMultiplier();
    state.barActiveTimer = 0.30 * winMult;

    const caught = state.projectiles.filter((p) => isProjectileInDefenseZone(p));
    if (caught.length > 0) {
      resolveDefenseBarHits(caught);
      return true;
    }

    // Brief active buffer + short whiff cooldown
    state.barCooldown = 0.42;
    MagicAudio.tap();
    spawnShockwave(tbl.x + tbl.w * 0.5, tbl.defenseY, 'rgba(255,255,255,0.45)', 54);
    return false;
  }

  function resolveDefenseBarHits(caughtList) {
    state.barCooldown = 0; // Instant chain resets!
    state.parriesLanded += caughtList.length;
    state.combo += caughtList.length;
    state.comboTimer = 3.5;
    hitStopTimer = 0.044;
    triggerShake(7, 0.18);

    const set = new Set(caughtList);
    state.projectiles = state.projectiles.filter((p) => !set.has(p));

    caughtList.forEach((p) => {
      if (p.kind === 'reflect') {
        // 🔴 REFLECT back at attacker/boss!
        const target = findReflectTarget(p.ownerId);
        const tx = target ? target.x : tbl.x + tbl.w * 0.5;
        const ty = target ? target.y : tbl.y + 80;
        const dx = tx - p.x;
        const dy = ty - p.y;
        const len = Math.hypot(dx, dy) || 1;
        state.reflectedShots.push({
          x: p.x, y: p.y,
          vx: (dx / len) * 790,
          vy: (dy / len) * 790,
          r: 11,
          targetId: target ? target.id : null,
          trail: []
        });
        addDashEnergy(0.65);
        addSuperEnergy(22);
        addScore(220, p.x, tbl.defenseY - 22, '#2ae8ff');
        spawnParticles(p.x, tbl.defenseY, '#2ae8ff', 18, 270);
        spawnShockwave(p.x, tbl.defenseY, '#2ae8ff', 80);
        MagicAudio.seal(4);
        showBanner('🛡️ REFLETIDO! +DASH & +SUPER!', 1.2);
      } else if (p.kind === 'shatter') {
        // 🟣 SHATTER / DESTROY dark bomb!
        addDashEnergy(0.45);
        addSuperEnergy(18);
        addScore(180, p.x, tbl.defenseY - 22, '#e2a3ff');
        spawnParticles(p.x, tbl.defenseY, '#c77dff', 22, 260);
        spawnShockwave(p.x, tbl.defenseY, '#c77dff', 72);
        MagicAudio.burst();
        spawnFloat(p.x, tbl.defenseY - 38, '💥 DESTRUÍDO!', '#e2a3ff', 15);
      } else if (p.kind === 'bonus') {
        // 🟡 COLLECT BONUS ORB!
        spawnParticles(p.x, tbl.defenseY, '#ffd24c', 20, 240);
        spawnShockwave(p.x, tbl.defenseY, '#ffd24c', 74);
        MagicAudio.coin();
        if (p.bonusType === 'coins') {
          awardCoins(6, p.x, tbl.defenseY);
          spawnFloat(p.x, tbl.defenseY - 26, '🪙 +6 MOEDAS!', '#ffe066', 16);
        } else if (p.bonusType === 'heart') {
          state.hearts = Math.min(state.maxHearts, state.hearts + 1);
          spawnFloat(p.x, tbl.defenseY - 26, '❤️ +1 ESCUDO!', '#ff6b9d', 16);
        } else if (p.bonusType === 'berry') {
          state.doubleTimer = Math.max(state.doubleTimer, 12);
          spawnFloat(p.x, tbl.defenseY - 26, '🍓 PONTOS ×2!', '#2fd67b', 16);
        } else {
          addSuperEnergy(34);
          spawnFloat(p.x, tbl.defenseY - 26, '🌟 +34% SUPER!', '#ffe066', 16);
        }
      }
    });
    updateHud();
  }

  function findReflectTarget(ownerId) {
    if (state.boss) return { id: state.boss.id, x: state.boss.x, y: state.boss.y, ref: state.boss, type: 'boss' };
    if (ownerId) {
      const sn = state.sentinels.find((s) => s.id === ownerId);
      if (sn) return { id: sn.id, x: sn.x, y: sn.y, ref: sn, type: 'sentinel' };
    }
    if (state.sentinels.length > 0) {
      const sn = state.sentinels[0];
      return { id: sn.id, x: sn.x, y: sn.y, ref: sn, type: 'sentinel' };
    }
    if (state.wildCreature) {
      return { id: 'wild', x: state.wildCreature.x, y: state.wildCreature.y, ref: state.wildCreature, type: 'wild' };
    }
    return null;
  }

  // --- SUPER POWER / MULTIBALL (Center Button!) ---
  function triggerSuperPower() {
    MagicAudio.unlock();
    if (!state || isAnyModalOpen()) return;
    if (state.superCharge < 100) {
      MagicAudio.tick();
      spawnFloat(tbl.x + tbl.w * 0.5, tbl.defenseY - 12, `Super ${Math.floor(state.superCharge)}%`, '#e2a3ff', 13);
      return;
    }

    state.superCharge = 0;
    state.bridgeTimer = Math.max(state.bridgeTimer, 9.0);
    hitStopTimer = 0.055;
    triggerShake(10, 0.3);
    MagicAudio.jackpot();

    const cx = tbl.x + tbl.w * 0.5;
    const cy = tbl.y + tbl.h * 0.58;
    spawnShockwave(cx, cy, '#ffd24c', 150);
    spawnParticles(cx, cy, '#ffd24c', 32, 300);

    if (meta.hero === 'rabbit') {
      // 🎩 COELHO MÁGICO: Cartola Multiball (+2 allied golden balls + ×2 score + +1 Dash!)
      state.doubleTimer = Math.max(state.doubleTimer, 12);
      addDashEnergy(1.0);
      [-0.32, 0.32].forEach((angOffset) => {
        const ang = -Math.PI * 0.5 + angOffset;
        state.balls.push({
          x: cx + angOffset * 40,
          y: cy,
          vx: Math.cos(ang) * 580,
          vy: Math.sin(ang) * 580,
          r: 8.8,
          isMini: true,
          ttl: 11,
          cometTimer: 0.5,
          trail: []
        });
      });
      showBanner('🎩 CARTOLA MULTIBALL ×3 + PONTOS ×2!', 2.0);
    } else {
      // 🐱 GATO BRUXO: Tempestade Astral (1 golden mini-ball + converts ALL projectiles + stuns all!)
      state.balls.push({
        x: cx, y: cy,
        vx: (Math.random() - 0.5) * 240,
        vy: -600,
        r: 9,
        isMini: true,
        ttl: 11,
        cometTimer: 0.6,
        trail: []
      });
      // Convert every projectile on screen into reflected counter-bolts!
      if (state.projectiles.length > 0) {
        const allProjs = state.projectiles.map((p) => ({ ...p, kind: p.kind === 'bonus' ? 'bonus' : 'reflect' }));
        resolveDefenseBarHits(allProjs);
      }
      if (state.boss) {
        state.boss.stunTimer = Math.max(state.boss.stunTimer, 3.2);
        damageBoss(3, 'super', state.boss.x, state.boss.y);
      }
      state.sentinels.forEach((sn) => { sn.stunTimer = Math.max(sn.stunTimer, 3.2); });
      showBanner('🐱 TEMPESTADE ASTRAL! MULTIBALL + ATORDOAR!', 2.0);
    }
    updateHud();
  }

  // --- Damage Helpers ---
  function damageBoss(rawDmg, source, hitX, hitY) {
    if (!state.boss || state.boss.hp <= 0) return;
    let mult = getDamageMultiplier();
    if (state.boss.stunTimer > 0) mult *= 2.0;
    if (source === 'dash') mult *= HEROES[meta.hero].dashMult;

    const dmg = Math.max(1, Math.round(rawDmg * mult));
    state.boss.hp -= dmg;
    state.boss.flash = 1.0;
    state.combo += 1;
    state.comboTimer = 3.2;

    const isCrit = state.boss.stunTimer > 0 || source === 'parry' || source === 'dash';
    spawnFloat(hitX, hitY - state.boss.r - 6, isCrit ? `💥 -${dmg}!` : `-${dmg}`, isCrit ? '#2ae8ff' : '#fff', isCrit ? 18 : 14);
    spawnParticles(hitX, hitY, isCrit ? '#2ae8ff' : '#ffd24c', isCrit ? 18 : 10, 240);
    addScore(140 * dmg);

    if (source === 'ball') {
      MagicAudio.pegHit(Math.min(9, state.combo));
      addDashEnergy(0.14);
      addSuperEnergy(6);
    }
    if (state.boss.hp <= 0) onBossDefeated();
  }

  function damageSentinel(sn, rawDmg, source, hitX, hitY) {
    if (!sn || sn.hp <= 0) return;
    let mult = getDamageMultiplier();
    if (sn.stunTimer > 0) mult *= 2.0;
    if (source === 'dash') mult *= HEROES[meta.hero].dashMult;

    const dmg = Math.max(1, Math.round(rawDmg * mult));
    sn.hp -= dmg;
    sn.flash = 1.0;
    state.combo += 1;
    state.comboTimer = 3.2;
    spawnFloat(hitX, hitY - sn.r - 5, `-${dmg}`, source === 'ball' ? '#fff' : '#2ae8ff', 14);
    spawnParticles(hitX, hitY, '#ffd24c', 10, 190);
    addScore(80 * dmg);

    if (source === 'ball') {
      MagicAudio.pegHit(Math.min(9, state.combo));
      addDashEnergy(0.12);
      addSuperEnergy(5);
    }

    if (sn.hp <= 0) {
      awardCoins(3, sn.x, sn.y);
      addSuperEnergy(14);
      spawnParticles(sn.x, sn.y, '#ffd24c', 20, 250);
      MagicAudio.seal(3);
      // Chance to drop a Golden Bonus Orb straight down to the Defense Bar!
      if (Math.random() < 0.65) spawnProjectile(sn.x, sn.y, 'bonus', null, false);
      state.sentinels = state.sentinels.filter((s) => s.id !== sn.id);

      // Defeating a sentinel also advances Explore progress!
      if (state.mission === 'explore') {
        state.exploreHits += 1;
        if (state.exploreHits >= state.exploreNeed) startCatchMission();
      }
    }
  }

  // --- SWIPE / DRAG DIRECTIONAL COMET DASH + FULL DEFENSE BAR TOUCH ---
  function getMainBall() {
    return state.balls.find((b) => !b.isMini) || state.balls[0] || null;
  }

  function isPointInDefenseBar(py) {
    return py >= tbl.defenseY - 76 && py <= tbl.defenseY + 56;
  }

  function onCanvasPointerDown(e) {
    MagicAudio.unlock();
    if (!state || isAnyModalOpen()) return;
    e.preventDefault();

    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const inBar = isPointInDefenseBar(py);

    // Zero-latency Full-Bar Parry if user taps anywhere in the Defense Bar while a projectile is near/in it!
    const hasIncomingNearBar = state.projectiles.some((p) => p.y >= tbl.defenseY - 98);
    if (inBar && hasIncomingNearBar) {
      triggerFullDefenseBar();
      return;
    }

    // Otherwise track pointer: quick tap in bar = Defense Bar flash; drag ≥ 15px anywhere = Directional Comet Dash!
    dashDrag.active = true;
    dashDrag.pointerId = e.pointerId;
    dashDrag.startX = px;
    dashDrag.startY = py;
    dashDrag.currX = px;
    dashDrag.currY = py;
    dashDrag.startedInBar = inBar;
    dashDrag.isDragging = false;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  }

  function onCanvasPointerMove(e) {
    if (!dashDrag.active || e.pointerId !== dashDrag.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    dashDrag.currX = e.clientX - rect.left;
    dashDrag.currY = e.clientY - rect.top;
    if (dist(dashDrag.startX, dashDrag.startY, dashDrag.currX, dashDrag.currY) >= 15) {
      dashDrag.isDragging = true;
    }
  }

  function onCanvasPointerUp(e) {
    if (!dashDrag.active || e.pointerId !== dashDrag.pointerId) return;
    dashDrag.active = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}

    if (dashDrag.isDragging) {
      // Fire Directional Comet Dash in the exact drag vector!
      if (state.dashCharge >= 1.0) {
        const ball = getMainBall();
        const dx = dashDrag.currX - dashDrag.startX;
        const dy = dashDrag.currY - dashDrag.startY;
        const len = Math.hypot(dx, dy);
        if (ball && len >= 15) {
          state.dashCharge = Math.max(0, state.dashCharge - 1.0);
          const nx = dx / len;
          const ny = dy / len;
          const speed = 820;
          ball.vx = nx * speed;
          ball.vy = ny * speed;
          ball.cometTimer = 0.72;

          beams.push({
            ax: ball.x, ay: ball.y,
            bx: ball.x + nx * 130, by: ball.y + ny * 130,
            color: '#2ae8ff', life: 0.25, maxLife: 0.25
          });
          spawnParticles(ball.x, ball.y, '#2ae8ff', 20, 260);
          hitStopTimer = 0.036;
          triggerShake(6.5, 0.18);
          MagicAudio.burst();
          showBanner('☄️ DASH COMETA!', 0.95);
          updateHud();
        }
      } else {
        spawnFloat(dashDrag.currX, dashDrag.currY - 12, 'Sem carga de Dash!', '#ffd875', 12);
        MagicAudio.tick();
      }
    } else if (dashDrag.startedInBar) {
      // Quick tap anywhere on the Defense Bar!
      triggerFullDefenseBar();
    }
    dashDrag.isDragging = false;
  }

  // --- Physics & Simulation ---
  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const abLenSq = abx * abx + aby * aby || 1;
    const t = clamp(((px - ax) * abx + (py - ay) * aby) / abLenSq, 0, 1);
    return { x: ax + abx * t, y: ay + aby * t, t };
  }

  function onPlayerHitByProjectile(p) {
    if (p.kind === 'bonus') return; // Missing a bonus orb just misses the reward!
    if (state.hurtInvuln > 0) return;

    state.hearts -= 1;
    state.hurtInvuln = 0.85;
    state.flipperStun = 0.20;
    state.combo = 0;
    triggerShake(9, 0.26);
    spawnParticles(p.x, tbl.defenseY, '#ff3366', 18, 230);
    spawnFloat(p.x, tbl.defenseY - 16, '💔 ESCUDO -1!', '#ff5c8a', 15);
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
    const isNewBest = state.score > meta.bestScore;
    if (isNewBest) {
      meta.bestScore = state.score;
      saveMeta();
    }
    MagicDaily.saveBest('arcadia_pinball_v6', state.score);

    document.getElementById('go-title').textContent = isNewBest ? '🏆 Novo Recorde!' : 'Aventura Encerrada!';
    document.getElementById('go-subtitle').textContent = `+${state.runCoins}🪙 coletadas • Álbum salvo automaticamente!`;
    document.getElementById('go-score').textContent = state.score;
    document.getElementById('go-best').textContent = meta.bestScore;
    document.getElementById('go-catches').textContent = state.runCatches;
    document.getElementById('go-parries').textContent = state.parriesLanded;
    document.getElementById('share-feedback').textContent = '';

    modalGameOver.classList.remove('hidden');
  }

  function stepPhysics(rawDt) {
    if (!state || isAnyModalOpen()) return;

    if (hitStopTimer > 0) {
      hitStopTimer = Math.max(0, hitStopTimer - rawDt);
      return;
    }

    // Bullet-Time Slow-Mo while aiming Drag Comet Dash!
    const isAimingDash = dashDrag.active && dashDrag.isDragging && state.dashCharge >= 1.0;
    const dt = isAimingDash ? rawDt * 0.22 : rawDt;

    if (state.bridgeTimer > 0) state.bridgeTimer = Math.max(0, state.bridgeTimer - dt);
    if (state.doubleTimer > 0) state.doubleTimer = Math.max(0, state.doubleTimer - dt);
    if (state.hurtInvuln > 0) state.hurtInvuln = Math.max(0, state.hurtInvuln - dt);
    if (state.flipperStun > 0) state.flipperStun = Math.max(0, state.flipperStun - dt);
    if (state.barActiveTimer > 0) state.barActiveTimer = Math.max(0, state.barActiveTimer - dt);
    if (state.barCooldown > 0) state.barCooldown = Math.max(0, state.barCooldown - dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // Active Defense Bar Buffer: catches any projectile entering during its active flash!
    if (state.barActiveTimer > 0) {
      const autoCaught = state.projectiles.filter((p) => isProjectileInDefenseZone(p));
      if (autoCaught.length > 0) resolveDefenseBarHits(autoCaught);
    }

    // Decay flashes
    state.bumpers.forEach((b) => { if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3.8); });
    state.scanTargets.forEach((t) => { if (t.flash > 0) t.flash = Math.max(0, t.flash - dt * 3.8); });
    if (state.catchPortal.flash > 0) state.catchPortal.flash = Math.max(0, state.catchPortal.flash - dt * 3.5);
    if (state.berryTarget.flash > 0) state.berryTarget.flash = Math.max(0, state.berryTarget.flash - dt * 3.5);

    // Capture Hurry-Up Timer
    if (state.mission === 'catch' && state.wildCreature) {
      const wc = state.wildCreature;
      wc.phase += dt * 1.9;
      wc.x = wc.baseX + Math.sin(wc.phase) * 32;
      if (wc.flash > 0) wc.flash = Math.max(0, wc.flash - dt * 4);
      if (wc.stunTimer > 0) {
        wc.stunTimer = Math.max(0, wc.stunTimer - dt);
      } else {
        // Wild creature also fires colorful projectiles (including bonus orbs!)
        if (wc.telegraphTimer > 0) {
          wc.telegraphTimer -= dt;
          if (wc.telegraphTimer <= 0) {
            spawnProjectile(wc.x, wc.y + wc.r * 0.6, wc.nextKind, 'wild', false);
            wc.attackTimer = 2.9 + Math.random() * 1.0;
            wc.nextKind = pickProjectileKind(false);
          }
        } else {
          wc.attackTimer -= dt;
          if (wc.attackTimer <= 0) wc.telegraphTimer = 0.88;
        }
      }

      state.catchTimer -= dt;
      if (state.catchTimer <= 0) {
        showBanner(`💨 ${wc.name} fugiu! Explore de novo!`, 1.6);
        state.wildCreature = null;
        state.mission = 'explore';
        state.exploreHits = 0;
        if (state.sentinels.length === 0) spawnBiomeSentinels();
      }
    }

    // Update Sentinels (Explore / Catch waves)
    state.sentinels.forEach((sn) => {
      if (sn.flash > 0) sn.flash = Math.max(0, sn.flash - dt * 4);
      if (sn.stunTimer > 0) {
        sn.stunTimer = Math.max(0, sn.stunTimer - dt);
        return;
      }
      sn.phase += dt * 1.6;
      sn.x = sn.baseX + Math.sin(sn.phase) * 20;

      if (sn.telegraphTimer > 0) {
        sn.telegraphTimer -= dt;
        if (sn.telegraphTimer <= 0) {
          spawnProjectile(sn.x, sn.y + sn.r * 0.6, sn.nextKind, sn.id, false);
          sn.attackTimer = 3.2 + Math.random() * 1.2;
          sn.nextKind = pickProjectileKind(false);
        }
      } else {
        sn.attackTimer -= dt;
        if (sn.attackTimer <= 0) sn.telegraphTimer = 0.90;
      }
    });

    // Update Biome Boss
    if (state.boss) {
      const boss = state.boss;
      if (boss.flash > 0) boss.flash = Math.max(0, boss.flash - dt * 4);
      if (boss.stunTimer > 0) {
        boss.stunTimer = Math.max(0, boss.stunTimer - dt);
      } else {
        boss.phase += dt * 1.3;
        boss.x = boss.baseX + Math.sin(boss.phase) * (tbl.w * 0.21);

        if (boss.telegraphTimer > 0) {
          boss.telegraphTimer -= dt;
          if (boss.telegraphTimer <= 0) {
            // Boss fires main telegraphed projectile + occasional 2nd orb!
            spawnProjectile(boss.x, boss.y + boss.r * 0.65, boss.nextKind, boss.id, true);
            if (Math.random() < 0.45) {
              const secondKind = boss.nextKind === 'reflect' ? 'shatter' : 'bonus';
              spawnProjectile(boss.x + (Math.random() < 0.5 ? -26 : 26), boss.y + boss.r * 0.5, secondKind, boss.id, true);
            }
            boss.attackTimer = 2.4 + Math.random() * 0.8;
            boss.nextKind = pickProjectileKind(true);
          }
        } else {
          boss.attackTimer -= dt;
          if (boss.attackTimer <= 0) boss.telegraphTimer = 0.92;
        }
      }
    }

    // Update Descending Projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.pulse += dt * 12;
      p.inZone = isProjectileInDefenseZone(p);

      if (p.y >= tbl.defenseY + 34) {
        state.projectiles.splice(i, 1);
        onPlayerHitByProjectile(p);
        if (!state || state.ballsLeft <= 0) return;
      }
    }

    // Update Reflected Homing Bolts
    for (let i = state.reflectedShots.length - 1; i >= 0; i--) {
      const rs = state.reflectedShots[i];
      const tgt = findReflectTarget(rs.targetId);
      if (tgt) {
        const dx = tgt.x - rs.x;
        const dy = tgt.y - rs.y;
        const len = Math.hypot(dx, dy) || 1;
        rs.vx = (dx / len) * 820;
        rs.vy = (dy / len) * 820;
      }
      rs.x += rs.vx * dt;
      rs.y += rs.vy * dt;
      rs.trail.push({ x: rs.x, y: rs.y });
      if (rs.trail.length > 9) rs.trail.shift();

      let hit = false;
      if (state.boss && dist(rs.x, rs.y, state.boss.x, state.boss.y) <= rs.r + state.boss.r + 6) {
        state.boss.stunTimer = Math.max(state.boss.stunTimer, meta.hero === 'cat' ? 3.2 : 2.6);
        state.boss.telegraphTimer = 0;
        damageBoss(4, 'parry', rs.x, rs.y);
        spawnFloat(state.boss.x, state.boss.y + state.boss.r + 14, '⚡ ATORDOADO!', '#2ae8ff', 13);
        hit = true;
      }
      if (!hit) {
        for (const sn of state.sentinels) {
          if (dist(rs.x, rs.y, sn.x, sn.y) <= rs.r + sn.r + 6) {
            sn.stunTimer = Math.max(sn.stunTimer, 2.8);
            sn.telegraphTimer = 0;
            damageSentinel(sn, 4, 'parry', rs.x, rs.y);
            hit = true;
            break;
          }
        }
      }
      if (!hit && state.wildCreature && dist(rs.x, rs.y, state.wildCreature.x, state.wildCreature.y) <= rs.r + state.wildCreature.r + 6) {
        // Reflecting a wild creature's shot lights up 1 unlit Capture Gem automatically!
        const unlit = state.scanTargets.find((t) => !t.hit);
        if (unlit) {
          unlit.hit = true;
          unlit.flash = 1.0;
          spawnParticles(unlit.x, unlit.y, '#2ae8ff', 14, 210);
        }
        state.wildCreature.stunTimer = 2.6;
        state.wildCreature.flash = 1.0;
        spawnFloat(state.wildCreature.x, state.wildCreature.y - 24, '⚡ GEMA ACESA!', '#2ae8ff', 14);
        hit = true;
      }

      if (hit || rs.y < tbl.y - 24 || rs.y > tbl.y + tbl.h + 24) {
        state.reflectedShots.splice(i, 1);
      }
    }

    // 6-Substep Pinball Physics
    const subSteps = 6;
    const subDt = dt / subSteps;
    const gravity = 760;

    for (let s = 0; s < subSteps; s++) {
      const canFlip = state.flipperStun <= 0;
      state.flippers.forEach((f) => {
        const pressed = canFlip && (f.side === 'left' ? input.left : input.right);
        const targetAngle = pressed ? f.upAngle : f.restAngle;
        const prev = f.angle;
        const speed = pressed ? 26 : 14;
        f.angle += clamp(targetAngle - f.angle, -speed * subDt, speed * subDt);
        f.omega = (f.angle - prev) / subDt;
      });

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
        if (ball.cometTimer > 0) ball.cometTimer = Math.max(0, ball.cometTimer - subDt);

        const gravScale = ball.cometTimer > 0 ? 0.25 : 1.0;
        ball.vy += gravity * gravScale * subDt;

        const maxSpd = ball.cometTimer > 0 ? 920 : 730;
        const spd = Math.hypot(ball.vx, ball.vy);
        if (spd > maxSpd) {
          ball.vx = (ball.vx / spd) * maxSpd;
          ball.vy = (ball.vy / spd) * maxSpd;
        }

        ball.x += ball.vx * subDt;
        ball.y += ball.vy * subDt;

        // Walls
        const minX = tbl.x + ball.r + 3;
        const maxX = tbl.x + tbl.w - ball.r - 3;
        const minY = tbl.y + ball.r + 3;
        if (ball.x < minX) { ball.x = minX; ball.vx = Math.abs(ball.vx) * 0.88; }
        if (ball.x > maxX) { ball.x = maxX; ball.vx = -Math.abs(ball.vx) * 0.88; }
        if (ball.y < minY) { ball.y = minY; ball.vy = Math.abs(ball.vy) * 0.88; }

        // Magic Bridge safety net
        if (state.bridgeTimer > 0 && ball.y + ball.r > tbl.fy + 22 && ball.vy > 0) {
          ball.y = tbl.fy + 22 - ball.r;
          ball.vy = -Math.max(460, Math.abs(ball.vy) * 0.95);
          ball.vx += (Math.random() - 0.5) * 90;
          MagicAudio.tap();
          spawnParticles(ball.x, tbl.fy + 22, '#2ae8ff', 7, 140);
        }

        // Rails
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

        // Flippers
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

            const arm = cp.t * f.len;
            const surfVx = -Math.sin(f.angle) * f.omega * arm;
            const surfVy = Math.cos(f.angle) * f.omega * arm;
            const vn = (ball.vx - surfVx) * nx + (ball.vy - surfVy) * ny;
            if (vn < 0) {
              const boost = Math.abs(f.omega) > 2 ? 1.18 : 0.78;
              ball.vx -= (1 + boost) * vn * nx;
              ball.vy -= (1 + boost) * vn * ny;
              if (Math.abs(f.omega) > 2) {
                ball.vy = Math.min(ball.vy, -520 - cp.t * 150);
                ball.vx += (f.side === 'left' ? 1 : -1) * (cp.t - 0.35) * 180;
                MagicAudio.tap();
                spawnParticles(cp.x, cp.y, '#ffe066', 6, 140);
              }
            }
          }
        }

        // Bumpers (Explore Progress + Dash/Super + occasional Bonus Orb!)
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

            addScore(55, b.x, b.y - b.r, '#ffe066');
            addDashEnergy(0.11);
            addSuperEnergy(5);
            MagicAudio.pegHit(Math.min(9, state.combo));
            spawnParticles(b.x + nx * b.r, b.y + ny * b.r, BIOMES[state.biomeIdx].accent, 8, 160);

            if (state.mission === 'explore') {
              state.exploreHits += 1;
              if (state.exploreHits >= state.exploreNeed) startCatchMission();
            }
          }
        }

        // Berry ×2 Target (Right)
        {
          const bt = state.berryTarget;
          const d = dist(ball.x, ball.y, bt.x, bt.y);
          if (d < ball.r + bt.r && (!bt._cd || bt._cd <= 0)) {
            bt._cd = 0.25;
            bt.flash = 1.0;
            const nx = (ball.x - bt.x) / (d || 1);
            const ny = (ball.y - bt.y) / (d || 1);
            ball.vx = nx * 420;
            ball.vy = ny * 420;
            bt.hits += 1;
            addScore(90, bt.x, bt.y - bt.r, '#ff99cc');
            if (bt.hits >= 2) {
              bt.hits = 0;
              state.doubleTimer = 14;
              addSuperEnergy(15);
              MagicAudio.upgrade();
              showBanner('🍓 FRUTA MÁGICA! PONTOS ×2 (14s)!', 1.6);
            } else {
              MagicAudio.coin();
              spawnFloat(bt.x, bt.y - bt.r - 8, '🍓 1/2', '#ffccd9', 13);
            }
          }
        }

        // Capture Portal (Left) — seals Catch when all 3 Scan Gems are lit!
        {
          const cp = state.catchPortal;
          const d = dist(ball.x, ball.y, cp.x, cp.y);
          if (d < ball.r + cp.r && (!cp._cd || cp._cd <= 0)) {
            cp._cd = 0.28;
            cp.flash = 1.0;
            const nx = (ball.x - cp.x) / (d || 1);
            const ny = (ball.y - cp.y) / (d || 1);
            ball.vx = nx * 430;
            ball.vy = ny * 430;

            const allLit = state.scanTargets.every((t) => t.hit);
            if (state.mission === 'catch' && allLit) {
              completeCreatureCatch();
            } else {
              addScore(100, cp.x, cp.y - cp.r, '#2ae8ff');
              addDashEnergy(0.2);
              MagicAudio.place();
            }
          }
        }

        // 3 Capture Scan Gems (Active during Capture Mission!)
        if (state.mission === 'catch') {
          for (const t of state.scanTargets) {
            const d = dist(ball.x, ball.y, t.x, t.y);
            if (d < ball.r + t.r && (!t._cd || t._cd <= 0)) {
              t._cd = 0.25;
              t.flash = 1.0;
              if (!t.hit) {
                t.hit = true;
                addScore(150, t.x, t.y - t.r, '#2ae8ff');
                addDashEnergy(0.25);
                addSuperEnergy(10);
                MagicAudio.coin();
                spawnParticles(t.x, t.y, '#2ae8ff', 14, 200);
                if (state.scanTargets.every((g) => g.hit)) {
                  showBanner('🌀 PORTAL ABERTO! Acerte o Portal ou o Bicho!', 1.8);
                  MagicAudio.seal(3);
                }
              }
            }
          }
        }

        // Wild Creature direct hit during Capture (captures when 3 gems lit, otherwise lights 1 gem on Comet Dash!)
        if (state.mission === 'catch' && state.wildCreature) {
          const wc = state.wildCreature;
          const dx = ball.x - wc.x;
          const dy = ball.y - wc.y;
          const d = Math.hypot(dx, dy);
          if (d < ball.r + wc.r && (!wc._cd || wc._cd <= 0)) {
            wc._cd = 0.22;
            const nx = dx / (d || 1);
            const ny = dy / (d || 1);
            ball.x = wc.x + nx * (ball.r + wc.r);
            ball.y = wc.y + ny * (ball.r + wc.r);
            ball.vx = nx * 430;
            ball.vy = ny * 430;
            wc.flash = 1.0;

            const allLit = state.scanTargets.every((t) => t.hit);
            if (allLit) {
              completeCreatureCatch();
            } else {
              // Hitting the wild creature with Comet Dash lights up a gem right away!
              const unlit = state.scanTargets.find((t) => !t.hit);
              if (ball.cometTimer > 0 && unlit) {
                unlit.hit = true;
                unlit.flash = 1.0;
                spawnFloat(wc.x, wc.y - wc.r - 8, '☄️ GEMA ACESA!', '#2ae8ff', 14);
                if (state.scanTargets.every((t) => t.hit)) {
                  showBanner('🌀 PORTAL ABERTO! Acerte o Portal ou o Bicho!', 1.8);
                }
              } else {
                addScore(100, wc.x, wc.y - wc.r, '#ffe066');
              }
              MagicAudio.pegHit(4);
            }
          }
        }

        // Sentinels Collision
        for (let si = state.sentinels.length - 1; si >= 0; si--) {
          const sn = state.sentinels[si];
          const dx = ball.x - sn.x;
          const dy = ball.y - sn.y;
          const d = Math.hypot(dx, dy);
          if (d < ball.r + sn.r && d > 0.0001) {
            const nx = dx / d;
            const ny = dy / d;
            const isComet = ball.cometTimer > 0;
            ball.x = sn.x + nx * (ball.r + sn.r);
            ball.y = sn.y + ny * (ball.r + sn.r);
            const kick = isComet ? 470 : Math.max(370, Math.hypot(ball.vx, ball.vy) * 1.02);
            ball.vx = nx * kick;
            ball.vy = ny * kick;
            if (!sn._hitCd || sn._hitCd <= 0) {
              sn._hitCd = 0.14;
              damageSentinel(sn, isComet ? 3.5 : 1.5, isComet ? 'dash' : 'ball', ball.x, ball.y);
              if (isComet) { triggerShake(7, 0.18); ball.cometTimer = 0.08; }
            }
          }
        }

        // Biome Boss Collision
        if (state.boss) {
          const boss = state.boss;
          const dx = ball.x - boss.x;
          const dy = ball.y - boss.y;
          const d = Math.hypot(dx, dy);
          if (d < ball.r + boss.r && d > 0.0001) {
            const nx = dx / d;
            const ny = dy / d;
            const isComet = ball.cometTimer > 0;
            ball.x = boss.x + nx * (ball.r + boss.r);
            ball.y = boss.y + ny * (ball.r + boss.r);
            const kick = isComet ? 490 : Math.max(390, Math.hypot(ball.vx, ball.vy) * 1.03);
            ball.vx = nx * kick;
            ball.vy = ny * kick;
            if (!boss._hitCd || boss._hitCd <= 0) {
              boss._hitCd = 0.14;
              damageBoss(isComet ? 3.5 : 1.4, isComet ? 'dash' : 'ball', ball.x, ball.y);
              if (isComet) {
                triggerShake(8.5, 0.22);
                spawnShockwave(boss.x, boss.y, '#2ae8ff', 84);
                ball.cometTimer = 0.08;
              }
            }
          }
        }
      }

      // Tick target hit cooldowns
      if (state.berryTarget._cd > 0) state.berryTarget._cd -= subDt;
      if (state.catchPortal._cd > 0) state.catchPortal._cd -= subDt;
      state.scanTargets.forEach((t) => { if (t._cd > 0) t._cd -= subDt; });
      if (state.wildCreature && state.wildCreature._cd > 0) state.wildCreature._cd -= subDt;
      state.sentinels.forEach((sn) => { if (sn._hitCd > 0) sn._hitCd -= subDt; });
      if (state.boss && state.boss._hitCd > 0) state.boss._hitCd -= subDt;
    }

    // Trails & Drain Check
    for (let bi = state.balls.length - 1; bi >= 0; bi--) {
      const ball = state.balls[bi];
      ball.trail.push({ x: ball.x, y: ball.y, comet: ball.cometTimer > 0 });
      if (ball.trail.length > (ball.cometTimer > 0 ? 14 : 7)) ball.trail.shift();

      if (ball.y - ball.r > tbl.y + tbl.h + 14) {
        state.balls.splice(bi, 1);
        if (!ball.isMini && !state.balls.some((b) => !b.isMini)) {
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
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const f = floatingTexts[i];
      f.y += f.vy * dt; f.life -= dt;
      if (f.life <= 0) floatingTexts.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      sw.r = 10 + (sw.maxR - 10) * (1 - sw.life / sw.maxLife);
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }
    for (let i = beams.length - 1; i >= 0; i--) {
      beams[i].life -= dt;
      if (beams[i].life <= 0) beams.splice(i, 1);
    }
    for (let i = coinDrops.length - 1; i >= 0; i--) {
      const c = coinDrops[i];
      c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 380 * dt; c.life -= dt;
      if (c.life <= 0) coinDrops.splice(i, 1);
    }
  }

  // --- HUD Update ---
  function updateHud() {
    if (!state) return;
    const biome = BIOMES[state.biomeIdx];
    hudBiomeMini.textContent = biome.short;
    scoreValEl.textContent = state.score;

    // Mission tag & progress
    missionTag.classList.remove('catch', 'boss');
    statusBanner.classList.remove('urgent');

    if (state.mission === 'explore') {
      missionTag.textContent = 'EXPLORAR';
      missionText.textContent = `Bumpers p/ achar Bicho (${state.biomeCatches}/2)`;
      const pct = clamp((state.exploreHits / state.exploreNeed) * 100, 0, 100);
      missionFill.style.width = `${pct}%`;
      missionPct.textContent = `${state.exploreHits}/${state.exploreNeed}`;
    } else if (state.mission === 'catch' && state.wildCreature) {
      const lit = state.scanTargets.filter((t) => t.hit).length;
      missionTag.textContent = 'CAPTURAR';
      missionTag.classList.add('catch');
      statusBanner.classList.add('urgent');
      missionText.textContent = lit < 3
        ? `${state.wildCreature.emoji} Acenda 3 Gemas (${Math.ceil(state.catchTimer)}s)`
        : `🌀 Portal ou ${state.wildCreature.emoji}! (${Math.ceil(state.catchTimer)}s)`;
      missionFill.style.width = `${(lit / 3) * 100}%`;
      missionPct.textContent = `${lit}/3`;
    } else if (state.mission === 'boss' && state.boss) {
      missionTag.textContent = 'CHEFE 👑';
      missionTag.classList.add('boss');
      statusBanner.classList.add('urgent');
      missionText.textContent = `${state.boss.emoji} ${state.boss.name} — Rebata & Dash!`;
      const hpPct = clamp((state.boss.hp / state.boss.maxHp) * 100, 0, 100);
      missionFill.style.width = `${hpPct}%`;
      missionPct.textContent = `${Math.max(0, state.boss.hp)} HP`;
    }

    // ×2 Multiplier badge
    if (state.doubleTimer > 0) {
      multBadge.textContent = `×2 ${Math.ceil(state.doubleTimer)}s`;
      multBadge.classList.remove('hidden');
    } else if (state.combo >= 3) {
      multBadge.textContent = `🔥${state.combo}`;
      multBadge.classList.remove('hidden');
    } else {
      multBadge.classList.add('hidden');
    }

    // Hearts & Balls
    let hStr = '';
    for (let i = 0; i < state.maxHearts; i++) hStr += i < state.hearts ? '❤️' : '🖤';
    heartsBar.textContent = hStr;
    ballsBar.textContent = '🔮'.repeat(Math.max(0, state.ballsLeft));

    // Dash meter
    dashFill.style.width = `${clamp((state.dashCharge / MAX_DASH_CHARGES) * 100, 0, 100)}%`;
    dashTxt.textContent = `${Math.floor(state.dashCharge)}/2`;

    // Center Super Power Button
    const sp = Math.floor(state.superCharge);
    superFillBg.style.height = `${sp}%`;
    if (sp >= 100) {
      btnSuper.classList.add('ready');
      superIco.textContent = meta.hero === 'rabbit' ? '🎩' : '🐱';
      superTitle.textContent = 'SUPER!';
      superSub.textContent = 'ATIVAR MULTIBALL';
    } else {
      btnSuper.classList.remove('ready');
      superIco.textContent = '🌟';
      superTitle.textContent = 'SUPER';
      superSub.textContent = `${sp}%`;
    }
  }

  // --- Rendering ---
  function drawLedArrow(ax, ay, angle, color) {
    const pulse = 0.45 + 0.55 * Math.sin(animTime * 9);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, 6);
    ctx.lineTo(-8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    if (!state) return;
    const { x, y, w, h, cw, ch, fy, defenseY } = tbl;
    const biome = BIOMES[state.biomeIdx];

    ctx.save();
    if (shakeTimer > 0) {
      const mag = shakeAmp * (shakeTimer / 0.24);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Biome Background
    const bg = ctx.createLinearGradient(0, 0, 0, ch);
    bg.addColorStop(0, biome.bg1);
    bg.addColorStop(0.55, biome.bg2);
    bg.addColorStop(1, biome.bg3);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);

    // Subtle magical sparkles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let i = 0; i < 16; i++) {
      const sx = x + ((i * 79) % Math.max(1, Math.floor(w - 20))) + 10;
      const sy = y + ((i * 113 + Math.floor(animTime * 10)) % Math.max(1, Math.floor(h - 40))) + 10;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) + 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Playfield Gold Frame
    ctx.strokeStyle = 'rgba(255, 210, 76, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);

    // --- LED Playfield Mission Arrows (Stern 2026 style!) ---
    if (state.mission === 'explore') {
      drawLedArrow(x + w * 0.34, y + h * 0.25, 0, biome.accent);
      drawLedArrow(x + w * 0.66, y + h * 0.25, 0, biome.accent);
    } else if (state.mission === 'catch') {
      const allLit = state.scanTargets.every((t) => t.hit);
      if (allLit) {
        drawLedArrow(state.catchPortal.x + 14, state.catchPortal.y + 34, -0.45, '#ffd24c');
      } else {
        state.scanTargets.forEach((t) => {
          if (!t.hit) drawLedArrow(t.x, t.y + 26, 0, '#2ae8ff');
        });
      }
    }

    // --- FULL-WIDTH CLICKABLE DEFENSE BAR (Parry / Shatter / Collect!) ---
    drawDefenseBar(x, w, defenseY);

    // Magic Safety Bridge
    if (state.bridgeTimer > 0) {
      const alpha = state.bridgeTimer < 1.5 ? 0.35 + 0.5 * Math.abs(Math.sin(animTime * 14)) : 0.85;
      ctx.save();
      ctx.strokeStyle = `rgba(42, 232, 255, ${alpha})`;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.24, fy + 22);
      ctx.lineTo(x + w * 0.76, fy + 22);
      ctx.stroke();
      ctx.restore();
    }

    // Rails
    ctx.lineCap = 'round';
    state.rails.forEach((r) => {
      ctx.strokeStyle = '#ffd24c';
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(r.ax, r.ay); ctx.lineTo(r.bx, r.by); ctx.stroke();
      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(r.ax, r.ay); ctx.lineTo(r.bx, r.by); ctx.stroke();
    });

    // Top Bumpers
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
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#ffd24c'; ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px Fredoka, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 1);
      ctx.restore();
    });

    // Left Capture Portal
    {
      const cp = state.catchPortal;
      const portalReady = state.mission === 'catch' && state.scanTargets.every((t) => t.hit);
      const pulse = portalReady ? 1 + 0.12 * Math.sin(animTime * 12) : 1;
      ctx.save();
      ctx.translate(cp.x, cp.y);
      ctx.scale(pulse + cp.flash * 0.18, pulse + cp.flash * 0.18);
      ctx.fillStyle = portalReady ? '#ffd24c' : 'rgba(56, 20, 96, 0.85)';
      ctx.beginPath(); ctx.arc(0, 0, cp.r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = portalReady ? 4 : 2.5;
      ctx.strokeStyle = portalReady ? '#ffffff' : '#2ae8ff';
      ctx.stroke();
      ctx.font = '17px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🌀', 0, 1);
      ctx.restore();
    }

    // Right Berry ×2 Target
    {
      const bt = state.berryTarget;
      ctx.save();
      ctx.translate(bt.x, bt.y);
      ctx.scale(1 + bt.flash * 0.2, 1 + bt.flash * 0.2);
      ctx.fillStyle = state.doubleTimer > 0 ? '#ff477e' : 'rgba(92, 18, 62, 0.88)';
      ctx.beginPath(); ctx.arc(0, 0, bt.r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = bt.hits > 0 || state.doubleTimer > 0 ? '#ffd24c' : '#ff99bb';
      ctx.stroke();
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🍓', 0, 1);
      ctx.restore();
    }

    // 3 Scan Gems (Visible brightly during Capture, subtle otherwise)
    state.scanTargets.forEach((t) => {
      const activeMission = state.mission === 'catch';
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.globalAlpha = activeMission ? 1.0 : 0.28;
      ctx.scale(1 + t.flash * 0.25, 1 + t.flash * 0.25);
      ctx.fillStyle = t.hit ? '#2ae8ff' : '#3a1466';
      ctx.beginPath();
      ctx.moveTo(0, -t.r);
      ctx.lineTo(t.r * 0.85, 0);
      ctx.lineTo(0, t.r);
      ctx.lineTo(-t.r * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = t.hit ? '#ffffff' : '#ffd24c';
      ctx.stroke();
      ctx.restore();
    });

    // Sentinels
    state.sentinels.forEach((sn) => drawCombatEntity(sn, false, defenseY));

    // Wild Creature (during Capture Mission)
    if (state.mission === 'catch' && state.wildCreature) {
      const wc = state.wildCreature;
      drawTelegraph(wc, defenseY);
      ctx.save();
      ctx.translate(wc.x, wc.y);
      const allLit = state.scanTargets.every((t) => t.hit);
      ctx.strokeStyle = allLit ? '#ffd24c' : '#2ae8ff';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 0, wc.r + 6 + Math.sin(animTime * 10) * 3, 0, Math.PI * 2); ctx.stroke();

      const g = ctx.createRadialGradient(-4, -4, 3, 0, 0, wc.r);
      g.addColorStop(0, '#fff9db');
      g.addColorStop(0.6, allLit ? '#ffd24c' : '#2fd67b');
      g.addColorStop(1, '#124a3c');
      ctx.fillStyle = wc.flash > 0.2 ? '#fff' : g;
      ctx.beginPath(); ctx.arc(0, 0, wc.r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.font = `${Math.round(wc.r * 1.15)}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(wc.emoji, 0, 2);
      ctx.restore();
    }

    // Biome Boss
    if (state.boss) drawCombatEntity(state.boss, true, defenseY);

    // Beams
    beams.forEach((bm) => {
      const a = bm.life / bm.maxLife;
      ctx.save();
      ctx.strokeStyle = bm.color;
      ctx.globalAlpha = a * 0.85;
      ctx.lineWidth = 9 * a;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bm.ax, bm.ay); ctx.lineTo(bm.bx, bm.by); ctx.stroke();
      ctx.restore();
    });

    // Descending Projectiles (Color-Coded: 🔴 Reflect, 🟣 Shatter, 🟡 Bonus!)
    state.projectiles.forEach((p) => drawProjectile(p));

    // Reflected Homing Bolts
    state.reflectedShots.forEach((rs) => {
      for (let i = 0; i < rs.trail.length; i++) {
        const t = rs.trail[i];
        const a = (i + 1) / rs.trail.length;
        ctx.fillStyle = `rgba(42, 232, 255, ${a * 0.55})`;
        ctx.beginPath(); ctx.arc(t.x, t.y, rs.r * a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(rs.x, rs.y, rs.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2ae8ff'; ctx.lineWidth = 3; ctx.stroke();
    });

    // Flippers
    state.flippers.forEach((f) => {
      const tipX = f.px + Math.cos(f.angle) * f.len;
      const tipY = f.py + Math.sin(f.angle) * f.len;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = state.flipperStun > 0 ? '#9c7ab8' : '#ffd24c';
      ctx.lineWidth = f.r * 2.1;
      ctx.beginPath(); ctx.moveTo(f.px, f.py); ctx.lineTo(tipX, tipY); ctx.stroke();
      ctx.strokeStyle = '#fff6cf';
      ctx.lineWidth = f.r * 0.85;
      ctx.beginPath(); ctx.moveTo(f.px, f.py); ctx.lineTo(tipX, tipY); ctx.stroke();
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath(); ctx.arc(f.px, f.py, f.r * 0.65, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // Pinballs
    state.balls.forEach((ball) => {
      for (let i = 0; i < ball.trail.length; i++) {
        const pt = ball.trail[i];
        const a = (i + 1) / ball.trail.length;
        ctx.fillStyle = pt.comet
          ? `rgba(42, 232, 255, ${a * 0.65})`
          : (ball.isMini ? `rgba(255, 224, 102, ${a * 0.48})` : `rgba(255, 255, 255, ${a * 0.36})`);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, ball.r * (0.4 + 0.6 * a), 0, Math.PI * 2); ctx.fill();
      }
      const g = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, ball.r);
      if (ball.cometTimer > 0) {
        g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#2ae8ff'); g.addColorStop(1, '#3c096c');
      } else if (ball.isMini) {
        g.addColorStop(0, '#fffce0'); g.addColorStop(0.6, '#ffd24c'); g.addColorStop(1, '#d47300');
      } else {
        g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#ffe082'); g.addColorStop(1, '#ff7b29');
      }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
    });

    // Drag-to-Aim Comet Dash Arrow & Slow-Mo Overlay!
    if (dashDrag.active && dashDrag.isDragging && state.dashCharge >= 1.0) {
      const ball = getMainBall();
      if (ball) {
        const dx = dashDrag.currX - dashDrag.startX;
        const dy = dashDrag.currY - dashDrag.startY;
        const len = Math.hypot(dx, dy) || 1;
        const nx = dx / len;
        const ny = dy / len;
        const arrowLen = Math.min(135, Math.max(55, len * 1.15));
        const endX = ball.x + nx * arrowLen;
        const endY = ball.y + ny * arrowLen;

        ctx.save();
        ctx.fillStyle = 'rgba(18, 6, 40, 0.25)';
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = '#2ae8ff';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.setLineDash([10, 7]);
        ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(endX, endY); ctx.stroke();
        ctx.setLineDash([]);

        // Arrowhead
        const ang = Math.atan2(ny, nx);
        ctx.translate(endX, endY);
        ctx.rotate(ang);
        ctx.fillStyle = '#ffd24c';
        ctx.beginPath();
        ctx.moveTo(12, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    // Shockwaves, Coins, Particles, Floating Text
    shockwaves.forEach((sw) => {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = sw.color; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    });
    coinDrops.forEach((c) => {
      ctx.fillStyle = '#ffd24c';
      ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
    });
    particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    floatingTexts.forEach((f) => {
      ctx.save();
      ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
      ctx.font = `700 ${f.size}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(28, 6, 48, 0.88)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    });

    ctx.restore();
  }

  function drawTelegraph(en, defenseY) {
    if (en.telegraphTimer <= 0) return;
    const pulse = 0.5 + 0.5 * Math.sin(animTime * 28);
    const col = en.nextKind === 'bonus'
      ? `rgba(255, 210, 76, ${0.45 + pulse * 0.45})`
      : (en.nextKind === 'shatter'
          ? `rgba(199, 125, 255, ${0.45 + pulse * 0.45})`
          : `rgba(255, 56, 108, ${0.45 + pulse * 0.45})`);
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(en.x, en.y + en.r); ctx.lineTo(en.x, defenseY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(en.x, en.y, en.r + 6 + pulse * 5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawCombatEntity(en, isBoss, defenseY) {
    drawTelegraph(en, defenseY);
    ctx.save();
    ctx.translate(en.x, en.y);
    ctx.scale(1 + en.flash * 0.16, 1 + en.flash * 0.16);

    const g = ctx.createRadialGradient(-5, -6, 3, 0, 0, en.r);
    if (en.stunTimer > 0) {
      g.addColorStop(0, '#c8ffff'); g.addColorStop(0.6, '#22b8e6'); g.addColorStop(1, '#0d4f7a');
    } else if (isBoss) {
      g.addColorStop(0, '#ffe89c'); g.addColorStop(0.5, '#ff477e'); g.addColorStop(1, '#5c0a33');
    } else {
      g.addColorStop(0, '#fff3cf'); g.addColorStop(0.55, '#9d4edd'); g.addColorStop(1, '#3b1066');
    }
    ctx.fillStyle = en.flash > 0.25 ? '#fff' : g;
    ctx.beginPath(); ctx.arc(0, 0, en.r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = isBoss ? 4 : 2.6;
    ctx.strokeStyle = en.stunTimer > 0 ? '#2ae8ff' : '#ffd24c';
    ctx.stroke();

    ctx.font = `${Math.round(en.r * 1.12)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(en.emoji, 0, 2);

    if (en.telegraphTimer > 0) {
      const badgeCol = en.nextKind === 'bonus' ? '#f59b00' : (en.nextKind === 'shatter' ? '#9d4edd' : '#ff2a5f');
      ctx.fillStyle = badgeCol;
      ctx.beginPath(); ctx.arc(en.r * 0.72, -en.r * 0.72, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px Fredoka, sans-serif';
      ctx.fillText(en.nextKind === 'bonus' ? '★' : '!', en.r * 0.72, -en.r * 0.72 + 1);
    }
    ctx.restore();

    // HP Bar
    const barW = isBoss ? 82 : 38;
    const barH = isBoss ? 8 : 5;
    const bx = en.x - barW / 2;
    const by = en.y - en.r - (isBoss ? 17 : 11);
    ctx.fillStyle = 'rgba(18, 4, 34, 0.78)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = en.stunTimer > 0 ? '#2ae8ff' : (isBoss ? '#ff477e' : '#2fd67b');
    ctx.fillRect(bx, by, barW * clamp(en.hp / en.maxHp, 0, 1), barH);
    if (isBoss) {
      ctx.fillStyle = '#fff5cc';
      ctx.font = '700 11px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`👑 ${en.name}`, en.x, by - 6);
    }
  }

  function drawProjectile(p) {
    ctx.save();
    if (p.inZone) {
      const pulse = 0.5 + 0.5 * Math.sin(p.pulse * 1.6);
      const ringCol = p.kind === 'bonus' ? '#ffd24c' : (p.kind === 'shatter' ? '#e2a3ff' : '#2ae8ff');
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 6 + pulse * 5, 0, Math.PI * 2); ctx.stroke();
    }

    if (p.kind === 'reflect') {
      // 🔴 Crimson Reflectable Orb
      const g = ctx.createRadialGradient(p.x - 2, p.y - 2, 1, p.x, p.y, p.r + 3);
      g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#ff2a6d'); g.addColorStop(1, 'rgba(170,0,55,0.2)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd1dc'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 1, 0, Math.PI * 2); ctx.stroke();
    } else if (p.kind === 'shatter') {
      // 🟣 Spiky Dark-Purple Shatter Bomb
      ctx.translate(p.x, p.y);
      ctx.rotate(p.pulse * 0.45);
      ctx.fillStyle = '#9d4edd';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        const rad = i % 2 === 0 ? p.r + 4 : p.r - 3;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#f3d9ff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // 🟡 Sparkling Golden Bonus Orb!
      const g = ctx.createRadialGradient(p.x - 2, p.y - 2, 1, p.x, p.y, p.r + 3);
      g.addColorStop(0, '#fffce0'); g.addColorStop(0.55, '#ffd24c'); g.addColorStop(1, 'rgba(210,120,0,0.25)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 1, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.bonusType === 'heart' ? '❤️' : (p.bonusType === 'berry' ? '🍓' : '⭐'), p.x, p.y + 1);
    }
    ctx.restore();
  }

  function drawDefenseBar(x, w, defenseY) {
    const activeGlow = state.barActiveTimer > 0;
    const inZoneProjs = state.projectiles.filter((p) => p.inZone);
    const hasInZone = inZoneProjs.length > 0;
    const pulse = 0.5 + 0.5 * Math.sin(animTime * 16);

    // Highlight color adapts to the projectile type inside the bar!
    let alertCol = '#2ae8ff';
    let label = '🛡️ BARRA DE DEFESA — TOQUE EM QUALQUER PONTO!';
    if (hasInZone) {
      const first = inZoneProjs[0];
      if (first.kind === 'reflect') {
        alertCol = '#ff477e';
        label = '🔴 TOQUE NA BARRA PARA REBATER!';
      } else if (first.kind === 'shatter') {
        alertCol = '#d88cff';
        label = '🟣 TOQUE NA BARRA PARA DESTRUIR!';
      } else {
        alertCol = '#ffd24c';
        label = '🟡 TOQUE NA BARRA PARA COLETAR BÔNUS!';
      }
    }

    ctx.save();
    // Full-width clickable translucent band
    const bx = x + 10;
    const bw = w - 20;
    const by = defenseY - 38;
    const bh = 56;

    ctx.fillStyle = activeGlow
      ? 'rgba(42, 232, 255, 0.36)'
      : (hasInZone ? `rgba(255, 255, 255, ${0.14 + pulse * 0.14})` : 'rgba(42, 232, 255, 0.08)');
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 14);
    ctx.fill();

    // Glowing Full-Width Border + Arc
    ctx.strokeStyle = activeGlow ? '#ffffff' : (hasInZone ? alertCol : 'rgba(42, 232, 255, 0.58)');
    ctx.lineWidth = activeGlow ? 4 : (hasInZone ? 3 : 1.8);
    ctx.stroke();

    // Inner energy curve across the whole bar
    ctx.beginPath();
    ctx.moveTo(bx + 10, defenseY + 6);
    ctx.quadraticCurveTo(x + w * 0.5, defenseY - 12, bx + bw - 10, defenseY + 6);
    ctx.lineWidth = activeGlow ? 6 : (hasInZone ? 4.5 : 2.6);
    ctx.strokeStyle = activeGlow ? '#2ae8ff' : (hasInZone ? alertCol : 'rgba(255, 210, 76, 0.65)');
    ctx.stroke();

    ctx.font = '700 10.5px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = hasInZone || activeGlow ? '#ffffff' : 'rgba(255, 248, 224, 0.85)';
    ctx.fillText(label, x + w * 0.5, defenseY - 21);
    ctx.restore();
  }

  // --- Event Listeners & Controls ---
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

  btnSuper.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    btnSuper.classList.add('pressed');
    triggerSuperPower();
  });
  const relSuper = () => btnSuper.classList.remove('pressed');
  btnSuper.addEventListener('pointerup', relSuper);
  btnSuper.addEventListener('pointercancel', relSuper);
  btnSuper.addEventListener('pointerleave', relSuper);

  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  canvas.addEventListener('pointermove', onCanvasPointerMove);
  canvas.addEventListener('pointerup', onCanvasPointerUp);
  canvas.addEventListener('pointercancel', onCanvasPointerUp);

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { input.left = true; btnLeft.classList.add('pressed'); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { input.right = true; btnRight.classList.add('pressed'); }
    if (e.code === 'Space' && !e.repeat) { e.preventDefault(); triggerFullDefenseBar(); }
    if ((e.code === 'KeyS' || e.code === 'ShiftLeft') && !e.repeat) { triggerSuperPower(); }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { input.left = false; btnLeft.classList.remove('pressed'); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { input.right = false; btnRight.classList.remove('pressed'); }
  });

  // Hero Picker
  heroOpts.forEach((btn) => btn.addEventListener('click', () => {
    MagicAudio.tap();
    meta.hero = btn.dataset.hero === 'cat' ? 'cat' : 'rabbit';
    saveMeta();
  }));
  btnHeroQuick.addEventListener('click', () => {
    MagicAudio.tap();
    meta.hero = meta.hero === 'rabbit' ? 'cat' : 'rabbit';
    saveMeta();
    showBanner(`${HEROES[meta.hero].badge} ${HEROES[meta.hero].name} ativo!`, 1.15);
    updateHud();
  });

  // Sound, Help, Album, Shop, Start & Game Over Modals
  btnSound.textContent = MagicAudio.isMuted() ? '🔇' : '🔊';
  btnSound.addEventListener('click', () => {
    btnSound.textContent = MagicAudio.toggleMute() ? '🔇' : '🔊';
  });
  btnHelp.addEventListener('click', () => {
    MagicAudio.tap();
    modalStart.classList.remove('hidden');
  });

  document.getElementById('btn-play').addEventListener('click', () => {
    MagicAudio.unlock();
    MagicAudio.burst();
    modalStart.classList.add('hidden');
    if (!state || state.balls.length === 0) {
      initGameState();
      launchMainBall();
    }
  });

  document.getElementById('btn-restart').addEventListener('click', () => {
    MagicAudio.unlock();
    MagicAudio.burst();
    modalGameOver.classList.add('hidden');
    initGameState();
    launchMainBall();
  });

  function openAlbum() { MagicAudio.tap(); renderAlbumModal(); modalAlbum.classList.remove('hidden'); }
  function openShop() { MagicAudio.tap(); renderShopModal(); modalShop.classList.remove('hidden'); }

  btnAlbum.addEventListener('click', openAlbum);
  document.getElementById('btn-open-album-start').addEventListener('click', openAlbum);
  document.getElementById('btn-go-album').addEventListener('click', openAlbum);
  document.getElementById('btn-close-album').addEventListener('click', () => modalAlbum.classList.add('hidden'));

  btnShop.addEventListener('click', openShop);
  document.getElementById('btn-open-shop-start').addEventListener('click', openShop);
  document.getElementById('btn-go-shop').addEventListener('click', openShop);
  document.getElementById('btn-close-shop').addEventListener('click', () => modalShop.classList.add('hidden'));

  document.getElementById('btn-share').addEventListener('click', async () => {
    const { uniqueCount } = getAlbumStats();
    const txt = `🎩 Arcadia Pinball\n🏆 ${state.score} pts • ✨ ${state.runCatches} Capturas • 🛡️ ${state.parriesLanded} Defesas • 📖 ${uniqueCount}/12 no Álbum!`;
    const res = await MagicDaily.shareResult(txt);
    document.getElementById('share-feedback').textContent =
      res === 'shared' ? 'Compartilhado! ✨' : (res === 'copied' ? 'Copiado para colar! 📋' : '');
  });

  // PWA Service Worker & Install Prompt
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  let deferredPrompt = null;
  const btnInstall = document.getElementById('btn-install');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    btnInstall.classList.remove('hidden');
  });
  btnInstall.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    btnInstall.classList.add('hidden');
  });

  // Main Loop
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
  initGameState();
  requestAnimationFrame(loop);
})();
