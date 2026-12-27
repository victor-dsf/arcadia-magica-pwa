(() => {
  const MAX_BALLS = 14;
  const BUCKET_MULTS = [1, 2, 3, 2, 1];

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM refs
  const btnSound = document.getElementById('btn-sound');
  const btnMode = document.getElementById('btn-mode');
  const roundVal = document.getElementById('round-val');
  const totalVal = document.getElementById('total-val');
  const mascotWrap = document.getElementById('mascot-wrap');
  const mascotSpeech = document.getElementById('mascot-speech');
  const goalFill = document.getElementById('goal-fill');
  const goalText = document.getElementById('goal-text');
  const heartsBar = document.getElementById('hearts-bar');
  const eventBanner = document.getElementById('event-banner');
  const btnDrop = document.getElementById('btn-drop');
  const dropLabel = document.getElementById('drop-label');
  const runningChip = document.getElementById('running-chip');

  const modalStart = document.getElementById('modal-start');
  const modalShop = document.getElementById('modal-shop');
  const modalGameOver = document.getElementById('modal-gameover');
  const shopBadge = document.getElementById('shop-badge');
  const shopTitle = document.getElementById('shop-title');
  const shopSubtitle = document.getElementById('shop-subtitle');
  const shopListEl = document.getElementById('shop-list');
  const startBestNote = document.getElementById('start-best-note');

  // Zero-Math Pure Synergies Piece Catalog!
  const PIECES = {
    coin: {
      icon: '🪙',
      name: 'Gema de Ouro',
      desc: 'Explode +45 moedas toda vez que uma bola bate nela!',
      c1: '#ffe780',
      c2: '#e68a00'
    },
    shroom: {
      icon: '🍄',
      name: 'Cogumelo Trampolim',
      desc: 'Quica a bola bem alto pra cima para acertar mais peças!',
      c1: '#ff8ab4',
      c2: '#d81b60'
    },
    cloner: {
      icon: '🌀',
      name: 'Portal Clonador',
      desc: 'Transforma 1 bola em 2 bolas mágicas voando pela mesa!',
      c1: '#7ce8ff',
      c2: '#0077c2'
    },
    bell: {
      icon: '🔔',
      name: 'Sino de Fogo (×2)',
      desc: 'Incendeia a bola dobrando o valor de todas as moedas que ela pegar!',
      c1: '#fff176',
      c2: '#f57c00'
    },
    bomb: {
      icon: '💥',
      name: 'Bomba de Confete',
      desc: 'Paga +65 moedas e dispara ondas ativando TODAS as peças vizinhas!',
      c1: '#ff6e7f',
      c2: '#b71c1c'
    },
    cauldron: {
      icon: '🍯',
      name: 'Caldeirão Cofre',
      desc: 'Acumula +30 moedas cada vez que vizinhos ativam e paga TUDO no toque!',
      c1: '#7cffb2',
      c2: '#008c46'
    }
  };

  // State
  let mode = 'show'; // 'show' (8 rounds) | 'daily' (6 rounds)
  let rng = Math.random;
  let state = null;
  let tbl = { x: 8, y: 8, w: 320, h: 460, cw: 340, ch: 480 };
  let animTime = 0;
  let shakeTimer = 0;
  let shakeAmp = 0;
  let bannerTimer = 0;
  let particles = [];
  let coins = [];
  let floatingTexts = [];
  let shockwaves = [];

  // Dragging ONLY allowed during 'build' phase!
  let draggedSlot = null;
  let dragPos = { x: 0, y: 0 };
  let draggingDropper = false;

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
    if (state) layoutSlots();
  }

  function createGridSlots() {
    // 4 staggered Plinko rows: 5, 4, 5, 4 = 18 balanced magnetic slots!
    const slots = [];
    const rows = [5, 4, 5, 4];
    let id = 0;
    for (let r = 0; r < rows.length; r++) {
      const cols = rows[r];
      for (let c = 0; c < cols; c++) {
        const margin = cols === 5 ? 0.14 : 0.22;
        const span = 1 - margin * 2;
        const nx = cols === 1 ? 0.5 : margin + (c / (cols - 1)) * span;
        const ny = 0.25 + r * 0.165;
        slots.push({
          id: id++,
          r,
          c,
          nx,
          ny,
          x: 0,
          y: 0,
          piece: null, // { type, level, stored, cooldown, flash }
          pingFlash: 0
        });
      }
    }
    return slots;
  }

  function layoutSlots() {
    const { x, y, w, h } = tbl;
    const pegR = Math.max(18, Math.min(23, w * 0.062));
    for (const s of state.slots) {
      s.x = x + s.nx * w;
      s.y = y + s.ny * h;
      s.r = pegR;
    }
  }

  function getRoundGoal(round) {
    const goals = [280, 520, 880, 1400, 2100, 3000, 4200, 5800];
    return goals[Math.min(goals.length - 1, round - 1)];
  }

  function startNewGame(selectedMode = mode) {
    mode = selectedMode;
    rng = mode === 'daily'
      ? MagicDaily.createRng('maquina-moedas-' + MagicDaily.getTodayKey())
      : Math.random;

    state = {
      round: 1,
      totalRounds: mode === 'daily' ? 6 : 8,
      totalScore: 0,
      bestRoundScore: 0,
      roundCoins: 0,
      roundGoal: getRoundGoal(1),
      goalCelebrated: false,
      hearts: 3,
      ballsPerRound: 3,
      dropX: 0.5,
      phase: 'build', // 'build' | 'drop' | 'shop' | 'over'
      slots: createGridSlots(),
      balls: [],
      pendingDrops: 0,
      dropTimer: 0,
      combo: 0
    };

    layoutSlots();

    // Starter 5 fun pieces already arranged so round 1 is immediately exciting!
    state.slots[2].piece = makePiece('cloner');
    state.slots[6].piece = makePiece('coin');
    state.slots[7].piece = makePiece('bell');
    state.slots[11].piece = makePiece('shroom');
    state.slots[15].piece = makePiece('bomb');

    particles = [];
    coins = [];
    floatingTexts = [];
    shockwaves = [];
    draggedSlot = null;

    modalStart.classList.add('hidden');
    modalShop.classList.add('hidden');
    modalGameOver.classList.add('hidden');

    enterBuildPhase();
    MagicAudio.tap();
  }

  function makePiece(type, level = 1) {
    return {
      type,
      level,
      stored: 0,
      cooldown: 0,
      flash: 0
    };
  }

  function enterBuildPhase() {
    state.phase = 'build';
    state.roundCoins = 0;
    state.roundGoal = getRoundGoal(state.round);
    state.goalCelebrated = false;
    state.balls = [];
    state.combo = 0;
    for (const s of state.slots) {
      if (s.piece) {
        s.piece.stored = 0;
        s.piece.cooldown = 0;
        s.piece.flash = 0;
      }
      s.pingFlash = 0;
    }

    btnDrop.classList.remove('hidden');
    runningChip.classList.add('hidden');
    dropLabel.textContent = `SOLTAR ${state.ballsPerRound} BOLAS!`;
    setMascotMessage(`Rodada ${state.round}: arraste peças para montar combos e toque SOLTAR! ✨`);
    updateHud();
  }

  function startDropPhase() {
    if (!state || state.phase !== 'build') return;
    draggedSlot = null;
    draggingDropper = false;
    state.phase = 'drop';
    state.pendingDrops = state.ballsPerRound;
    state.dropTimer = 0.05;
    btnDrop.classList.add('hidden');
    runningChip.classList.remove('hidden');
    setMascotMessage('Mesa travada! Assista o caos de moedas!! 🪙✨');
    MagicAudio.place();
  }

  function spawnPlinkoBall(x, y, vx, vy, mult = 1, bounces = 0) {
    const r = Math.max(10, Math.min(12.5, tbl.w * 0.034));
    state.balls.push({
      x, y, vx, vy, r,
      mult,
      bounces,
      trail: []
    });
  }

  function addRoundCoins(amount, x, y, color = '#ffe066', labelPrefix = '+') {
    const pts = Math.round(amount);
    if (pts <= 0) return;
    state.roundCoins += pts;
    state.totalScore += pts;
    addFloatingText(x, y, `${labelPrefix}${pts} 🪙`, color, pts >= 150 ? 21 : 17);
    if (!state.goalCelebrated && state.roundCoins >= state.roundGoal) {
      state.goalCelebrated = true;
      showEventBanner('META BATIDA!! 🪙🎉');
      bounceMascot(false);
      setMascotMessage('META ALCANÇADA!! Tudo agora é lucro puro! 😻');
      MagicAudio.jackpot();
    }
    updateHud();
  }

  function chargeNeighborCauldrons(sourceSlot) {
    const radius = tbl.w * 0.34;
    for (const s of state.slots) {
      if (s === sourceSlot || !s.piece || s.piece.type !== 'cauldron') continue;
      if (Math.hypot(s.x - sourceSlot.x, s.y - sourceSlot.y) <= radius) {
        const gain = 30 * s.piece.level;
        s.piece.stored += gain;
        s.piece.flash = 0.65;
        spawnSparkles(s.x, s.y, '#7cffb2', 5);
      }
    }
  }

  function triggerPieceEffect(slot, ball, isChain = false) {
    const p = slot.piece;
    if (!p) return;
    p.flash = 1.0;
    const mult = ball ? ball.mult : 1;
    const lvl = p.level;
    state.combo++;

    if (!isChain) {
      chargeNeighborCauldrons(slot);
    }

    if (p.type === 'coin') {
      const gain = 45 * lvl * mult;
      addRoundCoins(gain, slot.x, slot.y - 16, '#ffe066');
      spawnCoinFountain(slot.x, slot.y, 6);
      MagicAudio.pegHit(Math.min(9, state.combo % 10));
    } else if (p.type === 'shroom') {
      if (ball && ball.bounces < 6) {
        ball.bounces++;
        ball.vy = -440 - Math.random() * 55;
        ball.vx = (ball.x < tbl.x + tbl.w / 2 ? 1 : -1) * (80 + Math.random() * 90);
      }
      const gain = 25 * lvl * mult;
      addRoundCoins(gain, slot.x, slot.y - 16, '#ff9bd2');
      spawnSparkles(slot.x, slot.y, '#ff5ca8', 12);
      MagicAudio.burst();
    } else if (p.type === 'cloner') {
      if (ball && state.balls.length < MAX_BALLS) {
        const clones = lvl;
        for (let i = 0; i < clones && state.balls.length < MAX_BALLS; i++) {
          spawnPlinkoBall(
            ball.x + (i % 2 === 0 ? 14 : -14),
            ball.y - 4,
            -ball.vx * 0.85 + (Math.random() - 0.5) * 140,
            -180 - Math.random() * 60,
            ball.mult,
            ball.bounces
          );
        }
        addFloatingText(slot.x, slot.y - 18, 'CLONE ×2! 🌀', '#7ce8ff', 18);
        spawnSparkles(slot.x, slot.y, '#7ce8ff', 14);
        MagicAudio.seal(3);
      } else {
        addRoundCoins(35 * lvl * mult, slot.x, slot.y - 14, '#7ce8ff');
      }
    } else if (p.type === 'bell') {
      if (ball) {
        ball.mult = Math.min(8, ball.mult * (lvl >= 2 ? 3 : 2));
        addFloatingText(slot.x, slot.y - 18, `BOLA ×${ball.mult}! 🔥`, '#fff176', 19);
      }
      addRoundCoins(30 * lvl * mult, slot.x, slot.y + 18, '#ffe066');
      spawnSparkles(slot.x, slot.y, '#ffd24c', 16);
      MagicAudio.coin();
    } else if (p.type === 'bomb') {
      const gain = 65 * lvl * mult;
      addRoundCoins(gain, slot.x, slot.y - 18, '#ff8ab4');
      shockwaves.push({ x: slot.x, y: slot.y, r: 10, maxR: tbl.w * 0.36, life: 1 });
      spawnSparkles(slot.x, slot.y, '#ff5252', 18);
      spawnCoinFountain(slot.x, slot.y, 10);
      shakeTimer = 0.2;
      shakeAmp = 5;
      MagicAudio.burst();

      // Trigger adjacent magic pieces in chain!
      if (!isChain) {
        const radius = tbl.w * 0.34;
        for (const other of state.slots) {
          if (other === slot || !other.piece || other.piece.type === 'bomb') continue;
          if (Math.hypot(other.x - slot.x, other.y - slot.y) <= radius) {
            triggerPieceEffect(other, ball, true);
          }
        }
      }
    } else if (p.type === 'cauldron') {
      const payout = (40 * lvl + p.stored) * mult;
      p.stored = 0;
      addRoundCoins(payout, slot.x, slot.y - 20, '#7cffb2', 'COFRE +');
      spawnCoinFountain(slot.x, slot.y, Math.min(20, 6 + Math.floor(payout / 50)));
      MagicAudio.seal(4);
    }
  }

  function finishDropRound() {
    state.bestRoundScore = Math.max(state.bestRoundScore, state.roundCoins);
    const met = state.roundCoins >= state.roundGoal;

    if (met) {
      if (state.round >= state.totalRounds) {
        endGame(true);
        return;
      }
      openShopModal(true);
    } else {
      state.hearts--;
      updateHud();
      MagicAudio.hurt();
      bounceMascot(true);
      if (state.hearts <= 0) {
        endGame(false);
      } else {
        setMascotMessage(`Faltou um pouquinho! Reorganize a máquina e tente de novo! 🙀`);
        openShopModal(false);
      }
    }
  }

  function openShopModal(wonRound) {
    state.phase = 'shop';
    shopBadge.textContent = wonRound
      ? `META BATIDA! ${state.roundCoins} 🪙`
      : `QUASE! ${state.roundCoins}/${state.roundGoal} 🪙 (−1 ❤️)`;
    shopTitle.textContent = wonRound ? 'Expandir Máquina' : 'Peça de Reforço!';
    shopSubtitle.textContent = wonRound
      ? `Próxima meta: ${getRoundGoal(state.round + 1)} 🪙 — escolha 1 nova peça ou evolução:`
      : 'Ganhe 1 peça extra e reorganize os combos para tentar de novo!';

    const keys = Object.keys(PIECES).sort(() => Math.random() - 0.5);
    const emptySlots = state.slots.filter((s) => !s.piece);
    const upgradeable = state.slots.filter((s) => s.piece && s.piece.level === 1);

    const choices = [];
    for (let i = 0; i < 2; i++) {
      const k = keys[i];
      const spec = PIECES[k];
      choices.push({
        icon: spec.icon,
        bg: `linear-gradient(135deg, ${spec.c1}, ${spec.c2})`,
        title: spec.name,
        desc: spec.desc,
        onPick: () => {
          if (emptySlots.length > 0) {
            const target = emptySlots[Math.floor(Math.random() * emptySlots.length)];
            target.piece = makePiece(k, 1);
          } else {
            // Upgrade a random existing piece if board is full!
            const s = state.slots[Math.floor(Math.random() * state.slots.length)];
            s.piece = makePiece(k, 2);
          }
        }
      });
    }

    // 3rd choice: Either +1 Ball per round OR Golden Level ★2 Upgrade of an existing piece!
    if (wonRound && state.ballsPerRound < 5 && state.round % 2 === 0) {
      choices.push({
        icon: '🟡',
        bg: 'linear-gradient(135deg, #ffe57f, #ff8f00)',
        title: '+1 Bola por Rodada',
        desc: `Solta ${state.ballsPerRound + 1} bolas mágicas em todas as próximas rodadas!`,
        onPick: () => { state.ballsPerRound++; }
      });
    } else if (upgradeable.length > 0) {
      const targetSlot = upgradeable[Math.floor(Math.random() * upgradeable.length)];
      const spec = PIECES[targetSlot.piece.type];
      choices.push({
        icon: '⭐',
        bg: 'linear-gradient(135deg, #ffd24c, #ff5ca8)',
        title: `Evoluir ${spec.name} ★2`,
        desc: 'Dobra o poder da sua peça na mesa com brilho dourado!',
        onPick: () => { targetSlot.piece.level = 2; }
      });
    } else {
      const k = keys[2];
      const spec = PIECES[k];
      choices.push({
        icon: spec.icon,
        bg: `linear-gradient(135deg, ${spec.c1}, ${spec.c2})`,
        title: spec.name,
        desc: spec.desc,
        onPick: () => {
          if (emptySlots.length > 0) emptySlots[0].piece = makePiece(k, 1);
        }
      });
    }

    shopListEl.innerHTML = '';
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
        if (wonRound) state.round++;
        modalShop.classList.add('hidden');
        MagicAudio.upgrade();
        enterBuildPhase();
      });
      shopListEl.appendChild(btn);
    });

    modalShop.classList.remove('hidden');
  }

  function endGame(won) {
    state.phase = 'over';
    const key = mode === 'daily' ? 'maquina_daily' : 'maquina_show';
    let isRecord = false;
    if (mode === 'daily') {
      isRecord = MagicDaily.saveDailyScore('maquina', state.totalScore);
    } else {
      isRecord = MagicDaily.saveBest(key, state.totalScore);
    }
    const best = mode === 'daily' ? MagicDaily.getDailyScore('maquina') : MagicDaily.getBest(key);

    document.getElementById('go-title').textContent = won ? 'MÁQUINA LENDÁRIA! 🏆😻' : 'Fim do Show! 😿';
    document.getElementById('go-subtitle').textContent = isRecord
      ? 'NOVO RECORDE DE OURO! O Gato Bruxo está radiante!'
      : won
        ? 'Você venceu todas as rodadas da Máquina de Moedas!'
        : 'Tente combinar Trampolim + Clonador + Bomba na próxima!';
    document.getElementById('go-score').textContent = state.totalScore;
    document.getElementById('go-best').textContent = best;
    document.getElementById('go-rounds').textContent = `${state.round}/${state.totalRounds}`;
    document.getElementById('go-best-round').textContent = state.bestRoundScore + ' 🪙';
    document.getElementById('share-feedback').textContent = '';

    modalGameOver.classList.remove('hidden');
    if (won) MagicAudio.jackpot();
    else MagicAudio.gameover();
  }

  // --- Physics ---
  function stepPhysics(dt) {
    if (!state || state.phase !== 'drop') return;

    // Staggered launch of queued balls from chosen dropX
    if (state.pendingDrops > 0) {
      state.dropTimer -= dt;
      if (state.dropTimer <= 0) {
        state.pendingDrops--;
        state.dropTimer = 0.52;
        const startX = tbl.x + state.dropX * tbl.w + (rng() - 0.5) * 14;
        const startY = tbl.y + 34;
        spawnPlinkoBall(startX, startY, (rng() - 0.5) * 45, 50, 1, 0);
        MagicAudio.tap();
      }
    }

    for (const s of state.slots) {
      if (s.pingFlash > 0) s.pingFlash = Math.max(0, s.pingFlash - dt * 3);
      if (s.piece) {
        if (s.piece.cooldown > 0) s.piece.cooldown = Math.max(0, s.piece.cooldown - dt);
        if (s.piece.flash > 0) s.piece.flash = Math.max(0, s.piece.flash - dt * 2.8);
      }
    }

    const subSteps = 4;
    const sdt = dt / subSteps;
    const leftW = tbl.x + 12;
    const rightW = tbl.x + tbl.w - 12;
    const topW = tbl.y + 12;
    const bucketTop = tbl.y + tbl.h - 46;

    for (let st = 0; st < subSteps; st++) {
      for (let bi = state.balls.length - 1; bi >= 0; bi--) {
        const b = state.balls[bi];
        b.vy += 520 * sdt;
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 620) {
          b.vx = (b.vx / spd) * 620;
          b.vy = (b.vy / spd) * 620;
        }
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;

        if (b.x - b.r < leftW) { b.x = leftW + b.r; b.vx = Math.abs(b.vx) * 0.8 + 18; }
        else if (b.x + b.r > rightW) { b.x = rightW - b.r; b.vx = -Math.abs(b.vx) * 0.8 - 18; }
        if (b.y - b.r < topW) { b.y = topW + b.r; b.vy = Math.abs(b.vy) * 0.7; }

        // Collide with every Plinko slot (Magic Piece OR Neutral Crystal Pin)
        for (const s of state.slots) {
          const hitR = s.piece ? s.r : 8;
          const dx = b.x - s.x;
          const dy = b.y - s.y;
          const dist = Math.hypot(dx, dy);
          const minD = b.r + hitR;

          if (dist < minD && dist > 0.0001) {
            const nx = dx / dist, ny = dy / dist;
            b.x = s.x + nx * (minD + 0.5);
            b.y = s.y + ny * (minD + 0.5);

            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              b.vx -= 1.78 * vn * nx;
              b.vy -= 1.78 * vn * ny;
              // Anti-stall nudge if ball lands dead center
              if (Math.abs(b.vx) < 25) b.vx += (rng() < 0.5 ? -1 : 1) * 65;
            }

            if (s.piece) {
              if (s.piece.cooldown <= 0) {
                s.piece.cooldown = s.piece.type === 'cloner' ? 0.65 : 0.28;
                triggerPieceEffect(s, b, false);
              }
            } else if (s.pingFlash <= 0.1) {
              s.pingFlash = 1.0;
              addRoundCoins(8 * b.mult, s.x, s.y - 10, '#f3d5ff');
              MagicAudio.tick();
            }
          }
        }

        // Bottom Prize Buckets
        if (b.y + b.r >= bucketTop) {
          const frac = Math.max(0, Math.min(0.999, (b.x - (tbl.x + 12)) / (tbl.w - 24)));
          const idx = Math.floor(frac * BUCKET_MULTS.length);
          const bMult = BUCKET_MULTS[idx];
          const prize = 35 * bMult * b.mult;
          addRoundCoins(prize, b.x, bucketTop - 16, bMult === 3 ? '#ffe066' : '#7ce8ff');
          spawnCoinFountain(b.x, bucketTop, bMult * 4);
          MagicAudio.coin();
          state.balls.splice(bi, 1);
        }
      }
    }

    for (const b of state.balls) {
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 12) b.trail.shift();
    }

    if (state.pendingDrops === 0 && state.balls.length === 0) {
      finishDropRound();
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
    roundVal.textContent = `${state.round}/${state.totalRounds}`;
    totalVal.textContent = state.totalScore;
    const pct = Math.min(100, (state.roundCoins / state.roundGoal) * 100);
    goalFill.style.width = `${pct}%`;
    goalFill.classList.toggle('met', state.roundCoins >= state.roundGoal);
    goalText.textContent = `${state.roundCoins} / ${state.roundGoal} 🪙`;

    let h = '';
    for (let i = 0; i < 3; i++) h += i < state.hearts ? '❤️' : '🤍';
    heartsBar.innerHTML = h;

    btnMode.textContent = mode === 'daily' ? '📅 Diária' : '✨ Show 8';
    btnMode.classList.toggle('daily', mode === 'daily');
  }

  function spawnSparkles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 150;
      particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 35, size: 3 + Math.random() * 3.8, color, life: 1 });
    }
  }

  function spawnCoinFountain(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      const spd = 110 + Math.random() * 180;
      coins.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, rot: Math.random() * 6, life: 1.0 });
    }
  }

  function addFloatingText(x, y, text, color = '#fff', size = 17) {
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

  function drawMachine() {
    const { x, y, w, h } = tbl;
    ctx.save();
    roundRect(x, y, w, h, 24);
    const bg = ctx.createRadialGradient(x + w / 2, y + h * 0.35, 20, x + w / 2, y + h * 0.5, h * 0.72);
    bg.addColorStop(0, '#5a2287');
    bg.addColorStop(0.58, '#38125c');
    bg.addColorStop(1, '#21083b');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = state.phase === 'drop' ? '#ff9f1c' : '#ffd24c';
    ctx.stroke();

    // Top Dropper Funnel Track
    const trackY = y + 32;
    ctx.strokeStyle = 'rgba(255, 218, 100, 0.35)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 36, trackY);
    ctx.lineTo(x + w - 36, trackY);
    ctx.stroke();

    // Draggable Dropper Funnel
    const dx = x + state.dropX * w;
    ctx.fillStyle = '#ffd24c';
    ctx.strokeStyle = '#fff9d6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(dx - 18, trackY - 14);
    ctx.lineTo(dx + 18, trackY - 14);
    ctx.lineTo(dx + 9, trackY + 12);
    ctx.lineTo(dx - 9, trackY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (state.phase === 'build') {
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(dx, trackY + 14);
      ctx.lineTo(dx, y + h * 0.25);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Bottom 5 Prize Buckets
    const bY = y + h - 46;
    const bW = (w - 24) / BUCKET_MULTS.length;
    for (let i = 0; i < BUCKET_MULTS.length; i++) {
      const bx = x + 12 + i * bW;
      const m = BUCKET_MULTS[i];
      roundRect(bx + 2, bY, bW - 4, 34, 10);
      ctx.fillStyle = m === 3 ? '#ffaa00' : m === 2 ? '#c2185b' : '#5e2b97';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = m === 3 ? '#fff59d' : '#d6a8ff';
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = '700 14px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m === 3 ? '👑 ×3' : `×${m}`, bx + bW / 2, bY + 17);
    }

    ctx.restore();
  }

  function drawPieceGraphic(piece, x, y, r, isDragged = false) {
    const spec = PIECES[piece.type];
    const scale = isDragged ? 1.18 : 1 + piece.flash * 0.24;
    const rad = r * scale;

    ctx.save();
    ctx.translate(x, y);

    if (isDragged || piece.flash > 0.05 || piece.level >= 2) {
      const glow = ctx.createRadialGradient(0, 0, rad * 0.35, 0, 0, rad * 1.6);
      glow.addColorStop(0, piece.level >= 2 ? 'rgba(255, 224, 90, 0.72)' : 'rgba(255, 255, 255, 0.7)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    const g = ctx.createRadialGradient(-rad * 0.3, -rad * 0.35, 2, 0, 0, rad);
    g.addColorStop(0, spec.c1);
    g.addColorStop(1, spec.c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = piece.level >= 2 ? 3.5 : 2.5;
    ctx.strokeStyle = piece.level >= 2 ? '#fff275' : 'rgba(255,255,255,0.88)';
    ctx.stroke();

    ctx.font = `${Math.floor(rad * 1.05)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.icon, 0, 1);

    // Level 2 star badge OR Cauldron stored counter
    if (piece.type === 'cauldron' && piece.stored > 0) {
      ctx.fillStyle = '#fff59d';
      ctx.font = '700 11px Fredoka, sans-serif';
      ctx.strokeStyle = '#2a0944';
      ctx.lineWidth = 3;
      ctx.strokeText(`+${piece.stored}`, 0, rad + 8);
      ctx.fillText(`+${piece.stored}`, 0, rad + 8);
    } else if (piece.level >= 2) {
      ctx.fillStyle = '#fff59d';
      ctx.font = '700 12px Fredoka, sans-serif';
      ctx.fillText('★2', rad * 0.75, -rad * 0.78);
    }

    ctx.restore();
  }

  function drawSlots() {
    for (const s of state.slots) {
      if (s === draggedSlot) {
        // Empty slot highlight while dragging from here
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      if (s.piece) {
        drawPieceGraphic(s.piece, s.x, s.y, s.r, false);
      } else {
        // Neutral crystal peg (plus soft drop-target halo while dragging a piece!)
        ctx.save();
        if (draggedSlot) {
          ctx.strokeStyle = 'rgba(255, 224, 102, 0.48)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 0.78, 0, Math.PI * 2);
          ctx.stroke();
        }
        const pr = 8 + s.pingFlash * 4;
        ctx.fillStyle = s.pingFlash > 0.1 ? '#ffe066' : '#d5b3ff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#fff';
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw dragged piece cleanly on top of everything
    if (draggedSlot && draggedSlot.piece) {
      drawPieceGraphic(draggedSlot.piece, dragPos.x, dragPos.y, draggedSlot.r, true);
    }
  }

  function drawBall(b) {
    for (let i = 0; i < b.trail.length; i++) {
      const t = b.trail[i];
      const frac = i / b.trail.length;
      ctx.fillStyle = b.mult > 1
        ? `rgba(255, 130, 30, ${frac * 0.55})`
        : `rgba(255, 224, 102, ${frac * 0.4})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, b.r * frac * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(b.x, b.y);
    const g = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.35, 1, 0, 0, b.r);
    if (b.mult > 1) {
      g.addColorStop(0, '#fff9c4');
      g.addColorStop(0.5, '#ff8800');
      g.addColorStop(1, '#c41c00');
    } else {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, '#ffe066');
      g.addColorStop(1, '#e68a00');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fffbe0';
    ctx.stroke();

    if (b.mult > 1) {
      ctx.fillStyle = '#fff';
      ctx.font = '700 10px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`×${b.mult}`, 0, 1);
    }
    ctx.restore();
  }

  // --- Main Render Loop ---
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
      const mag = shakeAmp * (shakeTimer / 0.25);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    if (state) {
      drawMachine();
      drawSlots();
      for (const b of state.balls) drawBall(b);
    }

    // Bomb shockwaves
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt * 2.6;
      sw.r += (sw.maxR - sw.r) * 0.22;
      if (sw.life <= 0) { shockwaves.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = sw.life;
      ctx.strokeStyle = '#ff9bd2';
      ctx.lineWidth = 5 * sw.life;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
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
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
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
      ft.life -= dt * 1.25;
      ft.y -= 32 * dt;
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

  // --- Pointer Dragging (ONLY during 'build' phase — locked during 'drop'!) ---
  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  canvas.addEventListener('pointerdown', (e) => {
    MagicAudio.unlock();
    if (!state || state.phase !== 'build') return;
    const pos = getPos(e);

    // Top dropper funnel drag
    if (pos.y < tbl.y + 72) {
      draggingDropper = true;
      updateDropper(pos.x);
      canvas.setPointerCapture(e.pointerId);
      MagicAudio.tap();
      return;
    }

    // Grab any placed Magic Piece to move or swap slots!
    let best = null, bestD = 999;
    for (const s of state.slots) {
      if (!s.piece) continue;
      const d = Math.hypot(pos.x - s.x, pos.y - s.y);
      if (d < s.r + 18 && d < bestD) { bestD = d; best = s; }
    }
    if (best) {
      draggedSlot = best;
      const liftY = e.pointerType === 'touch' ? 22 : 0;
      dragPos = { x: pos.x, y: pos.y - liftY };
      canvas.setPointerCapture(e.pointerId);
      const spec = PIECES[best.piece.type];
      setMascotMessage(`${spec.icon} ${spec.name}: ${spec.desc}`);
      MagicAudio.tap();
    }
  });

  function updateDropper(px) {
    const minX = tbl.x + 38;
    const maxX = tbl.x + tbl.w - 38;
    const clamped = Math.max(minX, Math.min(maxX, px));
    state.dropX = (clamped - tbl.x) / tbl.w;
  }

  canvas.addEventListener('pointermove', (e) => {
    if (!state || state.phase !== 'build') return;
    const pos = getPos(e);
    if (draggingDropper) {
      updateDropper(pos.x);
    } else if (draggedSlot) {
      const liftY = e.pointerType === 'touch' ? 22 : 0;
      dragPos = { x: pos.x, y: pos.y - liftY };
    }
  });

  function endDrag() {
    if (draggedSlot) {
      // Snap to nearest magnetic slot (and swap if occupied!)
      let target = draggedSlot;
      let bestD = 54;
      for (const s of state.slots) {
        const d = Math.hypot(dragPos.x - s.x, dragPos.y - s.y);
        if (d < bestD) { bestD = d; target = s; }
      }
      if (target !== draggedSlot) {
        const tmp = target.piece;
        target.piece = draggedSlot.piece;
        draggedSlot.piece = tmp;
        spawnSparkles(target.x, target.y, '#ffd24c', 8);
        MagicAudio.place();
      }
    }
    draggedSlot = null;
    draggingDropper = false;
  }

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // --- Buttons ---
  btnDrop.addEventListener('click', () => { MagicAudio.unlock(); startDropPhase(); });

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
    const tag = mode === 'daily' ? `Máquina Diária (${MagicDaily.getTodayKey()})` : `Show Completo`;
    const text = `🐱✨ Máquina de Moedas — ${tag}\n🪙 ${state.totalScore} moedas | Melhor rodada: ${state.bestRoundScore} 🪙!\nConsegue montar uma máquina melhor?`;
    const res = await MagicDaily.shareResult(text);
    document.getElementById('share-feedback').textContent = res === 'shared'
      ? 'Compartilhado! ✨'
      : res === 'copied'
        ? 'Copiado! Cole no WhatsApp 📲'
        : 'Não foi possível copiar.';
  });

  const bestShow = MagicDaily.getBest('maquina_show');
  const bestDay = MagicDaily.getDailyScore('maquina');
  if (bestShow > 0 || bestDay > 0) {
    startBestNote.textContent = `🏆 Recorde: ${bestShow} 🪙  •  📅 Hoje: ${bestDay} 🪙`;
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  requestAnimationFrame(render);
})();
