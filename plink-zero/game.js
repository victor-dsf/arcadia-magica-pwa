(() => {
  const MAX_SHIELD = 20;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM refs
  const btnSound = document.getElementById('btn-sound');
  const btnMode = document.getElementById('btn-mode');
  const roundVal = document.getElementById('round-val');
  const scoreVal = document.getElementById('score-val');
  const mascotWrap = document.getElementById('mascot-wrap');
  const mascotSpeech = document.getElementById('mascot-speech');
  const shieldFill = document.getElementById('shield-fill');
  const shieldText = document.getElementById('shield-text');
  const zeroCounter = document.getElementById('zero-counter');
  const jackpotBanner = document.getElementById('jackpot-banner');
  const btnDrop = document.getElementById('btn-drop');
  const btnBoost = document.getElementById('btn-boost');
  const boostCountEl = document.getElementById('boost-count');
  const slowmoChip = document.getElementById('slowmo-chip');

  const modalStart = document.getElementById('modal-start');
  const modalUpgrade = document.getElementById('modal-upgrade');
  const modalGameOver = document.getElementById('modal-gameover');
  const upgradeListEl = document.getElementById('upgrade-list');
  const roundResultBadge = document.getElementById('round-result-badge');
  const upgradeTitle = document.getElementById('upgrade-title');
  const upgradeSubtitle = document.getElementById('upgrade-subtitle');
  const startBestNote = document.getElementById('start-best-note');

  // Gem Catalog
  const GEM_TYPES = {
    div2: { label: '÷2', name: 'Safira Metade', desc: 'Divide a orbe por 2 (arredondando para baixo).', color1: '#7ce8ff', color2: '#0077c2', fn: (v) => Math.trunc(v / 2) },
    sub3: { label: '−3', name: 'Rubi −3', desc: 'Subtrai 3 do número da orbe.', color1: '#ff8ab4', color2: '#d81b60', fn: (v) => v - 3 },
    sub5: { label: '−5', name: 'Rubi −5', desc: 'Subtrai 5 do número da orbe.', color1: '#ff6e7f', color2: '#b71c1c', fn: (v) => v - 5 },
    sub8: { label: '−8', name: 'Rubi Grande −8', desc: 'Subtrai 8 para derrubar números altos rápido!', color1: '#ff5252', color2: '#8e0000', fn: (v) => v - 8 },
    sub1: { label: '−1', name: 'Rubi Cirúrgico −1', desc: 'Perfeito para cravar ZERO no último quique!', color1: '#ffa4c4', color2: '#e91e63', fn: (v) => v - 1 },
    add2: { label: '+2', name: 'Esmeralda +2', desc: 'Soma 2 — ótima para ajustar números ímpares ou negativos.', color1: '#7cffb2', color2: '#009e4f', fn: (v) => v + 2 },
    add4: { label: '+4', name: 'Esmeralda +4', desc: 'Soma 4 para recuperar números negativos.', color1: '#69f0ae', color2: '#00793b', fn: (v) => v + 4 },
    mul2: { label: '×2', name: 'Topázio ×2', desc: 'Dobra o número para combos criativos.', color1: '#ffe57f', color2: '#e68a00', fn: (v) => Math.max(-99, Math.min(199, v * 2)) },
    flip: { label: '⇄', name: 'Ametista Espelho', desc: 'Inverte os dígitos! (ex: 31 → 13, 52 → 25)', color1: '#e19bff', color2: '#7b1fa2', fn: (v) => {
      const sign = v < 0 ? -1 : 1;
      const s = String(Math.abs(v)).split('').reverse().join('');
      return sign * parseInt(s, 10);
    }},
    chop: { label: '÷10', name: 'Citrino Tesoura', desc: 'Corta o último dígito! (ex: 43 → 4)', color1: '#fff176', color2: '#f57f17', fn: (v) => Math.trunc(v / 10) }
  };

  const EXTRA_UPGRADES = [
    {
      id: 'spring',
      icon: '🌀',
      bg: 'linear-gradient(135deg, #ffd54f, #f57c00)',
      title: 'Mola Dourada no Fundo',
      desc: 'Se a orbe cair sem ser 0, ela quica de volta pro topo 1 vez por rodada!',
      apply: (s) => { s.mods.bottomSpring = true; }
    },
    {
      id: 'heal',
      icon: '🛡️',
      bg: 'linear-gradient(135deg, #56f0a5, #009e52)',
      title: 'Escudo do Coelho (+8)',
      desc: 'Recupera +8 pontos de Escudo Mágico agora.',
      apply: (s) => { s.shield = Math.min(MAX_SHIELD, s.shield + 8); }
    },
    {
      id: 'boost_plus',
      icon: '💨',
      bg: 'linear-gradient(135deg, #6ee7ff, #0088cc)',
      title: 'Sopro Extra (+1 Pulo)',
      desc: 'Ganha +1 Pulo Mágico extra em todas as rodadas!',
      apply: (s) => { s.mods.boostPerRound += 1; }
    }
  ];

  // State & Layout
  let mode = 'show'; // 'show' (10 rounds) | 'daily' (8 rounds)
  let rng = Math.random;
  let state = null;
  let stage = { x: 10, y: 10, w: 320, h: 420, cw: 340, ch: 440 };
  let animTime = 0;
  let particles = [];
  let coins = [];
  let floatingTexts = [];
  let trail = [];
  let draggedPeg = null;
  let dragOffset = { x: 0, y: 0 };
  let draggingAim = false;
  let shakeTimer = 0;
  let shakeAmp = 0;
  let bannerTimer = 0;
  let roundEndPending = false;

  // --- Stage Sizing ---
  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = 10;
    const prevW = stage.w || (rect.width - pad * 2);
    const prevH = stage.h || (rect.height - pad * 2);
    stage = {
      x: pad,
      y: pad,
      w: Math.max(200, rect.width - pad * 2),
      h: Math.max(240, rect.height - pad * 2),
      cw: rect.width,
      ch: rect.height
    };

    // Keep peg normalized coordinates scaled cleanly on resize
    if (state && state.pegs && prevW > 0 && prevH > 0) {
      for (const p of state.pegs) {
        p.x = stage.x + p.nx * stage.w;
        p.y = stage.y + p.ny * stage.h;
      }
      if (state.orb && state.phase === 'aiming') {
        state.orb.x = stage.x + stage.w * state.aimX;
        state.orb.y = stage.y + 34;
      }
    }
  }

  function createPeg(typeKey, nx, ny) {
    const spec = GEM_TYPES[typeKey];
    return {
      id: Math.random().toString(36).slice(2),
      typeKey,
      label: spec.label,
      color1: spec.color1,
      color2: spec.color2,
      nx,
      ny,
      x: stage.x + nx * stage.w,
      y: stage.y + ny * stage.h,
      r: Math.max(20, Math.min(25, stage.w * 0.068)),
      cooldown: 0,
      hitFlash: 0
    };
  }

  function generateRoundNumbers(totalRounds) {
    // Curated fun progression of numbers that feel great with ÷2, -5, -3, +2, ⇄
    const pools = [
      [16, 18, 20, 22, 24],
      [26, 28, 30, 32, 34],
      [36, 38, 40, 42, 44],
      [46, 48, 50, 52, 54],
      [56, 60, 62, 64, 68],
      [70, 72, 74, 76, 80],
      [82, 84, 86, 88, 92],
      [94, 96, 98, 102, 108],
      [112, 118, 124, 128, 136],
      [144, 150, 160, 168, 180]
    ];
    const nums = [];
    for (let i = 0; i < totalRounds; i++) {
      const p = pools[Math.min(pools.length - 1, i)];
      nums.push(p[Math.floor(rng() * p.length)]);
    }
    return nums;
  }

  function startNewGame(selectedMode = mode) {
    mode = selectedMode;
    rng = mode === 'daily'
      ? MagicDaily.createRng('plink-zero-' + MagicDaily.getTodayKey())
      : Math.random;

    const totalRounds = mode === 'daily' ? 8 : 10;
    const roundNums = generateRoundNumbers(totalRounds);

    state = {
      round: 1,
      totalRounds,
      roundNums,
      score: 0,
      shield: MAX_SHIELD,
      zerosHit: 0,
      phase: 'aiming', // 'aiming' | 'falling' | 'resolving' | 'over'
      aimX: 0.5,
      aimAngle: 0, // slight horizontal launch velocity
      orb: null,
      pegs: [],
      combo: 0,
      boostsLeft: 1,
      springUsedThisRound: false,
      mods: {
        bottomSpring: false,
        boostPerRound: 1
      }
    };

    // Starter 6 balanced, super readable gem pegs
    state.pegs = [
      createPeg('div2', 0.30, 0.30),
      createPeg('div2', 0.70, 0.30),
      createPeg('sub5', 0.25, 0.54),
      createPeg('sub3', 0.52, 0.48),
      createPeg('add2', 0.76, 0.55),
      createPeg('sub1', 0.50, 0.74)
    ];

    particles = [];
    coins = [];
    floatingTexts = [];
    trail = [];
    draggedPeg = null;
    roundEndPending = false;

    modalStart.classList.add('hidden');
    modalUpgrade.classList.add('hidden');
    modalGameOver.classList.add('hidden');

    setupRound();
    MagicAudio.tap();
  }

  function setupRound() {
    const num = state.roundNums[state.round - 1];
    state.phase = 'aiming';
    state.combo = 0;
    state.boostsLeft = state.mods.boostPerRound;
    state.springUsedThisRound = false;
    state.aimX = 0.5;
    state.aimAngle = 0;
    trail = [];
    roundEndPending = false;

    for (const p of state.pegs) {
      p.cooldown = 0;
      p.hitFlash = 0;
    }

    state.orb = {
      x: stage.x + stage.w * 0.5,
      y: stage.y + 34,
      vx: 0,
      vy: 0,
      r: Math.max(21, Math.min(25, stage.w * 0.068)),
      val: num,
      startVal: num,
      pulse: 0
    };

    btnDrop.classList.remove('hidden');
    btnBoost.classList.add('hidden');
    slowmoChip.classList.add('hidden');

    setMascotMessage(`Orbe ${num}! Arraste as gemas e toque em Soltar! 🎩`);
    updateHud();
  }

  function dropOrb() {
    if (!state || state.phase !== 'aiming') return;
    state.phase = 'falling';
    state.orb.vx = state.aimAngle * 145 + (Math.random() - 0.5) * 14;
    state.orb.vy = 45;
    btnDrop.classList.add('hidden');
    btnBoost.classList.remove('hidden');
    slowmoChip.classList.remove('hidden');
    updateBoostBtn();
    setMascotMessage('Arraste qualquer gema no ar para Câmera Lenta! ⏳');
    MagicAudio.place();
  }

  function useMagicBoost() {
    if (!state || state.phase !== 'falling' || state.boostsLeft <= 0) return;
    state.boostsLeft--;
    state.orb.vy = -340;
    state.orb.vx += (state.orb.x < stage.x + stage.w / 2 ? 45 : -45);
    spawnSparkles(state.orb.x, state.orb.y, '#6ee7ff', 14);
    addFloatingText(state.orb.x, state.orb.y - 24, 'PULO! 💨', '#7ce8ff', 19);
    MagicAudio.burst();
    updateBoostBtn();
  }

  function updateBoostBtn() {
    boostCountEl.textContent = String(state.boostsLeft);
    btnBoost.disabled = state.boostsLeft <= 0;
  }

  // --- Round Resolution (Zero Jackpot vs Remainder) ---
  function triggerZeroJackpot() {
    if (roundEndPending) return;
    roundEndPending = true;
    state.phase = 'resolving';
    state.zerosHit++;

    const bonus = 250 + state.round * 75 + state.combo * 30;
    state.score += bonus;
    state.shield = Math.min(MAX_SHIELD, state.shield + 2);

    spawnCoinFountain(state.orb.x, state.orb.y, 26);
    spawnSparkles(state.orb.x, state.orb.y, '#ffd24c', 30);
    spawnSparkles(state.orb.x, state.orb.y, '#ff5ca8', 18);
    addFloatingText(state.orb.x, state.orb.y - 20, `ZERO!! +${bonus} 🪙`, '#ffe066', 26);
    showJackpotBanner('JACKPOT ZERO!! 🎩🪙');

    shakeTimer = 0.35;
    shakeAmp = 7;
    MagicAudio.jackpot();
    bounceMascot(false);
    setMascotMessage(`PERFEITO!! Cravou ZERO e ganhou +${bonus} moedas! 🐰✨`);
    updateHud();

    setTimeout(() => {
      advanceAfterRound(true, 0, bonus);
    }, 1050);
  }

  function triggerBottomFinish() {
    if (roundEndPending) return;
    const rem = Math.abs(state.orb.val);

    // Bottom Spring Upgrade rescue!
    if (rem > 0 && state.mods.bottomSpring && !state.springUsedThisRound) {
      state.springUsedThisRound = true;
      state.orb.y = stage.y + stage.h - 40;
      state.orb.vy = -510;
      state.orb.vx = (Math.random() - 0.5) * 140;
      spawnSparkles(state.orb.x, state.orb.y, '#ffd24c', 18);
      addFloatingText(state.orb.x, state.orb.y - 25, 'MOLA DOURADA! 🌀', '#ffe066', 20);
      MagicAudio.burst();
      setMascotMessage('Salvo pela Mola Dourada! Mais uma chance! 🌀');
      return;
    }

    roundEndPending = true;
    state.phase = 'resolving';

    if (rem === 0) {
      triggerZeroJackpot();
      return;
    }

    const dmg = Math.min(10, rem);
    state.shield = Math.max(0, state.shield - dmg);
    const consolation = rem <= 2 ? 120 : rem <= 5 ? 60 : 25;
    state.score += consolation;

    spawnSparkles(state.orb.x, stage.y + stage.h - 24, '#ff5c8a', 16);
    addFloatingText(state.orb.x, stage.y + stage.h - 45, `Restou ${state.orb.val} (−${dmg} 🛡️)`, '#ff8ab4', 19);

    shakeTimer = 0.25;
    shakeAmp = 6;
    MagicAudio.hurt();
    bounceMascot(true);
    setMascotMessage(
      rem <= 2
        ? `Uuuuh! Só faltou ${rem} pro ZERO! 🐰`
        : `Sobrou ${state.orb.val}... perdeu ${dmg} de escudo! 🛡️`
    );
    updateHud();

    setTimeout(() => {
      if (state.shield <= 0) {
        endGame(false);
      } else {
        advanceAfterRound(false, state.orb.val, consolation);
      }
    }, 850);
  }

  function advanceAfterRound(wasZero, remainder, coinsEarned) {
    if (state.round >= state.totalRounds) {
      endGame(true);
      return;
    }
    openGemShop(wasZero, remainder, coinsEarned);
  }

  function openGemShop(wasZero, remainder, coinsEarned) {
    roundResultBadge.textContent = wasZero
      ? `JACKPOT ZERO! +${coinsEarned} 🪙`
      : `RODADA ${state.round} • RESTOU ${remainder}`;
    upgradeTitle.textContent = state.round % 3 === 0 ? 'Presente Especial do Coelho' : 'Adicione uma Gema à Mesa';
    upgradeSubtitle.textContent = `Próxima orbe: ${state.roundNums[state.round]} — monte sua estratégia!`;

    const gemKeys = Object.keys(GEM_TYPES).sort(() => Math.random() - 0.5);
    const choices = [];

    // 2 fresh gems + 1 special trick (or 3 gems if full upgrades)
    for (let i = 0; i < 2; i++) {
      const k = gemKeys[i];
      const spec = GEM_TYPES[k];
      choices.push({
        icon: spec.label,
        bg: `linear-gradient(135deg, ${spec.color1}, ${spec.color2})`,
        title: spec.name,
        desc: spec.desc,
        onPick: () => {
          // Place new gem in an open spot near middle
          const nx = 0.22 + Math.random() * 0.56;
          const ny = 0.28 + Math.random() * 0.44;
          if (state.pegs.length >= 10) {
            // Replace oldest non-essential peg if table is crowded
            state.pegs.shift();
          }
          state.pegs.push(createPeg(k, nx, ny));
        }
      });
    }

    const validExtras = EXTRA_UPGRADES.filter((u) => !(u.id === 'spring' && state.mods.bottomSpring));
    if (validExtras.length > 0) {
      const extra = validExtras[Math.floor(Math.random() * validExtras.length)];
      choices.push({
        icon: extra.icon,
        bg: extra.bg,
        title: extra.title,
        desc: extra.desc,
        onPick: () => extra.apply(state)
      });
    } else {
      const k = gemKeys[2];
      const spec = GEM_TYPES[k];
      choices.push({
        icon: spec.label,
        bg: `linear-gradient(135deg, ${spec.color1}, ${spec.color2})`,
        title: spec.name,
        desc: spec.desc,
        onPick: () => {
          if (state.pegs.length >= 10) state.pegs.shift();
          state.pegs.push(createPeg(k, 0.5, 0.6));
        }
      });
    }

    upgradeListEl.innerHTML = '';
    choices.forEach((ch) => {
      const btn = document.createElement('button');
      btn.className = 'upgrade-option';
      btn.innerHTML = `
        <div class="upgrade-ico" style="background:${ch.bg}">${ch.icon}</div>
        <div class="upgrade-body">
          <strong>${ch.title}</strong>
          <span>${ch.desc}</span>
        </div>
      `;
      btn.addEventListener('click', () => {
        ch.onPick();
        state.round++;
        modalUpgrade.classList.add('hidden');
        MagicAudio.upgrade();
        setupRound();
      });
      upgradeListEl.appendChild(btn);
    });

    modalUpgrade.classList.remove('hidden');
  }

  function endGame(won) {
    state.phase = 'over';
    const key = mode === 'daily' ? 'plink_daily' : 'plink_show';
    let isRecord = false;
    if (mode === 'daily') {
      isRecord = MagicDaily.saveDailyScore('plink', state.score);
    } else {
      isRecord = MagicDaily.saveBest(key, state.score);
    }
    const best = mode === 'daily' ? MagicDaily.getDailyScore('plink') : MagicDaily.getBest(key);

    document.getElementById('go-title').textContent = won
      ? 'SHOW PERFEITO! 🏆🎩'
      : 'Escudo Quebrado! 🐰';
    document.getElementById('go-subtitle').textContent = isRecord
      ? 'NOVO RECORDE DE MOEDAS! O Coelho está vibrando! ✨'
      : won
        ? `Você cravou ${state.zerosHit} de ${state.totalRounds} Zeros!`
        : 'Tente de novo e ajuste as gemas no ar!';
    document.getElementById('go-score').textContent = state.score;
    document.getElementById('go-best').textContent = best;
    document.getElementById('go-zeros').textContent = `${state.zerosHit}/${state.totalRounds}`;
    document.getElementById('go-rounds').textContent = `${state.round}/${state.totalRounds}`;
    document.getElementById('share-feedback').textContent = '';

    modalGameOver.classList.remove('hidden');
    if (won) MagicAudio.jackpot();
    else MagicAudio.gameover();
  }

  // --- Physics Simulation ---
  function stepPhysics(dt) {
    if (!state || state.phase !== 'falling' || !state.orb) return;

    // Magic Bullet-Time Slow-Mo when dragging a peg in mid-air!
    const timeScale = draggedPeg ? 0.25 : 1.0;
    const simDt = dt * timeScale;
    const subSteps = 3;
    const stepDt = simDt / subSteps;

    const orb = state.orb;
    const leftWall = stage.x + 14;
    const rightWall = stage.x + stage.w - 14;
    const topWall = stage.y + 14;
    const bottomLine = stage.y + stage.h - 22;

    for (const p of state.pegs) {
      if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - simDt);
      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 2.6);
    }

    for (let s = 0; s < subSteps; s++) {
      // Gentle, bouncy Peggle gravity
      orb.vy += 420 * stepDt;
      // Air drag cap for readability
      const speed = Math.hypot(orb.vx, orb.vy);
      if (speed > 540) {
        orb.vx = (orb.vx / speed) * 540;
        orb.vy = (orb.vy / speed) * 540;
      }

      orb.x += orb.vx * stepDt;
      orb.y += orb.vy * stepDt;

      // Side walls
      if (orb.x - orb.r < leftWall) {
        orb.x = leftWall + orb.r;
        orb.vx = Math.abs(orb.vx) * 0.85 + 20;
        MagicAudio.tick();
      } else if (orb.x + orb.r > rightWall) {
        orb.x = rightWall - orb.r;
        orb.vx = -Math.abs(orb.vx) * 0.85 - 20;
        MagicAudio.tick();
      }
      if (orb.y - orb.r < topWall) {
        orb.y = topWall + orb.r;
        orb.vy = Math.abs(orb.vy) * 0.7;
      }

      // Peg collisions
      for (const p of state.pegs) {
        const dx = orb.x - p.x;
        const dy = orb.y - p.y;
        const dist = Math.hypot(dx, dy);
        const minDist = orb.r + p.r;

        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          // Push out
          orb.x = p.x + nx * (minDist + 0.5);
          orb.y = p.y + ny * (minDist + 0.5);

          // Bounce reflection with lively impulse
          const vn = orb.vx * nx + orb.vy * ny;
          if (vn < 0) {
            const restitution = 0.84;
            orb.vx -= (1 + restitution) * vn * nx;
            orb.vy -= (1 + restitution) * vn * ny;
            // Ensure minimum lively bounce so orb never stalls on top of a peg
            if (Math.hypot(orb.vx, orb.vy) < 165) {
              orb.vx += (nx === 0 ? (Math.random() < 0.5 ? -1 : 1) : nx) * 110;
              orb.vy += ny * 110;
            }
            if (Math.abs(orb.vx) < 28 && ny < -0.7) {
              orb.vx += (orb.x < stage.x + stage.w / 2 ? 55 : -55);
            }
          }

          // Apply mathematical gem operation if not on cooldown!
          if (p.cooldown <= 0) {
            p.cooldown = 0.42;
            p.hitFlash = 1.0;
            const prevVal = orb.val;
            const newVal = GEM_TYPES[p.typeKey].fn(prevVal);
            orb.val = newVal;
            orb.pulse = 1.0;
            state.combo++;

            state.score += 20;
            MagicAudio.pegHit(state.combo - 1);
            spawnSparkles(p.x, p.y, p.color1, 14);
            addFloatingText(p.x, p.y - p.r - 8, `${p.label} → ${newVal}`, '#fff7cc', 19);
            updateHud();

            if (newVal === 0) {
              triggerZeroJackpot();
              return;
            } else if (Math.abs(newVal) <= 3) {
              setMascotMessage(`Falta só ${Math.abs(newVal)} pro ZERO!! Arraste uma gema! ✨`);
            }
          }
        }
      }

      // Bottom trough check
      if (orb.y + orb.r >= bottomLine) {
        triggerBottomFinish();
        return;
      }
    }

    // Comet trail
    trail.push({ x: orb.x, y: orb.y, life: 1 });
    if (trail.length > 22) trail.shift();
  }

  // --- UI & VFX Helpers ---
  function setMascotMessage(msg) {
    mascotSpeech.textContent = msg;
  }

  function bounceMascot(isHurt) {
    mascotWrap.classList.remove('bounce', 'hurt');
    void mascotWrap.offsetWidth;
    mascotWrap.classList.add(isHurt ? 'hurt' : 'bounce');
    setTimeout(() => mascotWrap.classList.remove('bounce', 'hurt'), 320);
  }

  function showJackpotBanner(text) {
    jackpotBanner.textContent = text;
    jackpotBanner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => jackpotBanner.classList.remove('show'), 1200);
  }

  function updateHud() {
    if (!state) return;
    roundVal.textContent = `${state.round}/${state.totalRounds}`;
    scoreVal.textContent = state.score;
    const pct = (state.shield / MAX_SHIELD) * 100;
    shieldFill.style.width = `${pct}%`;
    shieldFill.classList.toggle('low', state.shield <= 6);
    shieldText.textContent = `${state.shield}/${MAX_SHIELD}`;
    zeroCounter.textContent = `🎯 ${state.zerosHit} ${state.zerosHit === 1 ? 'Zero' : 'Zeros'}`;

    if (mode === 'daily') {
      btnMode.textContent = '📅 Diário';
      btnMode.classList.add('daily');
    } else {
      btnMode.textContent = '🎩 Show 10';
      btnMode.classList.remove('daily');
    }
  }

  function spawnSparkles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 170;
      particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        size: 3 + Math.random() * 4.5,
        color,
        life: 1
      });
    }
  }

  function spawnCoinFountain(x, y, count = 24) {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const spd = 160 + Math.random() * 240;
      coins.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        rot: Math.random() * Math.PI * 2,
        life: 1.4
      });
    }
  }

  function addFloatingText(x, y, text, color = '#fff', size = 19) {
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
    const { x, y, w, h } = stage;
    ctx.save();

    // Rich royal velvet spotlight background
    roundRect(x, y, w, h, 24);
    const bg = ctx.createRadialGradient(x + w / 2, y + h * 0.35, 20, x + w / 2, y + h * 0.5, h * 0.72);
    bg.addColorStop(0, '#5a218a');
    bg.addColorStop(0.55, '#3b1263');
    bg.addColorStop(1, '#22083d');
    ctx.fillStyle = bg;
    ctx.fill();

    // Subtle slow-motion sparkle tint when holding a peg in mid-air
    if (draggedPeg && state && state.phase === 'falling') {
      ctx.fillStyle = 'rgba(50, 210, 235, 0.14)';
      ctx.fill();
    }

    // Ornate golden cabinet frame
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffd24c';
    ctx.stroke();

    // Chasing carnival marquee lights along left & right rails
    const bulbCount = 9;
    for (let i = 0; i < bulbCount; i++) {
      const by = y + 36 + (i * (h - 84)) / (bulbCount - 1);
      const lit = Math.floor(animTime * 4 + i) % 2 === 0;
      for (const bx of [x + 3, x + w - 3]) {
        ctx.fillStyle = lit ? '#fff59d' : '#c98210';
        ctx.beginPath();
        ctx.arc(bx, by, lit ? 4.2 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bottom Golden Jackpot Trough
    const troughY = y + h - 30;
    roundRect(x + 12, troughY, w - 24, 22, 11);
    const tg = ctx.createLinearGradient(x + 12, troughY, x + w - 12, troughY);
    if (state && state.mods.bottomSpring && !state.springUsedThisRound) {
      tg.addColorStop(0, '#ffae00');
      tg.addColorStop(0.5, '#ffe97d');
      tg.addColorStop(1, '#ffae00');
    } else {
      tg.addColorStop(0, '#9c27b0');
      tg.addColorStop(0.5, '#ff5ca8');
      tg.addColorStop(1, '#9c27b0');
    }
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffd24c';
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = '700 12px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      state && state.mods.bottomSpring && !state.springUsedThisRound
        ? '🌀 MOLA DOURADA ATIVA • CRAVE 0! 🪙'
        : '✨ CRAVE 0 ANTES DE CAIR = JACKPOT! 🪙',
      x + w / 2,
      troughY + 11
    );

    // Subtle aim guide during aiming phase
    if (state && state.phase === 'aiming' && state.orb) {
      const ox = state.orb.x;
      const oy = state.orb.y;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -animTime * 25;
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ox, oy + state.orb.r);
      let px = ox, py = oy + state.orb.r;
      let vx = state.aimAngle * 145, vy = 45;
      for (let k = 0; k < 22; k++) {
        vy += 420 * 0.032;
        px += vx * 0.032;
        py += vy * 0.032;
        if (px < x + 36 || px > x + w - 36) vx = -vx;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  function drawGemPeg(p) {
    const isDragged = draggedPeg === p;
    const scale = isDragged ? 1.16 : 1 + p.hitFlash * 0.22;
    const r = p.r * scale;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Soft glow ring (extra bright if dragged or hit!)
    if (isDragged || p.hitFlash > 0.05) {
      const g = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.65);
      g.addColorStop(0, isDragged ? 'rgba(255, 232, 120, 0.8)' : 'rgba(255, 255, 255, 0.85)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shadow
    ctx.fillStyle = 'rgba(14, 2, 28, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 4, r, 0, Math.PI * 2);
    ctx.fill();

    // Glossy jewel octagon/circle
    ctx.globalAlpha = p.cooldown > 0 ? 0.58 : 1;
    const gemGrad = ctx.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.1, 0, 0, r * 1.1);
    gemGrad.addColorStop(0, p.color1);
    gemGrad.addColorStop(1, p.color2);

    ctx.beginPath();
    const sides = 8;
    for (let i = 0; i < sides; i++) {
      const a = (i * Math.PI * 2) / sides + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = gemGrad;
    ctx.fill();
    ctx.lineWidth = isDragged ? 3.5 : 2.5;
    ctx.strokeStyle = isDragged ? '#fff6a9' : 'rgba(255,255,255,0.88)';
    ctx.stroke();

    // Top specular gloss
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.42, r * 0.35, r * 0.18, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Big crisp operator label
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.font = `700 ${Math.floor(r * 0.78)}px Fredoka, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(25, 5, 45, 0.65)';
    ctx.shadowBlur = 4;
    ctx.fillText(p.label, 0, 1);

    ctx.restore();
  }

  function drawOrb(orb) {
    if (!orb) return;
    orb.pulse = Math.max(0, orb.pulse - 0.08);
    const scale = 1 + orb.pulse * 0.22;
    const r = orb.r * scale;

    // Golden comet trail
    for (let i = 0; i < trail.length; i++) {
      const t = trail[i];
      const frac = i / trail.length;
      ctx.fillStyle = `rgba(255, 214, 70, ${frac * 0.42})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, orb.r * frac * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(orb.x, orb.y);

    // Radiant halo
    const halo = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.7);
    halo.addColorStop(0, orb.val === 0 ? 'rgba(80, 255, 160, 0.85)' : 'rgba(255, 218, 80, 0.75)');
    halo.addColorStop(1, 'rgba(255, 218, 80, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Glossy Golden Magic Sphere
    const g = ctx.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.1, 0, 0, r);
    if (orb.val === 0) {
      g.addColorStop(0, '#c8ffd4');
      g.addColorStop(0.55, '#2fd67b');
      g.addColorStop(1, '#088743');
    } else if (orb.val < 0) {
      g.addColorStop(0, '#ffd0e0');
      g.addColorStop(0.55, '#ff4d88');
      g.addColorStop(1, '#a30f48');
    } else {
      g.addColorStop(0, '#fffce0');
      g.addColorStop(0.5, '#ffd24c');
      g.addColorStop(1, '#e67e00');
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff9d9';
    ctx.stroke();

    // Crisp number inside orb
    ctx.fillStyle = orb.val < 0 || orb.val === 0 ? '#fff' : '#3d1700';
    const fontSize = Math.abs(orb.val) >= 100 ? Math.floor(r * 0.72) : Math.floor(r * 0.92);
    ctx.font = `700 ${fontSize}px Fredoka, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(orb.val), 0, 1);

    ctx.restore();
  }

  // --- Main Render Loop ---
  let lastTs = 0;
  function render(ts) {
    const dt = Math.min(0.04, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    animTime += dt;

    stepPhysics(dt);

    ctx.clearRect(0, 0, stage.cw, stage.ch);
    ctx.save();
    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
      const mag = shakeAmp * (shakeTimer / 0.35);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    drawTable();

    if (state) {
      for (const p of state.pegs) drawGemPeg(p);
      drawOrb(state.orb);
    }

    // Golden coins shower!
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.life -= dt;
      if (c.life <= 0) {
        coins.splice(i, 1);
        continue;
      }
      c.vy += 520 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += dt * 9;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(Math.cos(c.rot), 1);
      ctx.fillStyle = '#ffd24c';
      ctx.strokeStyle = '#b56700';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff8c4';
      ctx.beginPath();
      ctx.arc(-2, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Sparkles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt * 1.9;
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
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating equation popups
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt * 1.15;
      ft.y -= 34 * dt;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life * 1.5);
      ctx.font = `700 ${ft.size}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#2d0b47';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
    requestAnimationFrame(render);
  }

  // --- Touch & Drag Interactions (Pegs + Launcher Aim) ---
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function clampPeg(p, x, y) {
    const minX = stage.x + p.r + 18;
    const maxX = stage.x + stage.w - p.r - 18;
    const minY = stage.y + 76;
    const maxY = stage.y + stage.h - 62;
    p.x = Math.max(minX, Math.min(maxX, x));
    p.y = Math.max(minY, Math.min(maxY, y));
    p.nx = (p.x - stage.x) / stage.w;
    p.ny = (p.y - stage.y) / stage.h;
  }

  canvas.addEventListener('pointerdown', (e) => {
    MagicAudio.unlock();
    if (!state || state.phase === 'over' || state.phase === 'resolving') return;
    const pos = getCanvasPos(e);

    // Check if touching any gem peg (generous touch hit radius!)
    let bestPeg = null;
    let bestDist = 999;
    for (const p of state.pegs) {
      const d = Math.hypot(pos.x - p.x, pos.y - p.y);
      if (d < p.r + 18 && d < bestDist) {
        bestDist = d;
        bestPeg = p;
      }
    }

    if (bestPeg) {
      draggedPeg = bestPeg;
      // Lift peg slightly above thumb on touch so finger never hides the operator!
      const liftY = e.pointerType === 'touch' ? 22 : 0;
      dragOffset = { x: bestPeg.x - pos.x, y: bestPeg.y - (pos.y - liftY) };
      canvas.setPointerCapture(e.pointerId);
      MagicAudio.tap();
      return;
    }

    // Otherwise during aiming, allow sliding the top orb position / slight aim angle!
    if (state.phase === 'aiming' && pos.y < stage.y + 110) {
      draggingAim = true;
      updateAim(pos.x);
      canvas.setPointerCapture(e.pointerId);
    }
  });

  function updateAim(px) {
    const minX = stage.x + 42;
    const maxX = stage.x + stage.w - 42;
    const clampedX = Math.max(minX, Math.min(maxX, px));
    state.orb.x = clampedX;
    state.aimX = (clampedX - stage.x) / stage.w;
    state.aimAngle = (state.aimX - 0.5) * 0.6;
  }

  canvas.addEventListener('pointermove', (e) => {
    const pos = getCanvasPos(e);
    if (draggedPeg) {
      const liftY = e.pointerType === 'touch' ? 22 : 0;
      clampPeg(draggedPeg, pos.x + dragOffset.x, pos.y - liftY + dragOffset.y);
    } else if (draggingAim && state && state.phase === 'aiming') {
      updateAim(pos.x);
    }
  });

  function releasePointer() {
    draggedPeg = null;
    draggingAim = false;
  }

  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);

  // --- Buttons ---
  btnSound.textContent = MagicAudio.isMuted() ? '🔇' : '🔊';
  btnSound.addEventListener('click', () => {
    const muted = MagicAudio.toggleMute();
    btnSound.textContent = muted ? '🔇' : '🔊';
  });

  btnMode.addEventListener('click', () => {
    MagicAudio.unlock();
    startNewGame(mode === 'show' ? 'daily' : 'show');
  });

  btnDrop.addEventListener('click', () => {
    MagicAudio.unlock();
    dropOrb();
  });

  btnBoost.addEventListener('click', () => {
    MagicAudio.unlock();
    useMagicBoost();
  });

  document.getElementById('btn-play-show').addEventListener('click', () => {
    MagicAudio.unlock();
    startNewGame('show');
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
    const tag = mode === 'daily' ? `Desafio Diário (${MagicDaily.getTodayKey()})` : `Show Completo`;
    const zeroIcons = '🪙'.repeat(Math.min(10, Math.max(1, state.zerosHit)));
    const text = `🐰🎩 Plink Zero — ${tag}\n${zeroIcons} ${state.zerosHit}/${state.totalRounds} Zeros cravados | ${state.score} moedas!\nConsegue bater o meu show?`;
    const res = await MagicDaily.shareResult(text);
    const fb = document.getElementById('share-feedback');
    fb.textContent = res === 'shared'
      ? 'Compartilhado com sucesso! ✨'
      : res === 'copied'
        ? 'Copiado! É só colar no WhatsApp 📲'
        : 'Não foi possível copiar.';
  });

  // Boot
  const bestShow = MagicDaily.getBest('plink_show');
  const bestDay = MagicDaily.getDailyScore('plink');
  if (bestShow > 0 || bestDay > 0) {
    startBestNote.textContent = `🏆 Recorde Show: ${bestShow} 🪙  •  📅 Hoje: ${bestDay} 🪙`;
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  requestAnimationFrame(render);
})();
