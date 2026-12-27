(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM refs
  const btnSound = document.getElementById('btn-sound');
  const btnMode = document.getElementById('btn-mode');
  const stageVal = document.getElementById('stage-val');
  const scoreVal = document.getElementById('score-val');
  const mascotWrap = document.getElementById('mascot-wrap');
  const mascotSpeech = document.getElementById('mascot-speech');
  const orbsBar = document.getElementById('orbs-bar');
  const gemsLeftPill = document.getElementById('gems-left-pill');
  const eventBanner = document.getElementById('event-banner');
  const btnLeft = document.getElementById('btn-left');
  const btnRight = document.getElementById('btn-right');
  const btnLaunch = document.getElementById('btn-launch');

  const modalStart = document.getElementById('modal-start');
  const modalUpgrade = document.getElementById('modal-upgrade');
  const modalGameOver = document.getElementById('modal-gameover');
  const upgradeListEl = document.getElementById('upgrade-list');
  const upgradeBadge = document.getElementById('upgrade-badge');
  const startBestNote = document.getElementById('start-best-note');

  const UPGRADES = [
    {
      id: 'multiball_easy',
      icon: '🔔',
      title: 'Sino Turbo (Multiball)',
      desc: 'Sino ativa Multiball com só 2 batidas e solta 3 orbes de uma vez!',
      apply: (s) => { s.mods.bellHitsNeeded = 2; s.mods.multiballExtra = 2; }
    },
    {
      id: 'fire_orb',
      icon: '🔥',
      title: 'Orbe Flamejante',
      desc: 'Atravessa gemas normais sem desviar e paga +50% moedas!',
      apply: (s) => { s.mods.fireOrb = true; s.mods.coinMult += 0.5; }
    },
    {
      id: 'magic_bridge',
      icon: '🌉',
      title: 'Ponte Protetora',
      desc: 'Escudo dourado fecha o vão entre os flippers nos primeiros 12s de cada mesa!',
      apply: (s) => { s.mods.bridgeDuration = 12; }
    },
    {
      id: 'giant_orb',
      icon: '🌟',
      title: 'Orbe Gigante',
      desc: 'Sua orbe fica 25% maior — muito mais fácil acertar e rebater!',
      apply: (s) => { s.mods.orbScale = Math.min(1.45, s.mods.orbScale + 0.25); }
    },
    {
      id: 'spark_bumpers',
      icon: '⚡',
      title: 'Bumpers Relâmpago',
      desc: 'Bater nos bumpers do topo solta raios que acertam gemas próximas!',
      apply: (s) => { s.mods.sparkBumpers = true; }
    },
    {
      id: 'extra_orb',
      icon: '🟡',
      title: 'Orbe Extra + Bônus',
      desc: 'Ganha +1 Orbe reserva imediatamente e +250 moedas!',
      apply: (s) => { s.orbsLeft = Math.min(5, s.orbsLeft + 1); s.score += 250; }
    }
  ];

  // State
  let mode = 'show'; // 'show' | 'daily'
  let rng = Math.random;
  let state = null;
  let tbl = { x: 8, y: 8, w: 320, h: 480, cw: 340, ch: 500 };
  let animTime = 0;
  let shakeTimer = 0;
  let shakeAmp = 0;
  let bannerTimer = 0;
  let particles = [];
  let coins = [];
  let floatingTexts = [];
  let lightningArcs = [];

  // Multi-pointer flipper controls
  const input = { left: false, right: false };
  const activeLeftPointers = new Set();
  const activeRightPointers = new Set();

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = 8;
    tbl = {
      x: pad,
      y: pad,
      w: Math.max(220, rect.width - pad * 2),
      h: Math.max(300, rect.height - pad * 2),
      cw: rect.width,
      ch: rect.height
    };
    if (state) rebuildGeometryForSize();
  }

  function buildFlippersAndRails() {
    const { x, y, w, h } = tbl;
    const fy = y + h - 56;
    const flen = w * 0.235;
    const pivotOffset = w * 0.215;

    const restDeg = 27 * (Math.PI / 180);
    const upDeg = -31 * (Math.PI / 180);

    state.flippers = [
      {
        side: 'left',
        px: x + pivotOffset,
        py: fy,
        len: flen,
        r: 9,
        restAngle: restDeg,
        upAngle: upDeg,
        angle: restDeg,
        prevAngle: restDeg,
        omega: 0
      },
      {
        side: 'right',
        px: x + w - pivotOffset,
        py: fy,
        len: flen,
        r: 9,
        restAngle: Math.PI - restDeg,
        upAngle: Math.PI - upDeg,
        angle: Math.PI - restDeg,
        prevAngle: Math.PI - restDeg,
        omega: 0
      }
    ];

    // Smooth angled golden inlane rails funneling balls cleanly onto flippers
    const railTopY = fy - h * 0.13;
    const railTopInset = 10;
    state.rails = [
      { ax: x + railTopInset, ay: railTopY, bx: state.flippers[0].px - 2, by: fy - 2 },
      { ax: x + w - railTopInset, ay: railTopY, bx: state.flippers[1].px + 2, by: fy - 2 },
      // Top corner deflectors so ball curves smoothly around the top arch
      { ax: x + 8, ay: y + 48, bx: x + 48, ay: y + 8 },
      { ax: x + w - 8, ay: y + 48, bx: x + w - 48, ay: y + 8 }
    ];
  }

  function rebuildGeometryForSize() {
    buildFlippersAndRails();
    const { x, y, w, h } = tbl;
    for (const b of state.bumpers) {
      b.x = x + b.nx * w;
      b.y = y + b.ny * h;
      b.r = Math.max(19, Math.min(25, w * 0.068));
    }
    for (const g of state.gems) {
      g.x = x + g.nx * w;
      g.y = y + g.ny * h;
      g.r = Math.max(12, Math.min(16, w * 0.043));
    }
    if (state.bell) {
      state.bell.x = x + 0.5 * w;
      state.bell.y = y + 0.13 * h;
      state.bell.r = Math.max(19, Math.min(23, w * 0.062));
    }
  }

  function generateStageLayout(stageNum) {
    const { x, y, w, h } = tbl;

    // 3 Musical Bumpers in upper playfield
    const bumperLayouts = [
      [{ nx: 0.28, ny: 0.25 }, { nx: 0.72, ny: 0.25 }, { nx: 0.50, ny: 0.36 }],
      [{ nx: 0.24, ny: 0.31 }, { nx: 0.76, ny: 0.31 }, { nx: 0.50, ny: 0.24 }],
      [{ nx: 0.32, ny: 0.23 }, { nx: 0.68, ny: 0.23 }, { nx: 0.50, ny: 0.39 }]
    ];
    const bSet = bumperLayouts[(stageNum - 1) % bumperLayouts.length];
    const bColors = [
      ['#ff8ab4', '#d81b60'],
      ['#7ce8ff', '#0077c2'],
      ['#ffe57f', '#e68a00']
    ];
    state.bumpers = bSet.map((p, i) => ({
      nx: p.nx,
      ny: p.ny,
      x: x + p.nx * w,
      y: y + p.ny * h,
      r: Math.max(19, Math.min(25, w * 0.068)),
      c1: bColors[i][0],
      c2: bColors[i][1],
      flash: 0
    }));

    // Top Multiball Bell
    state.bell = {
      x: x + 0.5 * w,
      y: y + 0.13 * h,
      r: Math.max(19, Math.min(23, w * 0.062)),
      hits: 0,
      flash: 0
    };

    // Golden Target Gems (distinct satisfying patterns per stage!)
    const gems = [];
    const pattern = (stageNum - 1) % 4;
    if (pattern === 0) {
      // Rainbow Arch
      const count = 9;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const nx = 0.16 + t * 0.68;
        const ny = 0.57 - Math.sin(t * Math.PI) * 0.13;
        gems.push({ nx, ny, gold: true });
      }
      gems.push({ nx: 0.5, ny: 0.56, gold: true });
    } else if (pattern === 1) {
      // Royal Diamond
      const pts = [
        [0.5, 0.44], [0.36, 0.50], [0.64, 0.50],
        [0.22, 0.56], [0.50, 0.56], [0.78, 0.56],
        [0.36, 0.62], [0.64, 0.62], [0.50, 0.68],
        [0.20, 0.44], [0.80, 0.44]
      ];
      pts.forEach(([nx, ny]) => gems.push({ nx, ny, gold: true }));
    } else if (pattern === 2) {
      // Twin Wings + Center Star
      const pts = [
        [0.18, 0.43], [0.28, 0.49], [0.38, 0.55], [0.22, 0.60],
        [0.82, 0.43], [0.72, 0.49], [0.62, 0.55], [0.78, 0.60],
        [0.50, 0.51], [0.50, 0.63], [0.40, 0.66], [0.60, 0.66]
      ];
      pts.forEach(([nx, ny]) => gems.push({ nx, ny, gold: true }));
    } else {
      // Procedural Symmetric Constellation
      const rows = 3;
      for (let r = 0; r < rows; r++) {
        const ny = 0.46 + r * 0.095;
        const pairs = 2;
        for (let p = 0; p < pairs; p++) {
          const offset = 0.12 + p * 0.17 + (rng() - 0.5) * 0.05;
          gems.push({ nx: 0.5 - offset, ny, gold: true });
          gems.push({ nx: 0.5 + offset, ny, gold: true });
        }
      }
    }

    // Add 3 bonus Emerald/Pink jewel pegs on the flanks for extra ricochets
    gems.push({ nx: 0.14, ny: 0.34, gold: false });
    gems.push({ nx: 0.86, ny: 0.34, gold: false });

    state.gems = gems.map((g, idx) => ({
      id: idx,
      nx: g.nx,
      ny: g.ny,
      x: x + g.nx * w,
      y: y + g.ny * h,
      r: Math.max(12, Math.min(16, w * 0.043)),
      gold: g.gold,
      alive: true,
      respawn: 0
    }));

    state.goldTotal = state.gems.filter((g) => g.gold).length;
    state.goldCleared = 0;
    state.bridgeTimer = state.mods.bridgeDuration;
  }

  function spawnOrb(isMultiball = false) {
    const baseR = Math.max(11, Math.min(13.5, tbl.w * 0.036));
    const r = baseR * state.mods.orbScale;
    const fromRight = rng() < 0.5;
    const startX = isMultiball
      ? tbl.x + tbl.w * (0.35 + rng() * 0.3)
      : tbl.x + tbl.w * (fromRight ? 0.84 : 0.16);
    const startY = isMultiball ? tbl.y + tbl.h * 0.22 : tbl.y + tbl.h * 0.45;
    const vx = isMultiball
      ? (rng() - 0.5) * 260
      : (fromRight ? -1 : 1) * (120 + rng() * 80);
    const vy = isMultiball ? -140 - rng() * 100 : -460 - rng() * 70;

    state.balls.push({
      x: startX,
      y: startY,
      vx,
      vy,
      r,
      trail: [],
      fire: state.mods.fireOrb
    });
  }

  function startNewGame(selectedMode = mode) {
    mode = selectedMode;
    rng = mode === 'daily'
      ? MagicDaily.createRng('pinball-magico-' + MagicDaily.getTodayKey())
      : Math.random;

    state = {
      stage: 1,
      score: 0,
      orbsLeft: 3,
      combo: 0,
      maxCombo: 0,
      balls: [],
      bumpers: [],
      gems: [],
      bell: null,
      flippers: [],
      rails: [],
      goldTotal: 0,
      goldCleared: 0,
      bridgeTimer: 6,
      phase: 'playing', // 'playing' | 'ready_launch' | 'upgrade' | 'over'
      mods: {
        bellHitsNeeded: 3,
        multiballExtra: 2,
        fireOrb: false,
        coinMult: 1,
        bridgeDuration: 6,
        orbScale: 1,
        sparkBumpers: false
      }
    };

    particles = [];
    coins = [];
    floatingTexts = [];
    lightningArcs = [];

    buildFlippersAndRails();
    generateStageLayout(1);
    spawnOrb(false);

    modalStart.classList.add('hidden');
    modalUpgrade.classList.add('hidden');
    modalGameOver.classList.add('hidden');
    btnLaunch.classList.add('hidden');

    setMascotMessage('Estoure todas as Gemas Douradas! Use ESQ e DIR! 🎩');
    updateHud();
    MagicAudio.place();
  }

  function triggerMultiball() {
    state.bell.hits = 0;
    const extra = state.mods.multiballExtra;
    for (let i = 0; i < extra; i++) {
      if (state.balls.length < 5) spawnOrb(true);
    }
    state.bridgeTimer = Math.max(state.bridgeTimer, 6);
    spawnCoinFountain(state.bell.x, state.bell.y, 24);
    showEventBanner('FEBRE MULTIBALL!! 🔔✨');
    setMascotMessage('3 ORBES NA MESA!! CHUVA DE MOEDAS!! 🐰🪙');
    bounceMascot(false);
    shakeTimer = 0.35;
    shakeAmp = 7;
    MagicAudio.jackpot();
  }

  function onGemDestroyed(g) {
    g.alive = false;
    state.combo++;
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    const pts = Math.round((g.gold ? 60 : 35) * (1 + Math.min(2, state.combo * 0.12)) * state.mods.coinMult);
    state.score += pts;

    spawnSparkles(g.x, g.y, g.gold ? '#ffd24c' : '#ff5ca8', 14);
    spawnCoinFountain(g.x, g.y, g.gold ? 4 : 2);
    addFloatingText(g.x, g.y - 12, `+${pts}`, g.gold ? '#ffe066' : '#ffb3da', 17);
    MagicAudio.pegHit(Math.min(9, state.combo - 1));

    if (g.gold) {
      state.goldCleared++;
      if (state.goldCleared >= state.goldTotal) {
        onStageClear();
      }
    } else {
      g.respawn = 8; // Flank bonus gems respawn after 8s!
    }
    updateHud();
  }

  function onStageClear() {
    state.phase = 'upgrade';
    const clearBonus = 300 + state.stage * 100;
    state.score += clearBonus;
    state.orbsLeft = Math.min(5, state.orbsLeft + 1);
    spawnCoinFountain(tbl.x + tbl.w / 2, tbl.y + tbl.h * 0.4, 30);
    showEventBanner(`FASE ${state.stage} LIMPA! +${clearBonus} 🪙`);
    MagicAudio.jackpot();
    bounceMascot(false);
    updateHud();

    setTimeout(() => {
      openUpgradeModal();
    }, 850);
  }

  function openUpgradeModal() {
    upgradeBadge.textContent = `FASE ${state.stage} CONCLUÍDA! (+1 ORBE 🟡)`;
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
        state.stage++;
        state.balls = [];
        state.combo = 0;
        generateStageLayout(state.stage);
        spawnOrb(false);
        state.phase = 'playing';
        modalUpgrade.classList.add('hidden');
        MagicAudio.upgrade();
        setMascotMessage(`Fase ${state.stage} com ${u.title}! Vamos lá! ✨`);
        updateHud();
      });
      upgradeListEl.appendChild(btn);
    });
    modalUpgrade.classList.remove('hidden');
  }

  function endGame() {
    state.phase = 'over';
    const key = mode === 'daily' ? 'pinball_daily' : 'pinball_show';
    let isRecord = false;
    if (mode === 'daily') {
      isRecord = MagicDaily.saveDailyScore('pinball', state.score);
    } else {
      isRecord = MagicDaily.saveBest(key, state.score);
    }
    const best = mode === 'daily' ? MagicDaily.getDailyScore('pinball') : MagicDaily.getBest(key);

    document.getElementById('go-title').textContent = isRecord ? 'NOVO RECORDE! 🏆🎩' : 'Show Encerrado! 🐰';
    document.getElementById('go-subtitle').textContent = isRecord
      ? 'O Coelho Mágico aplaudiu de pé!'
      : `Você chegou à Fase ${state.stage} com combo máximo ×${state.maxCombo}!`;
    document.getElementById('go-score').textContent = state.score;
    document.getElementById('go-best').textContent = best;
    document.getElementById('go-stage').textContent = state.stage;
    document.getElementById('go-combo').textContent = '×' + state.maxCombo;
    document.getElementById('share-feedback').textContent = '';

    modalGameOver.classList.remove('hidden');
    MagicAudio.gameover();
  }

  // --- Physics Helpers ---
  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    return { x: ax + t * dx, y: ay + t * dy, t };
  }

  function stepPhysics(dt) {
    if (!state || state.phase !== 'playing') return;

    if (state.bridgeTimer > 0) state.bridgeTimer = Math.max(0, state.bridgeTimer - dt);
    for (const b of state.bumpers) b.flash = Math.max(0, b.flash - dt * 3.5);
    if (state.bell) state.bell.flash = Math.max(0, state.bell.flash - dt * 3.5);
    for (const g of state.gems) {
      if (!g.alive && !g.gold && g.respawn > 0) {
        g.respawn -= dt;
        if (g.respawn <= 0) {
          g.alive = true;
          spawnSparkles(g.x, g.y, '#7ce8ff', 8);
        }
      }
    }

    const subSteps = 6;
    const sdt = dt / subSteps;
    const leftW = tbl.x + 10;
    const rightW = tbl.x + tbl.w - 10;
    const topW = tbl.y + 10;
    const drainY = tbl.y + tbl.h + 26;

    for (let s = 0; s < subSteps; s++) {
      // Update flippers smoothly with crisp angular velocity
      for (const f of state.flippers) {
        const pressed = f.side === 'left' ? input.left : input.right;
        const target = pressed ? f.upAngle : f.restAngle;
        const diff = target - f.angle;
        const maxRate = pressed ? 24 : 14;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), maxRate * sdt);
        f.prevAngle = f.angle;
        f.angle += step;
        f.omega = step / sdt;
      }

      // Step every active ball
      for (let bi = state.balls.length - 1; bi >= 0; bi--) {
        const ball = state.balls[bi];
        ball.vy += 680 * sdt; // Crisp arcade pinball gravity
        const spd = Math.hypot(ball.vx, ball.vy);
        if (spd > 820) {
          ball.vx = (ball.vx / spd) * 820;
          ball.vy = (ball.vy / spd) * 820;
        }
        ball.x += ball.vx * sdt;
        ball.y += ball.vy * sdt;

        // Outer walls
        if (ball.x - ball.r < leftW) {
          ball.x = leftW + ball.r;
          ball.vx = Math.abs(ball.vx) * 0.82;
        } else if (ball.x + ball.r > rightW) {
          ball.x = rightW - ball.r;
          ball.vx = -Math.abs(ball.vx) * 0.82;
        }
        if (ball.y - ball.r < topW) {
          ball.y = topW + ball.r;
          ball.vy = Math.abs(ball.vy) * 0.82;
        }

        // Protective Magic Bridge between flippers!
        if (state.bridgeTimer > 0) {
          const fl = state.flippers[0], fr = state.flippers[1];
          const by = fl.py + 22;
          if (ball.y + ball.r > by && ball.y < by + 18 && ball.x > fl.px && ball.x < fr.px && ball.vy > 0) {
            ball.y = by - ball.r;
            ball.vy = -Math.max(460, Math.abs(ball.vy) * 1.05);
            ball.vx += (Math.random() - 0.5) * 120;
            spawnSparkles(ball.x, by, '#ffd24c', 12);
            MagicAudio.burst();
          }
        }

        // Angled Guide Rails
        for (const rail of state.rails) {
          const cp = closestPointOnSegment(ball.x, ball.y, rail.ax, rail.ay, rail.bx, rail.by);
          const dx = ball.x - cp.x;
          const dy = ball.y - cp.y;
          const dist = Math.hypot(dx, dy);
          const minD = ball.r + 5;
          if (dist < minD && dist > 0.0001) {
            const nx = dx / dist, ny = dy / dist;
            ball.x = cp.x + nx * minD;
            ball.y = cp.y + ny * minD;
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) {
              ball.vx -= 1.65 * vn * nx;
              ball.vy -= 1.65 * vn * ny;
            }
          }
        }

        // Flippers (Real angular-velocity swept capsule collision!)
        for (const f of state.flippers) {
          const bx = f.px + Math.cos(f.angle) * f.len;
          const by = f.py + Math.sin(f.angle) * f.len;
          const cp = closestPointOnSegment(ball.x, ball.y, f.px, f.py, bx, by);
          const dx = ball.x - cp.x;
          const dy = ball.y - cp.y;
          const dist = Math.hypot(dx, dy);
          const minD = ball.r + f.r;
          if (dist < minD && dist > 0.0001) {
            const nx = dx / dist, ny = dy / dist;
            ball.x = cp.x + nx * (minD + 0.5);
            ball.y = cp.y + ny * (minD + 0.5);

            // Surface velocity of flipper at contact point
            const rx = cp.x - f.px;
            const ry = cp.y - f.py;
            const fvx = -f.omega * ry;
            const fvy = f.omega * rx;

            const rvx = ball.vx - fvx;
            const rvy = ball.vy - fvy;
            const vn = rvx * nx + rvy * ny;

            if (vn < 0) {
              const rest = 0.62;
              ball.vx = rvx - (1 + rest) * vn * nx + fvx;
              ball.vy = rvy - (1 + rest) * vn * ny + fvy;

              // Crisp upward snap when player actively swings the flipper up!
              const swingingUp = (f.side === 'left' && f.omega < -1) || (f.side === 'right' && f.omega > 1);
              if (swingingUp) {
                const power = 520 + cp.t * 240;
                ball.vy = Math.min(ball.vy, -power);
                ball.vx += (f.side === 'left' ? 1 : -1) * (cp.t - 0.45) * 260;
                state.combo = 0; // Fresh shot combo
                spawnSparkles(cp.x, cp.y, '#fff59d', 8);
                MagicAudio.place();
              }
            }
          }
        }

        // Musical Bumpers (High-energy rebound!)
        for (const b of state.bumpers) {
          const dx = ball.x - b.x;
          const dy = ball.y - b.y;
          const dist = Math.hypot(dx, dy);
          const minD = ball.r + b.r;
          if (dist < minD && dist > 0.0001) {
            const nx = dx / dist, ny = dy / dist;
            ball.x = b.x + nx * (minD + 1);
            ball.y = b.y + ny * (minD + 1);
            const kick = 490;
            ball.vx = nx * kick + (Math.random() - 0.5) * 40;
            ball.vy = ny * kick;
            b.flash = 1.0;

            state.combo++;
            state.maxCombo = Math.max(state.maxCombo, state.combo);
            const pts = Math.round((state.mods.sparkBumpers ? 90 : 45) * state.mods.coinMult);
            state.score += pts;
            spawnSparkles(b.x + nx * b.r, b.y + ny * b.r, b.c1, 12);
            addFloatingText(b.x, b.y - b.r - 6, `+${pts}`, b.c1, 16);
            shakeTimer = 0.12;
            shakeAmp = 3.5;
            MagicAudio.pegHit(Math.min(9, state.combo));
            updateHud();

            // Spark Bumper upgrade: zap nearest alive gem!
            if (state.mods.sparkBumpers) {
              let nearest = null, nd = 160;
              for (const g of state.gems) {
                if (!g.alive) continue;
                const d = Math.hypot(g.x - b.x, g.y - b.y);
                if (d < nd) { nd = d; nearest = g; }
              }
              if (nearest) {
                lightningArcs.push({ ax: b.x, ay: b.y, bx: nearest.x, by: nearest.y, life: 1 });
                onGemDestroyed(nearest);
              }
            }
          }
        }

        // Top Multiball Bell
        if (state.bell) {
          const bl = state.bell;
          const dx = ball.x - bl.x;
          const dy = ball.y - bl.y;
          const dist = Math.hypot(dx, dy);
          const minD = ball.r + bl.r;
          if (dist < minD && dist > 0.0001) {
            const nx = dx / dist, ny = dy / dist;
            ball.x = bl.x + nx * (minD + 1);
            ball.y = bl.y + ny * (minD + 1);
            ball.vx = nx * 420;
            ball.vy = ny * 420;
            if (bl.flash <= 0.15) {
              bl.flash = 1.0;
              bl.hits++;
              state.score += Math.round(100 * state.mods.coinMult);
              spawnSparkles(bl.x, bl.y, '#ffd24c', 16);
              MagicAudio.coin();
              if (bl.hits >= state.mods.bellHitsNeeded) {
                triggerMultiball();
              } else {
                const rem = state.mods.bellHitsNeeded - bl.hits;
                addFloatingText(bl.x, bl.y + 30, `SINO! Falta ${rem} 🔔`, '#ffe066', 16);
                setMascotMessage(`Sino tocado! Falta ${rem} para MULTIBALL! 🔔`);
              }
              updateHud();
            }
          }
        }

        // Target Gems
        for (const g of state.gems) {
          if (!g.alive) continue;
          const dx = ball.x - g.x;
          const dy = ball.y - g.y;
          const dist = Math.hypot(dx, dy);
          const minD = ball.r + g.r;
          if (dist < minD && dist > 0.0001) {
            if (!ball.fire) {
              const nx = dx / dist, ny = dy / dist;
              ball.x = g.x + nx * (minD + 0.5);
              ball.y = g.y + ny * (minD + 0.5);
              const vn = ball.vx * nx + ball.vy * ny;
              if (vn < 0) {
                ball.vx -= 1.85 * vn * nx;
                ball.vy -= 1.85 * vn * ny;
              }
            }
            onGemDestroyed(g);
            if (state.phase !== 'playing') return;
          }
        }

        // Drain check
        if (ball.y > drainY) {
          state.balls.splice(bi, 1);
          if (state.balls.length === 0) {
            state.orbsLeft--;
            state.combo = 0;
            updateHud();
            if (state.orbsLeft <= 0) {
              endGame();
              return;
            } else {
              state.phase = 'ready_launch';
              btnLaunch.classList.remove('hidden');
              MagicAudio.hurt();
              bounceMascot(true);
              setMascotMessage(`Ops! Restam ${state.orbsLeft} orbes — toque em LANÇAR! ✨`);
              return;
            }
          }
        }
      }
    }

    // Trails
    for (const ball of state.balls) {
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 14) ball.trail.shift();
    }
  }

  // --- UI & VFX ---
  function setMascotMessage(msg) { mascotSpeech.textContent = msg; }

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
    bannerTimer = setTimeout(() => eventBanner.classList.remove('show'), 1200);
  }

  function updateHud() {
    if (!state) return;
    stageVal.textContent = state.stage;
    scoreVal.textContent = state.score;
    gemsLeftPill.textContent = `💎 ${state.goldCleared}/${state.goldTotal}`;
    let html = '';
    for (let i = 0; i < Math.max(3, state.orbsLeft); i++) {
      html += i < state.orbsLeft ? '🟡' : '⚫';
    }
    orbsBar.innerHTML = html;
    btnMode.textContent = mode === 'daily' ? '📅 Diária' : '🎩 Show';
    btnMode.classList.toggle('daily', mode === 'daily');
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

  function drawTable() {
    const { x, y, w, h } = tbl;
    ctx.save();
    roundRect(x, y, w, h, 26);
    const bg = ctx.createRadialGradient(x + w / 2, y + h * 0.32, 20, x + w / 2, y + h * 0.5, h * 0.72);
    bg.addColorStop(0, '#5f2094');
    bg.addColorStop(0.55, '#3b1163');
    bg.addColorStop(1, '#20073a');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffd24c';
    ctx.stroke();

    // Chasing carnival marquee bulbs
    const bulbs = 10;
    for (let i = 0; i < bulbs; i++) {
      const by = y + 40 + (i * (h - 90)) / (bulbs - 1);
      const lit = Math.floor(animTime * 5 + i) % 2 === 0;
      for (const bx of [x + 3, x + w - 3]) {
        ctx.fillStyle = lit ? '#fff59d' : '#c98210';
        ctx.beginPath();
        ctx.arc(bx, by, lit ? 4 : 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Guide rails
    ctx.lineCap = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffd24c';
    for (const r of state.rails) {
      ctx.beginPath();
      ctx.moveTo(r.ax, r.ay);
      ctx.lineTo(r.bx, r.by);
      ctx.stroke();
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff8cf';
    for (const r of state.rails) {
      ctx.beginPath();
      ctx.moveTo(r.ax, r.ay);
      ctx.lineTo(r.bx, r.by);
      ctx.stroke();
    }

    // Protective Magic Bridge between flippers
    if (state.bridgeTimer > 0) {
      const fl = state.flippers[0], fr = state.flippers[1];
      const by = fl.py + 22;
      const pulse = 0.65 + Math.sin(animTime * 10) * 0.35;
      ctx.strokeStyle = `rgba(255, 218, 80, ${pulse})`;
      ctx.lineWidth = 7;
      ctx.shadowColor = '#ffd24c';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(fl.px + 12, by);
      ctx.lineTo(fr.px - 12, by);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  function drawBumper(b) {
    const scale = 1 + b.flash * 0.25;
    const r = b.r * scale;
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.flash > 0.05) {
      const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.7);
      glow.addColorStop(0, 'rgba(255, 240, 150, 0.85)');
      glow.addColorStop(1, 'rgba(255, 240, 150, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    g.addColorStop(0, b.c1);
    g.addColorStop(1, b.c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#fff5b8';
    ctx.stroke();

    // Inner star ring
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = `700 ${Math.floor(r * 0.9)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 1);
    ctx.restore();
  }

  function drawBell(bl) {
    const scale = 1 + bl.flash * 0.28;
    const r = bl.r * scale;
    ctx.save();
    ctx.translate(bl.x, bl.y);
    const g = ctx.createRadialGradient(-r * 0.25, -r * 0.3, 2, 0, 0, r);
    g.addColorStop(0, '#fff7b0');
    g.addColorStop(0.6, '#ffbe2e');
    g.addColorStop(1, '#c96f00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    // Progress dots around bell
    const needed = state.mods.bellHitsNeeded;
    for (let i = 0; i < needed; i++) {
      const a = -Math.PI / 2 + ((i - (needed - 1) / 2) * 0.65);
      const dx = Math.cos(a) * (r + 8);
      const dy = Math.sin(a) * (r + 8);
      ctx.fillStyle = i < bl.hits ? '#56ff9b' : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = `${Math.floor(r * 1.05)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔔', 0, 1);
    ctx.restore();
  }

  function drawGem(g) {
    if (!g.alive) return;
    const pulse = g.gold ? 1 + Math.sin(animTime * 5 + g.id) * 0.06 : 1;
    const r = g.r * pulse;
    ctx.save();
    ctx.translate(g.x, g.y);

    if (g.gold) {
      const halo = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.5);
      halo.addColorStop(0, 'rgba(255, 214, 70, 0.55)');
      halo.addColorStop(1, 'rgba(255, 214, 70, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const grad = ctx.createLinearGradient(-r, -r, r, r);
    if (g.gold) {
      grad.addColorStop(0, '#fff7ad');
      grad.addColorStop(0.5, '#ffbe2e');
      grad.addColorStop(1, '#e66c00');
    } else {
      grad.addColorStop(0, '#a6f4ff');
      grad.addColorStop(1, '#0088cc');
    }

    // Diamond shape
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.12);
    ctx.lineTo(r * 1.02, 0);
    ctx.lineTo(0, r * 1.12);
    ctx.lineTo(-r * 1.02, 0);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.stroke();
    ctx.restore();
  }

  function drawFlipper(f) {
    const bx = f.px + Math.cos(f.angle) * f.len;
    const by = f.py + Math.sin(f.angle) * f.len;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = f.r * 2 + 4;
    ctx.strokeStyle = '#994900';
    ctx.beginPath();
    ctx.moveTo(f.px, f.py + 3);
    ctx.lineTo(bx, by + 3);
    ctx.stroke();

    const g = ctx.createLinearGradient(f.px, f.py, bx, by);
    if (f.side === 'left') {
      g.addColorStop(0, '#ff85c0');
      g.addColorStop(1, '#ffd24c');
    } else {
      g.addColorStop(0, '#5ce1e6');
      g.addColorStop(1, '#ffd24c');
    }
    ctx.lineWidth = f.r * 2;
    ctx.strokeStyle = g;
    ctx.beginPath();
    ctx.moveTo(f.px, f.py);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Pivot gold jewel
    ctx.fillStyle = '#fff5b8';
    ctx.beginPath();
    ctx.arc(f.px, f.py, f.r * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBall(ball) {
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      const frac = i / ball.trail.length;
      ctx.fillStyle = ball.fire
        ? `rgba(255, 110, 40, ${frac * 0.5})`
        : `rgba(255, 224, 102, ${frac * 0.42})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, ball.r * frac * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(ball.x, ball.y);
    const g = ctx.createRadialGradient(-ball.r * 0.35, -ball.r * 0.35, 1, 0, 0, ball.r);
    if (ball.fire) {
      g.addColorStop(0, '#fff7b0');
      g.addColorStop(0.5, '#ff7700');
      g.addColorStop(1, '#c41c00');
    } else {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#ffe066');
      g.addColorStop(1, '#e68a00');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fffbe0';
    ctx.stroke();
    ctx.restore();
  }

  // --- Render Loop ---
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
      if (state.bell) drawBell(state.bell);
      for (const b of state.bumpers) drawBumper(b);
      for (const g of state.gems) drawGem(g);
      for (const f of state.flippers) drawFlipper(f);
      for (const ball of state.balls) drawBall(ball);
    }

    // Lightning arcs
    for (let i = lightningArcs.length - 1; i >= 0; i--) {
      const a = lightningArcs[i];
      a.life -= dt * 3.5;
      if (a.life <= 0) { lightningArcs.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = a.life;
      ctx.strokeStyle = '#7ce8ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(a.ax, a.ay);
      ctx.lineTo((a.ax + a.bx) / 2 + (Math.random() - 0.5) * 18, (a.ay + a.by) / 2 + (Math.random() - 0.5) * 18);
      ctx.lineTo(a.bx, a.by);
      ctx.stroke();
      ctx.restore();
    }

    // Coins
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.life -= dt;
      if (c.life <= 0) { coins.splice(i, 1); continue; }
      c.vy += 480 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += dt * 10;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(Math.cos(c.rot), 1);
      ctx.fillStyle = '#ffd24c';
      ctx.strokeStyle = '#a85f00';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt * 2.1;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating popups
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt * 1.3;
      ft.y -= 34 * dt;
      if (ft.life <= 0) { floatingTexts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life * 1.4);
      ctx.font = `700 ${ft.size}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#2d0b47';
      ctx.lineWidth = 3.5;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
    requestAnimationFrame(render);
  }

  // --- Multitouch Flipper Bindings (Buttons + Canvas Sides + Keyboard) ---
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
    const end = (e) => {
      setRef.delete(e.pointerId);
      syncFlipperVisuals();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
  }

  bindFlipperButton(btnLeft, activeLeftPointers);
  bindFlipperButton(btnRight, activeRightPointers);

  // Also allow tapping left/right half of canvas directly!
  canvas.addEventListener('pointerdown', (e) => {
    MagicAudio.unlock();
    const rect = canvas.getBoundingClientRect();
    const isLeft = (e.clientX - rect.left) < rect.width / 2;
    if (isLeft) activeLeftPointers.add('c_' + e.pointerId);
    else activeRightPointers.add('c_' + e.pointerId);
    syncFlipperVisuals();
  });
  const clearCanvasPtr = (e) => {
    activeLeftPointers.delete('c_' + e.pointerId);
    activeRightPointers.delete('c_' + e.pointerId);
    syncFlipperVisuals();
  };
  canvas.addEventListener('pointerup', clearCanvasPtr);
  canvas.addEventListener('pointercancel', clearCanvasPtr);

  // Keyboard support for desktop
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { activeLeftPointers.add('key'); syncFlipperVisuals(); }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { activeRightPointers.add('key'); syncFlipperVisuals(); }
    if (e.key === ' ' && state && state.phase === 'ready_launch') launchNextOrb();
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { activeLeftPointers.delete('key'); syncFlipperVisuals(); }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { activeRightPointers.delete('key'); syncFlipperVisuals(); }
  });

  function launchNextOrb() {
    if (!state || state.phase !== 'ready_launch') return;
    state.phase = 'playing';
    state.bridgeTimer = Math.max(state.bridgeTimer, 5);
    btnLaunch.classList.add('hidden');
    spawnOrb(false);
    setMascotMessage('Orbe lançada! Mande ver nos flippers! 🎩✨');
    MagicAudio.place();
  }

  btnLaunch.addEventListener('click', () => { MagicAudio.unlock(); launchNextOrb(); });

  btnSound.textContent = MagicAudio.isMuted() ? '🔇' : '🔊';
  btnSound.addEventListener('click', () => {
    btnSound.textContent = MagicAudio.toggleMute() ? '🔇' : '🔊';
  });

  btnMode.addEventListener('click', () => {
    MagicAudio.unlock();
    startNewGame(mode === 'show' ? 'daily' : 'show');
  });

  document.getElementById('btn-play-show').addEventListener('click', () => { MagicAudio.unlock(); startNewGame('show'); });
  document.getElementById('btn-play-daily').addEventListener('click', () => { MagicAudio.unlock(); startNewGame('daily'); });
  document.getElementById('btn-restart').addEventListener('click', () => { MagicAudio.unlock(); startNewGame(mode); });

  document.getElementById('btn-share').addEventListener('click', async () => {
    const tag = mode === 'daily' ? `Mesa Diária (${MagicDaily.getTodayKey()})` : `Fase ${state.stage}`;
    const text = `🐰🎩 Pinball Mágico — ${tag}\n🪙 ${state.score} moedas | Combo ×${state.maxCombo}!\nConsegue bater o meu recorde?`;
    const res = await MagicDaily.shareResult(text);
    document.getElementById('share-feedback').textContent = res === 'shared'
      ? 'Compartilhado! ✨'
      : res === 'copied'
        ? 'Copiado! Cole no WhatsApp 📲'
        : 'Não foi possível copiar.';
  });

  const bestShow = MagicDaily.getBest('pinball_show');
  const bestDay = MagicDaily.getDailyScore('pinball');
  if (bestShow > 0 || bestDay > 0) {
    startBestNote.textContent = `🏆 Recorde: ${bestShow} 🪙  •  📅 Hoje: ${bestDay} 🪙`;
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  requestAnimationFrame(render);
})();
