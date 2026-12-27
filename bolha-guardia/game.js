(() => {
  const SAVE_KEY = 'bolha_guardia_meta_v1';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM refs
  const btnSound = document.getElementById('btn-sound');
  const btnShop = document.getElementById('btn-shop');
  const levelVal = document.getElementById('level-val');
  const coinsVal = document.getElementById('coins-val');
  const mascotWrap = document.getElementById('mascot-wrap');
  const mascotSpeech = document.getElementById('mascot-speech');
  const fillInner = document.getElementById('fill-inner');
  const fillText = document.getElementById('fill-text');
  const heartsBar = document.getElementById('hearts-bar');
  const eventBanner = document.getElementById('event-banner');

  const btnNormal = document.getElementById('type-normal');
  const btnTurbo = document.getElementById('type-turbo');
  const btnShield = document.getElementById('type-shield');
  const cntNormal = document.getElementById('cnt-normal');
  const cntTurbo = document.getElementById('cnt-turbo');
  const cntShield = document.getElementById('cnt-shield');

  const modalStart = document.getElementById('modal-start');
  const modalClear = document.getElementById('modal-clear');
  const modalShop = document.getElementById('modal-shop');
  const modalGameOver = document.getElementById('modal-gameover');
  const shopBalanceEl = document.getElementById('shop-balance');
  const shopListEl = document.getElementById('shop-list');
  const startBestNote = document.getElementById('start-best-note');

  // Persistent Meta Progression
  function loadMeta() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      return {
        coins: d.coins || 0,
        bestLevel: d.bestLevel || 1,
        speedLv: d.speedLv || 0,
        stockLv: d.stockLv || 0,
        shieldLv: d.shieldLv || 0,
        goldLv: d.goldLv || 0
      };
    } catch (_) {
      return { coins: 0, bestLevel: 1, speedLv: 0, stockLv: 0, shieldLv: 0, goldLv: 0 };
    }
  }

  let meta = loadMeta();
  function saveMeta() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(meta));
    coinsVal.textContent = meta.coins;
    shopBalanceEl.textContent = `${meta.coins} 🪙`;
  }

  const SHOP_ITEMS = [
    { key: 'speedLv', icon: '⚡', name: 'Inflagem Rápida', desc: '+18% velocidade ao crescer bolhas', max: 5, baseCost: 80 },
    { key: 'stockLv', icon: '🫧', name: 'Bolsa de Bolhas', desc: '+2 bolhas extras em toda fase', max: 5, baseCost: 90 },
    { key: 'shieldLv', icon: '🛡️', name: 'Bolhas Escudo', desc: '+1 carga de Bolha Escudo por fase', max: 4, baseCost: 120 },
    { key: 'goldLv', icon: '🪙', name: 'Toque de Ouro', desc: '+30% moedas em vitórias e capturas', max: 5, baseCost: 100 }
  ];

  // Arena & Game State
  let box = { x: 10, y: 10, w: 320, h: 460, cw: 340, ch: 480 };
  let state = null;
  let animTime = 0;
  let shakeTimer = 0;
  let shakeAmp = 0;
  let bannerTimer = 0;
  let particles = [];
  let floatingTexts = [];
  let growAudioTimer = 0;

  const BUBBLE_PALETTES = [
    ['#a6f4ff', '#19b6e6'],
    ['#ffb3e6', '#e6399b'],
    ['#fff3a3', '#ffaa00'],
    ['#b3ffd9', '#1ec978'],
    ['#d7b8ff', '#8e44ec']
  ];

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pad = 8;
    box = {
      x: pad,
      y: pad,
      w: Math.max(220, rect.width - pad * 2),
      h: Math.max(280, rect.height - pad * 2),
      cw: rect.width,
      ch: rect.height
    };
  }

  function startLevel(lvl = 1) {
    const isBoss = lvl % 3 === 0;
    const goalPct = Math.min(76, 62 + (lvl - 1) * 2);
    const enemyCount = isBoss ? 2 + Math.floor(lvl / 3) : Math.min(8, 2 + lvl);
    const baseStock = 14 + meta.stockLv * 2 + Math.floor(lvl / 2);

    state = {
      level: lvl,
      isBoss,
      goalPct,
      fillPct: 0,
      hearts: 3,
      selectedType: 'normal',
      stock: {
        normal: baseStock,
        turbo: 2 + Math.floor(meta.speedLv / 2),
        shield: 1 + meta.shieldLv
      },
      bubbles: [],
      growing: null,
      enemies: [],
      phase: 'playing', // 'playing' | 'clear' | 'over'
      trappedBonusCount: 0
    };

    // Spawn bouncing magical slimes/sparks
    for (let i = 0; i < enemyCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 105 + lvl * 12 + Math.random() * 45;
      state.enemies.push({
        x: box.x + box.w * (0.2 + Math.random() * 0.6),
        y: box.y + box.h * (0.2 + Math.random() * 0.6),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 13,
        type: i % 2 === 0 ? 'green' : 'pink',
        frozen: 0,
        stuckTime: 0,
        phase: Math.random() * 6
      });
    }

    if (isBoss) {
      const a = Math.random() * Math.PI * 2;
      state.enemies.push({
        x: box.x + box.w * 0.5,
        y: box.y + box.h * 0.5,
        vx: Math.cos(a) * 95,
        vy: Math.sin(a) * 95,
        r: 22,
        type: 'boss',
        frozen: 0,
        stuckTime: 0,
        phase: 0
      });
    }

    particles = [];
    floatingTexts = [];

    modalStart.classList.add('hidden');
    modalClear.classList.add('hidden');
    modalShop.classList.add('hidden');
    modalGameOver.classList.add('hidden');

    setMascotMessage(
      isBoss
        ? `👑 CHEFE SLIME na Fase ${lvl}! Prenda ele com bolhas Escudo!`
        : `Fase ${lvl}: segure para inflar e sele ${goalPct}% do caldeirão! 🫧`
    );
    updateHud();
    MagicAudio.tap();
  }

  function recalcFillPct() {
    const arenaArea = box.w * box.h;
    let covered = 0;
    for (const b of state.bubbles) {
      covered += Math.PI * b.r * b.r;
    }
    if (state.growing) {
      covered += Math.PI * state.growing.r * state.growing.r;
    }
    state.fillPct = Math.min(100, (covered / arenaArea) * 100);
    return state.fillPct;
  }

  function canStartBubbleAt(px, py) {
    const minMargin = 12;
    if (px < box.x + minMargin || px > box.x + box.w - minMargin || py < box.y + minMargin || py > box.y + box.h - minMargin) {
      return false;
    }
    for (const b of state.bubbles) {
      if (Math.hypot(px - b.x, py - b.y) < b.r + 11) return false;
    }
    for (const en of state.enemies) {
      if (Math.hypot(px - en.x, py - en.y) < en.r + 14) return false;
    }
    return true;
  }

  function finalizeGrowingBubble() {
    if (!state || !state.growing) return;
    const g = state.growing;
    state.growing = null;

    if (g.r < 12) return; // Tiny accidental tap doesn't waste stock!

    state.stock[g.type] = Math.max(0, state.stock[g.type] - 1);
    const pal = g.type === 'shield'
      ? ['#fff59d', '#ff9800']
      : g.type === 'turbo'
        ? ['#a6f4ff', '#0088cc']
        : BUBBLE_PALETTES[state.bubbles.length % BUBBLE_PALETTES.length];

    state.bubbles.push({
      x: g.x,
      y: g.y,
      vx: 0,
      vy: -35, // Inverted-gravity gentle upward float!
      r: g.r,
      c1: pal[0],
      c2: pal[1],
      hp: g.type === 'shield' ? 99 : 3,
      gold: g.type === 'shield'
    });

    const pctNow = recalcFillPct();
    spawnSparkles(g.x, g.y, pal[0], 10);
    MagicAudio.place();

    // Auto-switch back to normal if special ran out
    if (state.stock[state.selectedType] <= 0 && state.stock.normal > 0) {
      state.selectedType = 'normal';
    }

    updateHud();

    if (pctNow >= state.goalPct) {
      onLevelClear();
    } else if (totalRemainingStock() <= 0) {
      onLevelFail('Acabaram suas bolhas antes da meta!');
    }
  }

  function totalRemainingStock() {
    return state.stock.normal + state.stock.turbo + state.stock.shield;
  }

  function onLevelClear() {
    state.phase = 'clear';
    const pct = Math.round(state.fillPct);
    const leftoverBonus = totalRemainingStock() * 8;
    const goldMult = 1 + meta.goldLv * 0.3;
    const reward = Math.round((80 + state.level * 28 + leftoverBonus) * goldMult);

    meta.coins += reward;
    meta.bestLevel = Math.max(meta.bestLevel, state.level + 1);
    saveMeta();

    document.getElementById('clear-badge').textContent = `FASE ${state.level} SELADA! 🏆`;
    document.getElementById('clear-pct').textContent = `${pct}%`;
    document.getElementById('clear-reward').textContent = `+${reward} 🪙`;
    document.getElementById('clear-subtitle').textContent = state.trappedBonusCount > 0
      ? `Incrível! Você cristalizou ${state.trappedBonusCount} inimigo(s) em ouro!`
      : `Sobraram ${totalRemainingStock()} bolhas (+${leftoverBonus} bônus)!`;

    showEventBanner(`FASE ${state.level} SELADA!! ✨`);
    bounceMascot(false);
    MagicAudio.jackpot();

    setTimeout(() => {
      modalClear.classList.remove('hidden');
    }, 650);
  }

  function onLevelFail(reason) {
    state.phase = 'over';
    document.getElementById('go-level').textContent = state.level;
    document.getElementById('go-best').textContent = meta.bestLevel;
    document.getElementById('go-subtitle').textContent = reason + ' Evolua suas bolhas na Loja!';
    modalGameOver.classList.remove('hidden');
    MagicAudio.gameover();
  }

  // --- Physics Step ---
  function stepPhysics(dt) {
    if (!state || state.phase !== 'playing') return;

    const leftW = box.x + 6;
    const rightW = box.x + box.w - 6;
    const topW = box.y + 6;
    const bottomW = box.y + box.h - 6;

    // 1. Inflate active growing bubble
    if (state.growing) {
      const g = state.growing;
      const baseRate = (88 + meta.speedLv * 16) * (g.type === 'turbo' ? 1.85 : 1);
      g.r += baseRate * dt;

      growAudioTimer -= dt;
      if (growAudioTimer <= 0) {
        growAudioTimer = 0.14;
        MagicAudio.pegHit(Math.min(9, Math.floor(g.r / 12)));
      }

      // Stop growing & solidify cleanly if it touches a wall or another solid bubble!
      let hitSolid = false;
      if (g.x - g.r <= leftW || g.x + g.r >= rightW || g.y - g.r <= topW || g.y + g.r >= bottomW) {
        hitSolid = true;
      }
      if (!hitSolid) {
        for (const b of state.bubbles) {
          if (Math.hypot(g.x - b.x, g.y - b.y) <= g.r + b.r) {
            hitSolid = true;
            break;
          }
        }
      }
      if (hitSolid) {
        g.r = Math.max(12, g.r - 1.5);
        finalizeGrowingBubble();
      } else {
        recalcFillPct();
        updateHud();
      }
    }

    // 2. Gentle upward float & soft settling of solid bubbles (Inverted Gravity!)
    for (let i = 0; i < state.bubbles.length; i++) {
      const b = state.bubbles[i];
      b.vy -= 55 * dt; // Float gently upward!
      b.vx *= 0.94;
      b.vy *= 0.94;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x - b.r < leftW) { b.x = leftW + b.r; b.vx = Math.abs(b.vx) * 0.3; }
      if (b.x + b.r > rightW) { b.x = rightW - b.r; b.vx = -Math.abs(b.vx) * 0.3; }
      if (b.y - b.r < topW) { b.y = topW + b.r; b.vy = 0; }
      if (b.y + b.r > bottomW) { b.y = bottomW - b.r; b.vy = -Math.abs(b.vy) * 0.3; }

      for (let j = i + 1; j < state.bubbles.length; j++) {
        const o = state.bubbles[j];
        const dx = o.x - b.x, dy = o.y - b.y;
        const dist = Math.hypot(dx, dy);
        const minD = b.r + o.r;
        if (dist < minD && dist > 0.001) {
          const overlap = (minD - dist) * 0.5;
          const nx = dx / dist, ny = dy / dist;
          b.x -= nx * overlap; b.y -= ny * overlap;
          o.x += nx * overlap; o.y += ny * overlap;
        }
      }
    }

    // 3. Bouncing enemies + Growing Bubble POP check + Trapped Enemy Crystallization!
    for (let ei = state.enemies.length - 1; ei >= 0; ei--) {
      const en = state.enemies[ei];
      if (en.frozen > 0) {
        en.frozen -= dt;
        continue;
      }

      const prevX = en.x, prevY = en.y;
      en.x += en.vx * dt;
      en.y += en.vy * dt;

      if (en.x - en.r < leftW) { en.x = leftW + en.r; en.vx = Math.abs(en.vx); }
      if (en.x + en.r > rightW) { en.x = rightW - en.r; en.vx = -Math.abs(en.vx); }
      if (en.y - en.r < topW) { en.y = topW + en.r; en.vy = Math.abs(en.vy); }
      if (en.y + en.r > bottomW) { en.y = bottomW - en.r; en.vy = -Math.abs(en.vy); }

      // Bounce off solid bubbles
      let touches = 0;
      for (let bi = state.bubbles.length - 1; bi >= 0; bi--) {
        const b = state.bubbles[bi];
        const dx = en.x - b.x, dy = en.y - b.y;
        const dist = Math.hypot(dx, dy);
        const minD = en.r + b.r;
        if (dist < minD && dist > 0.001) {
          touches++;
          const nx = dx / dist, ny = dy / dist;
          en.x = b.x + nx * (minD + 0.5);
          en.y = b.y + ny * (minD + 0.5);
          const vn = en.vx * nx + en.vy * ny;
          if (vn < 0) {
            en.vx -= 2 * vn * nx;
            en.vy -= 2 * vn * ny;
          }
          // Boss Slime can crack normal bubbles after 3 hits!
          if (en.type === 'boss' && !b.gold) {
            b.hp--;
            spawnSparkles(b.x + nx * b.r, b.y + ny * b.r, '#ff5ca8', 6);
            if (b.hp <= 0) {
              spawnSparkles(b.x, b.y, '#ffb3e6', 14);
              state.bubbles.splice(bi, 1);
              recalcFillPct();
              MagicAudio.hurt();
              updateHud();
            }
          }
        }
      }

      // Check collision with currently INFLATING bubble!
      if (state.growing) {
        const g = state.growing;
        if (Math.hypot(en.x - g.x, en.y - g.y) < en.r + g.r) {
          if (g.type === 'shield' && !g.shieldUsed) {
            // Shield bubble absorbs 1 hit and freezes the enemy!
            g.shieldUsed = true;
            en.frozen = 1.4;
            en.vx = -en.vx;
            en.vy = -en.vy;
            spawnSparkles(en.x, en.y, '#ffd24c', 16);
            addFloatingText(g.x, g.y - g.r, 'ESCUDO SALVOU! 🛡️', '#ffe066', 17);
            MagicAudio.coin();
            finalizeGrowingBubble();
          } else {
            // POP! Lost a heart!
            spawnSparkles(g.x, g.y, '#ff477e', 18);
            addFloatingText(g.x, g.y, 'ESTOUROU! −1 ❤️', '#ff7597', 19);
            state.growing = null;
            state.hearts--;
            shakeTimer = 0.28;
            shakeAmp = 7;
            MagicAudio.hurt();
            bounceMascot(true);
            setMascotMessage('Ai! Solte antes do slime encostar! 🙀');
            updateHud();
            if (state.hearts <= 0) {
              onLevelFail('Os slimes estouraram todas as suas vidas!');
              return;
            }
          }
        }
      }

      // Trapped Enemy Detection -> Captura Premiada (crystallizes into giant Golden Bubble!)
      const moved = Math.hypot(en.x - prevX, en.y - prevY);
      if (touches >= 2 || moved < 0.7) {
        en.stuckTime += dt;
      } else {
        en.stuckTime = Math.max(0, en.stuckTime - dt * 2);
      }

      if (en.stuckTime > 0.65 && en.type !== 'boss') {
        // CRYSTALLIZE ENEMY INTO BONUS GOLD BUBBLE!!
        const reward = Math.round(60 * (1 + meta.goldLv * 0.3));
        meta.coins += reward;
        saveMeta();
        state.trappedBonusCount++;
        state.bubbles.push({
          x: en.x,
          y: en.y,
          vx: 0,
          vy: 0,
          r: Math.max(24, en.r * 1.7),
          c1: '#fff59d',
          c2: '#ff9800',
          hp: 99,
          gold: true
        });
        spawnSparkles(en.x, en.y, '#ffd24c', 22);
        addFloatingText(en.x, en.y - 14, `CAPTURADO! +${reward} 🪙`, '#ffe066', 19);
        showEventBanner('SLIME CRISTALIZADO! 🪙✨');
        bounceMascot(false);
        MagicAudio.seal(4);
        state.enemies.splice(ei, 1);
        const pctNow = recalcFillPct();
        updateHud();
        if (pctNow >= state.goalPct) {
          onLevelClear();
          return;
        }
      }
    }
  }

  // --- UI & Shop ---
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
    levelVal.textContent = state.level;
    coinsVal.textContent = meta.coins;
    const pct = Math.min(100, Math.round(state.fillPct));
    fillInner.style.width = `${Math.min(100, (state.fillPct / state.goalPct) * 100)}%`;
    fillText.textContent = `${pct}% / ${state.goalPct}%`;

    let h = '';
    for (let i = 0; i < 3; i++) h += i < state.hearts ? '❤️' : '🤍';
    heartsBar.innerHTML = h;

    cntNormal.textContent = state.stock.normal;
    cntTurbo.textContent = state.stock.turbo;
    cntShield.textContent = state.stock.shield;

    btnNormal.disabled = state.stock.normal <= 0;
    btnTurbo.disabled = state.stock.turbo <= 0;
    btnShield.disabled = state.stock.shield <= 0;

    [btnNormal, btnTurbo, btnShield].forEach((b) => {
      b.classList.toggle('active', b.dataset.type === state.selectedType);
    });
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
      const spd = 45 + Math.random() * 160;
      particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 35, size: 3 + Math.random() * 4, color, life: 1 });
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

  function drawBubble(b, isGrowing = false) {
    ctx.save();
    ctx.translate(b.x, b.y);
    const g = ctx.createRadialGradient(-b.r * 0.32, -b.r * 0.35, b.r * 0.08, 0, 0, b.r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, b.c1);
    g.addColorStop(1, b.c2);
    ctx.globalAlpha = isGrowing ? 0.78 : 0.94;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = isGrowing ? 3 : 2.2;
    ctx.strokeStyle = b.gold ? '#fff7a8' : 'rgba(255,255,255,0.88)';
    if (isGrowing) ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glossy soap-bubble crescent highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-b.r * 0.32, -b.r * 0.34, b.r * 0.28, b.r * 0.14, -0.6, 0, Math.PI * 2);
    ctx.fill();

    if (b.gold && !isGrowing && b.r >= 20) {
      ctx.font = `${Math.floor(b.r * 0.65)}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('✨', 0, 1);
    }
    ctx.restore();
  }

  function drawEnemy(en) {
    const squish = Math.sin(animTime * 6 + en.phase) * 0.08;
    ctx.save();
    ctx.translate(en.x, en.y);
    ctx.scale(1 + squish, 1 - squish);

    const r = en.r;
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 2, 0, 0, r);
    if (en.frozen > 0) {
      g.addColorStop(0, '#e0ffff'); g.addColorStop(1, '#32d2db');
    } else if (en.type === 'boss') {
      g.addColorStop(0, '#ff9bd2'); g.addColorStop(0.5, '#e11d48'); g.addColorStop(1, '#7a0a29');
    } else if (en.type === 'green') {
      g.addColorStop(0, '#99ffb8'); g.addColorStop(1, '#129c4c');
    } else {
      g.addColorStop(0, '#ffb3df'); g.addColorStop(1, '#d81b60');
    }

    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();

    // Cute mischievous eyes
    ctx.fillStyle = '#240c36';
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.1, r * 0.16, 0, Math.PI * 2);
    ctx.arc(r * 0.32, -r * 0.1, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-r * 0.36, -r * 0.14, r * 0.06, 0, Math.PI * 2);
    ctx.arc(r * 0.28, -r * 0.14, r * 0.06, 0, Math.PI * 2);
    ctx.fill();

    if (en.type === 'boss') {
      ctx.font = `${Math.floor(r * 0.9)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('👑', 0, -r * 0.85);
    }
    ctx.restore();
  }

  let lastTs = 0;
  function render(ts) {
    const dt = Math.min(0.033, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    animTime += dt;

    stepPhysics(dt);

    ctx.clearRect(0, 0, box.cw, box.ch);
    ctx.save();
    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
      const mag = shakeAmp * (shakeTimer / 0.28);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // Crystal Cauldron Frame
    roundRect(box.x, box.y, box.w, box.h, 24);
    const bg = ctx.createRadialGradient(box.x + box.w / 2, box.y + box.h * 0.35, 20, box.x + box.w / 2, box.y + box.h * 0.5, box.h * 0.72);
    bg.addColorStop(0, '#5a2287');
    bg.addColorStop(0.58, '#38125c');
    bg.addColorStop(1, '#20073a');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#ffd24c';
    ctx.stroke();

    if (state) {
      for (const b of state.bubbles) drawBubble(b, false);
      if (state.growing) {
        const g = state.growing;
        const pal = g.type === 'shield' ? ['#fff59d', '#ff9800'] : g.type === 'turbo' ? ['#a6f4ff', '#0088cc'] : ['#ffb3e6', '#d81b76'];
        drawBubble({ x: g.x, y: g.y, r: g.r, c1: pal[0], c2: pal[1], gold: g.type === 'shield' }, true);
      }
      for (const en of state.enemies) drawEnemy(en);
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt * 2.1;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
      ctx.save();
      ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Floating popups
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt * 1.25; ft.y -= 34 * dt;
      if (ft.life <= 0) { floatingTexts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life * 1.4);
      ctx.font = `700 ${ft.size}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#24083a'; ctx.lineWidth = 3.5;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
    requestAnimationFrame(render);
  }

  // --- Touch & Hold to Inflate (with anti-thumb-occlusion offset!) ---
  canvas.addEventListener('pointerdown', (e) => {
    MagicAudio.unlock();
    if (!state || state.phase !== 'playing' || state.growing) return;
    if (state.stock[state.selectedType] <= 0) return;

    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const thumbLift = e.pointerType === 'touch' ? 36 : 0;
    const py = e.clientY - rect.top - thumbLift;

    if (!canStartBubbleAt(px, py)) {
      MagicAudio.tick();
      return;
    }

    state.growing = {
      x: px,
      y: py,
      r: 10,
      type: state.selectedType,
      shieldUsed: false
    };
    growAudioTimer = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    MagicAudio.haptic(12);
  });

  const releaseBubble = () => {
    if (state && state.growing) {
      finalizeGrowingBubble();
    }
  };
  canvas.addEventListener('pointerup', releaseBubble);
  canvas.addEventListener('pointercancel', releaseBubble);

  // Bubble Type Selector
  [btnNormal, btnTurbo, btnShield].forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state || state.stock[btn.dataset.type] <= 0) return;
      MagicAudio.unlock();
      MagicAudio.tap();
      state.selectedType = btn.dataset.type;
      updateHud();
    });
  });

  // Modals & Shop Buttons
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
  document.getElementById('btn-shop-after-clear').addEventListener('click', openShop);
  document.getElementById('btn-shop-go').addEventListener('click', openShop);
  document.getElementById('btn-close-shop').addEventListener('click', () => {
    modalShop.classList.add('hidden');
    MagicAudio.tap();
  });

  document.getElementById('btn-play').addEventListener('click', () => { MagicAudio.unlock(); startLevel(1); });
  document.getElementById('btn-next-level').addEventListener('click', () => { MagicAudio.unlock(); startLevel(state.level + 1); });
  document.getElementById('btn-retry').addEventListener('click', () => { MagicAudio.unlock(); startLevel(state.level); });

  saveMeta();
  if (meta.bestLevel > 1 || meta.coins > 0) {
    startBestNote.textContent = `🏆 Melhor Fase: ${meta.bestLevel}  •  🪙 Cofre: ${meta.coins}`;
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  requestAnimationFrame(render);
})();
