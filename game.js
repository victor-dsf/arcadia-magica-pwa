(() => {
  const STORAGE_META_KEY = 'arcadia_pinball_v7_meta';
  const STORAGE_ALBUM_KEY = 'pinball_encantado_album_v1';
  const MAX_DASH_CHARGES = 2.0;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM refs
  const btnMap = document.getElementById('btn-map');
  const hudStageCode = document.getElementById('hud-stage-code');
  const btnSound = document.getElementById('btn-sound');
  const btnAlbum = document.getElementById('btn-album');
  const btnShop = document.getElementById('btn-shop');
  const albumCountEl = document.getElementById('album-count');
  const mapAlbumCountEl = document.getElementById('map-album-count');
  const coinsValEl = document.getElementById('coins-val');
  const mapCoinsCountEl = document.getElementById('map-coins-count');
  const hudStarsLive = document.getElementById('hud-stars-live');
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

  const modalMap = document.getElementById('modal-map');
  const modalHowto = document.getElementById('modal-howto');
  const modalAlbum = document.getElementById('modal-album');
  const modalShop = document.getElementById('modal-shop');
  const modalVictory = document.getElementById('modal-victory');
  const modalGameOver = document.getElementById('modal-gameover');

  const mapTotalStars = document.getElementById('map-total-stars');
  const worldTabs = Array.from(document.querySelectorAll('.world-tab'));
  const worldGimmickTitle = document.getElementById('world-gimmick-title');
  const worldGimmickDesc = document.getElementById('world-gimmick-desc');
  const stageListEl = document.getElementById('stage-list');
  const btnUnlockAll = document.getElementById('btn-unlock-all');

  const heroOpts = Array.from(document.querySelectorAll('.hero-opt'));
  const albumGridEl = document.getElementById('album-grid');
  const albumBonusSummary = document.getElementById('album-bonus-summary');
  const shopCoinsEl = document.getElementById('shop-coins');
  const shopListEl = document.getElementById('shop-list');

  // --- Heroes ---
  const HEROES = {
    rabbit: {
      id: 'rabbit', name: 'Coelho Mágico', badge: '🎩', img: './assets/plink-mascot.jpg',
      dashMult: 2.0, parryWindowMult: 1.0, scoreMult: 1.15
    },
    cat: {
      id: 'cat', name: 'Gato Bruxo', badge: '🐱', img: './assets/miau-mascot.jpg',
      dashMult: 1.35, parryWindowMult: 1.26, scoreMult: 1.08
    }
  };

  // --- 4 Worlds with Distinct Physical Table Mechanics & 12 Stages ---
  const WORLDS = [
    {
      id: 0, code: '1', name: '🌿 Bosque', fullName: 'Bosque Brilhante',
      gimmickId: 'vines',
      gimmickTitle: '🌿 Mecânica: Cipós Elásticos',
      gimmickDesc: 'Cipós brilhantes nas laterais lançam a bola de volta ao topo com bônus de Dash!',
      bg1: '#1d5c4c', bg2: '#123836', bg3: '#091f24', accent: '#2fd67b',
      creatures: [
        { id: 'sapo', emoji: '🐸', name: 'Sapo Cristal' },
        { id: 'raposa', emoji: '🦊', name: 'Raposa Folha' },
        { id: 'coruja', emoji: '🦉', name: 'Coruja Estrela' }
      ],
      stages: [
        { idx: 0, code: '1-1', name: 'Trilha do Sapo', desc: '1 onda • Guardiões do Bosque', waves: 1, boss: null, reward: 12, creatureIdx: 0, hpBase: 4 },
        { idx: 1, code: '1-2', name: 'Clareira Raposa', desc: '2 ondas • Ataques mistos', waves: 2, boss: null, reward: 16, creatureIdx: 1, hpBase: 5 },
        { idx: 2, code: '1-3', name: 'Chefe: Corujão', desc: '1 onda + Chefe Corujão Sombrio', waves: 1, boss: { emoji: '🦉', name: 'Corujão Sombrio', hp: 16 }, reward: 25, creatureIdx: 2, hpBase: 5 }
      ]
    },
    {
      id: 1, code: '2', name: '🌊 Lagoa', fullName: 'Lagoa Safira',
      gimmickId: 'whirlpool',
      gimmickTitle: '🌊 Mecânica: Redemoinho Safira',
      gimmickDesc: 'Um redemoinho mágico no centro curva e acelera a bola para jogadas insanas!',
      bg1: '#174f8a', bg2: '#102e5e', bg3: '#091938', accent: '#32d2db',
      creatures: [
        { id: 'lontra', emoji: '🦦', name: 'Lontra Bolha' },
        { id: 'peixe', emoji: '🐠', name: 'Peixe-Lua' },
        { id: 'polvo', emoji: '🐙', name: 'Polvo Pérola' }
      ],
      stages: [
        { idx: 3, code: '2-1', name: 'Margem Bolha', desc: '1 onda + Redemoinho central', waves: 1, boss: null, reward: 18, creatureIdx: 0, hpBase: 5 },
        { idx: 4, code: '2-2', name: 'Correnteza Lua', desc: '2 ondas + Redemoinho rápido', waves: 2, boss: null, reward: 22, creatureIdx: 1, hpBase: 6 },
        { idx: 5, code: '2-3', name: 'Chefe: Kraken', desc: '1 onda + Chefe Polvo Kraken', waves: 1, boss: { emoji: '🐙', name: 'Polvo Kraken', hp: 20 }, reward: 32, creatureIdx: 2, hpBase: 6 }
      ]
    },
    {
      id: 2, code: '3', name: '🔥 Vulcão', fullName: 'Vulcão Caramelo',
      gimmickId: 'bricks',
      gimmickTitle: '🔥 Mecânica: Muralha de Caramelo',
      gimmickDesc: 'Blocos quebráveis protegem os inimigos — estoure com Dash ou Pinball p/ moedas!',
      bg1: '#7d2044', bg2: '#4d1130', bg3: '#29071a', accent: '#ff7b29',
      creatures: [
        { id: 'dragao', emoji: '🐲', name: 'Dragãozinho' },
        { id: 'leao', emoji: '🦁', name: 'Leão Brasa' },
        { id: 'fenix', emoji: '🦜', name: 'Fênix Doce' }
      ],
      stages: [
        { idx: 6, code: '3-1', name: 'Muralha Doce', desc: '1 onda protegida por blocos', waves: 1, boss: null, reward: 24, creatureIdx: 0, hpBase: 6 },
        { idx: 7, code: '3-2', name: 'Fornalha Brasa', desc: '2 ondas + muralha reforçada', waves: 2, boss: null, reward: 28, creatureIdx: 1, hpBase: 7 },
        { idx: 8, code: '3-3', name: 'Chefe: Dragão', desc: '1 onda + Chefe Dragão Caramelo', waves: 1, boss: { emoji: '🐲', name: 'Dragão Caramelo', hp: 25 }, reward: 40, creatureIdx: 2, hpBase: 7 }
      ]
    },
    {
      id: 3, code: '4', name: '✨ Astral', fullName: 'Castelo Astral',
      gimmickId: 'portals',
      gimmickTitle: '✨ Mecânica: Portais Estelares',
      gimmickDesc: 'Entre no portal lateral e saia disparado pelo outro lado em velocidade turbo!',
      bg1: '#59208c', bg2: '#35105e', bg3: '#1d0738', accent: '#ffd24c',
      creatures: [
        { id: 'unicornio', emoji: '🦄', name: 'Unicórnio Luz' },
        { id: 'gato', emoji: '🐱', name: 'Gato Cósmico' },
        { id: 'borboleta', emoji: '🦋', name: 'Fada Solar' }
      ],
      stages: [
        { idx: 9, code: '4-1', name: 'Salão Estelar', desc: '2 ondas + Portais de Teleporte', waves: 2, boss: null, reward: 30, creatureIdx: 0, hpBase: 7 },
        { idx: 10, code: '4-2', name: 'Espelho Cósmico', desc: '2 ondas velozes + Portais', waves: 2, boss: null, reward: 36, creatureIdx: 1, hpBase: 8 },
        { idx: 11, code: '4-3', name: 'Chefe: Eclipse', desc: '1 onda + Chefe Guardião Eclipse', waves: 1, boss: { emoji: '🦄', name: 'Guardião Eclipse', hp: 30 }, reward: 55, creatureIdx: 2, hpBase: 8 }
      ]
    }
  ];

  const ALL_STAGES = WORLDS.flatMap((w) => w.stages.map((s) => ({ ...s, worldId: w.id })));
  const ALL_CREATURES = WORLDS.flatMap((w) => w.creatures.map((c) => ({ ...c, biome: w.name })));

  const UPGRADES = [
    { id: 'power', name: '☄️ Força do Cometa', desc: '+22% dano em Dash e Pinball', baseCost: 25, maxLvl: 5 },
    { id: 'shield', name: '🛡️ Barra de Defesa Ampla', desc: '+16% janela de tempo de Parry', baseCost: 25, maxLvl: 5 },
    { id: 'charge', name: '⚡ Recarga Turbo', desc: '+20% velocidade de Dash & Super', baseCost: 30, maxLvl: 5 },
    { id: 'vitality', name: '❤️ Barreira Extra', desc: '+1 Coração de Escudo (até 5)', baseCost: 40, maxLvl: 2 }
  ];

  function loadMeta() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_META_KEY) || '{}');
      let fallbackCoins = 0;
      if (raw.coins === undefined) {
        const old = JSON.parse(localStorage.getItem('arcadia_pinball_v6_meta') || '{}');
        fallbackCoins = old.coins || 0;
      }
      return {
        coins: raw.coins !== undefined ? raw.coins : fallbackCoins,
        hero: raw.hero === 'cat' ? 'cat' : 'rabbit',
        unlockedStage: raw.unlockedStage || 0,
        unlockAllTest: !!raw.unlockAllTest,
        stageStars: raw.stageStars || {},
        upgrades: {
          power: raw.upgrades?.power || 0,
          shield: raw.upgrades?.shield || 0,
          charge: raw.upgrades?.charge || 0,
          vitality: raw.upgrades?.vitality || 0
        }
      };
    } catch (_) {
      return {
        coins: 0, hero: 'rabbit', unlockedStage: 0, unlockAllTest: false, stageStars: {},
        upgrades: { power: 0, shield: 0, charge: 0, vitality: 0 }
      };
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
  let selectedWorldTab = 0;
  let currentStageIdx = 0;

  function getTotalStars() {
    return Object.values(meta.stageStars).reduce((sum, v) => sum + (v || 0), 0);
  }

  function isStageUnlocked(idx) {
    return meta.unlockAllTest || idx <= meta.unlockedStage;
  }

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
    mapAlbumCountEl.textContent = label;
  }

  function updateMetaUI() {
    coinsValEl.textContent = meta.coins;
    mapCoinsCountEl.textContent = meta.coins;
    shopCoinsEl.textContent = `${meta.coins} 🪙`;
    mapTotalStars.textContent = `⭐ ${getTotalStars()}/${ALL_STAGES.length * 3}`;

    const h = HEROES[meta.hero];
    hudHeroImg.src = h.img;
    hudHeroBadge.textContent = h.badge;
    document.getElementById('go-hero-img').src = h.img;
    heroOpts.forEach((btn) => btn.classList.toggle('active', btn.dataset.hero === meta.hero));

    btnUnlockAll.textContent = meta.unlockAllTest ? '🔒 Voltar Progresso Normal' : '🔓 Liberar Tudo (Teste)';
  }

  function renderStageMap() {
    const w = WORLDS[selectedWorldTab];
    worldTabs.forEach((t) => t.classList.toggle('active', Number(t.dataset.world) === selectedWorldTab));
    worldGimmickTitle.textContent = w.gimmickTitle;
    worldGimmickDesc.textContent = w.gimmickDesc;

    stageListEl.innerHTML = '';
    w.stages.forEach((st) => {
      const unlocked = isStageUnlocked(st.idx);
      const stars = meta.stageStars[st.code] || 0;
      const featured = w.creatures[st.creatureIdx];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'stage-card' + (st.boss ? ' boss-stage' : '') + (unlocked ? '' : ' locked');
      card.innerHTML = `
        <div class="stage-left">
          <div class="stage-badge">${unlocked ? (st.boss ? st.boss.emoji : featured.emoji) : '🔒'}</div>
          <div class="stage-info">
            <strong>Fase ${st.code} — ${st.name}</strong>
            <span>${st.desc}</span>
          </div>
        </div>
        <div class="stage-right">
          <div class="stage-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
          <span class="stage-play-pill">${unlocked ? 'Jogar ▶' : 'Bloqueada'}</span>
        </div>
      `;
      card.addEventListener('click', () => {
        if (!unlocked) {
          MagicAudio.tick();
          return;
        }
        MagicAudio.unlock();
        MagicAudio.burst();
        startStage(st.idx);
      });
      stageListEl.appendChild(card);
    });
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

  let dashDrag = {
    active: false, pointerId: null, startX: 0, startY: 0, currX: 0, currY: 0,
    startedInBar: false, isDragging: false
  };

  const input = { left: false, right: false };
  const activeLeftPointers = new Set();
  const activeRightPointers = new Set();

  function isAnyModalOpen() {
    return (
      !modalMap.classList.contains('hidden') ||
      !modalHowto.classList.contains('hidden') ||
      !modalAlbum.classList.contains('hidden') ||
      !modalShop.classList.contains('hidden') ||
      !modalVictory.classList.contains('hidden') ||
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
      { ax: x + 8, ay: y + 44, bx: x + 44, ay: y + 8 },
      { ax: x + w - 8, ay: y + 44, bx: x + w - 44, ay: y + 8 }
    ];

    state.bumpers = [
      { id: 0, x: x + w * 0.24, y: y + h * 0.14, r: Math.max(16, w * 0.05), flash: 0 },
      { id: 1, x: x + w * 0.50, y: y + h * 0.10, r: Math.max(17, w * 0.052), flash: 0 },
      { id: 2, x: x + w * 0.76, y: y + h * 0.14, r: Math.max(16, w * 0.05), flash: 0 }
    ];

    // Berry ×2 target on right top flank
    state.berryTarget = { x: x + w * 0.87, y: y + h * 0.28, r: Math.max(16, w * 0.05), hits: state.berryTarget ? state.berryTarget.hits : 0, flash: 0 };

    // --- World-Specific Physical Gimmicks! ---
    const gimmick = WORLDS[state.worldId].gimmickId;
    state.vines = [];
    state.whirlpool = null;
    state.portals = [];

    if (gimmick === 'vines') {
      // Mundo 1: Elastic Vine Slingshots on both flanks!
      state.vines = [
        { ax: x + 12, ay: y + h * 0.50, bx: x + 44, by: y + h * 0.61, flash: 0 },
        { ax: x + w - 12, ay: y + h * 0.50, bx: x + w - 44, by: y + h * 0.61, flash: 0 }
      ];
    } else if (gimmick === 'whirlpool') {
      // Mundo 2: Center Sapphire Whirlpool vortex!
      state.whirlpool = { x: x + w * 0.5, y: y + h * 0.52, r: Math.max(46, w * 0.15) };
    } else if (gimmick === 'bricks') {
      // Mundo 3: Breakable Caramel Wall positioned cleanly if not yet spawned
      if (!state.bricksInit) {
        state.bricksInit = true;
        state.bricks = [];
        const cols = 4;
        const bw = (w - 64) / cols;
        const by = y + h * 0.45;
        for (let i = 0; i < cols; i++) {
          state.bricks.push({
            x: x + 32 + i * bw + 4,
            y: by,
            w: bw - 8,
            h: 18,
            hp: state.stage.idx >= 7 ? 3 : 2,
            maxHp: state.stage.idx >= 7 ? 3 : 2,
            flash: 0
          });
        }
      }
    } else if (gimmick === 'portals') {
      // Mundo 4: Linked Star Teleport Portals on left & right walls!
      state.portals = [
        { id: 0, x: x + 24, y: y + h * 0.51, r: 20, color: '#2ae8ff', targetIdx: 1, flash: 0 },
        { id: 1, x: x + w - 24, y: y + h * 0.51, r: 20, color: '#ff66ff', targetIdx: 0, flash: 0 }
      ];
    }

    state.enemies.forEach((en) => {
      en.baseX = clamp(en.baseX, x + 44, x + w - 44);
      en.y = clamp(en.y, y + 68, tbl.defenseY - 82);
    });
    if (state.captureBubble) {
      state.captureBubble.baseX = x + w * 0.5;
      state.captureBubble.y = y + h * 0.35;
    }
  }

  function showBanner(text, duration = 1.5) {
    eventBanner.textContent = text;
    eventBanner.classList.add('show');
    bannerTimer = duration;
  }

  function spawnParticles(x, y, color, count = 14, speed = 220) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = speed * (0.35 + Math.random() * 0.85);
      particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        r: 2.5 + Math.random() * 4, color, life: 0.34 + Math.random() * 0.34, maxLife: 0.68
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
        x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 90, vy: -120 - Math.random() * 80, life: 0.7
      });
    }
  }

  // --- Stage Start & Wave Spawning ---
  function startStage(stageIdx) {
    currentStageIdx = clamp(stageIdx, 0, ALL_STAGES.length - 1);
    const stage = ALL_STAGES[currentStageIdx];
    const world = WORLDS[stage.worldId];
    selectedWorldTab = world.id;

    const maxHearts = 3 + (meta.upgrades.vitality || 0);
    const totalWaves = stage.waves + (stage.boss ? 1 : 0);

    state = {
      stageIdx: currentStageIdx,
      stage,
      worldId: world.id,
      waveNum: 1,
      totalWaves,
      finished: false,
      score: 0,
      runCoins: 0,
      parriesLanded: 0,
      capturedStageCreature: false,
      combo: 0,
      comboTimer: 0,
      hearts: maxHearts,
      maxHearts,
      ballsLeft: 3,
      bridgeTimer: 6.5,
      doubleTimer: 0,
      hurtInvuln: 0,
      flipperStun: 0,
      barActiveTimer: 0,
      barCooldown: 0,
      dashCharge: MAX_DASH_CHARGES,
      superCharge: 40,
      // Entities
      balls: [],
      flippers: [],
      rails: [],
      bumpers: [],
      berryTarget: null,
      vines: [],
      whirlpool: null,
      bricks: [],
      bricksInit: false,
      portals: [],
      enemies: [],
      captureBubble: null,
      projectiles: [],
      reflectedShots: []
    };

    particles = [];
    floatingTexts = [];
    shockwaves = [];
    beams = [];
    coinDrops = [];
    dashDrag.active = false;
    dashDrag.isDragging = false;

    modalMap.classList.add('hidden');
    modalVictory.classList.add('hidden');
    modalGameOver.classList.add('hidden');

    layoutTableElements();
    spawnCurrentWave();
    launchMainBall();
    showBanner(`${world.name} • Fase ${stage.code}: ${stage.name}`, 1.8);
    updateHud();
  }

  function launchMainBall() {
    const { x, y, w, h } = tbl;
    const dir = Math.random() < 0.5 ? -1 : 1;
    state.balls.push({
      x: x + w * 0.5 + dir * 22,
      y: y + h * 0.65,
      vx: dir * (135 + Math.random() * 55),
      vy: -480,
      r: 10,
      isMini: false,
      ttl: 9999,
      cometTimer: 0,
      portalCd: 0,
      trail: []
    });
    state.bridgeTimer = Math.max(state.bridgeTimer, 5.5);
  }

  function spawnCurrentWave() {
    const world = WORLDS[state.worldId];
    const st = state.stage;
    const { x, y, w, h } = tbl;
    state.enemies = [];

    const isBossWave = st.boss && state.waveNum === state.totalWaves;
    if (isBossWave) {
      state.enemies.push({
        id: `boss_${Date.now()}`,
        isBoss: true,
        emoji: st.boss.emoji,
        name: st.boss.name,
        baseX: x + w * 0.5,
        x: x + w * 0.5,
        y: y + h * 0.30,
        r: Math.max(29, w * 0.088),
        hp: st.boss.hp,
        maxHp: st.boss.hp,
        phase: 0,
        patrolAmp: w * 0.21,
        patrolSpeed: 1.35,
        attackTimer: 1.6,
        telegraphTimer: 0,
        nextKind: 'reflect',
        stunTimer: 0,
        flash: 0
      });
      showBanner(`👑 CHEFE: ${st.boss.name.toUpperCase()}!`, 2.0);
      MagicAudio.seal(5);
    } else {
      const count = state.waveNum === 1 ? 2 : 3;
      const xs = count === 2 ? [0.30, 0.70] : [0.24, 0.50, 0.76];
      xs.forEach((rx, idx) => {
        const cr = world.creatures[(st.creatureIdx + idx) % world.creatures.length];
        const hp = st.hpBase + (state.waveNum - 1);
        state.enemies.push({
          id: `en_${Date.now()}_${idx}`,
          isBoss: false,
          emoji: cr.emoji,
          name: cr.name,
          baseX: x + w * rx,
          x: x + w * rx,
          y: y + h * (count === 3 && idx === 1 ? 0.25 : 0.31),
          r: Math.max(19, w * 0.058),
          hp, maxHp: hp,
          phase: idx * 2.1,
          patrolAmp: 20,
          patrolSpeed: 1.55 + idx * 0.15,
          attackTimer: 1.9 + idx * 1.4,
          telegraphTimer: 0,
          nextKind: idx === 0 ? 'reflect' : 'shatter',
          stunTimer: 0,
          flash: 0
        });
      });
    }
    updateHud();
  }

  // --- Streamlined Capture Phase ("Bolha de Captura!") ---
  function startStageCaptureMoment() {
    const world = WORLDS[state.worldId];
    const cr = world.creatures[state.stage.creatureIdx];
    state.projectiles = [];
    // Always grant +1 free Dash charge so player has a thrilling Dash snipe opportunity!
    addDashEnergy(1.0);
    state.bridgeTimer = Math.max(state.bridgeTimer, 7.5);
    state.captureBubble = {
      creature: cr,
      baseX: tbl.x + tbl.w * 0.5,
      x: tbl.x + tbl.w * 0.5,
      y: tbl.y + tbl.h * 0.34,
      r: Math.max(28, tbl.w * 0.085),
      phase: 0,
      timer: 7.5
    };
    showBanner(`✨ ACERTE A BOLHA PARA CAPTURAR ${cr.emoji} ${cr.name}!`, 2.4);
    MagicAudio.seal(4);
    updateHud();
  }

  function onCaptureBubbleHit() {
    if (!state.captureBubble) return;
    const cr = state.captureBubble.creature;
    const bx = state.captureBubble.x;
    const by = state.captureBubble.y;
    state.captureBubble = null;
    state.capturedStageCreature = true;

    const res = recordCatch(cr);
    addScore(1000, bx, by, '#ffe066');
    awardCoins(8, bx, by);
    spawnParticles(bx, by, '#ffd24c', 36, 300);
    spawnShockwave(bx, by, '#ffd24c', 120);
    triggerShake(9, 0.28);
    MagicAudio.jackpot();

    if (res.isNew) showBanner(`🎉 CAPTURADO! ${cr.emoji} ${cr.name} (NOVO!)`, 1.8);
    else if (res.evolved) showBanner(`⭐ ${cr.emoji} EVOLUIU PARA ${'★'.repeat(res.stars)}!`, 1.8);
    else showBanner(`✨ ${cr.emoji} CAPTURADO!`, 1.6);

    setTimeout(() => {
      if (state && !state.finished) completeStageVictory();
    }, 650);
  }

  // --- 3-Star Stage Victory Evaluation ---
  function computeLiveStars() {
    const s1 = true; // Victory star
    const s2 = state.ballsLeft >= 2;
    const s3 = state.capturedStageCreature || state.parriesLanded >= 3;
    return { s1, s2, s3, count: (s1 ? 1 : 0) + (s2 ? 1 : 0) + (s3 ? 1 : 0) };
  }

  function completeStageVictory() {
    if (state.finished) return;
    state.finished = true;

    const { s1, s2, s3, count } = computeLiveStars();
    const st = state.stage;
    const prevStars = meta.stageStars[st.code] || 0;
    if (count > prevStars) meta.stageStars[st.code] = count;

    if (st.idx + 1 > meta.unlockedStage && st.idx + 1 < ALL_STAGES.length) {
      meta.unlockedStage = st.idx + 1;
    }

    const totalReward = st.reward + count * 4;
    meta.coins += totalReward;
    saveMeta();
    MagicAudio.jackpot();

    document.getElementById('vic-stage-badge').textContent = `FASE ${st.code} CONCLUÍDA! 🏆`;
    document.getElementById('vic-stars').textContent = '⭐'.repeat(count) + '☆'.repeat(3 - count);
    document.getElementById('vic-title').textContent = count === 3 ? 'Perfeição Mágica!' : 'Fase Concluída!';
    const hasNext = st.idx + 1 < ALL_STAGES.length;
    document.getElementById('vic-subtitle').textContent = hasNext
      ? `Fase ${ALL_STAGES[st.idx + 1].code} desbloqueada!`
      : 'Você completou todos os 4 Mundos! 👑';

    document.getElementById('vic-star-list').innerHTML = `
      <li class="${s1 ? 'earned' : ''}"><span>${s1 ? '⭐' : '☆'}</span><span>Vencer a Fase ${st.code}</span></li>
      <li class="${s2 ? 'earned' : ''}"><span>${s2 ? '⭐' : '☆'}</span><span>Terminar com ≥2 Bolas restantes (${state.ballsLeft}/3)</span></li>
      <li class="${s3 ? 'earned' : ''}"><span>${s3 ? '⭐' : '☆'}</span><span>Capturar o Bicho da Fase ou 3+ Defesas (${state.parriesLanded} defesas)</span></li>
    `;

    document.getElementById('vic-score').textContent = state.score;
    document.getElementById('vic-coins').textContent = `+${totalReward} 🪙`;
    const btnNext = document.getElementById('btn-next-stage');
    btnNext.textContent = hasNext ? `▶ Fase ${ALL_STAGES[st.idx + 1].code}` : '🗺️ Ver Mapa Completo';

    modalVictory.classList.remove('hidden');
  }

  // --- 3-Type Projectile System ---
  function pickProjectileKind(isBoss) {
    const r = Math.random();
    if (isBoss) return r < 0.48 ? 'reflect' : (r < 0.80 ? 'shatter' : 'bonus');
    return r < 0.46 ? 'reflect' : (r < 0.76 ? 'shatter' : 'bonus');
  }

  function spawnProjectile(originX, originY, kind, ownerId = null, isBoss = false) {
    const { x, w, defenseY } = tbl;
    const tx = clamp(originX + (Math.random() - 0.5) * w * 0.42, x + 32, x + w - 32);
    const dx = tx - originX;
    const dy = defenseY - originY;
    const len = Math.hypot(dx, dy) || 1;
    const worldBoost = state.worldId * 14;
    const speed = kind === 'shatter' ? 225 + worldBoost : (kind === 'bonus' ? 166 : 192 + worldBoost);

    const bonusTypes = ['coins', 'super', 'berry', 'heart'];
    let bonusType = bonusTypes[Math.floor(Math.random() * bonusTypes.length)];
    if (bonusType === 'heart' && state.hearts >= state.maxHearts) bonusType = 'coins';

    state.projectiles.push({
      x: originX, y: originY,
      vx: (dx / len) * speed, vy: (dy / len) * speed,
      r: isBoss ? 12 : (kind === 'bonus' ? 11.5 : 10.5),
      kind, bonusType, ownerId, inZone: false, pulse: 0
    });
    if (kind !== 'bonus') MagicAudio.tick();
  }

  function isProjectileInDefenseZone(p) {
    const winMult = getParryWindowMultiplier();
    return p.y >= tbl.defenseY - 62 * winMult && p.y <= tbl.defenseY + 32 * winMult;
  }

  function triggerFullDefenseBar() {
    if (!state || isAnyModalOpen()) return false;
    if (state.barCooldown > 0) return false;
    state.barActiveTimer = 0.30 * getParryWindowMultiplier();

    const caught = state.projectiles.filter((p) => isProjectileInDefenseZone(p));
    if (caught.length > 0) {
      resolveDefenseBarHits(caught);
      return true;
    }
    state.barCooldown = 0.42;
    MagicAudio.tap();
    spawnShockwave(tbl.x + tbl.w * 0.5, tbl.defenseY, 'rgba(255,255,255,0.45)', 54);
    return false;
  }

  function resolveDefenseBarHits(caughtList) {
    state.barCooldown = 0;
    state.parriesLanded += caughtList.length;
    state.combo += caughtList.length;
    state.comboTimer = 3.5;
    hitStopTimer = 0.044;
    triggerShake(7, 0.18);

    const set = new Set(caughtList);
    state.projectiles = state.projectiles.filter((p) => !set.has(p));

    caughtList.forEach((p) => {
      if (p.kind === 'reflect') {
        const target = state.enemies.find((e) => e.id === p.ownerId) || state.enemies[0];
        const tx = target ? target.x : tbl.x + tbl.w * 0.5;
        const ty = target ? target.y : tbl.y + 80;
        const dx = tx - p.x;
        const dy = ty - p.y;
        const len = Math.hypot(dx, dy) || 1;
        state.reflectedShots.push({
          x: p.x, y: p.y, vx: (dx / len) * 790, vy: (dy / len) * 790,
          r: 11, targetId: target ? target.id : null, trail: []
        });
        addDashEnergy(0.65);
        addSuperEnergy(22);
        addScore(220, p.x, tbl.defenseY - 22, '#2ae8ff');
        spawnParticles(p.x, tbl.defenseY, '#2ae8ff', 18, 270);
        spawnShockwave(p.x, tbl.defenseY, '#2ae8ff', 80);
        MagicAudio.seal(4);
        showBanner('🛡️ REFLETIDO! +DASH & +SUPER!', 1.15);
      } else if (p.kind === 'shatter') {
        addDashEnergy(0.45);
        addSuperEnergy(18);
        addScore(180, p.x, tbl.defenseY - 22, '#e2a3ff');
        spawnParticles(p.x, tbl.defenseY, '#c77dff', 22, 260);
        spawnShockwave(p.x, tbl.defenseY, '#c77dff', 72);
        MagicAudio.burst();
        spawnFloat(p.x, tbl.defenseY - 38, '💥 DESTRUÍDO!', '#e2a3ff', 15);
      } else {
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

  // --- Super Power / Multiball ---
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
      state.doubleTimer = Math.max(state.doubleTimer, 12);
      addDashEnergy(1.0);
      [-0.32, 0.32].forEach((angOffset) => {
        const ang = -Math.PI * 0.5 + angOffset;
        state.balls.push({
          x: cx + angOffset * 40, y: cy,
          vx: Math.cos(ang) * 580, vy: Math.sin(ang) * 580,
          r: 8.8, isMini: true, ttl: 11, cometTimer: 0.5, portalCd: 0, trail: []
        });
      });
      showBanner('🎩 CARTOLA MULTIBALL ×3 + PONTOS ×2!', 1.9);
    } else {
      state.balls.push({
        x: cx, y: cy, vx: (Math.random() - 0.5) * 240, vy: -600,
        r: 9, isMini: true, ttl: 11, cometTimer: 0.6, portalCd: 0, trail: []
      });
      if (state.projectiles.length > 0) {
        const converted = state.projectiles.map((p) => ({ ...p, kind: p.kind === 'bonus' ? 'bonus' : 'reflect' }));
        resolveDefenseBarHits(converted);
      }
      state.enemies.forEach((en) => {
        en.stunTimer = Math.max(en.stunTimer, 3.2);
        damageEnemy(en, 3, 'super', en.x, en.y);
      });
      showBanner('🐱 TEMPESTADE ASTRAL! MULTIBALL + ATORDOAR!', 1.9);
    }
    updateHud();
  }

  function damageEnemy(en, rawDmg, source, hitX, hitY) {
    if (!en || en.hp <= 0) return;
    let mult = getDamageMultiplier();
    if (en.stunTimer > 0) mult *= 2.0;
    if (source === 'dash') mult *= HEROES[meta.hero].dashMult;

    const dmg = Math.max(1, Math.round(rawDmg * mult));
    en.hp -= dmg;
    en.flash = 1.0;
    state.combo += 1;
    state.comboTimer = 3.2;

    const isCrit = en.stunTimer > 0 || source === 'parry' || source === 'dash';
    spawnFloat(hitX, hitY - en.r - 6, isCrit ? `💥 -${dmg}!` : `-${dmg}`, isCrit ? '#2ae8ff' : '#fff', isCrit ? 18 : 14);
    spawnParticles(hitX, hitY, isCrit ? '#2ae8ff' : '#ffd24c', isCrit ? 16 : 9, 230);
    addScore(en.isBoss ? 140 * dmg : 80 * dmg);

    if (source === 'ball') {
      MagicAudio.pegHit(Math.min(9, state.combo));
      addDashEnergy(0.14);
      addSuperEnergy(6);
    }

    if (en.hp <= 0) {
      awardCoins(en.isBoss ? 10 : 3, en.x, en.y);
      addSuperEnergy(en.isBoss ? 30 : 14);
      spawnParticles(en.x, en.y, '#ffd24c', en.isBoss ? 34 : 20, 280);
      spawnShockwave(en.x, en.y, '#ffd24c', en.isBoss ? 110 : 70);
      triggerShake(en.isBoss ? 10 : 6, en.isBoss ? 0.3 : 0.16);
      MagicAudio.seal(en.isBoss ? 5 : 3);
      state.enemies = state.enemies.filter((e) => e.id !== en.id);

      if (state.enemies.length === 0) {
        if (state.waveNum < state.totalWaves) {
          state.waveNum += 1;
          setTimeout(() => {
            if (state && !state.finished && state.ballsLeft > 0) spawnCurrentWave();
          }, 550);
        } else {
          // Final wave cleared -> trigger streamlined Capture Bubble moment!
          startStageCaptureMoment();
        }
      }
    }
  }

  // --- Drag Dash & Full Defense Bar Touch ---
  function getMainBall() { return state.balls.find((b) => !b.isMini) || state.balls[0] || null; }
  function isPointInDefenseBar(py) { return py >= tbl.defenseY - 76 && py <= tbl.defenseY + 56; }

  function onCanvasPointerDown(e) {
    MagicAudio.unlock();
    if (!state || isAnyModalOpen()) return;
    e.preventDefault();

    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const inBar = isPointInDefenseBar(py);

    // Instant zero-latency full-width Defense Bar tap when a projectile is near/in the bar!
    if (inBar && state.projectiles.some((p) => p.y >= tbl.defenseY - 98)) {
      triggerFullDefenseBar();
      return;
    }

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
      if (state.dashCharge >= 1.0) {
        const ball = getMainBall();
        const dx = dashDrag.currX - dashDrag.startX;
        const dy = dashDrag.currY - dashDrag.startY;
        const len = Math.hypot(dx, dy);
        if (ball && len >= 15) {
          state.dashCharge = Math.max(0, state.dashCharge - 1.0);
          const nx = dx / len;
          const ny = dy / len;
          ball.vx = nx * 820;
          ball.vy = ny * 820;
          ball.cometTimer = 0.72;
          beams.push({ ax: ball.x, ay: ball.y, bx: ball.x + nx * 130, by: ball.y + ny * 130, color: '#2ae8ff', life: 0.25, maxLife: 0.25 });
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
      triggerFullDefenseBar();
    }
    dashDrag.isDragging = false;
  }

  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const abLenSq = abx * abx + aby * aby || 1;
    const t = clamp(((px - ax) * abx + (py - ay) * aby) / abLenSq, 0, 1);
    return { x: ax + abx * t, y: ay + aby * t, t };
  }

  function onPlayerHitByProjectile(p) {
    if (p.kind === 'bonus' || state.hurtInvuln > 0) return;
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
        triggerDefeat();
        return;
      }
      state.hearts = state.maxHearts;
      state.bridgeTimer = 5.0;
      showBanner('💔 ESCUDO QUEBROU! -1 BOLA', 1.6);
    }
    updateHud();
  }

  function triggerDefeat() {
    state.finished = true;
    MagicAudio.gameover();
    document.getElementById('go-title').textContent = `Fase ${state.stage.code} — Quase lá!`;
    document.getElementById('go-subtitle').textContent = `+${state.runCoins}🪙 coletadas • Tente de novo ou melhore na Oficina!`;
    document.getElementById('go-score').textContent = state.score;
    document.getElementById('go-parries').textContent = state.parriesLanded;
    modalGameOver.classList.remove('hidden');
  }

  // --- Main Physics Step ---
  function stepPhysics(rawDt) {
    if (!state || state.finished || isAnyModalOpen()) return;

    if (hitStopTimer > 0) { hitStopTimer = Math.max(0, hitStopTimer - rawDt); return; }

    const isAimingDash = dashDrag.active && dashDrag.isDragging && state.dashCharge >= 1.0;
    const dt = isAimingDash ? rawDt * 0.22 : rawDt;

    if (state.bridgeTimer > 0) state.bridgeTimer = Math.max(0, state.bridgeTimer - dt);
    if (state.doubleTimer > 0) state.doubleTimer = Math.max(0, state.doubleTimer - dt);
    if (state.hurtInvuln > 0) state.hurtInvuln = Math.max(0, state.hurtInvuln - dt);
    if (state.flipperStun > 0) state.flipperStun = Math.max(0, state.flipperStun - dt);
    if (state.barActiveTimer > 0) state.barActiveTimer = Math.max(0, state.barActiveTimer - dt);
    if (state.barCooldown > 0) state.barCooldown = Math.max(0, state.barCooldown - dt);
    if (state.comboTimer > 0) { state.comboTimer -= dt; if (state.comboTimer <= 0) state.combo = 0; }

    if (state.barActiveTimer > 0) {
      const autoCaught = state.projectiles.filter((p) => isProjectileInDefenseZone(p));
      if (autoCaught.length > 0) resolveDefenseBarHits(autoCaught);
    }

    state.bumpers.forEach((b) => { if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3.8); });
    state.vines.forEach((v) => { if (v.flash > 0) v.flash = Math.max(0, v.flash - dt * 4); });
    state.bricks.forEach((br) => { if (br.flash > 0) br.flash = Math.max(0, br.flash - dt * 4); });
    state.portals.forEach((pt) => { if (pt.flash > 0) pt.flash = Math.max(0, pt.flash - dt * 4); });
    if (state.berryTarget.flash > 0) state.berryTarget.flash = Math.max(0, state.berryTarget.flash - dt * 3.5);

    // Streamlined Capture Bubble movement & timer
    if (state.captureBubble) {
      const cb = state.captureBubble;
      cb.phase += dt * 2.2;
      cb.x = cb.baseX + Math.sin(cb.phase) * (tbl.w * 0.22);
      cb.timer -= dt;
      if (cb.timer <= 0) {
        state.captureBubble = null;
        completeStageVictory();
        return;
      }
    }

    // Enemies AI
    state.enemies.forEach((en) => {
      if (en.flash > 0) en.flash = Math.max(0, en.flash - dt * 4);
      if (en.stunTimer > 0) { en.stunTimer = Math.max(0, en.stunTimer - dt); return; }
      en.phase += dt * en.patrolSpeed;
      en.x = en.baseX + Math.sin(en.phase) * en.patrolAmp;

      if (en.telegraphTimer > 0) {
        en.telegraphTimer -= dt;
        if (en.telegraphTimer <= 0) {
          spawnProjectile(en.x, en.y + en.r * 0.65, en.nextKind, en.id, en.isBoss);
          if (en.isBoss && Math.random() < 0.45) {
            spawnProjectile(en.x + (Math.random() < 0.5 ? -26 : 26), en.y + en.r * 0.5, en.nextKind === 'reflect' ? 'shatter' : 'bonus', en.id, true);
          }
          en.attackTimer = (en.isBoss ? 2.4 : 3.2) + Math.random() * 1.0;
          en.nextKind = pickProjectileKind(en.isBoss);
        }
      } else {
        en.attackTimer -= dt;
        if (en.attackTimer <= 0) en.telegraphTimer = 0.90;
      }
    });

    // Descending Projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.pulse += dt * 12;
      p.inZone = isProjectileInDefenseZone(p);
      if (p.y >= tbl.defenseY + 34) {
        state.projectiles.splice(i, 1);
        onPlayerHitByProjectile(p);
        if (!state || state.finished) return;
      }
    }

    // Reflected Homing Bolts
    for (let i = state.reflectedShots.length - 1; i >= 0; i--) {
      const rs = state.reflectedShots[i];
      const tgt = state.enemies.find((e) => e.id === rs.targetId) || state.enemies[0];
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
      for (const en of state.enemies) {
        if (dist(rs.x, rs.y, en.x, en.y) <= rs.r + en.r + 6) {
          en.stunTimer = Math.max(en.stunTimer, meta.hero === 'cat' ? 3.2 : 2.6);
          en.telegraphTimer = 0;
          damageEnemy(en, 4, 'parry', rs.x, rs.y);
          spawnFloat(en.x, en.y + en.r + 14, '⚡ ATORDOADO!', '#2ae8ff', 13);
          hit = true;
          break;
        }
      }
      if (hit || rs.y < tbl.y - 24 || rs.y > tbl.y + tbl.h + 24) state.reflectedShots.splice(i, 1);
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
        if (ball.portalCd > 0) ball.portalCd = Math.max(0, ball.portalCd - subDt);

        // WORLD 2 GIMMICK: Sapphire Whirlpool curves & slingshots the pinball!
        if (state.whirlpool) {
          const wp = state.whirlpool;
          const dx = wp.x - ball.x;
          const dy = wp.y - ball.y;
          const d = Math.hypot(dx, dy);
          if (d < wp.r && d > 4) {
            const nx = dx / d;
            const ny = dy / d;
            // Tangential swirl + gentle upward slingshot!
            const tx = -ny;
            const ty = nx;
            const swirl = 720 * (1 - d / wp.r);
            ball.vx += (tx * swirl + nx * 160) * subDt;
            ball.vy += (ty * swirl - 220) * subDt;
          }
        }

        ball.vy += gravity * (ball.cometTimer > 0 ? 0.25 : 1.0) * subDt;

        const maxSpd = ball.cometTimer > 0 ? 920 : 740;
        const spd = Math.hypot(ball.vx, ball.vy);
        if (spd > maxSpd) { ball.vx = (ball.vx / spd) * maxSpd; ball.vy = (ball.vy / spd) * maxSpd; }

        ball.x += ball.vx * subDt;
        ball.y += ball.vy * subDt;

        // Walls
        const minX = tbl.x + ball.r + 3;
        const maxX = tbl.x + tbl.w - ball.r - 3;
        const minY = tbl.y + ball.r + 3;
        if (ball.x < minX) { ball.x = minX; ball.vx = Math.abs(ball.vx) * 0.88; }
        if (ball.x > maxX) { ball.x = maxX; ball.vx = -Math.abs(ball.vx) * 0.88; }
        if (ball.y < minY) { ball.y = minY; ball.vy = Math.abs(ball.vy) * 0.88; }

        // Magic Bridge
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
          if (d < ball.r + 5 && d > 0.0001) {
            const nx = dx / d; const ny = dy / d;
            ball.x = cp.x + nx * (ball.r + 5);
            ball.y = cp.y + ny * (ball.r + 5);
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) { ball.vx -= 1.82 * vn * nx; ball.vy -= 1.82 * vn * ny; }
          }
        }

        // WORLD 1 GIMMICK: Elastic Vines Slingshots!
        for (const v of state.vines) {
          const cp = closestPointOnSegment(ball.x, ball.y, v.ax, v.ay, v.bx, v.by);
          const dx = ball.x - cp.x;
          const dy = ball.y - cp.y;
          const d = Math.hypot(dx, dy);
          if (d < ball.r + 7 && d > 0.0001) {
            const nx = dx / d; const ny = dy / d;
            ball.x = cp.x + nx * (ball.r + 7);
            ball.y = cp.y + ny * (ball.r + 7);
            ball.vx = nx * 460;
            ball.vy = Math.min(-460, ny * 520);
            v.flash = 1.0;
            addScore(40, cp.x, cp.y, '#2fd67b');
            addDashEnergy(0.08);
            MagicAudio.pegHit(3);
            spawnParticles(cp.x, cp.y, '#2fd67b', 8, 160);
          }
        }

        // WORLD 3 GIMMICK: Breakable Caramel Wall Bricks!
        for (let ki = state.bricks.length - 1; ki >= 0; ki--) {
          const br = state.bricks[ki];
          const cx = clamp(ball.x, br.x, br.x + br.w);
          const cy = clamp(ball.y, br.y, br.y + br.h);
          const dx = ball.x - cx;
          const dy = ball.y - cy;
          const d = Math.hypot(dx, dy);
          if (d < ball.r && (!br._cd || br._cd <= 0)) {
            br._cd = 0.14;
            const nx = d > 0.0001 ? dx / d : 0;
            const ny = d > 0.0001 ? dy / d : (ball.vy > 0 ? -1 : 1);
            ball.x = cx + nx * (ball.r + 1);
            ball.y = cy + ny * (ball.r + 1);
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) { ball.vx -= 1.9 * vn * nx; ball.vy -= 1.9 * vn * ny; }

            br.hp -= ball.cometTimer > 0 ? 3 : 1;
            br.flash = 1.0;
            MagicAudio.pegHit(4);
            if (br.hp <= 0) {
              spawnParticles(br.x + br.w / 2, br.y + br.h / 2, '#ff9f1c', 16, 220);
              awardCoins(2, br.x + br.w / 2, br.y);
              addScore(120, br.x + br.w / 2, br.y, '#ffbe55');
              addSuperEnergy(8);
              state.bricks.splice(ki, 1);
            }
          }
        }

        // WORLD 4 GIMMICK: Linked Star Teleport Portals!
        if (ball.portalCd <= 0 && state.portals.length === 2) {
          for (const pt of state.portals) {
            if (dist(ball.x, ball.y, pt.x, pt.y) < pt.r + ball.r * 0.5) {
              const dest = state.portals[pt.targetIdx];
              ball.x = dest.x + (dest.id === 0 ? 22 : -22);
              ball.y = dest.y;
              ball.vx = (dest.id === 0 ? 1 : -1) * Math.max(380, Math.abs(ball.vx) * 1.2);
              ball.vy = Math.min(-260, ball.vy * 1.15);
              ball.portalCd = 0.45;
              pt.flash = 1.0;
              dest.flash = 1.0;
              spawnShockwave(pt.x, pt.y, pt.color, 55);
              spawnShockwave(dest.x, dest.y, dest.color, 65);
              addScore(75, dest.x, dest.y - 18, dest.color);
              MagicAudio.place();
              break;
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
          if (d < ball.r + f.r && d > 0.0001) {
            const nx = dx / d; const ny = dy / d;
            ball.x = cp.x + nx * (ball.r + f.r);
            ball.y = cp.y + ny * (ball.r + f.r);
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

        // Bumpers
        for (const b of state.bumpers) {
          const dx = ball.x - b.x;
          const dy = ball.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d < ball.r + b.r && d > 0.0001) {
            const nx = dx / d; const ny = dy / d;
            ball.x = b.x + nx * (ball.r + b.r);
            ball.y = b.y + ny * (ball.r + b.r);
            const kick = Math.max(410, Math.hypot(ball.vx, ball.vy) * 1.05);
            ball.vx = nx * kick; ball.vy = ny * kick;
            b.flash = 1.0;
            addScore(55, b.x, b.y - b.r, '#ffe066');
            addDashEnergy(0.11);
            addSuperEnergy(5);
            MagicAudio.pegHit(Math.min(9, state.combo));
            spawnParticles(b.x + nx * b.r, b.y + ny * b.r, WORLDS[state.worldId].accent, 8, 160);
          }
        }

        // Berry ×2 Target
        {
          const bt = state.berryTarget;
          const d = dist(ball.x, ball.y, bt.x, bt.y);
          if (d < ball.r + bt.r && (!bt._cd || bt._cd <= 0)) {
            bt._cd = 0.25; bt.flash = 1.0;
            ball.vx = ((ball.x - bt.x) / (d || 1)) * 420;
            ball.vy = ((ball.y - bt.y) / (d || 1)) * 420;
            bt.hits += 1;
            addScore(90, bt.x, bt.y - bt.r, '#ff99cc');
            if (bt.hits >= 2) {
              bt.hits = 0; state.doubleTimer = 14; addSuperEnergy(15);
              MagicAudio.upgrade(); showBanner('🍓 FRUTA MÁGICA! PONTOS ×2 (14s)!', 1.5);
            } else {
              MagicAudio.coin(); spawnFloat(bt.x, bt.y - bt.r - 8, '🍓 1/2', '#ffccd9', 13);
            }
          }
        }

        // Capture Bubble Hit!
        if (state.captureBubble) {
          const cb = state.captureBubble;
          if (dist(ball.x, ball.y, cb.x, cb.y) < ball.r + cb.r + 4) {
            onCaptureBubbleHit();
            break;
          }
        }

        // Enemies & Boss Collision
        for (let ei = state.enemies.length - 1; ei >= 0; ei--) {
          const en = state.enemies[ei];
          const dx = ball.x - en.x;
          const dy = ball.y - en.y;
          const d = Math.hypot(dx, dy);
          if (d < ball.r + en.r && d > 0.0001) {
            const nx = dx / d; const ny = dy / d;
            const isComet = ball.cometTimer > 0;
            ball.x = en.x + nx * (ball.r + en.r);
            ball.y = en.y + ny * (ball.r + en.r);
            const kick = isComet ? 480 : Math.max(380, Math.hypot(ball.vx, ball.vy) * 1.03);
            ball.vx = nx * kick; ball.vy = ny * kick;
            if (!en._hitCd || en._hitCd <= 0) {
              en._hitCd = 0.14;
              damageEnemy(en, isComet ? 3.5 : 1.5, isComet ? 'dash' : 'ball', ball.x, ball.y);
              if (isComet) { triggerShake(8, 0.2); ball.cometTimer = 0.08; }
            }
          }
        }
      }

      if (state.berryTarget._cd > 0) state.berryTarget._cd -= subDt;
      state.bricks.forEach((br) => { if (br._cd > 0) br._cd -= subDt; });
      state.enemies.forEach((en) => { if (en._hitCd > 0) en._hitCd -= subDt; });
    }

    // Trails & Drain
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
          if (state.ballsLeft <= 0) { triggerDefeat(); return; }
          showBanner(`🔮 BOLA PERDIDA! Restam ${state.ballsLeft}`, 1.4);
          launchMainBall();
        }
      }
    }

    updateHud();
  }

  function updateVfx(dt) {
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) eventBanner.classList.remove('show'); }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const f = floatingTexts[i]; f.y += f.vy * dt; f.life -= dt;
      if (f.life <= 0) floatingTexts.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i]; sw.life -= dt;
      sw.r = 10 + (sw.maxR - 10) * (1 - sw.life / sw.maxLife);
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }
    for (let i = beams.length - 1; i >= 0; i--) { beams[i].life -= dt; if (beams[i].life <= 0) beams.splice(i, 1); }
    for (let i = coinDrops.length - 1; i >= 0; i--) {
      const c = coinDrops[i]; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 380 * dt; c.life -= dt;
      if (c.life <= 0) coinDrops.splice(i, 1);
    }
  }

  // --- HUD Update ---
  function updateHud() {
    if (!state) return;
    hudStageCode.textContent = state.stage.code;
    scoreValEl.textContent = state.score;

    const live = computeLiveStars();
    hudStarsLive.textContent = '★'.repeat(live.count) + '☆'.repeat(3 - live.count);

    missionTag.classList.remove('catch', 'boss');
    statusBanner.classList.remove('urgent');

    if (state.captureBubble) {
      missionTag.textContent = 'CAPTURAR!';
      missionTag.classList.add('catch');
      statusBanner.classList.add('urgent');
      missionText.textContent = `Acerte a Bolha de ${state.captureBubble.creature.emoji} (${Math.ceil(state.captureBubble.timer)}s)`;
      missionFill.style.width = `${clamp((state.captureBubble.timer / 7.5) * 100, 0, 100)}%`;
      missionPct.textContent = `${Math.ceil(state.captureBubble.timer)}s`;
    } else if (state.enemies.some((e) => e.isBoss)) {
      const boss = state.enemies.find((e) => e.isBoss);
      missionTag.textContent = 'CHEFE 👑';
      missionTag.classList.add('boss');
      statusBanner.classList.add('urgent');
      missionText.textContent = `${boss.emoji} ${boss.name} — Rebata & Dash!`;
      missionFill.style.width = `${clamp((boss.hp / boss.maxHp) * 100, 0, 100)}%`;
      missionPct.textContent = `${Math.max(0, boss.hp)} HP`;
    } else {
      missionTag.textContent = `FASE ${state.stage.code}`;
      missionText.textContent = `${WORLDS[state.worldId].name} • ${state.stage.name}`;
      missionFill.style.width = `${clamp(((state.waveNum - 1) / state.totalWaves) * 100 + 20, 0, 100)}%`;
      missionPct.textContent = `Onda ${state.waveNum}/${state.totalWaves}`;
    }

    if (state.doubleTimer > 0) {
      multBadge.textContent = `×2 ${Math.ceil(state.doubleTimer)}s`;
      multBadge.classList.remove('hidden');
    } else if (state.combo >= 3) {
      multBadge.textContent = `🔥${state.combo}`;
      multBadge.classList.remove('hidden');
    } else {
      multBadge.classList.add('hidden');
    }

    let hStr = '';
    for (let i = 0; i < state.maxHearts; i++) hStr += i < state.hearts ? '❤️' : '🖤';
    heartsBar.textContent = hStr;
    ballsBar.textContent = '🔮'.repeat(Math.max(0, state.ballsLeft));

    dashFill.style.width = `${clamp((state.dashCharge / MAX_DASH_CHARGES) * 100, 0, 100)}%`;
    dashTxt.textContent = `${Math.floor(state.dashCharge)}/2`;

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
  function draw() {
    if (!state) return;
    const { x, y, w, h, cw, ch, fy, defenseY } = tbl;
    const world = WORLDS[state.worldId];

    ctx.save();
    if (shakeTimer > 0) {
      const mag = shakeAmp * (shakeTimer / 0.24);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const bg = ctx.createLinearGradient(0, 0, 0, ch);
    bg.addColorStop(0, world.bg1);
    bg.addColorStop(0.55, world.bg2);
    bg.addColorStop(1, world.bg3);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let i = 0; i < 16; i++) {
      const sx = x + ((i * 79) % Math.max(1, Math.floor(w - 20))) + 10;
      const sy = y + ((i * 113 + Math.floor(animTime * 10)) % Math.max(1, Math.floor(h - 40))) + 10;
      ctx.beginPath(); ctx.arc(sx, sy, (i % 3) + 1.2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255, 210, 76, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);

    // --- Render World-Specific Gimmicks ---
    // Mundo 2: Whirlpool
    if (state.whirlpool) {
      const wp = state.whirlpool;
      ctx.save();
      ctx.translate(wp.x, wp.y);
      ctx.rotate(animTime * 2.8);
      for (let ring = 0; ring < 3; ring++) {
        ctx.strokeStyle = `rgba(50, 210, 219, ${0.42 - ring * 0.1})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, wp.r * (0.38 + ring * 0.28), ring * 1.4, ring * 1.4 + Math.PI * 1.35);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(50, 210, 219, 0.14)';
      ctx.beginPath(); ctx.arc(0, 0, wp.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Mundo 1: Elastic Vine Slingshots
    state.vines.forEach((v) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = v.flash > 0.1 ? '#ffffff' : '#2fd67b';
      ctx.lineWidth = 10 + v.flash * 4;
      ctx.beginPath(); ctx.moveTo(v.ax, v.ay); ctx.lineTo(v.bx, v.by); ctx.stroke();
      ctx.strokeStyle = '#c8ffdc';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(v.ax, v.ay); ctx.lineTo(v.bx, v.by); ctx.stroke();
      ctx.restore();
    });

    // Mundo 3: Breakable Caramel Wall Bricks
    state.bricks.forEach((br) => {
      ctx.save();
      ctx.fillStyle = br.flash > 0.15 ? '#ffffff' : (br.hp >= 2 ? '#ff9f1c' : '#ff5688');
      ctx.beginPath();
      ctx.roundRect(br.x, br.y, br.w, br.h, 6);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffe999';
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px Fredoka, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🍬'.repeat(Math.min(2, br.hp)), br.x + br.w / 2, br.y + br.h / 2 + 1);
      ctx.restore();
    });

    // Mundo 4: Linked Star Portals
    state.portals.forEach((pt) => {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(animTime * (pt.id === 0 ? 3 : -3));
      ctx.fillStyle = 'rgba(20, 6, 46, 0.85)';
      ctx.beginPath(); ctx.arc(0, 0, pt.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 4 + pt.flash * 3;
      ctx.setLineDash([8, 5]);
      ctx.beginPath(); ctx.arc(0, 0, pt.r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🌀', 0, 1);
      ctx.restore();
    });

    // Full-Width Defense Bar
    drawDefenseBar(x, w, defenseY);

    // Magic Bridge
    if (state.bridgeTimer > 0) {
      const alpha = state.bridgeTimer < 1.5 ? 0.35 + 0.5 * Math.abs(Math.sin(animTime * 14)) : 0.85;
      ctx.save();
      ctx.strokeStyle = `rgba(42, 232, 255, ${alpha})`;
      ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + w * 0.24, fy + 22); ctx.lineTo(x + w * 0.76, fy + 22); ctx.stroke();
      ctx.restore();
    }

    // Rails
    ctx.lineCap = 'round';
    state.rails.forEach((r) => {
      ctx.strokeStyle = '#ffd24c'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(r.ax, r.ay); ctx.lineTo(r.bx, r.by); ctx.stroke();
      ctx.strokeStyle = '#fff5cc'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(r.ax, r.ay); ctx.lineTo(r.bx, r.by); ctx.stroke();
    });

    // Bumpers
    state.bumpers.forEach((b) => {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(1 + b.flash * 0.22, 1 + b.flash * 0.22);
      const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, b.r);
      g.addColorStop(0, '#fff7d6'); g.addColorStop(0.55, b.flash > 0.1 ? '#fff' : world.accent); g.addColorStop(1, '#311052');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#ffd24c'; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Fredoka, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', 0, 1);
      ctx.restore();
    });

    // Berry Target
    {
      const bt = state.berryTarget;
      ctx.save();
      ctx.translate(bt.x, bt.y);
      ctx.scale(1 + bt.flash * 0.2, 1 + bt.flash * 0.2);
      ctx.fillStyle = state.doubleTimer > 0 ? '#ff477e' : 'rgba(92, 18, 62, 0.88)';
      ctx.beginPath(); ctx.arc(0, 0, bt.r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = bt.hits > 0 || state.doubleTimer > 0 ? '#ffd24c' : '#ff99bb'; ctx.stroke();
      ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🍓', 0, 1);
      ctx.restore();
    }

    // Streamlined Capture Bubble!
    if (state.captureBubble) {
      const cb = state.captureBubble;
      const pulse = 1 + 0.08 * Math.sin(animTime * 12);
      ctx.save();
      ctx.translate(cb.x, cb.y);
      ctx.scale(pulse, pulse);

      ctx.strokeStyle = '#ffd24c';
      ctx.lineWidth = 4;
      ctx.setLineDash([9, 5]);
      ctx.beginPath(); ctx.arc(0, 0, cb.r + 10, animTime * 3, animTime * 3 + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      const bgB = ctx.createRadialGradient(-6, -6, 3, 0, 0, cb.r);
      bgB.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      bgB.addColorStop(0.55, 'rgba(255, 210, 76, 0.72)');
      bgB.addColorStop(1, 'rgba(42, 232, 255, 0.55)');
      ctx.fillStyle = bgB;
      ctx.beginPath(); ctx.arc(0, 0, cb.r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();

      ctx.font = `${Math.round(cb.r * 1.15)}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(cb.creature.emoji, 0, 2);

      ctx.fillStyle = '#fff7cc';
      ctx.font = '700 11px Fredoka, sans-serif';
      ctx.fillText('✨ ACERTE P/ CAPTURAR!', 0, -cb.r - 16);
      ctx.restore();
    }

    // Enemies & Bosses
    state.enemies.forEach((en) => drawCombatEntity(en, en.isBoss, defenseY));

    // Beams
    beams.forEach((bm) => {
      const a = bm.life / bm.maxLife;
      ctx.save(); ctx.strokeStyle = bm.color; ctx.globalAlpha = a * 0.85; ctx.lineWidth = 9 * a; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bm.ax, bm.ay); ctx.lineTo(bm.bx, bm.by); ctx.stroke(); ctx.restore();
    });

    // Projectiles & Reflected Bolts
    state.projectiles.forEach((p) => drawProjectile(p));
    state.reflectedShots.forEach((rs) => {
      for (let i = 0; i < rs.trail.length; i++) {
        const t = rs.trail[i]; const a = (i + 1) / rs.trail.length;
        ctx.fillStyle = `rgba(42, 232, 255, ${a * 0.55})`;
        ctx.beginPath(); ctx.arc(t.x, t.y, rs.r * a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(rs.x, rs.y, rs.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2ae8ff'; ctx.lineWidth = 3; ctx.stroke();
    });

    // Flippers
    state.flippers.forEach((f) => {
      const tipX = f.px + Math.cos(f.angle) * f.len;
      const tipY = f.py + Math.sin(f.angle) * f.len;
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = state.flipperStun > 0 ? '#9c7ab8' : '#ffd24c'; ctx.lineWidth = f.r * 2.1;
      ctx.beginPath(); ctx.moveTo(f.px, f.py); ctx.lineTo(tipX, tipY); ctx.stroke();
      ctx.strokeStyle = '#fff6cf'; ctx.lineWidth = f.r * 0.85;
      ctx.beginPath(); ctx.moveTo(f.px, f.py); ctx.lineTo(tipX, tipY); ctx.stroke();
      ctx.fillStyle = '#ff6b35'; ctx.beginPath(); ctx.arc(f.px, f.py, f.r * 0.65, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // Pinballs
    state.balls.forEach((ball) => {
      for (let i = 0; i < ball.trail.length; i++) {
        const pt = ball.trail[i]; const a = (i + 1) / ball.trail.length;
        ctx.fillStyle = pt.comet ? `rgba(42, 232, 255, ${a * 0.65})` : (ball.isMini ? `rgba(255, 224, 102, ${a * 0.48})` : `rgba(255, 255, 255, ${a * 0.36})`);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, ball.r * (0.4 + 0.6 * a), 0, Math.PI * 2); ctx.fill();
      }
      const g = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, ball.r);
      if (ball.cometTimer > 0) { g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#2ae8ff'); g.addColorStop(1, '#3c096c'); }
      else if (ball.isMini) { g.addColorStop(0, '#fffce0'); g.addColorStop(0.6, '#ffd24c'); g.addColorStop(1, '#d47300'); }
      else { g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#ffe082'); g.addColorStop(1, '#ff7b29'); }
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
    });

    // Drag Comet Dash Arrow
    if (dashDrag.active && dashDrag.isDragging && state.dashCharge >= 1.0) {
      const ball = getMainBall();
      if (ball) {
        const dx = dashDrag.currX - dashDrag.startX;
        const dy = dashDrag.currY - dashDrag.startY;
        const len = Math.hypot(dx, dy) || 1;
        const nx = dx / len; const ny = dy / len;
        const arrowLen = Math.min(135, Math.max(55, len * 1.15));
        const endX = ball.x + nx * arrowLen;
        const endY = ball.y + ny * arrowLen;

        ctx.save();
        ctx.fillStyle = 'rgba(18, 6, 40, 0.25)'; ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#2ae8ff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.setLineDash([10, 7]);
        ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(endX, endY); ctx.stroke();
        ctx.setLineDash([]);
        ctx.translate(endX, endY); ctx.rotate(Math.atan2(ny, nx));
        ctx.fillStyle = '#ffd24c';
        ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    // VFX
    shockwaves.forEach((sw) => {
      ctx.save(); ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1); ctx.strokeStyle = sw.color; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    });
    coinDrops.forEach((c) => {
      ctx.fillStyle = '#ffd24c'; ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
    });
    particles.forEach((p) => {
      ctx.save(); ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    });
    floatingTexts.forEach((f) => {
      ctx.save(); ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
      ctx.font = `700 ${f.size}px Fredoka, sans-serif`; ctx.textAlign = 'center';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(28, 6, 48, 0.88)'; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y); ctx.restore();
    });

    ctx.restore();
  }

  function drawCombatEntity(en, isBoss, defenseY) {
    if (en.telegraphTimer > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(animTime * 28);
      const col = en.nextKind === 'bonus' ? `rgba(255,210,76,${0.45 + pulse * 0.45})`
        : (en.nextKind === 'shatter' ? `rgba(199,125,255,${0.45 + pulse * 0.45})` : `rgba(255,56,108,${0.45 + pulse * 0.45})`);
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(en.x, en.y + en.r); ctx.lineTo(en.x, defenseY); ctx.stroke();
      ctx.setLineDash([]); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(en.x, en.y, en.r + 6 + pulse * 5, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    ctx.save();
    ctx.translate(en.x, en.y);
    ctx.scale(1 + en.flash * 0.16, 1 + en.flash * 0.16);
    const g = ctx.createRadialGradient(-5, -6, 3, 0, 0, en.r);
    if (en.stunTimer > 0) { g.addColorStop(0, '#c8ffff'); g.addColorStop(0.6, '#22b8e6'); g.addColorStop(1, '#0d4f7a'); }
    else if (isBoss) { g.addColorStop(0, '#ffe89c'); g.addColorStop(0.5, '#ff477e'); g.addColorStop(1, '#5c0a33'); }
    else { g.addColorStop(0, '#fff3cf'); g.addColorStop(0.55, '#9d4edd'); g.addColorStop(1, '#3b1066'); }
    ctx.fillStyle = en.flash > 0.25 ? '#fff' : g;
    ctx.beginPath(); ctx.arc(0, 0, en.r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = isBoss ? 4 : 2.6; ctx.strokeStyle = en.stunTimer > 0 ? '#2ae8ff' : '#ffd24c'; ctx.stroke();
    ctx.font = `${Math.round(en.r * 1.12)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(en.emoji, 0, 2);

    if (en.telegraphTimer > 0) {
      ctx.fillStyle = en.nextKind === 'bonus' ? '#f59b00' : (en.nextKind === 'shatter' ? '#9d4edd' : '#ff2a5f');
      ctx.beginPath(); ctx.arc(en.r * 0.72, -en.r * 0.72, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Fredoka, sans-serif';
      ctx.fillText(en.nextKind === 'bonus' ? '★' : '!', en.r * 0.72, -en.r * 0.72 + 1);
    }
    ctx.restore();

    const barW = isBoss ? 82 : 38;
    const barH = isBoss ? 8 : 5;
    const bx = en.x - barW / 2;
    const by = en.y - en.r - (isBoss ? 17 : 11);
    ctx.fillStyle = 'rgba(18, 4, 34, 0.78)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = en.stunTimer > 0 ? '#2ae8ff' : (isBoss ? '#ff477e' : '#2fd67b');
    ctx.fillRect(bx, by, barW * clamp(en.hp / en.maxHp, 0, 1), barH);
    if (isBoss) {
      ctx.fillStyle = '#fff5cc'; ctx.font = '700 11px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`👑 ${en.name}`, en.x, by - 6);
    }
  }

  function drawProjectile(p) {
    ctx.save();
    if (p.inZone) {
      const pulse = 0.5 + 0.5 * Math.sin(p.pulse * 1.6);
      ctx.strokeStyle = p.kind === 'bonus' ? '#ffd24c' : (p.kind === 'shatter' ? '#e2a3ff' : '#2ae8ff');
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 6 + pulse * 5, 0, Math.PI * 2); ctx.stroke();
    }
    if (p.kind === 'reflect') {
      const g = ctx.createRadialGradient(p.x - 2, p.y - 2, 1, p.x, p.y, p.r + 3);
      g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#ff2a6d'); g.addColorStop(1, 'rgba(170,0,55,0.2)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd1dc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 1, 0, Math.PI * 2); ctx.stroke();
    } else if (p.kind === 'shatter') {
      ctx.translate(p.x, p.y); ctx.rotate(p.pulse * 0.45); ctx.fillStyle = '#9d4edd';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8; const rad = i % 2 === 0 ? p.r + 4 : p.r - 3;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#f3d9ff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    } else {
      const g = ctx.createRadialGradient(p.x - 2, p.y - 2, 1, p.x, p.y, p.r + 3);
      g.addColorStop(0, '#fffce0'); g.addColorStop(0.55, '#ffd24c'); g.addColorStop(1, 'rgba(210,120,0,0.25)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 1, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.bonusType === 'heart' ? '❤️' : (p.bonusType === 'berry' ? '🍓' : '⭐'), p.x, p.y + 1);
    }
    ctx.restore();
  }

  function drawDefenseBar(x, w, defenseY) {
    const activeGlow = state.barActiveTimer > 0;
    const inZoneProjs = state.projectiles.filter((p) => p.inZone);
    const hasInZone = inZoneProjs.length > 0;
    const pulse = 0.5 + 0.5 * Math.sin(animTime * 16);

    let alertCol = '#2ae8ff';
    let label = '🛡️ BARRA DE DEFESA — TOQUE EM QUALQUER PONTO!';
    if (hasInZone) {
      const first = inZoneProjs[0];
      if (first.kind === 'reflect') { alertCol = '#ff477e'; label = '🔴 TOQUE NA BARRA PARA REBATER!'; }
      else if (first.kind === 'shatter') { alertCol = '#d88cff'; label = '🟣 TOQUE NA BARRA PARA DESTRUIR!'; }
      else { alertCol = '#ffd24c'; label = '🟡 TOQUE NA BARRA PARA COLETAR BÔNUS!'; }
    }

    ctx.save();
    const bx = x + 10; const bw = w - 20; const by = defenseY - 38; const bh = 56;
    ctx.fillStyle = activeGlow ? 'rgba(42,232,255,0.36)' : (hasInZone ? `rgba(255,255,255,${0.14 + pulse * 0.14})` : 'rgba(42,232,255,0.08)');
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 14); ctx.fill();
    ctx.strokeStyle = activeGlow ? '#fff' : (hasInZone ? alertCol : 'rgba(42,232,255,0.58)');
    ctx.lineWidth = activeGlow ? 4 : (hasInZone ? 3 : 1.8); ctx.stroke();

    ctx.beginPath(); ctx.moveTo(bx + 10, defenseY + 6);
    ctx.quadraticCurveTo(x + w * 0.5, defenseY - 12, bx + bw - 10, defenseY + 6);
    ctx.lineWidth = activeGlow ? 6 : (hasInZone ? 4.5 : 2.6);
    ctx.strokeStyle = activeGlow ? '#2ae8ff' : (hasInZone ? alertCol : 'rgba(255,210,76,0.65)');
    ctx.stroke();

    ctx.font = '700 10.5px Fredoka, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = hasInZone || activeGlow ? '#fff' : 'rgba(255,248,224,0.85)';
    ctx.fillText(label, x + w * 0.5, defenseY - 21);
    ctx.restore();
  }

  // --- Controls & Events ---
  function bindFlipper(btn, side, set) {
    const onDown = (e) => { e.preventDefault(); MagicAudio.unlock(); set.add(e.pointerId); input[side] = true; btn.classList.add('pressed'); };
    const onUp = (e) => { set.delete(e.pointerId); if (set.size === 0) { input[side] = false; btn.classList.remove('pressed'); } };
    btn.addEventListener('pointerdown', onDown); btn.addEventListener('pointerup', onUp);
    btn.addEventListener('pointercancel', onUp); btn.addEventListener('pointerleave', onUp);
  }
  bindFlipper(btnLeft, 'left', activeLeftPointers);
  bindFlipper(btnRight, 'right', activeRightPointers);

  btnSuper.addEventListener('pointerdown', (e) => { e.preventDefault(); btnSuper.classList.add('pressed'); triggerSuperPower(); });
  const relSuper = () => btnSuper.classList.remove('pressed');
  btnSuper.addEventListener('pointerup', relSuper); btnSuper.addEventListener('pointercancel', relSuper); btnSuper.addEventListener('pointerleave', relSuper);

  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  canvas.addEventListener('pointermove', onCanvasPointerMove);
  canvas.addEventListener('pointerup', onCanvasPointerUp);
  canvas.addEventListener('pointercancel', onCanvasPointerUp);

  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { input.left = true; btnLeft.classList.add('pressed'); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { input.right = true; btnRight.classList.add('pressed'); }
    if (e.code === 'Space' && !e.repeat) { e.preventDefault(); triggerFullDefenseBar(); }
    if ((e.code === 'KeyS' || e.code === 'ShiftLeft') && !e.repeat) triggerSuperPower();
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { input.left = false; btnLeft.classList.remove('pressed'); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { input.right = false; btnRight.classList.remove('pressed'); }
  });

  // World Tabs & Map Modal
  worldTabs.forEach((t) => t.addEventListener('click', () => {
    MagicAudio.tap();
    selectedWorldTab = Number(t.dataset.world);
    renderStageMap();
  }));

  function openMapModal() {
    MagicAudio.tap();
    modalVictory.classList.add('hidden');
    modalGameOver.classList.add('hidden');
    renderStageMap();
    modalMap.classList.remove('hidden');
  }

  btnMap.addEventListener('click', openMapModal);
  document.getElementById('btn-vic-map').addEventListener('click', openMapModal);
  document.getElementById('btn-go-map').addEventListener('click', openMapModal);

  btnUnlockAll.addEventListener('click', () => {
    MagicAudio.tap();
    meta.unlockAllTest = !meta.unlockAllTest;
    saveMeta();
    renderStageMap();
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
    showBanner(`${HEROES[meta.hero].badge} ${HEROES[meta.hero].name} ativo!`, 1.1);
    updateHud();
  });

  // Modals
  btnSound.textContent = MagicAudio.isMuted() ? '🔇' : '🔊';
  btnSound.addEventListener('click', () => { btnSound.textContent = MagicAudio.toggleMute() ? '🔇' : '🔊'; });

  document.getElementById('btn-open-howto').addEventListener('click', () => { MagicAudio.tap(); modalHowto.classList.remove('hidden'); });
  document.getElementById('btn-close-howto').addEventListener('click', () => modalHowto.classList.add('hidden'));
  document.getElementById('btn-howto-ok').addEventListener('click', () => modalHowto.classList.add('hidden'));

  function openAlbum() { MagicAudio.tap(); renderAlbumModal(); modalAlbum.classList.remove('hidden'); }
  function openShop() { MagicAudio.tap(); renderShopModal(); modalShop.classList.remove('hidden'); }
  btnAlbum.addEventListener('click', openAlbum);
  document.getElementById('btn-open-album-map').addEventListener('click', openAlbum);
  document.getElementById('btn-close-album').addEventListener('click', () => modalAlbum.classList.add('hidden'));

  btnShop.addEventListener('click', openShop);
  document.getElementById('btn-open-shop-map').addEventListener('click', openShop);
  document.getElementById('btn-go-shop').addEventListener('click', openShop);
  document.getElementById('btn-close-shop').addEventListener('click', () => modalShop.classList.add('hidden'));

  document.getElementById('btn-next-stage').addEventListener('click', () => {
    MagicAudio.burst();
    if (currentStageIdx + 1 < ALL_STAGES.length) startStage(currentStageIdx + 1);
    else openMapModal();
  });
  document.getElementById('btn-vic-replay').addEventListener('click', () => { MagicAudio.burst(); startStage(currentStageIdx); });
  document.getElementById('btn-restart').addEventListener('click', () => { MagicAudio.burst(); startStage(currentStageIdx); });

  // PWA Service Worker & Install
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  let deferredPrompt = null;
  const btnInstall = document.getElementById('btn-install');
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; btnInstall.classList.remove('hidden'); });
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

  // Boot: prepare Stage 1-1 table behind the Stage Map modal!
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  updateAlbumUI();
  updateMetaUI();
  startStage(0);
  modalMap.classList.remove('hidden');
  renderStageMap();
  requestAnimationFrame(loop);
})();
