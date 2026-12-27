(() => {
  const COLS = 6;
  const ROWS = 7;
  const MAX_HEARTS = 5;
  const DAILY_TURNS = 12;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM refs
  const btnSound = document.getElementById('btn-sound');
  const btnMode = document.getElementById('btn-mode');
  const waveLabel = document.getElementById('wave-label');
  const waveVal = document.getElementById('wave-val');
  const scoreVal = document.getElementById('score-val');
  const mascotWrap = document.getElementById('mascot-wrap');
  const mascotSpeech = document.getElementById('mascot-speech');
  const heartsBar = document.getElementById('hearts-bar');
  const waveFill = document.getElementById('wave-fill');
  const waveProgressText = document.getElementById('wave-progress-text');
  const crystalTrayEl = document.getElementById('crystal-tray');
  const btnTick = document.getElementById('btn-tick');
  const tickChargesEl = document.getElementById('tick-charges');
  const comboBanner = document.getElementById('combo-banner');

  const modalStart = document.getElementById('modal-start');
  const modalUpgrade = document.getElementById('modal-upgrade');
  const modalGameOver = document.getElementById('modal-gameover');
  const upgradeListEl = document.getElementById('upgrade-list');
  const upgradeWaveBadge = document.getElementById('upgrade-wave-badge');
  const startBestNote = document.getElementById('start-best-note');

  // Game State
  let mode = 'endless'; // 'endless' | 'daily'
  let rng = Math.random;
  let state = null;
  let layout = { x: 0, y: 0, tile: 48, gap: 5, w: 300, h: 350 };
  let hoverCell = null;
  let pointerDown = false;
  let pointerPos = { x: 0, y: 0 };
  let draggingFromBoard = false;
  let animTime = 0;
  let shakeTimer = 0;
  let shakeAmp = 0;
  let particles = [];
  let floatingTexts = [];
  let sealEffects = [];
  let fireflies = [];
  let comboBannerTimer = 0;
  let busyResolving = false;

  const UPGRADES = [
    {
      id: 'magnet',
      icon: '🧲',
      title: 'Ímã Encantado',
      desc: 'Selos Mágicos puxam slimes vizinhos para dentro da explosão!',
      apply: (s) => { s.mods.magnetSeal = true; }
    },
    {
      id: 'wide_burst',
      icon: '💥',
      title: 'Explosão Floral 3×3',
      desc: 'Mesmo 1 ou 2 cristais sozinhos limpam toda a área 3×3.',
      apply: (s) => { s.mods.wideBurst = true; }
    },
    {
      id: 'arcane_echo',
      icon: '🌈',
      title: 'Eco Arco-Íris',
      desc: '+40% pontos em Selos Mágicos e +2 cargas de Avançar!',
      apply: (s) => { s.mods.sealMult += 0.4; s.tickCharges += 2; }
    },
    {
      id: 'potion',
      icon: '💖',
      title: 'Poção de Miau',
      desc: 'Recupera +2 corações do Caldeirão e limpa a fileira de baixo.',
      apply: (s) => {
        s.hearts = Math.min(MAX_HEARTS, s.hearts + 2);
        s.slimes = s.slimes.filter((sl) => {
          if (sl.r >= ROWS - 2) {
            spawnBurst(cellCenter(sl.c, sl.r), '#ff5ca8', 12);
            return false;
          }
          return true;
        });
      }
    },
    {
      id: 'fast_runes',
      icon: '⚡',
      title: 'Runas Rápidas',
      desc: 'Mais cristais 1 e 2 + chance maior de Cristal Solar (×2)!',
      apply: (s) => { s.mods.fastRunes = true; s.mods.solarChance += 0.18; }
    }
  ];

  // --- Geometry helpers for Magic Seal Polygon ---
  function cross(o, a, b) {
    return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  }

  function convexHull(pts) {
    if (pts.length <= 2) return pts.slice();
    const sorted = pts.slice().sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
    const lower = [];
    for (const p of sorted) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
        lower.pop();
      }
      lower.push(p);
    }
    const upper = [];
    for (let i = sorted.length - 1; i >= 0; i--) {
      const p = sorted[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
        upper.pop();
      }
      upper.push(p);
    }
    upper.pop();
    lower.pop();
    return lower.concat(upper);
  }

  function pointToSegDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return Math.hypot(px - ax, py - ay);
    let t = ((px - ax) * dx + (py - ay) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function pointInPolygon(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y;
      const xj = poly[j].x, yj = poly[j].y;
      const intersect = ((yi > py) !== (yj > py)) &&
        (px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function isCellInSeal(c, r, hull, tolerance = 0.72) {
    if (hull.length < 3) {
      // Collinear fallback: wide beam between min & max points
      const a = hull[0], b = hull[hull.length - 1];
      return pointToSegDist(c, r, a.x, a.y, b.x, b.y) <= 0.85;
    }
    if (pointInPolygon(c, r, hull)) return true;
    for (let i = 0; i < hull.length; i++) {
      const a = hull[i];
      const b = hull[(i + 1) % hull.length];
      if (pointToSegDist(c, r, a.x, a.y, b.x, b.y) <= tolerance) return true;
    }
    return false;
  }

  // --- Core state init ---
  function initFireflies() {
    fireflies = [];
    for (let i = 0; i < 18; i++) {
      fireflies.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.5 + Math.random() * 2.5,
        speed: 0.25 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function randomInt(min, max) {
    return Math.floor(rng() * (max - min + 1)) + min;
  }

  function rollCrystal(forcedTimer = null) {
    let timer = forcedTimer;
    if (timer === null) {
      const r = rng();
      if (state.mods.fastRunes) {
        timer = r < 0.36 ? 1 : r < 0.76 ? 2 : 3;
      } else {
        timer = r < 0.24 ? 1 : r < 0.62 ? 2 : 3;
      }
    }
    let special = null;
    const sr = rng();
    if (sr < state.mods.solarChance) special = 'solar';
    else if (sr < state.mods.solarChance + 0.12) special = 'magnet';
    return { id: Math.random().toString(36).slice(2), timer, special };
  }

  function startNewGame(selectedMode = mode) {
    mode = selectedMode;
    rng = mode === 'daily'
      ? MagicDaily.createRng('miau-runico-' + MagicDaily.getTodayKey())
      : Math.random;

    state = {
      score: 0,
      wave: 1,
      waveKills: 0,
      waveGoal: 7,
      turnsLeft: DAILY_TURNS,
      hearts: MAX_HEARTS,
      tickCharges: 3,
      sealsCount: 0,
      maxCombo: 0,
      slimes: [],
      crystals: [],
      tray: [],
      selectedIdx: 0,
      turnNum: 0,
      over: false,
      mods: {
        magnetSeal: false,
        wideBurst: false,
        sealMult: 1,
        fastRunes: false,
        solarChance: 0.14
      }
    };

    // Always start with 1, 2, 3 so player immediately understands sync!
    state.tray = [rollCrystal(3), rollCrystal(2), rollCrystal(1)];

    // Spawn an inviting opening pattern of cute slimes near top
    spawnSlimeRow(3, 0);
    spawnSlimeRow(2, 1);

    particles = [];
    floatingTexts = [];
    sealEffects = [];
    busyResolving = false;

    modalStart.classList.add('hidden');
    modalUpgrade.classList.add('hidden');
    modalGameOver.classList.add('hidden');

    setMascotMessage('Plante um cristal 3, depois 2 e 1 para fechar um Selo! 🌈');
    updateHud();
    renderTray();
    MagicAudio.tap();
  }

  function spawnSlimeRow(count, row = 0) {
    const occupied = new Set([
      ...state.slimes.filter((s) => s.r === row).map((s) => s.c),
      ...state.crystals.filter((c) => c.r === row).map((c) => c.c)
    ]);
    const freeCols = [];
    for (let c = 0; c < COLS; c++) {
      if (!occupied.has(c)) freeCols.push(c);
    }
    for (let i = 0; i < count && freeCols.length > 0; i++) {
      const idx = randomInt(0, freeCols.length - 1);
      const col = freeCols.splice(idx, 1)[0];
      let type = 'jelly';
      let hp = 1;
      const roll = rng();
      if (state.wave >= 2 && roll < 0.24) {
        type = 'hopper';
      } else if ((state.wave >= 2 || mode === 'daily') && roll > 0.84) {
        type = 'king';
        hp = 2;
      }
      state.slimes.push({
        id: Math.random().toString(36).slice(2),
        c: col,
        r: row,
        drawC: col,
        drawR: row - 0.8,
        type,
        hp,
        maxHp: hp,
        phase: rng() * Math.PI * 2
      });
    }
  }

  function isCellEmpty(c, r) {
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return false;
    if (state.slimes.some((s) => s.c === c && s.r === r)) return false;
    if (state.crystals.some((cr) => cr.c === c && cr.r === r)) return false;
    return true;
  }

  // --- Player Action: Place Crystal or Advance Tick ---
  function placeCrystalAt(c, r) {
    if (busyResolving || !state || state.over) return false;
    if (!isCellEmpty(c, r)) {
      MagicAudio.hurt();
      return false;
    }
    const card = state.tray[state.selectedIdx];
    if (!card) return false;

    // Place crystal with timer + 1 because the turn tick right after drops it by 1?
    // Wait: MUCH more intuitive! Existing crystals tick down by 1; the newly placed crystal keeps its printed number!
    // That way: Turn 1 place "3" (stays 3) → Turn 2 place "2" (3 becomes 2, new stays 2!) → Turn 3 place "1" (both 2s become 1, new stays 1!) → Turn 4 place anything or press Avançar -> ALL THREE HIT 0 TOGETHER!
    // Even clearer: show preview using this EXACT rule!
    state.crystals.push({
      id: card.id,
      c,
      r,
      timer: card.timer,
      justPlaced: true,
      special: card.special,
      scale: 0.1
    });

    const center = cellCenter(c, r);
    spawnBurst(center, timerColor(card.timer), 10);
    MagicAudio.place();

    // Refill tray slot with smart balancing (avoid 3 identical timers)
    let nextC = rollCrystal();
    const otherTimers = state.tray
      .filter((_, i) => i !== state.selectedIdx)
      .map((x) => x.timer);
    if (otherTimers[0] === otherTimers[1] && nextC.timer === otherTimers[0]) {
      nextC = rollCrystal(((nextC.timer) % 3) + 1);
    }
    state.tray[state.selectedIdx] = nextC;

    resolveTurn(false);
    return true;
  }

  function useAdvanceTick() {
    if (busyResolving || !state || state.over) return;
    if (state.tickCharges <= 0 || state.crystals.length === 0) return;
    state.tickCharges--;
    MagicAudio.tick();
    setMascotMessage('Tempo acelerado! Segure firme! ⏳');
    resolveTurn(true);
  }

  function resolveTurn(isAdvanceOnly) {
    busyResolving = true;
    state.turnNum++;
    if (mode === 'daily') {
      state.turnsLeft = Math.max(0, state.turnsLeft - 1);
    }

    // 1. Tick down crystals (newly placed crystal keeps its printed number on the turn it lands;
    //    existing crystals decrement by 1. On Advance Tick, ALL crystals decrement by 1!)
    for (const cr of state.crystals) {
      if (isAdvanceOnly || !cr.justPlaced) {
        cr.timer -= 1;
      }
      cr.justPlaced = false;
    }

    // 2. Check detonations (timer <= 0)
    const detonating = state.crystals.filter((cr) => cr.timer <= 0);
    state.crystals = state.crystals.filter((cr) => cr.timer > 0);

    if (detonating.length > 0) {
      detonateCrystals(detonating);
    }

    // 3. Move surviving slimes down 1 step
    moveSlimes();

    // 4. Spawn new slimes
    const spawnCount = mode === 'daily'
      ? (state.turnNum % 2 === 1 ? 2 : 1)
      : (state.turnNum % 2 === 1 ? Math.min(3, 1 + Math.floor((state.wave + 1) / 2)) : 1);
    if (state.slimes.length < 15) {
      spawnSlimeRow(spawnCount, 0);
    }

    // 5. Check wave clear / daily end / game over
    setTimeout(() => {
      busyResolving = false;
      if (state.hearts <= 0) {
        endGame(false);
        return;
      }
      if (mode === 'daily' && state.turnsLeft <= 0) {
        endGame(true);
        return;
      }
      if (mode === 'endless' && state.waveKills >= state.waveGoal) {
        openUpgradeModal();
      }
      updateHud();
      renderTray();
    }, detonating.length >= 3 ? 340 : 170);

    updateHud();
    renderTray();
  }

  function detonateCrystals(detonating) {
    const hasMagnet = state.mods.magnetSeal || detonating.some((c) => c.special === 'magnet');
    const solarBonus = detonating.filter((c) => c.special === 'solar').length;

    // Optional magnet pull before calculating hit area
    if (hasMagnet && detonating.length >= 2) {
      const avgC = detonating.reduce((a, b) => a + b.c, 0) / detonating.length;
      const avgR = detonating.reduce((a, b) => a + b.r, 0) / detonating.length;
      for (const sl of state.slimes) {
        const dc = Math.sign(Math.round(avgC) - sl.c);
        const dr = Math.sign(Math.round(avgR) - sl.r);
        const nc = sl.c + dc;
        const nr = sl.r + dr;
        if (Math.hypot(sl.c - avgC, sl.r - avgR) <= 2.6 && isCellEmpty(nc, nr)) {
          sl.c = nc;
          sl.r = nr;
        }
      }
    }

    let killedCount = 0;
    let totalPoints = 0;

    if (detonating.length >= 3) {
      // MAGIC SEAL POLYGON!
      const pts = detonating.map((d) => ({ x: d.c, y: d.r }));
      const hull = convexHull(pts);
      const pixelHull = hull.map((p) => cellCenter(p.x, p.y));

      sealEffects.push({
        pts: pixelHull,
        life: 1.0,
        isPolygon: hull.length >= 3
      });

      const survivors = [];
      for (const sl of state.slimes) {
        if (isCellInSeal(sl.c, sl.r, hull, 0.72)) {
          killedCount++;
          spawnBurst(cellCenter(sl.c, sl.r), '#ffe066', 18);
          spawnBurst(cellCenter(sl.c, sl.r), '#ff5ca8', 10);
        } else {
          survivors.push(sl);
        }
      }
      state.slimes = survivors;

      // Also award bonus points even for empty seals, huge multiplier for slimes inside!
      const mult = (detonating.length === 3 ? 3 : detonating.length === 4 ? 5 : 8) + solarBonus * 2;
      const basePts = Math.max(1, killedCount) * 80 + detonating.length * 40;
      totalPoints = Math.round(basePts * mult * state.mods.sealMult);

      state.score += totalPoints;
      state.waveKills += killedCount;
      state.sealsCount++;
      state.maxCombo = Math.max(state.maxCombo, killedCount);
      state.tickCharges = Math.min(5, state.tickCharges + 1);

      const cx = pixelHull.reduce((a, p) => a + p.x, 0) / pixelHull.length;
      const cy = pixelHull.reduce((a, p) => a + p.y, 0) / pixelHull.length;
      addFloatingText(cx, cy, `+${totalPoints} 🌈`, '#ffe066', 24);
      showComboBanner(
        killedCount >= 4
          ? `SELO LENDÁRIO! ×${mult} 🌈`
          : killedCount > 0
            ? `SELO MÁGICO! ×${mult} ✨`
            : `SELO ARCO-ÍRIS! +${totalPoints}`
      );

      shakeTimer = 0.28;
      shakeAmp = 6;
      MagicAudio.seal(detonating.length + killedCount);
      bounceMascot(false);
      setMascotMessage(
        killedCount >= 3
          ? `MIAU-RAVILHOSO!! ${killedCount} slimes purificados! 😻`
          : `Selo perfeito! +1 carga de Avançar! ✨`
      );
    } else if (detonating.length === 2) {
      // Twin Ray
      const [a, b] = detonating;
      const pa = cellCenter(a.c, a.r);
      const pb = cellCenter(b.c, b.r);
      sealEffects.push({ pts: [pa, pb], life: 0.9, isPolygon: false });

      const survivors = [];
      for (const sl of state.slimes) {
        const hitLine = pointToSegDist(sl.c, sl.r, a.c, a.r, b.c, b.r) <= (state.mods.wideBurst ? 1.25 : 0.85);
        if (hitLine) {
          sl.hp -= (1 + solarBonus);
          if (sl.hp <= 0) {
            killedCount++;
            spawnBurst(cellCenter(sl.c, sl.r), '#4dd0e1', 14);
          } else {
            survivors.push(sl);
            spawnBurst(cellCenter(sl.c, sl.r), '#fff', 6);
          }
        } else {
          survivors.push(sl);
        }
      }
      state.slimes = survivors;
      totalPoints = (killedCount * 75 + 30) * (1 + solarBonus);
      state.score += totalPoints;
      state.waveKills += killedCount;
      state.maxCombo = Math.max(state.maxCombo, killedCount);
      addFloatingText((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, `+${totalPoints} ⚡`, '#7cf7ff', 20);
      MagicAudio.burst();
      bounceMascot(false);
      if (killedCount > 0) setMascotMessage(`Raio duplo! Tente 3 juntos pro Selo! 💫`);
    } else {
      // Single crystal mini-burst
      const d = detonating[0];
      const pd = cellCenter(d.c, d.r);
      spawnBurst(pd, '#ffd54f', 16);
      const radius = state.mods.wideBurst || d.special === 'solar' ? 1.5 : 1.05;
      const survivors = [];
      for (const sl of state.slimes) {
        if (Math.hypot(sl.c - d.c, sl.r - d.r) <= radius) {
          sl.hp -= 1;
          if (sl.hp <= 0) {
            killedCount++;
            spawnBurst(cellCenter(sl.c, sl.r), '#ffd54f', 12);
          } else {
            survivors.push(sl);
          }
        } else {
          survivors.push(sl);
        }
      }
      state.slimes = survivors;
      totalPoints = killedCount * 40 + 10;
      state.score += totalPoints;
      state.waveKills += killedCount;
      if (killedCount > 0) {
        addFloatingText(pd.x, pd.y, `+${totalPoints}`, '#fff', 18);
        MagicAudio.burst();
      } else {
        MagicAudio.tick();
      }
    }
  }

  function moveSlimes() {
    // Move bottom-to-top so slimes don't overlap each other
    const ordered = state.slimes.slice().sort((a, b) => b.r - a.r);
    const survivors = [];
    let damaged = false;

    for (const sl of ordered) {
      let targetR = sl.r + 1;
      let targetC = sl.c;
      if (sl.type === 'hopper') {
        const dir = sl.c < COLS / 2 ? 1 : -1;
        const altC = sl.c + dir;
        if (altC >= 0 && altC < COLS && !ordered.some((o) => o !== sl && o.c === altC && o.r === targetR)) {
          targetC = altC;
        }
      }

      if (targetR >= ROWS) {
        // Reached Miau's cauldron!
        state.hearts = Math.max(0, state.hearts - 1);
        damaged = true;
        const pos = cellCenter(sl.c, ROWS - 1);
        spawnBurst({ x: pos.x, y: pos.y + layout.tile * 0.4 }, '#ff4466', 18);
        addFloatingText(pos.x, pos.y, '-1 ❤️', '#ff5277', 20);
        continue;
      }

      // If a crystal blocks the cell, slime nudges around or waits politely (doesn't crush player's crystal!)
      const blockedByCrystal = state.crystals.some((cr) => cr.c === targetC && cr.r === targetR);
      const blockedBySlime = survivors.some((o) => o.c === targetC && o.r === targetR);

      if (!blockedByCrystal && !blockedBySlime) {
        sl.c = targetC;
        sl.r = targetR;
      } else if (blockedByCrystal) {
        // Try sliding left or right
        const sides = [targetC - 1, targetC + 1].filter(
          (nc) => nc >= 0 && nc < COLS &&
            !state.crystals.some((cr) => cr.c === nc && cr.r === targetR) &&
            !survivors.some((o) => o.c === nc && o.r === targetR)
        );
        if (sides.length > 0) {
          sl.c = sides[0];
          sl.r = targetR;
        }
      }
      survivors.push(sl);
    }

    state.slimes = survivors;

    if (damaged) {
      shakeTimer = 0.3;
      shakeAmp = 8;
      MagicAudio.hurt();
      bounceMascot(true);
      setMascotMessage('Ai! Um slime pulou no caldeirão! 🙀');
    } else if (state.slimes.some((s) => s.r >= ROWS - 2)) {
      setMascotMessage('Cuidado! Slimes perto do caldeirão! 🙀');
    }
  }

  // --- Upgrades & End Game ---
  function openUpgradeModal() {
    upgradeWaveBadge.textContent = `ONDA ${state.wave} CONCLUÍDA!`;
    const pool = UPGRADES.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    upgradeListEl.innerHTML = '';
    pool.forEach((u) => {
      const btn = document.createElement('button');
      btn.className = 'upgrade-option';
      btn.innerHTML = `
        <div class="upgrade-ico">${u.icon}</div>
        <div class="upgrade-body">
          <strong>${u.title}</strong>
          <span>${u.desc}</span>
        </div>
      `;
      btn.addEventListener('click', () => {
        u.apply(state);
        state.wave++;
        state.waveKills = 0;
        state.waveGoal = 7 + (state.wave - 1) * 3;
        state.tickCharges = Math.min(5, state.tickCharges + 2);
        modalUpgrade.classList.add('hidden');
        MagicAudio.upgrade();
        setMascotMessage(`Onda ${state.wave} com ${u.title}! Vamos lá! ✨`);
        updateHud();
        renderTray();
      });
      upgradeListEl.appendChild(btn);
    });
    modalUpgrade.classList.remove('hidden');
    MagicAudio.upgrade();
  }

  function endGame(dailyCompleted) {
    state.over = true;
    const key = mode === 'daily' ? 'miau_daily' : 'miau_endless';
    let isRecord = false;
    if (mode === 'daily') {
      isRecord = MagicDaily.saveDailyScore('miau', state.score);
    } else {
      isRecord = MagicDaily.saveBest(key, state.score);
    }
    const best = mode === 'daily' ? MagicDaily.getDailyScore('miau') : MagicDaily.getBest(key);

    document.getElementById('go-title').textContent = dailyCompleted
      ? 'Desafio Diário Completo! 🏆'
      : 'Fim da Magia! 😿';
    document.getElementById('go-subtitle').textContent = isRecord
      ? 'NOVO RECORDE PESSOAL! Miau está orgulhoso! 😻'
      : dailyCompleted
        ? `Você fechou ${state.sealsCount} Selos Mágicos hoje!`
        : 'Os slimes alcançaram o caldeirão — tente outra vez!';
    document.getElementById('go-score').textContent = state.score;
    document.getElementById('go-best').textContent = best;
    document.getElementById('go-seals').textContent = state.sealsCount;
    document.getElementById('go-combo').textContent = state.maxCombo + ' slimes';
    document.getElementById('share-feedback').textContent = '';

    modalGameOver.classList.remove('hidden');
    if (dailyCompleted) MagicAudio.jackpot();
    else MagicAudio.gameover();
  }

  // --- Preview of Synced Magic Polygon ---
  function getSyncPreview(hover) {
    if (!state || state.over || !hover) return null;
    if (!isCellEmpty(hover.c, hover.r)) return null;
    const card = state.tray[state.selectedIdx];
    if (!card) return null;

    // Remember: when placed, existing crystals drop by 1, while new crystal stays at card.timer.
    // So any existing crystal currently at (card.timer + 1) will synchronize with this new crystal!
    const matching = state.crystals.filter((cr) => cr.timer - 1 === card.timer);
    if (matching.length === 0) return null;
    const pts = [...matching.map((m) => ({ x: m.c, y: m.r })), { x: hover.c, y: hover.r }];
    return {
      count: pts.length,
      hull: convexHull(pts),
      points: pts
    };
  }

  // --- UI & Visual Helpers ---
  function timerColor(t) {
    if (t <= 1) return '#ffae00';
    if (t === 2) return '#ff4fa3';
    return '#1ecad3';
  }

  function setMascotMessage(msg) {
    mascotSpeech.textContent = msg;
  }

  function bounceMascot(isHurt) {
    mascotWrap.classList.remove('bounce', 'hurt');
    void mascotWrap.offsetWidth;
    mascotWrap.classList.add(isHurt ? 'hurt' : 'bounce');
    setTimeout(() => mascotWrap.classList.remove('bounce', 'hurt'), 320);
  }

  function showComboBanner(text) {
    comboBanner.textContent = text;
    comboBanner.classList.add('show');
    clearTimeout(comboBannerTimer);
    comboBannerTimer = setTimeout(() => comboBanner.classList.remove('show'), 1200);
  }

  function updateHud() {
    if (!state) return;
    scoreVal.textContent = state.score;
    if (mode === 'daily') {
      waveLabel.textContent = 'TURNOS';
      waveVal.textContent = state.turnsLeft;
      btnMode.textContent = '📅 Diário';
      btnMode.classList.add('daily');
      const pct = ((DAILY_TURNS - state.turnsLeft) / DAILY_TURNS) * 100;
      waveFill.style.width = `${pct}%`;
      waveProgressText.textContent = `${DAILY_TURNS - state.turnsLeft}/${DAILY_TURNS}`;
    } else {
      waveLabel.textContent = 'ONDA';
      waveVal.textContent = state.wave;
      btnMode.textContent = '✨ Infinito';
      btnMode.classList.remove('daily');
      const pct = Math.min(100, (state.waveKills / state.waveGoal) * 100);
      waveFill.style.width = `${pct}%`;
      waveProgressText.textContent = `${Math.min(state.waveKills, state.waveGoal)}/${state.waveGoal}`;
    }

    let heartsHtml = '';
    for (let i = 0; i < MAX_HEARTS; i++) {
      heartsHtml += i < state.hearts ? '❤️' : '🤍';
    }
    heartsBar.innerHTML = heartsHtml;

    tickChargesEl.textContent = `${state.tickCharges} ${state.tickCharges === 1 ? 'carga' : 'cargas'}`;
    btnTick.disabled = state.tickCharges <= 0 || state.crystals.length === 0 || state.over;
  }

  function renderTray() {
    if (!state) return;
    crystalTrayEl.innerHTML = '';
    state.tray.forEach((cr, idx) => {
      const btn = document.createElement('button');
      btn.className = 'crystal-card' + (idx === state.selectedIdx ? ' selected' : '');
      const specialIco = cr.special === 'solar' ? '☀️' : cr.special === 'magnet' ? '🧲' : '';
      const label = cr.timer === 1 ? 'Rápido' : cr.timer === 2 ? 'Médio' : 'Longo';
      btn.innerHTML = `
        ${specialIco ? `<span class="crystal-special-badge">${specialIco}</span>` : ''}
        <div class="crystal-gem gem-${cr.timer}"><span>${cr.timer}</span></div>
        <span class="crystal-tag">${label}</span>
      `;
      btn.addEventListener('click', () => {
        MagicAudio.unlock();
        MagicAudio.tap();
        state.selectedIdx = idx;
        renderTray();
      });
      crystalTrayEl.appendChild(btn);
    });
  }

  function spawnBurst(pos, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      particles.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: 3 + Math.random() * 4.5,
        color,
        life: 1,
        star: Math.random() < 0.45
      });
    }
  }

  function addFloatingText(x, y, text, color = '#fff', size = 20) {
    floatingTexts.push({ x, y, text, color, size, life: 1 });
  }

  // --- Canvas Sizing & Coordinate Mapping ---
  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padX = 10;
    const padY = 12;
    const gap = 6;
    const maxTileW = (rect.width - padX * 2 - gap * (COLS - 1)) / COLS;
    const maxTileH = (rect.height - padY * 2 - 18 - gap * (ROWS - 1)) / ROWS;
    const tile = Math.floor(Math.min(maxTileW, maxTileH));
    const boardW = tile * COLS + gap * (COLS - 1);
    const boardH = tile * ROWS + gap * (ROWS - 1);

    layout = {
      x: Math.floor((rect.width - boardW) / 2),
      y: Math.floor((rect.height - boardH - 12) / 2),
      tile,
      gap,
      w: boardW,
      h: boardH,
      cw: rect.width,
      ch: rect.height
    };
  }

  function cellRect(c, r) {
    return {
      x: layout.x + c * (layout.tile + layout.gap),
      y: layout.y + r * (layout.tile + layout.gap),
      s: layout.tile
    };
  }

  function cellCenter(c, r) {
    const rc = cellRect(c, r);
    return { x: rc.x + rc.s / 2, y: rc.y + rc.s / 2 };
  }

  function pointToCell(clientX, clientY, applyThumbOffset = false) {
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    // Slight upward offset while dragging on touch so thumb never covers target cell!
    const py = clientY - rect.top - (applyThumbOffset ? layout.tile * 0.45 : 0);
    const step = layout.tile + layout.gap;
    const c = Math.floor((px - layout.x) / step);
    const r = Math.floor((py - layout.y) / step);
    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
      return { c, r };
    }
    return null;
  }

  // --- Drawing Helpers ---
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStar(cx, cy, spikes, outerR, innerR) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
  }

  function drawBoardFrame() {
    // Warm ornate wooden-gold frame around enchanted tile garden
    const pad = 9;
    ctx.save();
    roundRect(layout.x - pad, layout.y - pad, layout.w + pad * 2, layout.h + pad * 2 + 12, 22);
    const frameGrad = ctx.createLinearGradient(0, layout.y - pad, 0, layout.y + layout.h + pad);
    frameGrad.addColorStop(0, '#5a2887');
    frameGrad.addColorStop(1, '#39155c');
    ctx.fillStyle = frameGrad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffca3a';
    ctx.stroke();

    // Bottom Cauldron Glow Strip
    const barY = layout.y + layout.h + 3;
    roundRect(layout.x + 8, barY, layout.w - 16, 10, 6);
    const cauldronGrad = ctx.createLinearGradient(layout.x, barY, layout.x + layout.w, barY);
    cauldronGrad.addColorStop(0, '#ff5ca8');
    cauldronGrad.addColorStop(0.5, '#ffca3a');
    cauldronGrad.addColorStop(1, '#2fd67b');
    ctx.fillStyle = cauldronGrad;
    ctx.fill();

    // Individual bright enchanted tiles
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const rc = cellRect(c, r);
        const alt = (r + c) % 2 === 0;
        // Bottom 3D bevel
        roundRect(rc.x, rc.y + 3, rc.s, rc.s - 1, 11);
        ctx.fillStyle = alt ? '#cbb2f0' : '#bda0e8';
        ctx.fill();
        // Top lush tile face
        roundRect(rc.x, rc.y, rc.s, rc.s - 2, 11);
        ctx.fillStyle = r === ROWS - 1
          ? (alt ? '#ffe9f0' : '#ffdae7')
          : (alt ? '#faf4ff' : '#efe3ff');
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawSlime(sl) {
    // Smooth interpolation
    sl.drawC += (sl.c - sl.drawC) * 0.24;
    sl.drawR += (sl.r - sl.drawR) * 0.24;
    const cx = layout.x + sl.drawC * (layout.tile + layout.gap) + layout.tile / 2;
    const cy = layout.y + sl.drawR * (layout.tile + layout.gap) + layout.tile / 2;
    const rad = layout.tile * 0.38;
    const squish = Math.sin(animTime * 4.5 + sl.phase) * 0.08;
    const sx = 1 + squish;
    const sy = 1 - squish;

    ctx.save();
    ctx.translate(cx, cy + rad * 0.12);
    ctx.scale(sx, sy);

    // Shadow
    ctx.fillStyle = 'rgba(55, 16, 85, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, rad * 0.82, rad * 0.85, rad * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bunny ears for hopper
    if (sl.type === 'hopper') {
      ctx.fillStyle = '#ff5ca8';
      ctx.beginPath();
      ctx.ellipse(-rad * 0.42, -rad * 0.88, rad * 0.22, rad * 0.48, -0.25, 0, Math.PI * 2);
      ctx.ellipse(rad * 0.42, -rad * 0.88, rad * 0.22, rad * 0.48, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glossy jelly blob body
    const bodyGrad = ctx.createRadialGradient(-rad * 0.3, -rad * 0.4, rad * 0.1, 0, 0, rad * 1.15);
    if (sl.type === 'jelly') {
      bodyGrad.addColorStop(0, '#80ff9e');
      bodyGrad.addColorStop(0.6, '#27cc6a');
      bodyGrad.addColorStop(1, '#108944');
    } else if (sl.type === 'hopper') {
      bodyGrad.addColorStop(0, '#ffa3d7');
      bodyGrad.addColorStop(0.6, '#ff4599');
      bodyGrad.addColorStop(1, '#b81762');
    } else {
      bodyGrad.addColorStop(0, '#fff29e');
      bodyGrad.addColorStop(0.55, '#ffb703');
      bodyGrad.addColorStop(1, '#c96b00');
    }

    ctx.beginPath();
    ctx.moveTo(-rad, rad * 0.45);
    ctx.bezierCurveTo(-rad * 1.05, -rad * 0.95, rad * 1.05, -rad * 0.95, rad, rad * 0.45);
    ctx.quadraticCurveTo(0, rad * 0.92, -rad, rad * 0.45);
    ctx.closePath();
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.stroke();

    // Specular candy gloss
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.ellipse(-rad * 0.35, -rad * 0.32, rad * 0.22, rad * 0.12, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Cute eyes + cheeks
    const blink = Math.sin(animTime * 2.1 + sl.phase * 3) > 0.96;
    ctx.fillStyle = '#240f36';
    if (blink) {
      ctx.fillRect(-rad * 0.42, -rad * 0.02, rad * 0.25, 2.5);
      ctx.fillRect(rad * 0.17, -rad * 0.02, rad * 0.25, 2.5);
    } else {
      ctx.beginPath();
      ctx.arc(-rad * 0.3, -rad * 0.02, rad * 0.14, 0, Math.PI * 2);
      ctx.arc(rad * 0.3, -rad * 0.02, rad * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-rad * 0.34, -rad * 0.06, rad * 0.05, 0, Math.PI * 2);
      ctx.arc(rad * 0.26, -rad * 0.06, rad * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smile
    ctx.strokeStyle = '#240f36';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, rad * 0.12, rad * 0.15, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // King Crown + HP badge
    if (sl.type === 'king') {
      ctx.fillStyle = '#ffe066';
      ctx.strokeStyle = '#995400';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.45, -rad * 0.72);
      ctx.lineTo(-rad * 0.55, -rad * 1.15);
      ctx.lineTo(-rad * 0.18, -rad * 0.92);
      ctx.lineTo(0, -rad * 1.24);
      ctx.lineTo(rad * 0.18, -rad * 0.92);
      ctx.lineTo(rad * 0.55, -rad * 1.15);
      ctx.lineTo(rad * 0.45, -rad * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (sl.hp > 1) {
        ctx.fillStyle = '#fff';
        ctx.font = `700 ${Math.max(10, layout.tile * 0.24)}px Fredoka, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('2♥', 0, rad * 0.55);
      }
    }

    ctx.restore();
  }

  function drawCrystal(cr, alpha = 1) {
    cr.scale = Math.min(1, (cr.scale || 1) + 0.18);
    const center = cellCenter(cr.c, cr.r);
    const pulse = cr.timer === 1 ? 1 + Math.sin(animTime * 9) * 0.07 : 1;
    const r = layout.tile * 0.37 * cr.scale * pulse;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(center.x, center.y);

    // Aura glow when timer === 1 (ready to burst!)
    if (cr.timer === 1) {
      const aura = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.45);
      aura.addColorStop(0, 'rgba(255, 210, 60, 0.65)');
      aura.addColorStop(1, 'rgba(255, 210, 60, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Faceted gem diamond
    const g = ctx.createLinearGradient(-r, -r, r, r);
    if (cr.timer <= 1) {
      g.addColorStop(0, '#fff176');
      g.addColorStop(0.5, '#ffae00');
      g.addColorStop(1, '#e65100');
    } else if (cr.timer === 2) {
      g.addColorStop(0, '#ff9bd2');
      g.addColorStop(0.5, '#ff3f98');
      g.addColorStop(1, '#a00c54');
    } else {
      g.addColorStop(0, '#88f3ff');
      g.addColorStop(0.5, '#19b6e6');
      g.addColorStop(1, '#0b5c9e');
    }

    ctx.beginPath();
    ctx.moveTo(0, -r * 1.12);
    ctx.lineTo(r * 0.92, -r * 0.22);
    ctx.lineTo(r * 0.65, r * 0.95);
    ctx.lineTo(-r * 0.65, r * 0.95);
    ctx.lineTo(-r * 0.92, -r * 0.22);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.stroke();

    // Top facet highlight
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.02);
    ctx.lineTo(r * 0.45, -r * 0.25);
    ctx.lineTo(-r * 0.45, -r * 0.25);
    ctx.closePath();
    ctx.fill();

    // Countdown digit
    ctx.fillStyle = '#fff';
    ctx.font = `700 ${Math.floor(layout.tile * 0.44)}px Fredoka, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(40, 8, 60, 0.55)';
    ctx.shadowBlur = 4;
    ctx.fillText(String(cr.timer), 0, 2);

    // Special mini icon
    if (cr.special) {
      ctx.shadowBlur = 0;
      ctx.font = `${Math.floor(layout.tile * 0.28)}px sans-serif`;
      ctx.fillText(cr.special === 'solar' ? '☀️' : '🧲', r * 0.72, -r * 0.78);
    }

    ctx.restore();
  }

  function drawSyncPreview(preview) {
    if (!preview || !hoverCell) return;
    const pixelHull = preview.hull.map((p) => cellCenter(p.x, p.y));
    ctx.save();
    if (preview.count >= 3 && pixelHull.length >= 3) {
      ctx.beginPath();
      ctx.moveTo(pixelHull[0].x, pixelHull[0].y);
      for (let i = 1; i < pixelHull.length; i++) ctx.lineTo(pixelHull[i].x, pixelHull[i].y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 206, 58, 0.26)';
      ctx.fill();
    }
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -animTime * 28;
    ctx.lineWidth = preview.count >= 3 ? 3.5 : 2.5;
    ctx.strokeStyle = preview.count >= 3 ? '#ff9f1c' : '#ff4fa3';
    ctx.beginPath();
    ctx.moveTo(pixelHull[0].x, pixelHull[0].y);
    for (let i = 1; i < pixelHull.length; i++) ctx.lineTo(pixelHull[i].x, pixelHull[i].y);
    if (pixelHull.length >= 3) ctx.closePath();
    ctx.stroke();

    // Highlight slimes that would be caught!
    if (preview.count >= 3) {
      for (const sl of state.slimes) {
        if (isCellInSeal(sl.c, sl.r, preview.hull, 0.72)) {
          const pos = cellCenter(sl.c, sl.r);
          ctx.setLineDash([]);
          ctx.strokeStyle = '#ffca3a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, layout.tile * 0.45, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function drawSyncedLinksOnBoard() {
    // Subtle shimmering link between existing crystals that share timer === 1!
    const ready = state.crystals.filter((c) => c.timer === 1);
    if (ready.length < 2) return;
    const hull = convexHull(ready.map((c) => ({ x: c.c, y: c.r }))).map((p) => cellCenter(p.x, p.y));
    ctx.save();
    ctx.strokeStyle = ready.length >= 3
      ? `rgba(255, 196, 36, ${0.5 + Math.sin(animTime * 8) * 0.3})`
      : 'rgba(255, 160, 40, 0.35)';
    ctx.lineWidth = ready.length >= 3 ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(hull[0].x, hull[0].y);
    for (let i = 1; i < hull.length; i++) ctx.lineTo(hull[i].x, hull[i].y);
    if (hull.length >= 3) {
      ctx.closePath();
      ctx.fillStyle = `rgba(255, 214, 70, ${0.12 + Math.sin(animTime * 8) * 0.06})`;
      ctx.fill();
    }
    ctx.stroke();
    ctx.restore();
  }

  // --- Main Render Loop ---
  let lastTs = 0;
  function render(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    animTime += dt;

    ctx.clearRect(0, 0, layout.cw, layout.ch);

    // Twinkling background fireflies
    for (const f of fireflies) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(animTime * f.speed * 3 + f.phase));
      ctx.fillStyle = `rgba(255, 232, 140, ${a})`;
      ctx.beginPath();
      ctx.arc(f.x * layout.cw, f.y * layout.ch, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
      const mag = shakeAmp * (shakeTimer / 0.3);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    drawBoardFrame();

    if (state) {
      drawSyncedLinksOnBoard();

      // Hover cell preview + sync polygon preview
      if (hoverCell && !state.over && isCellEmpty(hoverCell.c, hoverCell.r)) {
        const preview = getSyncPreview(hoverCell);
        drawSyncPreview(preview);
        const card = state.tray[state.selectedIdx];
        if (card) {
          drawCrystal({ c: hoverCell.c, r: hoverCell.r, timer: card.timer, special: card.special, scale: 1 }, 0.65);
        }
      }

      // Draw crystals
      for (const cr of state.crystals) {
        drawCrystal(cr, 1);
      }

      // Draw cute slimes
      for (const sl of state.slimes) {
        drawSlime(sl);
      }
    }

    // Active Magic Seal Rainbow Polygon Flashes
    for (let i = sealEffects.length - 1; i >= 0; i--) {
      const eff = sealEffects[i];
      eff.life -= dt * 1.9;
      if (eff.life <= 0) {
        sealEffects.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = eff.life;
      const pts = eff.pts;
      if (eff.isPolygon && pts.length >= 3) {
        const g = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[2].x, pts[2].y);
        g.addColorStop(0, 'rgba(255, 92, 168, 0.65)');
        g.addColorStop(0.5, 'rgba(255, 214, 70, 0.72)');
        g.addColorStop(1, 'rgba(30, 202, 211, 0.65)');
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.closePath();
        ctx.fillStyle = g;
        ctx.fill();
      }
      ctx.lineWidth = 7 * eff.life + 2;
      ctx.strokeStyle = '#fff9d6';
      ctx.shadowColor = '#ffca3a';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
      if (eff.isPolygon && pts.length >= 3) ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt * 1.8;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      if (p.star) {
        drawStar(p.x, p.y, 4, p.size * 1.4, p.size * 0.55);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating score popups
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt * 1.2;
      ft.y -= 36 * dt;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life * 1.4);
      ctx.font = `700 ${ft.size}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#3d155c';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
    requestAnimationFrame(render);
  }

  // --- Pointer / Touch Events ---
  canvas.addEventListener('pointerdown', (e) => {
    MagicAudio.unlock();
    pointerDown = true;
    draggingFromBoard = e.pointerType === 'touch';
    pointerPos = { x: e.clientX, y: e.clientY };
    hoverCell = pointToCell(e.clientX, e.clientY, draggingFromBoard);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointerDown && e.pointerType === 'touch') return;
    pointerPos = { x: e.clientX, y: e.clientY };
    hoverCell = pointToCell(e.clientX, e.clientY, draggingFromBoard);
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!pointerDown) return;
    pointerDown = false;
    const cell = pointToCell(e.clientX, e.clientY, draggingFromBoard);
    hoverCell = null;
    if (cell) {
      placeCrystalAt(cell.c, cell.r);
    }
  });

  canvas.addEventListener('pointerleave', () => {
    if (!pointerDown) hoverCell = null;
  });

  // --- Buttons ---
  btnSound.textContent = MagicAudio.isMuted() ? '🔇' : '🔊';
  btnSound.addEventListener('click', () => {
    const muted = MagicAudio.toggleMute();
    btnSound.textContent = muted ? '🔇' : '🔊';
  });

  btnMode.addEventListener('click', () => {
    MagicAudio.unlock();
    startNewGame(mode === 'endless' ? 'daily' : 'endless');
  });

  btnTick.addEventListener('click', () => {
    MagicAudio.unlock();
    useAdvanceTick();
  });

  document.getElementById('btn-play-endless').addEventListener('click', () => {
    MagicAudio.unlock();
    startNewGame('endless');
  });

  document.getElementById('btn-play-daily').addEventListener('click', () => {
    MagicAudio.unlock();
    startNewGame('daily');
  });

  document.getElementById('btn-restart').addEventListener('click', () => {
    MagicAudio.unlock();
    startNewGame(mode);
  });

  document.getElementById('btn-share').addEventListener('click', async () => {
    const tag = mode === 'daily' ? `Desafio Diário (${MagicDaily.getTodayKey()})` : `Onda ${state.wave}`;
    const sealIcons = '🌈'.repeat(Math.min(6, Math.max(1, state.sealsCount)));
    const text = `🐱✨ Miau Rúnico — ${tag}\n💎 ${state.score} pontos | ${sealIcons} (${state.sealsCount} Selos)\nConsegue bater o meu recorde?`;
    const res = await MagicDaily.shareResult(text);
    const fb = document.getElementById('share-feedback');
    fb.textContent = res === 'shared'
      ? 'Compartilhado com sucesso! ✨'
      : res === 'copied'
        ? 'Copiado! É só colar no WhatsApp 📲'
        : 'Não foi possível copiar.';
  });

  // Boot
  const bestEnd = MagicDaily.getBest('miau_endless');
  const bestDay = MagicDaily.getDailyScore('miau');
  if (bestEnd > 0 || bestDay > 0) {
    startBestNote.textContent = `🏆 Recorde Infinito: ${bestEnd}  •  📅 Hoje: ${bestDay}`;
  }

  initFireflies();
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  requestAnimationFrame(render);
})();
