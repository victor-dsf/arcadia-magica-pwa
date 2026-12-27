(() => {
  const STORAGE_ALBUM_KEY = 'pinball_encantado_album_v1';
  const MAX_DASH_CHARGES = 2;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM refs
  const btnSound = document.getElementById('btn-sound');
  const btnAlbum = document.getElementById('btn-album');
  const albumCountEl = document.getElementById('album-count');
  const startAlbumCountEl = document.getElementById('start-album-count');
  const biomeNameEl = document.getElementById('biome-name');
  const scoreVal = document.getElementById('score-val');
  const mascotWrap = document.getElementById('mascot-wrap');
  const missionBanner = document.getElementById('mission-banner');
  const missionTag = document.getElementById('mission-tag');
  const missionText = document.getElementById('mission-text');
  const orbsBar = document.getElementById('orbs-bar');
  const missionFill = document.getElementById('mission-fill');
  const missionPct = document.getElementById('mission-pct');
  const multBadge = document.getElementById('mult-badge');
  const eventBanner = document.getElementById('event-banner');

  const btnLeft = document.getElementById('btn-left');
  const btnRight = document.getElementById('btn-right');
  const btnCenter = document.getElementById('btn-center');
  const centerIco = document.getElementById('center-ico');
  const centerLbl = document.getElementById('center-lbl');

  const modalStart = document.getElementById('modal-start');
  const modalAlbum = document.getElementById('modal-album');
  const modalBiome = document.getElementById('modal-biome');
  const modalGameOver = document.getElementById('modal-gameover');
  const albumGridEl = document.getElementById('album-grid');
  const albumBonusSummary = document.getElementById('album-bonus-summary');
  const biomeChoiceList = document.getElementById('biome-choice-list');
  const startBestNote = document.getElementById('start-best-note');

  // 4 Distinct Biomes + 12 Collectible Magical Creatures
  const BIOMES = [
    {
      id: 'bosque', name: '🌿 Bosque', fullName: 'Bosque Brilhante',
      desc: 'Bichos da floresta • Bumpers de Mato Mágico',
      bg1: '#1d5c4c', bg2: '#123836', bg3: '#091f24', accent: '#2fd67b',
      creatures: [
        { id: 'sapo', emoji: '🐸', name: 'Sapo Cristal' },
        { id: 'raposa', emoji: '🦊', name: 'Raposa Folha' },
        { id: 'coruja', emoji: '🦉', name: 'Coruja Estrela' }
      ]
    },
    {
      id: 'lagoa', name: '🌊 Lagoa', fullName: 'Lagoa Safira',
      desc: 'Criaturas aquáticas • Redemoinho de combos',
      bg1: '#174f8a', bg2: '#102e5e', bg3: '#091938', accent: '#32d2db',
      creatures: [
        { id: 'lontra', emoji: '🦦', name: 'Lontra Bolha' },
        { id: 'peixe', emoji: '🐠', name: 'Peixe-Lua' },
        { id: 'polvo', emoji: '🐙', name: 'Polvo Pérola' }
      ]
    },
    {
      id: 'vulcao', name: '🔥 Vulcão', fullName: 'Vulcão Caramelo',
      desc: 'Feras flamejantes • Alto bônus de pontos',
      bg1: '#7d2044', bg2: '#4d1130', bg3: '#29071a', accent: '#ff7b29',
      creatures: [
        { id: 'dragao', emoji: '🐲', name: 'Dragãozinho' },
        { id: 'leao', emoji: '🦁', name: 'Leão Brasa' },
        { id: 'fenix', emoji: '🦜', name: 'Fênix Doce' }
      ]
    },
    {
      id: 'astral', name: '✨ Astral', fullName: 'Castelo Astral',
      desc: 'Lendários raros • Jackpot Máximo',
      bg1: '#59208c', bg2: '#35105e', bg3: '#1d0738', accent: '#ffd24c',
      creatures: [
        { id: 'unicornio', emoji: '🦄', name: 'Unicórnio Luz' },
        { id: 'gato', emoji: '🐱', name: 'Gato Cósmico' },
        { id: 'borboleta', emoji: '🦋', name: 'Fada Solar' }
      ]
    }
  ];

  const ALL_CREATURES = BIOMES.flatMap((b) => b.creatures.map((c) => ({ ...c, biome: b.name })));

  function loadAlbum() {
    try { return JSON.parse(localStorage.getItem(STORAGE_ALBUM_KEY) || '{}'); }
    catch (_) { return {}; }
  }
  function saveAlbum(a) { localStorage.setItem(STORAGE_ALBUM_KEY, JSON.stringify(a)); }

  let album = loadAlbum();

  function getAlbumStats() {
    const caughtIds = Object.keys(album).filter((k) => album[k] > 0);
    const totalStars = caughtIds.reduce((sum, k) => sum + Math.min(3, album[k]), 0);
    return {
      uniqueCount: caughtIds.length,
      totalStars,
      scoreBonusMult: 1 + totalStars * 0.08
    };
  }

  function recordCatch(creature) {
    const prev = album[creature.id] || 0;
    const next = Math.min(3, prev + 1);
    album[creature.id] = next;
    saveAlbum(album);
    updateAlbumBadges();
    return { isNew: prev === 0, evolved: prev > 0 && next > prev, stars: next };
  }

  function updateAlbumBadges() {
    const { uniqueCount } = getAlbumStats();
    const label = `${uniqueCount}/${ALL_CREATURES.length}`;
    albumCountEl.textContent = label;
    startAlbumCountEl.textContent = label;
  }

  function renderAlbumModal() {
    const { uniqueCount, totalStars, scoreBonusMult } = getAlbumStats();
    const pctBonus = Math.round((scoreBonusMult - 1) * 100);
    albumBonusSummary.textContent = `${uniqueCount}/12 descobertos • ${totalStars}★ totais • Bônus permanente: +${pctBonus}% pontos!`;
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

  // --- Game State ---
  let state = null;
  let tbl = { x: 8, y: 8, w: 320, h: 480, cw: 340, ch: 500 };
  let animTime = 0;
  let shakeTimer = 0;
  let shakeAmp = 0;
  let hitStopTimer = 0;
  let bannerTimer = 0;
  let particles = [];
  let coins = [];
  let floatingTexts = [];
  let beams = [];

  // Swipe Directional Dash state (on canvas!)
  let dashDrag = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    currX: 0,
    currY: 0,
    holdTime: 0
  };

  const input = { left: false, right: false };
  const activeLeftPointers = new Set();
  const activeRightPointers = new Set();

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = 7;
    tbl = {
      x: pad, y: pad,
      w: Math.max(220, rect.width - pad * 2),
      h: Math.max(300, rect.height - pad * 2),
      cw: rect.width, ch: rect.height
    };
    if (state) layoutTableElements();
  }

  function layoutTableElements() {
    const { x, y, w, h } = tbl;
    const fy = y + h - 52;
    const flen = w * 0.24;
    const pivotOffset = w * 0.21;
    const restDeg = 27 * (Math.PI / 180);
    const upDeg = -31 * (Math.PI / 180);

    state.flippers = [
      { side: 'left', px: x + pivotOffset, py: fy, len: flen, r: 9, restAngle: restDeg, upAngle: upDeg, angle: restDeg, omega: 0 },
      { side: 'right', px: x + w - pivotOffset, py: fy, len: flen, r: 9, restAngle: Math.PI - restDeg, upAngle: Math.PI - upDeg, angle: Math.PI - restDeg, omega: 0 }
    ];

    const railTopY = fy - h * 0.135;
    state.rails = [
      { ax: x + 10, ay: railTopY, bx: state.flippers[0].px - 2, by: fy - 2 },
      { ax: x + w - 10, ay: railTopY, bx: state.flippers[1].px + 2, by: fy - 2 },
      { ax: x + 8, ay: y + 48, bx: x + 48, ay: y + 8 },
      { ax: x + w - 8, ay: y + 48, bx: x + w - 48, ay: y + 8 }
    ];

    state.bumpers = [
      { id: 0, x: x + w * 0.36, y: y + h * 0.20, r: Math.max(18, w * 0.058), flash: 0 },
      { id: 1, x: x + w * 0.64, y: y + h * 0.20, r: Math.max(18, w * 0.058), flash: 0 },
      { id: 2, x: x + w * 0.50, y: y + h * 0.30, r: Math.max(18, w * 0.058), flash: 0 }
    ];

    state.catchPortal = { x: x + w * 0.16, y: y + h * 0.33, r: Math.max(20, w * 0.064), flash: 0 };
    state.berryTarget = { x: x + w * 0.84, y: y + h * 0.33, r: Math.max(19, w * 0.06), hits: 0, flash: 0 };

    const oldLit = state.scanTargets ? state.scanTargets.map((t) => t.hit) : [false, false, false];
    state.scanTargets = [
      { x: x + w * 0.20, y: y + h * 0.56, r: 15, hit: oldLit[0] || false, flash: 0 },
      { x: x + w * 0.50, y: y + h * 0.50, r: 16, hit: oldLit[1] || false, flash: 0 },
      { x: x + w * 0.80, y: y + h * 0.56, r: 15, hit: oldLit[2] || false, flash: 0 }
    ];

    if (state.boss) {
      state.boss.baseX = x + w * 0.5;
      state.boss.y = y + h * 0.44;
      state.boss.r = Math.max(26, w * 0.082);
    }
  }

  function startNewGame() {
    state = {
      biomeIdx: 0,
      score: 0,
      orbsLeft: 3,
      runCatches: 0,
      biomeCatches: 0,
      phase: 'playing',
      mission: 'explore',
      exploreHits: 0,
      exploreNeed: 3,
      wildCreature: null,
      catchTimer: 0,
      boss: null,
      dashCharge: MAX_DASH_CHARGES, // Float 0..2! Every 1.0 = 1 Directional Swipe Dash!
      assistCharge: 50,
      doubleTimer: 0,
      bridgeTimer: 7,
      balls: [],
      flippers: [],
      rails: [],
      bumpers: [],
      catchPortal: null,
      berryTarget: null,
      scanTargets: [],
      combo: 0
    };

    particles = [];
    coins = [];
    floatingTexts = [];
    beams = [];
    dashDrag.active = false;

    layoutTableElements();
    spawnOrb(false);

    modalStart.classList.add('hidden');
    modalAlbum.classList.add('hidden');
    modalBiome.classList.add('hidden');
    modalGameOver.classList.add('hidden');

    updateHud();
    MagicAudio.place();
  }

  function spawnOrb(isMultiball = false) {
    const r = Math.max(11, Math.min(13.5, tbl.w * 0.036));
    const fromRight = Math.random() < 0.5;
    const x = isMultiball ? tbl.x + tbl.w * (0.35 + Math.random() * 0.3) : tbl.x + tbl.w * (fromRight ? 0.84 : 0.16);
    const y = isMultiball ? tbl.y + tbl.h * 0.24 : tbl.y + tbl.h * 0.48;
    const vx = isMultiball ? (Math.random() - 0.5) * 280 : (fromRight ? -1 : 1) * (130 + Math.random() * 65);
    const vy = isMultiball ? -180 : -490;
    state.balls.push({ x, y, vx, vy, r, cometTimer: 0, trail: [] });
  }

  function addDashEnergy(amount) {
    if (!state) return;
    state.dashCharge = Math.min(MAX_DASH_CHARGES, state.dashCharge + amount);
  }

  function executeDirectionalDash(dx, dy) {
    if (!state || state.phase !== 'playing' || state.balls.length === 0) return;
    if (state.dashCharge < 1) return;
    const len = Math.hypot(dx, dy);
    if (len < 16) return;

    const nx = dx / len;
    const ny = dy / len;
    state.dashCharge -= 1;

    // Launch all active balls (primary ball or multiball!) in that swipe direction!
    const dashSpeed = 760;
    for (const ball of state.balls) {
      ball.vx = nx * dashSpeed;
      ball.vy = ny * dashSpeed;
      ball.cometTimer = 1.35; // Flame comet mode (2x boss damage + glowing trail!)
      spawnSparkles(ball.x, ball.y, BIOMES[state.biomeIdx].accent, 18);
      spawnSparkles(ball.x, ball.y, '#ffd24c', 12);
    }

    hitStopTimer = 0.045;
    shakeTimer = 0.16;
    shakeAmp = 4.5;
    MagicAudio.seal(3);
    addFloatingText(state.balls[0].x, state.balls[0].y - 24, 'DASH COMETA! ☄️', '#ffe066', 18);
    updateHud();
  }

  function addScore(base, x, y, color = '#ffe066') {
    const albumMult = getAlbumStats().scoreBonusMult;
    const doubleMult = state.doubleTimer > 0 ? 2 : 1;
    const pts = Math.round(base * albumMult * doubleMult);
    state.score += pts;
    addFloatingText(x, y, `+${pts}`, color, pts >= 300 ? 20 : 16);
    updateHud();
  }

  // --- Mission Flow ---
  function startWildEncounter() {
    const biome = BIOMES[state.biomeIdx];
    const uncaught = biome.creatures.filter((c) => !album[c.id]);
    const pool = uncaught.length > 0 ? uncaught : biome.creatures;
    state.wildCreature = pool[Math.floor(Math.random() * pool.length)];
    state.mission = 'catch_scan';
    state.catchTimer = 26;
    state.scanTargets.forEach((t) => { t.hit = false; });

    showEventBanner(`${state.wildCreature.emoji} ${state.wildCreature.name} APARECEU!`);
    bounceMascot(false);
    MagicAudio.seal(3);
    updateHud();
  }

  function unlockCatchPortal() {
    state.mission = 'catch_portal';
    state.catchTimer = Math.max(state.catchTimer, 18);
    addDashEnergy(1.0); // Gift 1 Dash charge so you can snipe the Capture Portal!
    showEventBanner('PORTAL ABERTO! USE O DASH! ☄️');
    MagicAudio.upgrade();
    updateHud();
  }

  function completeCatch() {
    const cr = state.wildCreature;
    const res = recordCatch(cr);
    state.runCatches++;
    state.biomeCatches++;
    state.assistCharge = Math.min(100, state.assistCharge + 35);
    addDashEnergy(1.0);
    addScore(res.isNew ? 600 : 450, state.catchPortal.x + 25, state.catchPortal.y, '#7cffb2');
    spawnCoinFountain(state.catchPortal.x, state.catchPortal.y, 20);
    spawnSparkles(state.catchPortal.x, state.catchPortal.y, '#2fd67b', 22);
    MagicAudio.jackpot();
    bounceMascot(false);

    const starTxt = '★'.repeat(res.stars);
    showEventBanner(
      res.isNew ? `CAPTURADO! ${cr.emoji} NOVO!` : res.evolved ? `EVOLUIU! ${cr.emoji} ${starTxt}` : `CAPTURADO! ${cr.emoji} ${starTxt}`
    );

    state.wildCreature = null;
    if (state.biomeCatches >= 2) {
      startBossBattle();
    } else {
      state.mission = 'explore';
      state.exploreHits = 0;
      state.exploreNeed = 3;
    }
    updateHud();
  }

  function startBossBattle() {
    state.mission = 'boss';
    state.boss = {
      baseX: tbl.x + tbl.w * 0.5,
      x: tbl.x + tbl.w * 0.5,
      y: tbl.y + tbl.h * 0.44,
      r: Math.max(26, tbl.w * 0.082),
      hp: 6 + state.biomeIdx * 2,
      maxHp: 6 + state.biomeIdx * 2,
      flash: 0,
      magnetPhase: 0
    };
    state.bridgeTimer = Math.max(state.bridgeTimer, 8);
    addDashEnergy(2.0);
    if (state.balls.length < 2) spawnOrb(true);
    showEventBanner('🎈 BALÃO CHEFE! MULTIBALL! 🎈');
    shakeTimer = 0.35;
    shakeAmp = 6;
    MagicAudio.seal(5);
    updateHud();
  }

  function damageBoss(amount, hitX, hitY) {
    if (!state.boss || state.mission !== 'boss') return;
    state.boss.hp = Math.max(0, state.boss.hp - amount);
    state.boss.flash = 1.0;
    addScore(180 * amount, hitX, hitY - 22, amount >= 2 ? '#ffe066' : '#ff8ab4');
    spawnSparkles(hitX, hitY, amount >= 2 ? '#ffd24c' : '#ff477e', 18);
    if (amount >= 2) addFloatingText(hitX, hitY - 40, 'CRÍTICO ×2! ☄️', '#ffe066', 18);
    shakeTimer = 0.2;
    shakeAmp = amount >= 2 ? 7 : 5;
    MagicAudio.burst();

    if (state.boss.hp <= 0) defeatBoss();
    updateHud();
  }

  function defeatBoss() {
    const bx = state.boss.x, by = state.boss.y;
    state.boss = null;
    state.biomeCatches = 0;
    state.orbsLeft = Math.min(5, state.orbsLeft + 1);
    addScore(1200, bx, by, '#ffe066');
    spawnCoinFountain(bx, by, 32);
    spawnSparkles(bx, by, '#ffd24c', 30);
    showEventBanner('BALÃO ESTOURADO! +1 BOLA! 🏆');
    MagicAudio.jackpot();
    bounceMascot(false);
    state.phase = 'travel';
    setTimeout(() => openBiomeTravelModal(), 950);
  }

  function openBiomeTravelModal() {
    biomeChoiceList.innerHTML = '';
    BIOMES.forEach((b, idx) => {
      const caughtInBiome = b.creatures.filter((c) => album[c.id] > 0).length;
      const btn = document.createElement('button');
      btn.className = 'biome-choice-btn';
      btn.innerHTML = `
        <div class="biome-ico" style="background:linear-gradient(135deg,${b.bg1},${b.accent})">${b.name.split(' ')[0]}</div>
        <div>
          <strong>${b.fullName} (${caughtInBiome}/3 📖)</strong>
          <span>${b.desc}</span>
        </div>
      `;
      btn.addEventListener('click', () => {
        state.biomeIdx = idx;
        state.mission = 'explore';
        state.exploreHits = 0;
        state.biomeCatches = 0;
        state.balls = [];
        state.bridgeTimer = 8;
        state.dashCharge = MAX_DASH_CHARGES;
        spawnOrb(false);
        state.phase = 'playing';
        modalBiome.classList.add('hidden');
        MagicAudio.upgrade();
        showEventBanner(`BEM-VINDO: ${b.name.toUpperCase()}!`);
        updateHud();
      });
      biomeChoiceList.appendChild(btn);
    });
    modalBiome.classList.remove('hidden');
  }

  function onCenterActionPress() {
    if (!state) return;
    if (state.phase === 'ready_launch') {
      state.phase = 'playing';
      state.bridgeTimer = 6;
      addDashEnergy(1.0);
      spawnOrb(false);
      MagicAudio.place();
      updateHud();
      return;
    }
    if (state.phase !== 'playing' || state.assistCharge < 100) return;

    state.assistCharge = 0;
    const origin = { x: tbl.x + tbl.w / 2, y: tbl.y + tbl.h - 56 };
    if (state.mission === 'boss' && state.boss) {
      beams.push({ ax: origin.x, ay: origin.y, bx: state.boss.x, by: state.boss.y, life: 1, color: '#ff477e' });
      damageBoss(2, state.boss.x, state.boss.y);
      showEventBanner('⚡ RAIO ASSISTÊNCIA (−2 HP)!');
    } else if (state.mission === 'catch_portal') {
      beams.push({ ax: origin.x, ay: origin.y, bx: state.catchPortal.x, by: state.catchPortal.y, life: 1, color: '#2fd67b' });
      completeCatch();
    } else if (state.mission === 'catch_scan') {
      const target = state.scanTargets.find((t) => !t.hit);
      if (target) {
        target.hit = true;
        target.flash = 1;
        beams.push({ ax: origin.x, ay: origin.y, bx: target.x, by: target.y, life: 1, color: '#ffd24c' });
        spawnSparkles(target.x, target.y, '#ffd24c', 16);
        MagicAudio.seal(3);
        if (state.scanTargets.every((t) => t.hit)) unlockCatchPortal();
      }
    } else {
      state.doubleTimer = Math.max(state.doubleTimer, 15);
      beams.push({ ax: origin.x, ay: origin.y, bx: state.bumpers[2].x, by: state.bumpers[2].y, life: 1, color: '#32d2db' });
      startWildEncounter();
    }
    updateHud();
  }

  function endGame() {
    state.phase = 'over';
    dashDrag.active = false;
    const isRecord = MagicDaily.saveBest('pinball_v3', state.score);
    const best = MagicDaily.getBest('pinball_v3');
    const { uniqueCount } = getAlbumStats();

    document.getElementById('go-title').textContent = isRecord ? 'NOVO RECORDE! 🏆🎩' : 'Aventura Encerrada!';
    document.getElementById('go-subtitle').textContent = isRecord
      ? 'Sua coleção permanente aumentou ainda mais seu poder!'
      : 'Todos os bichos capturados ficam salvos no seu Álbum!';
    document.getElementById('go-score').textContent = state.score;
    document.getElementById('go-best').textContent = best;
    document.getElementById('go-catches').textContent = state.runCatches;
    document.getElementById('go-album').textContent = `${uniqueCount}/${ALL_CREATURES.length}`;
    document.getElementById('share-feedback').textContent = '';

    modalGameOver.classList.remove('hidden');
    MagicAudio.gameover();
  }

  // --- Physics ---
  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    return { x: ax + t * dx, y: ay + t * dy, t };
  }

  function stepPhysics(rawDt) {
    if (!state || state.phase !== 'playing') return;
    if (!modalAlbum.classList.contains('hidden')) return;

    if (hitStopTimer > 0) {
      hitStopTimer = Math.max(0, hitStopTimer - rawDt);
      return;
    }

    // Bullet-time slow-mo while aiming a Directional Dash (up to 1.25s!)
    let timeScale = 1.0;
    if (dashDrag.active && state.dashCharge >= 1 && state.balls.length > 0) {
      dashDrag.holdTime += rawDt;
      if (dashDrag.holdTime < 1.25) {
        timeScale = 0.20;
      }
    }
    const dt = rawDt * timeScale;

    // Passive dash recharge (1 charge every ~4.5s)
    addDashEnergy(rawDt * 0.22);

    if (state.bridgeTimer > 0) state.bridgeTimer = Math.max(0, state.bridgeTimer - dt);
    if (state.doubleTimer > 0) state.doubleTimer = Math.max(0, state.doubleTimer - dt);

    if (state.mission === 'catch_scan' || state.mission === 'catch_portal') {
      state.catchTimer -= dt;
      if (state.catchTimer <= 0) {
        showEventBanner(`${state.wildCreature.emoji} FUGIU! Tente de novo!`);
        state.wildCreature = null;
        state.mission = 'explore';
        state.exploreHits = 0;
        MagicAudio.hurt();
        updateHud();
      }
    }

    if (state.boss && state.mission === 'boss') {
      state.boss.x = state.boss.baseX + Math.sin(animTime * 1.8) * (tbl.w * 0.16);
      state.boss.flash = Math.max(0, state.boss.flash - rawDt * 3.5);
      state.boss.magnetPhase += dt * 2.2;
    }

    for (const b of state.bumpers) b.flash = Math.max(0, b.flash - rawDt * 3.5);
    state.catchPortal.flash = Math.max(0, state.catchPortal.flash - rawDt * 3);
    state.berryTarget.flash = Math.max(0, state.berryTarget.flash - rawDt * 3);
    for (const t of state.scanTargets) t.flash = Math.max(0, t.flash - rawDt * 3);

    const subSteps = 6;
    const sdt = dt / subSteps;
    const leftW = tbl.x + 10;
    const rightW = tbl.x + tbl.w - 10;
    const topW = tbl.y + 10;
    const drainY = tbl.y + tbl.h + 26;

    for (let s = 0; s < subSteps; s++) {
      for (const f of state.flippers) {
        const pressed = f.side === 'left' ? input.left : input.right;
        const target = pressed ? f.upAngle : f.restAngle;
        const diff = target - f.angle;
        const maxRate = pressed ? 24 : 14;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), maxRate * (rawDt / subSteps));
        f.angle += step;
        f.omega = step / (rawDt / subSteps);
      }

      for (let bi = state.balls.length - 1; bi >= 0; bi--) {
        const ball = state.balls[bi];
        if (ball.cometTimer > 0) ball.cometTimer = Math.max(0, ball.cometTimer - sdt);

        ball.vy += (ball.cometTimer > 0 ? 340 : 660) * sdt;

        if (state.boss && state.mission === 'boss' && Math.sin(state.boss.magnetPhase) > 0.35 && ball.cometTimer <= 0) {
          const mdx = state.boss.x - ball.x, mdy = state.boss.y - ball.y;
          const md = Math.hypot(mdx, mdy);
          if (md < 120 && md > state.boss.r + ball.r) {
            ball.vx += (mdx / md) * 190 * sdt;
            ball.vy += (mdy / md) * 190 * sdt;
          }
        }

        const maxSpd = ball.cometTimer > 0 ? 860 : 800;
        const spd = Math.hypot(ball.vx, ball.vy);
        if (spd > maxSpd) { ball.vx = (ball.vx / spd) * maxSpd; ball.vy = (ball.vy / spd) * maxSpd; }
        ball.x += ball.vx * sdt;
        ball.y += ball.vy * sdt;

        if (ball.x - ball.r < leftW) { ball.x = leftW + ball.r; ball.vx = Math.abs(ball.vx) * 0.84; }
        else if (ball.x + ball.r > rightW) { ball.x = rightW - ball.r; ball.vx = -Math.abs(ball.vx) * 0.84; }
        if (ball.y - ball.r < topW) { ball.y = topW + ball.r; ball.vy = Math.abs(ball.vy) * 0.84; }

        if (state.bridgeTimer > 0) {
          const fl = state.flippers[0], fr = state.flippers[1];
          const by = fl.py + 22;
          if (ball.y + ball.r > by && ball.y < by + 18 && ball.x > fl.px && ball.x < fr.px && ball.vy > 0) {
            ball.y = by - ball.r;
            ball.vy = -Math.max(470, Math.abs(ball.vy) * 1.05);
            ball.vx += (Math.random() - 0.5) * 130;
            spawnSparkles(ball.x, by, '#ffd24c', 10);
            MagicAudio.burst();
          }
        }

        for (const rail of state.rails) {
          const cp = closestPointOnSegment(ball.x, ball.y, rail.ax, rail.ay, rail.bx, rail.by);
          const dx = ball.x - cp.x, dy = ball.y - cp.y;
          const dist = Math.hypot(dx, dy);
          const minD = ball.r + 5;
          if (dist < minD && dist > 0.0001) {
            const nx = dx / dist, ny = dy / dist;
            ball.x = cp.x + nx * minD; ball.y = cp.y + ny * minD;
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) { ball.vx -= 1.65 * vn * nx; ball.vy -= 1.65 * vn * ny; }
          }
        }

        for (const f of state.flippers) {
          const bx = f.px + Math.cos(f.angle) * f.len;
          const by = f.py + Math.sin(f.angle) * f.len;
          const cp = closestPointOnSegment(ball.x, ball.y, f.px, f.py, bx, by);
          const dx = ball.x - cp.x, dy = ball.y - cp.y;
          const dist = Math.hypot(dx, dy);
          const minD = ball.r + f.r;
          if (dist < minD && dist > 0.0001) {
            const nx = dx / dist, ny = dy / dist;
            ball.x = cp.x + nx * (minD + 0.5); ball.y = cp.y + ny * (minD + 0.5);
            const rx = cp.x - f.px, ry = cp.y - f.py;
            const fvx = -f.omega * ry, fvy = f.omega * rx;
            const rvx = ball.vx - fvx, rvy = ball.vy - fvy;
            const vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              ball.vx = rvx - 1.62 * vn * nx + fvx;
              ball.vy = rvy - 1.62 * vn * ny + fvy;
              const swingingUp = (f.side === 'left' && f.omega < -1) || (f.side === 'right' && f.omega > 1);
              if (swingingUp) {
                const power = 540 + cp.t * 250;
                ball.vy = Math.min(ball.vy, -power);
                ball.vx += (f.side === 'left' ? 1 : -1) * (cp.t - 0.45) * 260;
                state.combo = 0;
                addDashEnergy(0.35);
                spawnSparkles(cp.x, cp.y, '#fff59d', 7);
                MagicAudio.place();
              }
            }
          }
        }

        for (const b of state.bumpers) {
          const dx = ball.x - b.x, dy = ball.y - b.y;
          const dist = Math.hypot(dx, dy);
          const minD = ball.r + b.r;
          if (dist < minD && dist > 0.0001) {
            const nx = dx / dist, ny = dy / dist;
            ball.x = b.x + nx * (minD + 1); ball.y = b.y + ny * (minD + 1);
            ball.vx = nx * 490 + (Math.random() - 0.5) * 35; ball.vy = ny * 490;
            if (b.flash <= 0.25) {
              b.flash = 1.0;
              state.combo++;
              state.assistCharge = Math.min(100, state.assistCharge + 10);
              addDashEnergy(0.28);
              addScore(55, b.x, b.y - b.r - 4, BIOMES[state.biomeIdx].accent);
              spawnSparkles(b.x + nx * b.r, b.y + ny * b.r, BIOMES[state.biomeIdx].accent, 11);
              MagicAudio.pegHit(Math.min(9, state.combo));
              if (state.mission === 'explore') {
                state.exploreHits++;
                if (state.exploreHits >= state.exploreNeed) startWildEncounter();
                else updateHud();
              }
            }
          }
        }

        const cp = state.catchPortal;
        {
          const dx = ball.x - cp.x, dy = ball.y - cp.y;
          const dist = Math.hypot(dx, dy);
          if (dist < ball.r + cp.r && cp.flash <= 0.1) {
            cp.flash = 1.0;
            ball.vx = 220 + Math.random() * 80; ball.vy = 160;
            if (state.mission === 'catch_portal') completeCatch();
            else {
              state.assistCharge = Math.min(100, state.assistCharge + 18);
              addScore(80, cp.x + 10, cp.y - 16, '#7ce8ff');
              spawnSparkles(cp.x, cp.y, '#7ce8ff', 10);
              MagicAudio.coin();
            }
          }
        }

        const bt = state.berryTarget;
        {
          const dx = ball.x - bt.x, dy = ball.y - bt.y;
          const dist = Math.hypot(dx, dy);
          if (dist < ball.r + bt.r && bt.flash <= 0.1) {
            bt.flash = 1.0; bt.hits++;
            ball.vx = -220 - Math.random() * 80; ball.vy = 160;
            state.assistCharge = Math.min(100, state.assistCharge + 24);
            addDashEnergy(0.45);
            spawnSparkles(bt.x, bt.y, '#ff5ca8', 12);
            if (bt.hits >= 3) {
              bt.hits = 0; state.doubleTimer = 20;
              showEventBanner('🍓 FRUTA MÁGICA: PONTOS ×2! (20s)');
              MagicAudio.upgrade();
            } else {
              addScore(75, bt.x - 10, bt.y - 16, '#ff8ab4');
              MagicAudio.coin();
            }
            updateHud();
          }
        }

        for (const t of state.scanTargets) {
          const dx = ball.x - t.x, dy = ball.y - t.y;
          const dist = Math.hypot(dx, dy);
          if (dist < ball.r + t.r && t.flash <= 0.15) {
            if (ball.cometTimer <= 0) {
              const nx = dx / (dist || 1), ny = dy / (dist || 1);
              ball.x = t.x + nx * (ball.r + t.r + 1); ball.y = t.y + ny * (ball.r + t.r + 1);
              const vn = ball.vx * nx + ball.vy * ny;
              if (vn < 0) { ball.vx -= 1.85 * vn * nx; ball.vy -= 1.85 * vn * ny; }
            }
            t.flash = 1.0;
            state.assistCharge = Math.min(100, state.assistCharge + 12);
            if (state.mission === 'catch_scan' && !t.hit) {
              t.hit = true;
              addScore(120, t.x, t.y - 16, '#ffe066');
              spawnSparkles(t.x, t.y, '#ffd24c', 15);
              MagicAudio.pegHit(state.scanTargets.filter((x) => x.hit).length + 3);
              if (state.scanTargets.every((x) => x.hit)) unlockCatchPortal();
              else updateHud();
            } else {
              addScore(35, t.x, t.y - 12, '#fff');
              MagicAudio.tick();
            }
          }
        }

        if (state.boss && state.mission === 'boss') {
          const bs = state.boss;
          const dx = ball.x - bs.x, dy = ball.y - bs.y;
          const dist = Math.hypot(dx, dy);
          const minD = ball.r + bs.r;
          if (dist < minD && dist > 0.0001) {
            const nx = dx / dist, ny = dy / dist;
            ball.x = bs.x + nx * (minD + 2); ball.y = bs.y + ny * (minD + 2);
            ball.vx = nx * 510; ball.vy = ny * 510;
            if (bs.flash <= 0.25) {
              const dmg = ball.cometTimer > 0 ? 2 : 1;
              damageBoss(dmg, bs.x, bs.y);
              if (state.phase !== 'playing') return;
            }
          }
        }

        if (ball.y > drainY) {
          state.balls.splice(bi, 1);
          if (state.balls.length === 0) {
            state.orbsLeft--;
            dashDrag.active = false;
            updateHud();
            if (state.orbsLeft <= 0) { endGame(); return; }
            else {
              state.phase = 'ready_launch';
              MagicAudio.hurt();
              bounceMascot(true);
              updateHud();
              return;
            }
          }
        }
      }
    }

    for (const ball of state.balls) {
      ball.trail.push({ x: ball.x, y: ball.y, comet: ball.cometTimer > 0 });
      if (ball.trail.length > 16) ball.trail.shift();
    }
  }

  // --- HUD & VFX ---
  function bounceMascot(isHurt) {
    mascotWrap.classList.remove('bounce', 'hurt');
    void mascotWrap.offsetWidth;
    mascotWrap.classList.add(isHurt ? 'hurt' : 'bounce');
    setTimeout(() => mascotWrap.classList.remove('bounce', 'hurt'), 300);
  }

  function showEventBanner(text) {
    eventBanner.textContent = text;
    eventBanner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => eventBanner.classList.remove('show'), 1400);
  }

  function updateHud() {
    if (!state) return;
    const biome = BIOMES[state.biomeIdx];
    biomeNameEl.textContent = biome.name;
    scoreVal.textContent = state.score;

    let orbsHtml = '';
    for (let i = 0; i < Math.max(3, state.orbsLeft); i++) orbsHtml += i < state.orbsLeft ? '🟡' : '⚫';
    orbsBar.innerHTML = orbsHtml;

    missionBanner.classList.remove('mode-catch', 'mode-boss');
    if (state.phase === 'ready_launch') {
      missionTag.textContent = 'LANÇAR';
      missionText.textContent = 'Toque no botão central ✨ para soltar a próxima bola!';
    } else if (state.mission === 'explore') {
      missionTag.textContent = 'EXPLORAR';
      missionText.textContent = `Bata nos Bumpers (${state.exploreHits}/${state.exploreNeed}) • Arraste na mesa = Dash ☄️!`;
      missionFill.style.width = `${(state.exploreHits / state.exploreNeed) * 100}%`;
      missionPct.textContent = `${state.exploreHits}/${state.exploreNeed}`;
    } else if (state.mission === 'catch_scan') {
      const done = state.scanTargets.filter((t) => t.hit).length;
      missionBanner.classList.add('mode-catch');
      missionTag.textContent = `ACHAR ${state.wildCreature.emoji}`;
      missionText.textContent = `Acerte as 3 Gemas piscando! (${Math.ceil(state.catchTimer)}s)`;
      missionFill.style.width = `${(done / 3) * 100}%`;
      missionPct.textContent = `${done}/3`;
    } else if (state.mission === 'catch_portal') {
      missionBanner.classList.add('mode-catch');
      missionTag.textContent = 'CAPTURAR!';
      missionText.textContent = `Arraste um DASH para o PORTAL ESQUERDO! (${Math.ceil(state.catchTimer)}s)`;
      missionFill.style.width = '100%';
      missionPct.textContent = 'PORTAL!';
    } else if (state.mission === 'boss' && state.boss) {
      missionBanner.classList.add('mode-boss');
      missionTag.textContent = 'CHEFE 🎈';
      missionText.textContent = 'Arraste DASH no Balão Chefe para dano ×2!';
      missionFill.style.width = `${(state.boss.hp / state.boss.maxHp) * 100}%`;
      missionPct.textContent = `${state.boss.hp}/${state.boss.maxHp} HP`;
    }

    multBadge.classList.toggle('hidden', state.doubleTimer <= 0);
    if (state.doubleTimer > 0) multBadge.textContent = `×2 ${Math.ceil(state.doubleTimer)}s`;

    if (state.phase === 'ready_launch') {
      btnCenter.classList.add('ready');
      centerIco.textContent = '✨';
      centerLbl.textContent = 'LANÇAR';
    } else if (state.assistCharge >= 100) {
      btnCenter.classList.add('ready');
      centerIco.textContent = '⚡';
      centerLbl.textContent = 'RAIO!';
    } else {
      btnCenter.classList.remove('ready');
      centerIco.textContent = '⚡';
      centerLbl.textContent = `${Math.floor(state.assistCharge)}%`;
    }
  }

  function spawnSparkles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 170;
      particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 40, size: 3 + Math.random() * 4, color, life: 1 });
    }
  }

  function spawnCoinFountain(x, y, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      const spd = 120 + Math.random() * 200;
      coins.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, rot: Math.random() * 6, life: 1.1 });
    }
  }

  function addFloatingText(x, y, text, color = '#fff', size = 18) {
    floatingTexts.push({ x, y, text, color, size, life: 1 });
  }

  // --- Drawing ---
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawLedArrow(x, y, angle, color, active) {
    if (!active) return;
    const blink = 0.45 + 0.55 * Math.sin(animTime * 9);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    ctx.globalAlpha = blink;
    ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(10, 8); ctx.lineTo(0, 3); ctx.lineTo(-10, 8);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawDashHudOnCanvas() {
    // Clean Dash Charges indicator right at the top center of the table
    const cx = tbl.x + tbl.w / 2;
    const cy = tbl.y + 24;
    ctx.save();
    roundRect(cx - 64, cy - 11, 128, 22, 11);
    ctx.fillStyle = 'rgba(18, 6, 36, 0.72)';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = state.dashCharge >= 1 ? '#ffd24c' : 'rgba(255,255,255,0.25)';
    ctx.stroke();

    ctx.fillStyle = '#fff5cc';
    ctx.font = '700 11px Fredoka, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('DASH ☄️', cx - 54, cy + 0.5);

    for (let i = 0; i < MAX_DASH_CHARGES; i++) {
      const fillAmt = Math.max(0, Math.min(1, state.dashCharge - i));
      const bx = cx + 2 + i * 28;
      roundRect(bx, cy - 5, 24, 10, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fill();
      if (fillAmt > 0) {
        roundRect(bx, cy - 5, 24 * fillAmt, 10, 5);
        ctx.fillStyle = fillAmt >= 1 ? '#ffd24c' : '#32d2db';
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawDashAimArrow() {
    if (!dashDrag.active || state.dashCharge < 1 || state.balls.length === 0) return;
    const dx = dashDrag.currX - dashDrag.startX;
    const dy = dashDrag.currY - dashDrag.startY;
    const dist = Math.hypot(dx, dy);
    if (dist < 12) return;

    const angle = Math.atan2(dy, dx);
    const arrowLen = Math.min(115, Math.max(46, dist * 1.15));

    // Subtle bullet-time vignette
    ctx.save();
    roundRect(tbl.x, tbl.y, tbl.w, tbl.h, 26);
    ctx.fillStyle = 'rgba(255, 210, 70, 0.12)';
    ctx.fill();

    for (const ball of state.balls) {
      const ex = ball.x + Math.cos(angle) * arrowLen;
      const ey = ball.y + Math.sin(angle) * arrowLen;

      ctx.strokeStyle = '#ffd24c';
      ctx.shadowColor = '#ffae00';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrowhead
      ctx.translate(ex, ey);
      ctx.rotate(angle);
      ctx.fillStyle = '#fff59d';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ctx.restore();
  }

  function drawTable() {
    const { x, y, w, h } = tbl;
    const biome = BIOMES[state.biomeIdx];
    ctx.save();
    roundRect(x, y, w, h, 26);
    const bg = ctx.createRadialGradient(x + w / 2, y + h * 0.3, 20, x + w / 2, y + h * 0.5, h * 0.72);
    bg.addColorStop(0, biome.bg1);
    bg.addColorStop(0.58, biome.bg2);
    bg.addColorStop(1, biome.bg3);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = dashDrag.active && state.dashCharge >= 1 ? '#7ce8ff' : state.doubleTimer > 0 ? '#ff5ca8' : '#ffd24c';
    ctx.stroke();

    drawLedArrow(x + w * 0.50, y + h * 0.39, 0, biome.accent, state.mission === 'explore');
    drawLedArrow(x + w * 0.27, y + h * 0.42, -0.75, '#2fd67b', state.mission === 'catch_portal');
    if (state.mission === 'boss' && state.boss) {
      drawLedArrow(state.boss.x, state.boss.y + state.boss.r + 24, 0, '#ff477e', true);
    }

    if ((state.mission === 'catch_scan' || state.mission === 'catch_portal') && state.wildCreature) {
      const cy = y + h * 0.41 + Math.sin(animTime * 5) * 4;
      ctx.save();
      ctx.globalAlpha = 0.22; ctx.fillStyle = '#2fd67b';
      ctx.beginPath(); ctx.arc(x + w / 2, cy, 34, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1; ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(state.wildCreature.emoji, x + w / 2, cy);
      ctx.restore();
    }

    ctx.lineCap = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = '#ffd24c';
    for (const r of state.rails) { ctx.beginPath(); ctx.moveTo(r.ax, r.ay); ctx.lineTo(r.bx, r.by); ctx.stroke(); }
    ctx.lineWidth = 3; ctx.strokeStyle = '#fff8cf';
    for (const r of state.rails) { ctx.beginPath(); ctx.moveTo(r.ax, r.ay); ctx.lineTo(r.bx, r.by); ctx.stroke(); }

    if (state.bridgeTimer > 0) {
      const fl = state.flippers[0], fr = state.flippers[1];
      const by = fl.py + 22;
      ctx.strokeStyle = `rgba(255, 218, 80, ${0.65 + Math.sin(animTime * 10) * 0.3})`;
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(fl.px + 12, by); ctx.lineTo(fr.px - 12, by); ctx.stroke();
    }
    ctx.restore();
  }

  function drawElements() {
    const biome = BIOMES[state.biomeIdx];

    for (const b of state.bumpers) {
      const r = b.r * (1 + b.flash * 0.25);
      ctx.save(); ctx.translate(b.x, b.y);
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
      g.addColorStop(0, '#fff7b0'); g.addColorStop(0.55, biome.accent); g.addColorStop(1, biome.bg2);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = state.mission === 'explore' ? 3.5 : 2.5;
      ctx.strokeStyle = state.mission === 'explore' ? '#fff7b0' : 'rgba(255,255,255,0.75)';
      ctx.stroke();
      ctx.font = `${Math.floor(r * 0.95)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(biome.name.split(' ')[0], 0, 1);
      ctx.restore();
    }

    {
      const cp = state.catchPortal;
      const lit = state.mission === 'catch_portal';
      const r = cp.r * (lit ? 1 + Math.sin(animTime * 9) * 0.1 : 1) * (1 + cp.flash * 0.2);
      ctx.save(); ctx.translate(cp.x, cp.y);
      if (lit) {
        const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.8);
        aura.addColorStop(0, 'rgba(47, 214, 123, 0.85)'); aura.addColorStop(1, 'rgba(47, 214, 123, 0)');
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = lit ? '#2fd67b' : '#254a6b';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = lit ? '#fff8bd' : '#7ce8ff'; ctx.stroke();
      ctx.font = `${Math.floor(r * 0.92)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(lit ? '✨' : '🌀', 0, 1);
      ctx.restore();
    }

    {
      const bt = state.berryTarget;
      const r = bt.r * (1 + bt.flash * 0.2);
      ctx.save(); ctx.translate(bt.x, bt.y);
      ctx.fillStyle = '#c2185b'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#ff9bd2'; ctx.stroke();
      ctx.font = `${Math.floor(r * 0.9)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🍓', 0, 1);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < bt.hits ? '#ffd24c' : 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.arc(-9 + i * 9, r + 7, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    for (const t of state.scanTargets) {
      const lit = state.mission === 'catch_scan' && !t.hit;
      const r = t.r * (lit ? 1 + Math.sin(animTime * 8) * 0.1 : 1) * (1 + t.flash * 0.25);
      ctx.save(); ctx.translate(t.x, t.y);
      ctx.beginPath(); ctx.moveTo(0, -r * 1.15); ctx.lineTo(r, 0); ctx.lineTo(0, r * 1.15); ctx.lineTo(-r, 0); ctx.closePath();
      ctx.fillStyle = lit ? '#ffd24c' : t.hit ? '#2fd67b' : 'rgba(255,255,255,0.28)';
      ctx.fill();
      ctx.lineWidth = lit ? 3 : 2; ctx.strokeStyle = lit ? '#fff' : 'rgba(255,255,255,0.65)'; ctx.stroke();
      ctx.restore();
    }

    if (state.boss && state.mission === 'boss') {
      const bs = state.boss;
      const r = bs.r * (1 + bs.flash * 0.18);
      ctx.save(); ctx.translate(bs.x, bs.y);
      if (Math.sin(bs.magnetPhase) > 0.35) {
        ctx.strokeStyle = `rgba(180, 110, 255, ${0.35 + Math.sin(animTime * 12) * 0.2})`;
        ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 3, 0, 0, r);
      g.addColorStop(0, '#ffa3c4'); g.addColorStop(0.55, '#e11d48'); g.addColorStop(1, '#7a0a29');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffd24c'; ctx.stroke();
      ctx.font = `${Math.floor(r * 1.05)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🎈', 0, -2);

      const bw = r * 2.1;
      ctx.fillStyle = 'rgba(20, 5, 35, 0.8)'; roundRect(-bw / 2, r + 5, bw, 8, 4); ctx.fill();
      ctx.fillStyle = '#ff477e'; roundRect(-bw / 2, r + 5, bw * (bs.hp / bs.maxHp), 8, 4); ctx.fill();
      ctx.restore();
    }

    for (const f of state.flippers) {
      const bx = f.px + Math.cos(f.angle) * f.len;
      const by = f.py + Math.sin(f.angle) * f.len;
      ctx.save(); ctx.lineCap = 'round';
      ctx.lineWidth = f.r * 2 + 4; ctx.strokeStyle = '#994900';
      ctx.beginPath(); ctx.moveTo(f.px, f.py + 3); ctx.lineTo(bx, by + 3); ctx.stroke();
      const g = ctx.createLinearGradient(f.px, f.py, bx, by);
      g.addColorStop(0, f.side === 'left' ? '#ff85c0' : '#5ce1e6'); g.addColorStop(1, '#ffd24c');
      ctx.lineWidth = f.r * 2; ctx.strokeStyle = g;
      ctx.beginPath(); ctx.moveTo(f.px, f.py); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = '#fff5b8'; ctx.beginPath(); ctx.arc(f.px, f.py, f.r * 0.62, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (const ball of state.balls) {
      for (let i = 0; i < ball.trail.length; i++) {
        const t = ball.trail[i];
        const frac = i / ball.trail.length;
        ctx.fillStyle = t.comet
          ? `rgba(255, 92, 168, ${frac * 0.62})`
          : `rgba(255, 224, 102, ${frac * 0.45})`;
        ctx.beginPath(); ctx.arc(t.x, t.y, ball.r * frac * (t.comet ? 1.05 : 0.82), 0, Math.PI * 2); ctx.fill();
      }
      ctx.save(); ctx.translate(ball.x, ball.y);
      const g = ctx.createRadialGradient(-ball.r * 0.35, -ball.r * 0.35, 1, 0, 0, ball.r);
      if (ball.cometTimer > 0) {
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#ff5ca8'); g.addColorStop(1, '#ff9f1c');
      } else {
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#ffe066'); g.addColorStop(1, '#e68a00');
      }
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, ball.r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2.4; ctx.strokeStyle = '#fffbe0'; ctx.stroke();
      ctx.restore();
    }
  }

  let lastTs = 0;
  function render(ts) {
    const dt = Math.min(0.033, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    animTime += dt;

    stepPhysics(dt);

    ctx.clearRect(0, 0, tbl.cw, tbl.ch);
    ctx.save();
    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
      const mag = shakeAmp * (shakeTimer / 0.35);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    if (state) {
      drawTable();
      drawDashHudOnCanvas();
      drawElements();
      drawDashAimArrow();
    }

    for (let i = beams.length - 1; i >= 0; i--) {
      const bm = beams[i]; bm.life -= dt * 3;
      if (bm.life <= 0) { beams.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = bm.life; ctx.strokeStyle = bm.color; ctx.lineWidth = 7 * bm.life;
      ctx.beginPath(); ctx.moveTo(bm.ax, bm.ay); ctx.lineTo(bm.bx, bm.by); ctx.stroke(); ctx.restore();
    }

    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i]; c.life -= dt;
      if (c.life <= 0) { coins.splice(i, 1); continue; }
      c.vy += 480 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 10;
      ctx.save(); ctx.translate(c.x, c.y); ctx.scale(Math.cos(c.rot), 1);
      ctx.fillStyle = '#ffd24c'; ctx.strokeStyle = '#a85f00'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= dt * 2.1;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
      ctx.save(); ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i]; ft.life -= dt * 1.25; ft.y -= 34 * dt;
      if (ft.life <= 0) { floatingTexts.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = Math.min(1, ft.life * 1.4);
      ctx.font = `700 ${ft.size}px Fredoka, sans-serif`; ctx.textAlign = 'center';
      ctx.strokeStyle = '#24083a'; ctx.lineWidth = 3.5; ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y); ctx.restore();
    }

    ctx.restore();
    requestAnimationFrame(render);
  }

  // --- Dedicated 2-Flipper Controls ---
  function syncFlipperVisuals() {
    input.left = activeLeftPointers.size > 0;
    input.right = activeRightPointers.size > 0;
    btnLeft.classList.toggle('pressed', input.left);
    btnRight.classList.toggle('pressed', input.right);
  }

  function bindFlipperButton(el, setRef) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      MagicAudio.unlock();
      setRef.add(e.pointerId);
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      syncFlipperVisuals();
      MagicAudio.haptic(10);
    });
    const end = (e) => { setRef.delete(e.pointerId); syncFlipperVisuals(); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
  }

  bindFlipperButton(btnLeft, activeLeftPointers);
  bindFlipperButton(btnRight, activeRightPointers);

  // --- Canvas Touch/Drag = Directional Comet Dash! ---
  canvas.addEventListener('pointerdown', (e) => {
    MagicAudio.unlock();
    if (!state || state.phase !== 'playing' || state.balls.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    dashDrag = {
      active: true,
      pointerId: e.pointerId,
      startX: x, startY: y,
      currX: x, currY: y,
      holdTime: 0
    };
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dashDrag.active || e.pointerId !== dashDrag.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    dashDrag.currX = e.clientX - rect.left;
    dashDrag.currY = e.clientY - rect.top;
  });

  const endDashDrag = (e) => {
    if (!dashDrag.active || e.pointerId !== dashDrag.pointerId) return;
    const dx = dashDrag.currX - dashDrag.startX;
    const dy = dashDrag.currY - dashDrag.startY;
    dashDrag.active = false;
    dashDrag.pointerId = null;
    executeDirectionalDash(dx, dy);
  };
  canvas.addEventListener('pointerup', endDashDrag);
  canvas.addEventListener('pointercancel', () => { dashDrag.active = false; });

  // Keyboard desktop helpers
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { activeLeftPointers.add('key'); syncFlipperVisuals(); }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { activeRightPointers.add('key'); syncFlipperVisuals(); }
    if (e.key === ' ') onCenterActionPress();
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { activeLeftPointers.delete('key'); syncFlipperVisuals(); }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { activeRightPointers.delete('key'); syncFlipperVisuals(); }
  });

  btnCenter.addEventListener('click', () => { MagicAudio.unlock(); onCenterActionPress(); });

  btnSound.textContent = MagicAudio.isMuted() ? '🔇' : '🔊';
  btnSound.addEventListener('click', () => {
    btnSound.textContent = MagicAudio.toggleMute() ? '🔇' : '🔊';
  });

  function openAlbum() {
    renderAlbumModal();
    modalAlbum.classList.remove('hidden');
    MagicAudio.tap();
  }
  btnAlbum.addEventListener('click', openAlbum);
  document.getElementById('btn-open-album-start').addEventListener('click', openAlbum);
  document.getElementById('btn-close-album').addEventListener('click', () => {
    modalAlbum.classList.add('hidden');
    MagicAudio.tap();
  });

  document.getElementById('btn-play').addEventListener('click', () => { MagicAudio.unlock(); startNewGame(); });
  document.getElementById('btn-restart').addEventListener('click', () => { MagicAudio.unlock(); startNewGame(); });

  document.getElementById('btn-share').addEventListener('click', async () => {
    const { uniqueCount } = getAlbumStats();
    const text = `🐰🎩 Pinball Encantado\n✨ ${state.score} pontos | 📖 ${uniqueCount}/12 Bichos Mágicos no Álbum!\nConsegue completar a coleção?`;
    const res = await MagicDaily.shareResult(text);
    document.getElementById('share-feedback').textContent = res === 'shared'
      ? 'Compartilhado! ✨'
      : res === 'copied'
        ? 'Copiado! Cole no WhatsApp 📲'
        : 'Não foi possível copiar.';
  });

  updateAlbumBadges();
  const best = MagicDaily.getBest('pinball_v3');
  if (best > 0) startBestNote.textContent = `🏆 Melhor pontuação: ${best} pts`;

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  requestAnimationFrame(render);
})();
