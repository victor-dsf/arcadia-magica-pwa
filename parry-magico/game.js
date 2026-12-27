(() => {
  const SAVE_KEY = 'parry_magico_meta_v1';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM refs
  const btnSound = document.getElementById('btn-sound');
  const btnShop = document.getElementById('btn-shop');
  const waveVal = document.getElementById('wave-val');
  const coinsVal = document.getElementById('coins-val');
  const mascotBanner = document.getElementById('mascot-banner');
  const mascotWrap = document.getElementById('mascot-wrap');
  const mascotSpeech = document.getElementById('mascot-speech');
  const heartsBar = document.getElementById('hearts-bar');
  const rallyPill = document.getElementById('rally-pill');
  const eventBanner = document.getElementById('event-banner');
  const btnParry = document.getElementById('btn-parry');
  const parryTxt = document.getElementById('parry-txt');
  const btnSpecial = document.getElementById('btn-special');
  const spLbl = document.getElementById('sp-lbl');

  const modalStart = document.getElementById('modal-start');
  const modalShop = document.getElementById('modal-shop');
  const modalGameOver = document.getElementById('modal-gameover');
  const shopBalanceEl = document.getElementById('shop-balance');
  const shopListEl = document.getElementById('shop-list');
  const startBestNote = document.getElementById('start-best-note');

  const mascotImg = new Image();
  mascotImg.src = '../assets/miau-mascot.jpg';

  function loadMeta() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      return {
        coins: d.coins || 0,
        bestWave: d.bestWave || 1,
        bestRally: d.bestRally || 0,
        ringLv: d.ringLv || 0,
        critLv: d.critLv || 0,
        hpLv: d.hpLv || 0,
        goldLv: d.goldLv || 0
      };
    } catch (_) {
      return { coins: 0, bestWave: 1, bestRally: 0, ringLv: 0, critLv: 0, hpLv: 0, goldLv: 0 };
    }
  }

  let meta = loadMeta();
  function saveMeta() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(meta));
    coinsVal.textContent = meta.coins;
    shopBalanceEl.textContent = `${meta.coins} 🪙`;
  }

  const SHOP_ITEMS = [
    { key: 'ringLv', icon: '⭕', name: 'Anel de Parry Maior', desc: '+10% janela de timing para rebater', max: 5, baseCost: 75 },
    { key: 'critLv', icon: '⚔️', name: 'Lâmina Crítica', desc: '+1 dano extra em Parries Perfeitos', max: 5, baseCost: 95 },
    { key: 'hpLv', icon: '❤️', name: 'Corações do Gato', desc: '+1 Vida máxima em toda partida', max: 3, baseCost: 130 },
    { key: 'goldLv', icon: '🪙', name: 'Tesouro da Arena', desc: '+30% moedas ganhas por onda', max: 5, baseCost: 85 }
  ];

  const RIVAL_TYPES = [
    { emoji: '🐸', name: 'Sapo Ninja', color: '#2fd67b', hp: 2, parrySkill: 0.45 },
    { emoji: '🦉', name: 'Coruja Sombria', color: '#a855f7', hp: 2, parrySkill: 0.58 },
    { emoji: '🦊', name: 'Raposa Fogo', color: '#ff7b29', hp: 3, parrySkill: 0.65 },
    { emoji: '🐲', name: 'Chefe Dragão', color: '#ff3b6b', hp: 5, parrySkill: 0.72, boss: true }
  ];

  let arena = { x: 8, y: 8, w: 320, h: 460, cw: 340, ch: 480 };
  let state = null;
  let animTime = 0;
  let hitStopTimer = 0;
  let shakeTimer = 0;
  let shakeAmp = 0;
  let bannerTimer = 0;
  let particles = [];
  let shockwaves = [];
  let floatingTexts = [];

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pad = 8;
    arena = {
      x: pad, y: pad,
      w: Math.max(220, rect.width - pad * 2),
      h: Math.max(280, rect.height - pad * 2),
      cw: rect.width, ch: rect.height
    };
    if (state) layoutActors();
  }

  function layoutActors() {
    state.player.x = arena.x + arena.w * 0.5;
    state.player.y = arena.y + arena.h * 0.78;
    const count = state.rivals.length;
    state.rivals.forEach((rv, i) => {
      const frac = count === 1 ? 0.5 : 0.22 + (i / (count - 1)) * 0.56;
      rv.baseX = arena.x + arena.w * frac;
      rv.baseY = arena.y + arena.h * (rv.boss ? 0.22 : 0.24 + (i % 2) * 0.06);
      rv.x = rv.baseX;
      rv.y = rv.baseY;
    });
  }

  function startNewGame() {
    const maxHp = 3 + meta.hpLv;
    state = {
      wave: 1,
      hearts: maxHp,
      maxHearts: maxHp,
      rally: 0,
      maxRally: 0,
      perfects: 0,
      runCoins: 0,
      focusCharge: 40, // 0..100
      focusTimer: 0,   // >0 means Slow-Mo active!
      parryCooldown: 0,
      parryFlash: 0,
      invulnTimer: 0,
      player: {
        x: arena.x + arena.w * 0.5,
        y: arena.y + arena.h * 0.78,
        r: 26,
        outerR: 68 * (1 + meta.ringLv * 0.09),
        perfectR: 44 * (1 + meta.ringLv * 0.07)
      },
      rivals: [],
      orb: null,
      phase: 'playing'
    };

    particles = [];
    shockwaves = [];
    floatingTexts = [];

    spawnWave(1);
    modalStart.classList.add('hidden');
    modalShop.classList.add('hidden');
    modalGameOver.classList.add('hidden');

    setMascotMessage('Fique atento! Toque PARRY quando a esfera vermelha entrar no anel! ⚔️');
    updateHud();
    MagicAudio.tap();
  }

  function spawnWave(waveNum) {
    state.wave = waveNum;
    state.rivals = [];
    const isBoss = waveNum % 3 === 0;

    if (isBoss) {
      const b = RIVAL_TYPES[3];
      state.rivals.push({
        id: 'boss_' + waveNum,
        emoji: b.emoji,
        name: b.name,
        color: b.color,
        boss: true,
        hp: b.hp + Math.floor(waveNum / 3) * 2,
        maxHp: b.hp + Math.floor(waveNum / 3) * 2,
        r: 32,
        parrySkill: Math.min(0.82, b.parrySkill + waveNum * 0.015),
        flash: 0,
        phase: 0
      });
      showEventBanner(`👑 CHEFE DA ONDA ${waveNum}! 🐲`);
    } else {
      const count = waveNum === 1 ? 1 : waveNum <= 4 ? 2 : 3;
      for (let i = 0; i < count; i++) {
        const spec = RIVAL_TYPES[(waveNum + i - 1) % 3];
        state.rivals.push({
          id: 'r_' + waveNum + '_' + i,
          emoji: spec.emoji,
          name: spec.name,
          color: spec.color,
          boss: false,
          hp: spec.hp + Math.floor(waveNum / 4),
          maxHp: spec.hp + Math.floor(waveNum / 4),
          r: 24,
          parrySkill: Math.min(0.76, spec.parrySkill + waveNum * 0.015),
          flash: 0,
          phase: i * 1.9
        });
      }
      if (waveNum > 1) showEventBanner(`ONDA ${waveNum}! ⚔️`);
    }

    layoutActors();
    spawnOrbFromRival(state.rivals[0]);
    updateHud();
  }

  function spawnOrbFromRival(rival) {
    const startSpeed = 235 + state.wave * 18;
    const dx = state.player.x - rival.x;
    const dy = state.player.y - rival.y;
    const d = Math.hypot(dx, dy) || 1;
    // Slight playful curve!
    const curveDir = (Math.random() < 0.5 ? -1 : 1) * (rival.boss ? 1.15 : 0.55);
    state.orb = {
      x: rival.x,
      y: rival.y + rival.r + 12,
      vx: (dx / d) * startSpeed + curveDir * 110,
      vy: (dy / d) * startSpeed,
      r: 15,
      speed: startSpeed,
      target: 'player', // 'player' | rival object
      crit: false,
      curveBias: curveDir,
      trail: []
    };
    state.rally = 0;
  }

  function pickAliveRival() {
    const alive = state.rivals.filter((r) => r.hp > 0);
    if (alive.length === 0) return null;
    return alive[Math.floor(Math.random() * alive.length)];
  }

  function attemptParry() {
    if (!state || state.phase !== 'playing' || !state.orb) return;
    if (state.parryCooldown > 0) return;

    const orb = state.orb;
    const dist = Math.hypot(orb.x - state.player.x, orb.y - state.player.y);

    state.parryFlash = 1.0;

    if (orb.target === 'player' && dist <= state.player.outerR + orb.r) {
      const isPerfect = dist <= state.player.perfectR + orb.r || state.focusTimer > 0;
      const targetRival = pickAliveRival();
      if (!targetRival) return;

      state.rally++;
      state.maxRally = Math.max(state.maxRally, state.rally);
      if (isPerfect) state.perfects++;

      const speedBoost = isPerfect ? 58 : 38;
      orb.speed = Math.min(760, orb.speed + speedBoost);
      orb.target = targetRival;
      orb.crit = isPerfect;

      // Launch cleanly toward rival with slight stylish arc
      const dx = targetRival.x - orb.x;
      const dy = targetRival.y - orb.y;
      const d = Math.hypot(dx, dy) || 1;
      const side = (Math.random() < 0.5 ? -1 : 1) * (isPerfect ? 60 : 95);
      orb.vx = (dx / d) * orb.speed + side;
      orb.vy = (dy / d) * orb.speed;

      // Charge Focus Slow-Mo + Award Rally Coins
      state.focusCharge = Math.min(100, state.focusCharge + (isPerfect ? 32 : 18));
      const coinGain = Math.round((isPerfect ? 15 : 8) * (1 + meta.goldLv * 0.3));
      state.runCoins += coinGain;
      meta.coins += coinGain;
      saveMeta();

      shockwaves.push({
        x: state.player.x,
        y: state.player.y,
        r: state.player.r,
        maxR: isPerfect ? state.player.outerR * 1.45 : state.player.outerR,
        color: isPerfect ? '#ffd24c' : '#7ce8ff',
        life: 1
      });
      spawnSparkles(orb.x, orb.y, isPerfect ? '#ffd24c' : '#7ce8ff', isPerfect ? 22 : 12);

      if (isPerfect) {
        hitStopTimer = 0.065; // Juicy Blade Ball hit-stop!
        shakeTimer = 0.22;
        shakeAmp = 6;
        addFloatingText(state.player.x, state.player.y - 52, `PERFEITO!! ×${state.rally} ⚡`, '#ffe066', 22);
        setMascotMessage(`PARRY PERFEITO!! Velocidade ${Math.round(orb.speed)}! 😻`);
        MagicAudio.seal(Math.min(6, 2 + Math.floor(state.rally / 2)));
        bounceMascot(false);
      } else {
        hitStopTimer = 0.03;
        shakeTimer = 0.1;
        shakeAmp = 3;
        addFloatingText(state.player.x, state.player.y - 46, `PARRY! ×${state.rally}`, '#7ce8ff', 18);
        MagicAudio.pegHit(Math.min(9, state.rally));
      }

      if (state.focusTimer > 0) state.focusTimer = 0; // Consumed guaranteed crit focus
      updateHud();
    } else {
      // Whiffed too early -> brief punishment cooldown so player can't spam!
      state.parryCooldown = 0.42;
      addFloatingText(state.player.x, state.player.y - 42, 'CEDO DEMAIS!', '#ffb3c6', 15);
      MagicAudio.tick();
      updateHud();
    }
  }

  function activateFocus() {
    if (!state || state.phase !== 'playing' || state.focusCharge < 100) return;
    state.focusCharge = 0;
    state.focusTimer = 2.6;
    showEventBanner('⏳ FOCO MÁGICO! (CÂMERA LENTA)');
    setMascotMessage('Tempo desacelerado! Próximo Parry é CRÍTICO garantido! ✨');
    MagicAudio.upgrade();
    updateHud();
  }

  function stepPhysics(rawDt) {
    if (!state || state.phase !== 'playing') return;
    if (!modalShop.classList.contains('hidden')) return;

    if (hitStopTimer > 0) {
      hitStopTimer = Math.max(0, hitStopTimer - rawDt);
      return;
    }

    if (state.parryCooldown > 0) state.parryCooldown = Math.max(0, state.parryCooldown - rawDt);
    if (state.parryFlash > 0) state.parryFlash = Math.max(0, state.parryFlash - rawDt * 4);
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - rawDt);
    if (state.focusTimer > 0) state.focusTimer = Math.max(0, state.focusTimer - rawDt);

    const timeScale = state.focusTimer > 0 ? 0.34 : 1.0;
    const dt = rawDt * timeScale;

    // Gentle rival hover
    for (const rv of state.rivals) {
      rv.flash = Math.max(0, rv.flash - rawDt * 3.5);
      rv.x = rv.baseX + Math.sin(animTime * 1.9 + rv.phase) * (rv.boss ? 26 : 14);
      rv.y = rv.baseY + Math.cos(animTime * 2.4 + rv.phase) * 7;
    }

    const orb = state.orb;
    if (!orb) return;

    // Homing steering toward current target!
    const tgt = orb.target === 'player' ? state.player : orb.target;
    if (!tgt || (orb.target !== 'player' && tgt.hp <= 0)) {
      const nextR = pickAliveRival();
      if (nextR) orb.target = nextR;
      else return;
    }

    const dx = tgt.x - orb.x;
    const dy = tgt.y - orb.y;
    const dist = Math.hypot(dx, dy) || 1;
    const desiredVx = (dx / dist) * orb.speed;
    const desiredVy = (dy / dist) * orb.speed;

    // Smooth steering creates awesome Blade Ball curves!
    const turnRate = Math.min(11, 5.2 + orb.speed * 0.008) * dt;
    orb.vx += (desiredVx - orb.vx) * Math.min(1, turnRate);
    orb.vy += (desiredVy - orb.vy) * Math.min(1, turnRate);
    const curSpd = Math.hypot(orb.vx, orb.vy) || 1;
    orb.vx = (orb.vx / curSpd) * orb.speed;
    orb.vy = (orb.vy / curSpd) * orb.speed;

    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;

    orb.trail.push({ x: orb.x, y: orb.y, danger: orb.target === 'player', crit: orb.crit });
    if (orb.trail.length > 18) orb.trail.shift();

    // Check impact with Target!
    if (orb.target === 'player') {
      if (dist <= state.player.r + orb.r - 2) {
        // Player got hit!
        if (state.invulnTimer <= 0) {
          state.hearts--;
          state.rally = 0;
          state.invulnTimer = 1.0;
          shakeTimer = 0.35;
          shakeAmp = 9;
          spawnSparkles(state.player.x, state.player.y, '#ff3b6b', 22);
          addFloatingText(state.player.x, state.player.y - 38, '−1 ❤️', '#ff477e', 22);
          MagicAudio.hurt();
          bounceMascot(true);
          setMascotMessage('Acertou! Aperte PARRY quando entrar no anel dourado! 🙀');
          updateHud();

          if (state.hearts <= 0) {
            endGame();
            return;
          }
        }
        // Reset orb cleanly from an alive rival
        const rv = pickAliveRival();
        if (rv) spawnOrbFromRival(rv);
      }
    } else {
      // Heading toward a Rival!
      const rv = orb.target;
      if (dist <= rv.r + orb.r + 6) {
        // Rival attempts to parry back (lower chance if orb is Critic or super fast!)
        const critPenalty = orb.crit ? 0.32 : 0;
        const speedPenalty = Math.max(0, (orb.speed - 360) * 0.0009);
        const parryChance = Math.max(0.08, rv.parrySkill - critPenalty - speedPenalty);

        if (Math.random() < parryChance && state.rally < 14) {
          // RIVAL PARRIED BACK!! Exciting rally continues!
          orb.target = 'player';
          orb.crit = false;
          orb.speed = Math.min(760, orb.speed + 26);
          const curve = (Math.random() < 0.5 ? -1 : 1) * (rv.boss ? 210 : 120);
          orb.vx = curve;
          orb.vy = orb.speed * 0.72;
          rv.flash = 0.8;
          shockwaves.push({ x: rv.x, y: rv.y, r: rv.r, maxR: rv.r * 2.2, color: '#ff3b6b', life: 0.9 });
          addFloatingText(rv.x, rv.y - 26, rv.boss ? 'CURVA DO CHEFE! 🌀' : 'REBATEU!', '#ff8ab4', 15);
          MagicAudio.burst();
          updateHud();
        } else {
          // DIRECT HIT ON RIVAL!!
          const dmg = orb.crit ? 2 + meta.critLv : 1;
          rv.hp = Math.max(0, rv.hp - dmg);
          rv.flash = 1.0;
          hitStopTimer = 0.055;
          shakeTimer = 0.22;
          shakeAmp = 6;
          spawnSparkles(rv.x, rv.y, '#ffd24c', 22);
          addFloatingText(rv.x, rv.y - 28, `−${dmg} HP! 💥`, '#ffe066', 20);
          MagicAudio.jackpot();

          if (rv.hp <= 0) {
            const reward = Math.round((rv.boss ? 140 : 45) * (1 + meta.goldLv * 0.3));
            state.runCoins += reward;
            meta.coins += reward;
            saveMeta();
            spawnSparkles(rv.x, rv.y, rv.color, 26);
            addFloatingText(rv.x, rv.y, `+${reward} 🪙`, '#ffe066', 21);
          }

          const alive = state.rivals.filter((x) => x.hp > 0);
          if (alive.length === 0) {
            // Wave Cleared!
            meta.bestWave = Math.max(meta.bestWave, state.wave + 1);
            meta.bestRally = Math.max(meta.bestRally, state.maxRally);
            saveMeta();
            state.orb = null;
            setTimeout(() => {
              if (state && state.phase === 'playing') spawnWave(state.wave + 1);
            }, 850);
          } else {
            spawnOrbFromRival(alive[0]);
          }
          updateHud();
        }
      }
    }
  }

  function endGame() {
    state.phase = 'over';
    meta.bestWave = Math.max(meta.bestWave, state.wave);
    meta.bestRally = Math.max(meta.bestRally, state.maxRally);
    saveMeta();

    document.getElementById('go-wave').textContent = state.wave;
    document.getElementById('go-rally').textContent = state.maxRally + '×';
    document.getElementById('go-perfects').textContent = state.perfects;
    document.getElementById('go-earned').textContent = '+' + state.runCoins;
    modalGameOver.classList.remove('hidden');
    MagicAudio.gameover();
  }

  // --- UI & Shop ---
  function setMascotMessage(msg) { mascotSpeech.textContent = msg; }

  function bounceMascot(isHurt) {
    mascotWrap.classList.remove('bounce', 'hurt');
    void mascotWrap.offsetWidth;
    mascotWrap.classList.add(isHurt ? 'hurt' : 'bounce');
    setTimeout(() => mascotWrap.classList.remove('bounce', 'hurt'), 260);
  }

  function showEventBanner(text) {
    eventBanner.textContent = text;
    eventBanner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => eventBanner.classList.remove('show'), 1200);
  }

  function updateHud() {
    if (!state) return;
    waveVal.textContent = state.wave;
    coinsVal.textContent = meta.coins;
    rallyPill.textContent = `🔥 Rally ${state.rally}×`;

    let h = '';
    for (let i = 0; i < state.maxHearts; i++) h += i < state.hearts ? '❤️' : '🤍';
    heartsBar.innerHTML = h;

    const incoming = state.orb && state.orb.target === 'player';
    mascotBanner.classList.toggle('danger', !!incoming);
    btnParry.classList.toggle('alert', !!incoming);
    btnParry.classList.toggle('cooldown', state.parryCooldown > 0);
    parryTxt.textContent = state.parryCooldown > 0 ? 'AGUARDE...' : incoming ? 'PARRY AGORA!' : 'PARRY!';

    const spReady = state.focusCharge >= 100 && state.focusTimer <= 0;
    btnSpecial.disabled = !spReady;
    btnSpecial.classList.toggle('ready', spReady);
    spLbl.textContent = state.focusTimer > 0 ? `${state.focusTimer.toFixed(1)}s` : spReady ? 'FOCO!' : `${Math.floor(state.focusCharge)}%`;
  }

  function renderShop() {
    shopBalanceEl.textContent = `${meta.coins} 🪙`;
    shopListEl.innerHTML = '';
    SHOP_ITEMS.forEach((item) => {
      const lv = meta[item.key];
      const maxed = lv >= item.max;
      const cost = item.baseCost * (lv + 1);
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `
        <div class="shop-ico">${item.icon}</div>
        <div class="shop-info">
          <strong>${item.name} (Nv.${lv}/${item.max})</strong>
          <span>${item.desc}</span>
        </div>
        <button class="buy-btn" ${maxed || meta.coins < cost ? 'disabled' : ''}>
          ${maxed ? 'MÁX' : `${cost} 🪙`}
        </button>
      `;
      row.querySelector('.buy-btn').addEventListener('click', () => {
        if (maxed || meta.coins < cost) return;
        meta.coins -= cost;
        meta[item.key]++;
        saveMeta();
        MagicAudio.upgrade();
        renderShop();
      });
      shopListEl.appendChild(row);
    });
  }

  function spawnSparkles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, size: 3 + Math.random() * 4.5, color, life: 1 });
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

  function drawArena() {
    const { x, y, w, h } = arena;
    ctx.save();
    roundRect(x, y, w, h, 24);
    const bg = ctx.createRadialGradient(x + w / 2, y + h * 0.48, 20, x + w / 2, y + h * 0.5, h * 0.68);
    bg.addColorStop(0, '#5a218a');
    bg.addColorStop(0.6, '#331059');
    bg.addColorStop(1, '#1b0633');
    ctx.fillStyle = bg;
    ctx.fill();

    if (state && state.focusTimer > 0) {
      ctx.fillStyle = 'rgba(50, 210, 235, 0.16)';
      ctx.fill();
    }

    ctx.lineWidth = 4.5;
    ctx.strokeStyle = state && state.orb && state.orb.target === 'player' ? '#ff477e' : '#ffd24c';
    ctx.stroke();

    // Decorative magical colosseum floor circle
    ctx.strokeStyle = 'rgba(255, 210, 76, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h * 0.5, Math.min(w, h) * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawPlayerAndRings() {
    const p = state.player;
    const incoming = state.orb && state.orb.target === 'player';
    const orbDist = state.orb ? Math.hypot(state.orb.x - p.x, state.orb.y - p.y) : 999;
    const inRange = incoming && orbDist <= p.outerR + state.orb.r;
    const inPerfect = incoming && orbDist <= p.perfectR + state.orb.r;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Outer Parry Timing Ring
    ctx.beginPath();
    ctx.arc(0, 0, p.outerR, 0, Math.PI * 2);
    ctx.fillStyle = inRange ? 'rgba(255, 210, 76, 0.16)' : 'rgba(255, 255, 255, 0.04)';
    ctx.fill();
    ctx.lineWidth = inRange ? 4 : 2.5;
    ctx.strokeStyle = state.parryCooldown > 0
      ? 'rgba(180,180,180,0.4)'
      : inRange
        ? '#ffd24c'
        : incoming
          ? 'rgba(255, 71, 126, 0.65)'
          : 'rgba(255, 210, 76, 0.35)';
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -animTime * 22;
    ctx.stroke();
    ctx.setLineDash([]);

    // Inner Perfect Parry Sweet-Spot Ring!
    ctx.beginPath();
    ctx.arc(0, 0, p.perfectR, 0, Math.PI * 2);
    ctx.lineWidth = inPerfect ? 3.5 : 1.8;
    ctx.strokeStyle = inPerfect ? '#7cffb2' : 'rgba(255, 240, 160, 0.32)';
    ctx.stroke();

    // Parry Flash Ring
    if (state.parryFlash > 0.05) {
      ctx.beginPath();
      ctx.arc(0, 0, p.outerR * (1 + (1 - state.parryFlash) * 0.2), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 255, 255, ${state.parryFlash})`;
      ctx.lineWidth = 6 * state.parryFlash;
      ctx.stroke();
    }

    // Wizard Cat Avatar Circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.clip();
    if (mascotImg.complete && mascotImg.naturalWidth > 0) {
      ctx.drawImage(mascotImg, -p.r, -p.r, p.r * 2, p.r * 2);
    } else {
      ctx.fillStyle = '#ffaa24';
      ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#ffd24c';
    ctx.stroke();

    ctx.restore();
  }

  function drawRivals() {
    for (const rv of state.rivals) {
      if (rv.hp <= 0) continue;
      const r = rv.r * (1 + rv.flash * 0.2);
      ctx.save();
      ctx.translate(rv.x, rv.y);

      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
      g.addColorStop(0, '#fff7cc');
      g.addColorStop(0.55, rv.color);
      g.addColorStop(1, '#2a0944');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = rv.boss ? 4 : 3;
      ctx.strokeStyle = rv.boss ? '#ffd24c' : '#fff';
      ctx.stroke();

      ctx.font = `${Math.floor(r * 1.15)}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(rv.emoji, 0, 2);

      // HP Bar underneath rival
      const bw = r * 2.1;
      ctx.fillStyle = 'rgba(20, 5, 35, 0.8)';
      roundRect(-bw / 2, r + 5, bw, 7, 4); ctx.fill();
      ctx.fillStyle = rv.boss ? '#ff3b6b' : '#2fd67b';
      roundRect(-bw / 2, r + 5, bw * (rv.hp / rv.maxHp), 7, 4); ctx.fill();

      ctx.restore();
    }
  }

  function drawOrb() {
    const orb = state.orb;
    if (!orb) return;
    const danger = orb.target === 'player';

    for (let i = 0; i < orb.trail.length; i++) {
      const t = orb.trail[i];
      const frac = i / orb.trail.length;
      ctx.fillStyle = t.crit
        ? `rgba(255, 214, 70, ${frac * 0.65})`
        : t.danger
          ? `rgba(255, 59, 107, ${frac * 0.58})`
          : `rgba(50, 210, 219, ${frac * 0.52})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, orb.r * frac * 0.95, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(orb.x, orb.y);
    const halo = ctx.createRadialGradient(0, 0, orb.r * 0.4, 0, 0, orb.r * 2);
    halo.addColorStop(0, orb.crit ? 'rgba(255, 218, 70, 0.9)' : danger ? 'rgba(255, 59, 107, 0.85)' : 'rgba(50, 210, 219, 0.8)');
    halo.addColorStop(1, 'rgba(255, 59, 107, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, orb.r * 2, 0, Math.PI * 2); ctx.fill();

    const g = ctx.createRadialGradient(-orb.r * 0.3, -orb.r * 0.3, 2, 0, 0, orb.r);
    if (orb.crit) {
      g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#ffd24c'); g.addColorStop(1, '#ff6e00');
    } else if (danger) {
      g.addColorStop(0, '#fff0f5'); g.addColorStop(0.5, '#ff3b6b'); g.addColorStop(1, '#99002e');
    } else {
      g.addColorStop(0, '#e6ffff'); g.addColorStop(0.5, '#32d2db'); g.addColorStop(1, '#006688');
    }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, orb.r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.restore();
  }

  let lastTs = 0;
  function render(ts) {
    const dt = Math.min(0.033, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    animTime += dt;

    stepPhysics(dt);

    ctx.clearRect(0, 0, arena.cw, arena.ch);
    ctx.save();
    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
      const mag = shakeAmp * (shakeTimer / 0.3);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    drawArena();
    if (state) {
      drawPlayerAndRings();
      drawRivals();
      drawOrb();
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt * 3.2;
      sw.r += (sw.maxR - sw.r) * 0.28;
      if (sw.life <= 0) { shockwaves.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = sw.life; ctx.strokeStyle = sw.color; ctx.lineWidth = 5 * sw.life;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= dt * 2.2;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.save(); ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i]; ft.life -= dt * 1.3; ft.y -= 34 * dt;
      if (ft.life <= 0) { floatingTexts.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = Math.min(1, ft.life * 1.4);
      ctx.font = `700 ${ft.size}px Fredoka, sans-serif`; ctx.textAlign = 'center';
      ctx.strokeStyle = '#24083a'; ctx.lineWidth = 3.5; ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y); ctx.restore();
    }

    ctx.restore();
    requestAnimationFrame(render);
  }

  // --- Controls ---
  btnParry.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    MagicAudio.unlock();
    attemptParry();
  });
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    MagicAudio.unlock();
    attemptParry();
  });
  btnSpecial.addEventListener('click', () => {
    MagicAudio.unlock();
    activateFocus();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') { e.preventDefault(); attemptParry(); }
    if (e.key === 'Shift') activateFocus();
  });

  btnSound.textContent = MagicAudio.isMuted() ? '🔇' : '🔊';
  btnSound.addEventListener('click', () => {
    btnSound.textContent = MagicAudio.toggleMute() ? '🔇' : '🔊';
  });

  function openShop() {
    renderShop();
    modalShop.classList.remove('hidden');
    MagicAudio.tap();
  }
  btnShop.addEventListener('click', openShop);
  document.getElementById('btn-open-shop-start').addEventListener('click', openShop);
  document.getElementById('btn-shop-go').addEventListener('click', openShop);
  document.getElementById('btn-close-shop').addEventListener('click', () => {
    modalShop.classList.add('hidden');
    MagicAudio.tap();
  });

  document.getElementById('btn-play').addEventListener('click', () => { MagicAudio.unlock(); startNewGame(); });
  document.getElementById('btn-restart').addEventListener('click', () => { MagicAudio.unlock(); startNewGame(); });

  saveMeta();
  if (meta.bestWave > 1 || meta.bestRally > 0) {
    startBestNote.textContent = `🏆 Onda Máx: ${meta.bestWave}  •  🔥 Melhor Rally: ${meta.bestRally}×`;
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  requestAnimationFrame(render);
})();
