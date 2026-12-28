// Telas fora da mesa: seis abas (Jogar, Casa, Desafios, Cartas, Loja, Teste) e as telas de fim de fase.
// Nada abre sozinho por cima do jogo: ofertas e prêmios ficam na aba ou no fim da fase.
window.Screens = (C) => {
  const { save, persist, meta, MATS, REDUCED } = C, { THEMES, LIST, RARITY, DECK, HEROES } = Cards, { m, RULES, SKINS } = meta;
  const $ = (id) => document.getElementById(id), box = $('modal');
  const fmt = (n) => Math.round(n).toLocaleString('pt-BR'), mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const COIN = '<img class="ic" src="./assets/icon-coin.png" alt="" aria-hidden="true" />';
  const FIRE = '<img class="ic" src="./assets/icon-fire.png" alt="" aria-hidden="true" />';
  const SAFE = '<img class="ic" src="./assets/icon-safe.png" alt="" aria-hidden="true" />';
  const LOCK = '<img class="lk" src="./assets/icon-lock.png" alt="" aria-hidden="true" />';
  const PIG = '<div class="pig-frame"><img src="./assets/cofrinho.jpg" alt="Cofrinho" /></div>';
  const PIG_BIG = '<div class="pig-frame big"><img src="./assets/cofrinho.jpg" alt="Cofrinho" /></div>';
  const VAULT_ART = '<div class="vault-hero"><img src="./assets/cofre.jpg" alt="Cofre Secreto" /></div>';
  const NAV = [['jogar', 'Jogar', 'nav-play.png'], ['casa', 'Casa', 'nav-casa.svg'], ['desafios', 'Desafios', 'nav-trophy.png'], ['cartas', 'Cartas', 'nav-cards.png'], ['loja', 'Loja', 'nav-shop.png'], ['teste', 'Teste', 'nav-lab.png']];

  function screen(html, on = {}, tabs = '') {
    const [tab, extra = ''] = tabs.split(' '); box.onscroll = null;
    const dot = { desafios: m.vaults > 0, loja: m.pig >= RULES.pigCap, casa: Casa.canBuy() };
    box.hidden = false; box.className = tab ? `modal tabbed ${extra}` : 'modal'; box.scrollTop = 0;
    box.innerHTML = html + (tab ? `<nav style="--n:${NAV.length}">${NAV.map(([id, n, ic]) => `<button data-go="${id}" class="${id === tab ? 'sel' : ''}"${id === tab ? ' aria-current="page"' : ''}><img class="ic" src="./assets/${ic}" alt="" aria-hidden="true" />${n}${dot[id] ? '<i class="dot" aria-label="novidade"></i>' : ''}</button>`).join('')}</nav>` : '');
    const all = { '[data-go]': (e) => { Sfx.tap(); GO[e.dataset.go](); }, ...on };
    for (const [sel, f] of Object.entries(all)) box.querySelectorAll(sel).forEach((e, i) => { e.onclick = () => { Sfx.unlock(); f(e, i); }; });
  }
  // ---------- Peças ----------
  const chip = (icon, txt, label, go = '', k = '') => `<button class="chip ${k}"${go ? ` data-go="${go}"` : ' disabled'} aria-label="${label}">${icon}<b>${txt}</b></button>`;
  const top = () => `<div class="top">${chip(COIN, fmt(m.coins), `${fmt(m.coins)} moedas`, 'loja', 'coins')}${chip(FIRE, m.streak, `Sequência de ${m.streak} vitórias`, 'desafios', m.streak ? '' : 'off')}${chip(SAFE, m.vaults, `${m.vaults} Cofres Secretos`, 'desafios', m.vaults ? 'hot' : 'off')}</div>`;
  const bar = (q) => `<div class="bar"><span>${q.name}</span><em>${q.txt}</em><div><i style="--a:${q.a};--b:${q.b}"></i></div></div>`;
  // Contadores sobem de forma contínua, com som.
  function roll(e, a, b, ms = 800, plus = '') {
    if (!e) return; if (REDUCED || a === b) { e.textContent = plus + fmt(b); return; }
    const t0 = performance.now(); let tick = 0;
    const f = (t) => { const k = Math.min(1, (t - t0) / ms), v = a + (b - a) * (1 - (1 - k) ** 3); if (!e.isConnected) return; e.textContent = plus + fmt(v); if (t - tick > 60 && k < 0.9) { tick = t; Sfx.count(k); } if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  // Moedas voam de um ponto ao contador do topo.
  function fly(from, to, n = 9) {
    if (REDUCED || !from || !to) return; const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const e = document.createElement('div'); e.className = 'flyer'; e.innerHTML = COIN; document.body.append(e);
      const x = a.left + a.width / 2, y = a.top + a.height / 2, dx = (Math.random() - 0.5) * 130, dy = -20 - Math.random() * 70, tx = b.left + 16, ty = b.top + b.height / 2;
      e.animate([{ transform: `translate(${x}px,${y}px) scale(.4)` }, { transform: `translate(${x + dx}px,${y + dy}px) scale(1.15)`, offset: 0.4, easing: 'ease-in' }, { transform: `translate(${tx}px,${ty}px) scale(.7)` }], { duration: 620, delay: i * 55, easing: 'ease-out', fill: 'backwards' }).onfinish = () => { e.remove(); Sfx.coin(); };
    }
  }

  const hero = () => Cards.portrait(C.heroOpen(save.hero) ? save.hero : 0);

  // ---------- Jogar ----------
  const { PER, CARDS, phase } = Levels;
  const stageOpen = (i) => save.all || !i || (save.done[i - 1] || 0) >= PER, phaseOpen = (i, p) => stageOpen(i) && (save.all || p <= (save.done[i] || 0));
  const comboName = (k) => k.startsWith('x:') ? `Mecânica ${Mecs.find(k.slice(2))?.name || k}` : k.split(' ').map((q) => MATS[q].name).join(', ');
  const roundsOf = (st, p) => phase(st, p).plan.length, nameOf = (p) => `${THEMES[save.stage].name} ${p + 1}`;
  // O mapa: uma trilha que sobe, estágio por estágio. O cenário ao lado fica pronto conforme as fases são vencidas.
  const STEP = 84, FOOT = 132, HIGH = FOOT + PER * STEP + 26, xOf = (p) => 50 + 27 * Math.sin(p * 0.9), yOf = (p) => FOOT + p * STEP + 24;
  function trail() {
    const pts = Array.from({ length: PER }, (_, p) => [xOf(p), HIGH - yOf(p)]); pts.unshift([50, HIGH]); pts.push([50, 0]);
    return pts.slice(1).reduce((d, [x, y], i) => { const [a, b] = pts[i], m = (b + y) / 2; return `${d}C${a.toFixed(1)} ${m} ${x.toFixed(1)} ${m} ${x.toFixed(1)} ${y}`; }, `M50 ${HIGH}`);
  }
  function node(st, p) {
    const id = `${st}:${p}`, card = phase(st, p).card, got = st ? save.pick[id] || (CARDS.includes(p) && save.own[card]) : save.deck[p], ok = phaseOpen(st, p), done = p < (save.done[st] || 0), now = st === save.stage && p === save.phase, boss = p === PER - 1, hot = save.hard[id] || 0;
    return `<button class="node${done ? ' done' : ''}${hot ? ' hot' : ''}${hot > 2 ? ' full' : ''}${now ? ' now' : ''}${boss ? ' boss' : ''}" data-n="${st}:${p}" style="left:${xOf(p)}%;bottom:${yOf(p)}px" ${ok ? '' : 'disabled'} aria-label="${THEMES[st].name}, ${boss ? 'fase final' : `fase ${p + 1}`}${done ? ', vencida' : ok ? '' : ', bloqueada'}${done ? `, ${save.stars[id] || 0} de 3 estrelas${hot ? `, ${hot} no Difícil` : ''}` : ''}"><b>${p + 1}</b>${boss ? '<small>Final</small>' : ''}${got ? `<img class="got${got > 1 && (!st || save.pick[id] > 1) ? ' fo' : ''}" src="${st ? Cards.sprite(card) : Cards.deckPic(p)}" alt="" />` : ''}${done ? Scene.stars(save.stars[id] || 0, '', hot) : ''}${now ? `<img class="you" src="${hero()}" alt="" />` : ''}</button>`;
  }
  const sum = (L, st) => Array.from({ length: PER }, (_, p) => L[`${st}:${p}`] || 0).reduce((a, b) => a + b, 0);
  function zone(t, st) {
    const open = stageOpen(st), done = save.done[st] || 0;
    return `<section class="zone${open ? '' : ' shut'}" data-z="${st}" style="--c:${t.color};--d:${t.dark};height:${HIGH}px"><svg viewBox="0 0 100 ${HIGH}" preserveAspectRatio="none" aria-hidden="true"><path class="r1" d="${trail()}"/><path class="r2" d="${trail()}"/><path class="r3" d="${trail()}"/></svg>
${[2, 5, 9, 12].map((p, lv) => `<figure class="${done > p ? 'up' : ''}" style="left:${xOf(p) > 50 ? 17 : 83}%;bottom:${yOf(p) - 18}px"><img src="${Scene.vignette(st, lv)}" alt="" /><figcaption>${Scene.BUILD[st][lv]}</figcaption></figure>`).join('')}${Array.from({ length: PER }, (_, p) => node(st, p)).join('')}
<header><h2>${open ? '' : LOCK}Estágio ${st + 1}: ${t.name}</h2>${open ? `<div class="sum">${Scene.STAR}<b>${sum(save.stars, st)}/${PER * 3}</b>${sum(save.hard, st) ? `${Scene.BLAZE}<b>${sum(save.hard, st)}/${PER * 3}</b>` : ''}</div>` : ''}<p>${open ? `${st === 4 ? 'Cofrinhos e tudo misturado' : MATS[Levels.STAGES[st].mat].name}, ${done}/${PER}` : `Vença a fase final: ${THEMES[st - 1].name}`}</p></header></section>`;
  }
  function home(jump) {
    C.toMenu(); if (!phaseOpen(save.stage, save.phase)) { save.stage = stageOpen(save.stage) ? save.stage : 0; save.phase = Math.min(PER - 1, save.done[save.stage] || 0); }
    const st = save.stage;
    screen(`<div class="maptop">${top()}<div class="jump" role="group" aria-label="Ir para o estágio">${THEMES.map((t, i) => `<button class="${i === st ? 'sel' : ''}" style="--c:${t.color}">${stageOpen(i) ? '' : LOCK}${t.name}</button>`).join('')}</div></div>
<div class="map">${THEMES.map(zone).join('')}</div><div class="mapgo"><button class="primary" id="go">Jogar ${nameOf(save.phase)}</button></div>`, {
      '.jump button': (_, i) => { Sfx.tap(); see(`${i}:${i === save.stage ? save.phase : Math.min(PER - 1, save.done[i] || 0)}`, true); }, '.node': (e) => { [save.stage, save.phase] = e.dataset.n.split(':').map(Number); persist(); Sfx.tap(); mark(e); sheet(); }, '#go': () => C.start()
    }, 'jogar map-on');
    see(`${st}:${save.phase}`, false);
    // O botão do estágio acende conforme o trecho visível.
    const zones = [...box.querySelectorAll('.zone')], tabs = box.querySelectorAll('.jump button');
    box.onscroll = () => { const y = innerHeight * 0.62, i = zones.findIndex((z) => { const q = z.getBoundingClientRect(); return q.top <= y && q.bottom > y; }); if (i >= 0) tabs.forEach((e, k) => e.classList.toggle('sel', k === i)); };
    if (jump) sheet();
  }
  function see(id, soft) { const e = box.querySelector(`[data-n="${id}"]`), q = e.getBoundingClientRect(); box.scrollTo({ top: box.scrollTop + q.top - innerHeight * 0.56, behavior: soft && !REDUCED ? 'smooth' : 'instant' }); }
  // Escolheu outra fase: o personagem pula para ela.
  function mark(e) { const you = box.querySelector('.you'); box.querySelector('.node.now')?.classList.remove('now'); e.classList.add('now'); if (you) e.append(you); const b = box.querySelector('.mapgo .primary'); b.innerHTML = `Jogar ${nameOf(save.phase)}`; }
  const FLAME = '<i class="flame">' + Scene.BLAZE + '</i>';
  const tiers = (st, p, hard) => `<div class="tiers${hard ? ' hot' : ''}">${Levels.marks(st, p, hard).map((n, i) => { const on = i < ((hard ? save.hard : save.stars)[`${st}:${p}`] || 0); return `<div class="${on ? 'on' : ''}">${hard ? Scene.BLAZE : on ? Scene.STAR : Scene.STAR_OFF}<b>${fmt(n)}</b></div>`; }).join('')}</div>`;
  function sheet() {
    const st = save.stage, p = save.phase, P = phase(st, p), k = P.card >= 0 && LIST[P.card], n = k && save.own[P.card], rec = m.rec[`${st}:${p}`], need = P.plan.map((q) => Gems.list(q.need)).join('');
    box.querySelector('.sheet')?.remove(); const e = document.createElement('div'); e.className = 'sheet'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', `${THEMES[st].name} ${p + 1}`);
    e.innerHTML = `<div class="card"><button class="x" aria-label="Fechar">✕</button><h1>${P.boss ? 'Fase final' : `${THEMES[st].name} ${p + 1}`}</h1>${P.plan.length > 1 ? Scene.way(0, P.plan.length, false, !st || !!k) : ''}<p><b>${[...new Set(P.plan.map((q) => q.name))].join(' · ')}</b></p><div class="plan">${need}</div><p>${Levels.news(st, p, MATS)}</p>
${tiers(st, p, false)}
<p class="tip">${[st ? '3 estrelas liberam a carta' : save.deck[p] ? `Carta: ${DECK[p].name}${save.deck[p] > 1 ? ', com foil' : ''}` : `Vença para ganhar a carta ${DECK[p].joker ? 'Coringa' : DECK[p].rank}`, k ? (n ? `Carta: ${k.name} (${n} cópia${n > 1 ? 's' : ''}${save.foil[P.card] ? ', com foil' : ''})` : `Carta ${RARITY[k.rarity].name.toLowerCase()}, ainda não encontrada`) : '', rec ? `Recorde: ${fmt(rec)}` : ''].filter(Boolean).join('. ')}</p>
<button class="primary" id="play">Jogar</button>
${C.hardOpen(st, p) ? `<section class="hardbox"><h2>${FLAME}Modo Difícil</h2>${tiers(st, p, true)}<p class="tip">Uma bola só. Prêmio ×${RULES.levels[1].x} e carta foil ${st ? 'com 3 estrelas' : 'se vencer'}.</p><button class="primary hotbtn" id="hard">Jogar no Difícil</button></section>` : `<section class="hardbox shut"><h2>${LOCK}Modo Difícil</h2><p class="tip">${st ? 'Ganhe 3 estrelas nesta fase' : 'Vença esta fase'} para liberar.</p></section>`}</div>`;
    box.append(e); const shut = () => { Sfx.tap(); e.remove(); const b = box.querySelector('.mapgo .primary'); if (b) b.innerHTML = `Jogar ${nameOf(save.phase)}`; };
    e.onclick = (ev) => { if (ev.target === e) shut(); }; e.querySelector('.x').onclick = shut; e.querySelector('#play').onclick = () => { Sfx.unlock(); C.start(); };
    const h = e.querySelector('#hard'); if (h) h.onclick = () => { Sfx.unlock(); C.start(false, true); };
    e.querySelector('#play').focus({ preventScroll: true });
  }
  const leftTxt = (n) => (n === 1 ? 'termina hoje' : `faltam ${n} dias`);
  const evBar = (ev) => { const lo = ev.got ? ev.marks[ev.got - 1].at : 0, k = ev.next ? (ev.pts - lo) / (ev.next.at - lo) : 1; return { name: `${ev.name}, ${leftTxt(ev.left)}`, txt: ev.next ? `${ev.pts}/${ev.next.at}` : 'Completo', a: k, b: k }; };

  // ---------- Desafios ----------
  function challenges() {
    C.toMenu(); const ev = meta.event(), L = meta.missions(), gift = meta.nextGift(), lv = Math.min(3, m.streak);
    const prize = (k) => (k.skin ? `<img src="${C.ballPic(ev.skin)}" alt="Bola ${SKINS[ev.skin].name}" />` : k.vault ? SAFE : COIN);
    screen(`<div class="card">${top()}<h1>Desafios</h1>
${m.vaults ? `<button class="primary" id="vault">Abrir Cofre Secreto (${m.vaults})</button>` : ''}
<section><h2>${ev.name}<small>${leftTxt(ev.left)}</small></h2><p>${ev.how} No Difícil vale o triplo.</p>${bar({ ...evBar(ev), name: ev.next ? 'Próximo prêmio' : 'Todos os prêmios ganhos' })}
<ol class="marks">${ev.marks.map((k, i) => `<li class="${i < ev.got ? 'done' : ''}">${prize(k)}<span>${k.skin ? 'Bola' : k.vault ? 'Cofre' : k.coins}</span><small>${i < ev.got ? 'Ganho' : k.at}</small></li>`).join('')}</ol></section>
<section><h2>Missões de hoje<small>as três dão um Cofre</small></h2>${L.map((q) => bar({ name: `${q.t} (+${q.pay})`, txt: q.done ? 'Feito' : q.n > 999 ? `${Math.floor(q.at / 1000)}/${q.n / 1000} mil` : `${q.at}/${q.n}`, a: q.at / q.n, b: q.at / q.n })).join('')}</section>
<section><h2>Sequência: ${m.streak}<small>recorde ${m.best}</small></h2><div class="steps">${[1, 2, 3].map((i) => `<div class="${lv >= i ? 'on' : ''}">${FIRE}<b>${i === 3 ? '3 ou mais' : i}</b><small>Jackpot ${Math.round(RULES.streakFill[i] * 100)}% cheio</small></div>`).join('')}</div>
<p>Cada vitória seguida melhora o começo da fase. Perder zera. Próximo Cofre Secreto na ${gift}ª.</p></section></div>`, { '#vault': () => vault(challenges) }, 'desafios');
  }

  // ---------- Cofre Secreto ----------
  const FACES = [['#c0763a', '#ffd9b0'], ['#8fa3c8', '#f4f7ff'], ['#e09a00', '#fff3b0']];
  const SYMS = ['vault-bronze', 'vault-silver', 'vault-gold'];
  const symbol = (k) => `<img class="vsym" src="./assets/${SYMS[k]}.png" alt="" aria-hidden="true" />`;
  function vault(back) {
    const deal = meta.dealVault(); if (!deal) return back(); const seen = [0, 0, 0]; let over = false; const names = ['moeda', 'diamante', 'coroa'];
    screen(`<div class="card vault">${top()}${VAULT_ART}<h1>Cofre Secreto</h1><p id="msg" aria-live="polite">Abra as portas. Três símbolos iguais levam o prêmio.</p>
<div class="odds">${RULES.vault.map((v, i) => `<div style="--c:${FACES[i][0]};--l:${FACES[i][1]}">${symbol(i)}<b>${v.coins}</b><small id="n${i}">0/3</small></div>`).join('')}</div>
<div class="doors">${deal.map((_, i) => `<button aria-label="Porta ${i + 1}"><span>${LOCK}</span></button>`).join('')}</div>
<p class="tip">Três portas de cada símbolo, embaralhadas. A chance é igual para os três.</p><button class="primary" id="ok" hidden>Continuar</button></div>`, {
      '.doors button': (e, i) => {
        if (over || e.classList.contains('open')) return; const k = deal[i]; seen[k]++;
        e.classList.add('open'); e.style.setProperty('--c', FACES[k][0]); e.style.setProperty('--l', FACES[k][1]); e.innerHTML = `<span>${symbol(k)}</span>`; e.setAttribute('aria-label', names[k]); $(`n${k}`).textContent = `${seen[k]}/3`;
        if (seen[k] === 3) {
          over = true; const from = m.coins, p = meta.payVault(k), doors = box.querySelectorAll('.doors button');
          deal.forEach((q, j) => { if (q === k) doors[j].classList.add('win'); else if (!doors[j].classList.contains('open')) { doors[j].classList.add('open', 'rest'); doors[j].innerHTML = `<span>${symbol(q)}</span>`; } });
          box.querySelector('.doors').classList.remove('tense'); $('msg').innerHTML = `<b class="big">${p.name}: +${p.coins} moedas</b>`; box.querySelector('.tip').hidden = true; $('ok').hidden = false;
          if (k === 2) Sfx.jackpot(); else Sfx.upgrade(); fly(doors[i], box.querySelector('.coins'), 6 + k * 5); roll(box.querySelector('.coins b'), from, m.coins, 1200); return;
        }
        const near = seen.map((n, j) => (n === 2 ? j : -1)).filter((j) => j >= 0);
        if (near.length) { box.querySelector('.doors').classList.add('tense'); $('msg').textContent = near.length === 3 ? 'A próxima porta decide!' : `Falta uma ${near.map((j) => names[j]).join(' ou ')}!`.replace('uma diamante', 'um diamante'); Sfx.tension(near.length + seen.reduce((a, b) => a + b)); } else Sfx.gem(k * 3);
      },
      '#ok': () => { Sfx.tap(); back(); }
    });
  }

  // ---------- Cartas ----------
  // A Cidade usa o naipe de 14 cartas; os outros estágios, as 6 cartas de antes.
  const REST = LIST.filter((k) => k.theme), ALL = DECK.length + REST.length;
  const owned = () => Object.keys(save.deck).length + REST.filter((k) => save.own[k.i]).length, foils = () => Object.values(save.deck).filter((n) => n > 1).length + REST.filter((k) => save.foil[k.i]).length;
  const heroes = () => `<section><h2>Personagens<small>quem fica no centro da mesa</small></h2><div class="heroes">${HEROES.map((k) => { const ok = C.heroOpen(k.i); return `<button data-hero="${k.i}" class="${(ok ? save.hero || 0 : -1) === k.i ? 'sel' : ''}${ok ? '' : ' off'}" ${ok ? '' : 'disabled'} aria-label="${k.name}${ok ? '' : `, vença a fase final: ${THEMES[k.stage].name}`}"><img src="${Cards.portrait(k.i)}" alt="" />${ok ? '' : LOCK}<small>${ok ? k.name.split(' ')[0] : THEMES[k.stage].name}</small></button>`; }).join('')}</div><p>Vença a fase final de um estágio para ganhar o Coringa dele.</p></section>`;
  const use = (i) => { save.hero = i; persist(); C.face(i); Sfx.upgrade(); };
  function album(theme = save.stage) {
    C.toMenu();
    screen(`<div class="card"><h1>Coleção ${owned()}/${ALL}</h1>${heroes()}<p class="foils">Foil: <b>${foils()}/${ALL}</b>, ganhas no Difícil</p><div class="themes">${THEMES.map((t, i) => `<button class="${i === theme ? 'sel' : ''}" style="--c:${t.color}">${t.name}</button>`).join('')}</div>
${theme ? '' : `<div class="deck">${DECK.map((k) => { const n = save.deck[k.i] || 0; return `<button data-c="${k.i}" ${n ? '' : 'disabled'} aria-label="${n ? `${k.name}${n > 1 ? ', foil' : ''}` : `Carta da fase ${k.i + 1}, ainda não ganha`}">${Cards.deckCard(k.i, n, n > 1)}</button>`; }).join('')}</div>`}
<div class="grid">${LIST.filter((k) => theme && k.theme === theme).map((k) => { const n = C.level(k.i); return `<button class="cc mini${n ? '' : ' miss'}" data-i="${k.i}" ${n ? '' : 'disabled'} aria-label="${n ? k.name : 'Carta não encontrada'}">${n ? Cards.face(k.i, n, save.foil[k.i]) : Cards.back(theme)}</button>`; }).join('')}</div></div>`, {
      '.themes button': (_, i) => { const y = box.scrollTop; Sfx.tap(); album(i); box.scrollTop = y; }, '[data-hero]': (e) => { const y = box.scrollTop; use(+e.dataset.hero); album(theme); box.scrollTop = y; }, '[data-c]': (e) => suit(+e.dataset.c), '.grid button': (e) => detail(+e.dataset.i)
    }, 'cartas');
  }
  // Inclina com o dedo e move o brilho.
  function tilt() {
    const e = box.querySelector('.tilt'); e.style.touchAction = 'none';
    e.onpointermove = (ev) => { const q = e.getBoundingClientRect(), x = (ev.clientX - q.left) / q.width, y = (ev.clientY - q.top) / q.height; e.style.setProperty('--px', x * 100); if (!REDUCED) e.style.transform = `perspective(700px) rotateY(${(x - 0.5) * 26}deg) rotateX(${(0.5 - y) * 22}deg)`; };
    e.onpointerleave = () => { e.style.transform = ''; };
  }
  function suit(i) {
    const k = DECK[i], n = save.deck[i]; Sfx.card();
    screen(`<div class="pack"><div class="big2 zoom tilt">${Cards.deckCard(i, n, n > 1)}</div><p>${n > 1 ? '<b>Versão foil.</b> Você venceu a fase no Difícil.' : `Vença a fase ${i + 1} no Difícil para ganhar a foil.`}</p>
<div class="card">${k.joker ? `<button class="primary" id="hero">${save.hero === 1 ? 'Tigrão está na mesa' : 'Usar o Tigrão na mesa'}</button>` : ''}<button class="ghost" id="bk">Voltar</button></div></div>`, { '#hero': () => { use(1); album(0); }, '#bk': () => album(0) }); tilt();
  }
  function detail(i) {
    const n = save.own[i], lv = C.level(i); Sfx.card();
    screen(`<div class="pack"><div class="cc zoom tilt">${Cards.face(i, lv, save.foil[i])}</div><p>${save.foil[i] ? '<b>Versão foil.</b> ' : ''}${lv < 3 ? `${n} cópia${n > 1 ? 's' : ''}. Próximo nível com ${lv === 1 ? 2 : 4}.` : `Nível máximo, ${n} cópias`}</p>
<div class="card"><button class="ghost" id="bk">Voltar</button></div></div>`, {
      '#bk': () => album(LIST[i].theme)
    });
    tilt();
  }

  // ---------- Loja ----------
  function shop(sel = m.skin) {
    C.toMenu(); const q = SKINS[sel], has = m.skins.includes(sel), full = m.pig >= RULES.pigCap;
    screen(`<div class="card">${top()}<h1>Loja</h1>
<section class="pigbox"><div class="${full ? 'full' : ''}">${PIG}</div><div><h2>Cofrinho</h2><p>${m.pig < RULES.pigMin ? `Guarda parte do que você ganha. Abre com ${RULES.pigMin}.` : full ? 'Cheio. Não cabe mais nada até abrir.' : 'Continua enchendo a cada fase.'}</p>${bar({ name: 'Guardadas', txt: `${fmt(m.pig)}/${fmt(RULES.pigCap)}`, a: m.pig / RULES.pigCap, b: m.pig / RULES.pigCap })}
<button class="ghost sel" id="pig" ${m.pig < RULES.pigMin ? 'disabled' : ''}>Abrir por ${RULES.pigPrice}</button></div></section>
<section><h2>Bolas<small>só aparência</small></h2><div class="balls-grid">${SKINS.map((k, i) => `<button class="${i === sel ? 'sel' : ''}${m.skins.includes(i) ? '' : ' off'}"><img src="${C.ballPic(i)}" alt="" />${k.name}<small>${i === m.skin ? 'Em uso' : m.skins.includes(i) ? 'Sua' : k.ev != null ? 'Evento' : `${COIN}${fmt(k.price)}`}</small></button>`).join('')}</div>
<button class="primary" id="buy" ${sel === m.skin || (!has && (q.ev != null || m.coins < q.price)) ? 'disabled' : ''}>${sel === m.skin ? 'Em uso' : has ? `Usar ${q.name}` : q.ev != null ? `Prêmio final: ${meta.EVENTS[q.ev].name}` : m.coins < q.price ? `Faltam ${fmt(q.price - m.coins)} moedas` : `Comprar ${q.name} por ${fmt(q.price)}`}</button></section></div>`, {
      '.balls-grid button': (_, i) => { const y = box.scrollTop; Sfx.gem(i); shop(i); box.scrollTop = y; },
      '#buy': () => { const from = m.coins; if (!meta.buySkin(sel)) return; Sfx.upgrade(); const y = box.scrollTop; shop(sel); box.scrollTop = y; roll(box.querySelector('.coins b'), from, m.coins); },
      '#pig': () => { meta.log('viu_cofrinho'); persist(); pay(); }
    }, 'loja');
  }
  function pay() {
    screen(`<div class="card vault"><div class="full">${PIG_BIG}</div><h1>${fmt(m.pig)} moedas</h1><p><b>Compra simulada</b>Nada será cobrado. Este botão só registra se você abriria o cofrinho por ${RULES.pigPrice}.</p><button class="primary" id="yes">Simular compra</button><button class="ghost" id="no">Agora não</button></div>`, {
      '#yes': () => { const from = m.coins, src = box.querySelector('.pig-frame').getBoundingClientRect(); meta.breakPig(); Sfx.jackpot(); shop(); fly({ getBoundingClientRect: () => src }, box.querySelector('.coins'), 16); roll(box.querySelector('.coins b'), from, m.coins, 1400); }, '#no': () => shop()
    });
  }

  // ---------- Fim de fase ----------
  // Uma única oferta por fase, só quando há algo a perder. Os números são os da partida.
  function offer(S) {
    const left = C.missing(), what = `${left} diamante${left > 1 ? 's' : ''}`, n = m.streak, near = C.share() >= 0.6, guard = RULES.guard(n), online = navigator.onLine; meta.log('viu_oferta'); persist(); Sfx.tension(2);
    screen(`<div class="card end">${top()}<h1>${near || left < 3 ? `Falt${left > 1 ? 'aram' : 'ou'} só ${what}!` : 'Última bola perdida'}</h1>${bar({ name: S.rounds > 1 ? `Diamantes, mesa ${S.act + 1} de ${S.rounds}` : 'Diamantes', txt: `falta${left > 1 ? 'm' : ''} ${what}`, a: 0, b: C.share() })}
<p>${[n >= 2 ? `Sequência de ${n} vitórias em jogo.` : '', S.lv.x > 1 ? `Prêmio ×${S.lv.x} à espera.` : ''].filter(Boolean).join(' ') || 'Você continua de onde parou.'}</p>
<button class="primary" id="ball" ${m.coins < RULES.extraBall ? 'disabled' : ''}>Mais uma bola<small>${RULES.extraBall} moedas</small></button>
<button class="ghost" id="ad" ${online ? '' : 'disabled'}>Mais uma bola<small>${online ? 'Assistindo a um anúncio (simulado)' : 'O anúncio precisa de internet'}</small></button>
${n >= 2 ? `<button class="ghost" id="guard" ${m.coins < guard ? 'disabled' : ''}>Só guardar a sequência<small>${guard} moedas</small></button>` : ''}<button class="ghost" id="stop">Encerrar a fase</button></div>`, {
      '#ball': () => { if (meta.spend(RULES.extraBall)) { meta.log('bola_moedas'); persist(); Sfx.upgrade(); C.extraBall(); } },
      '#ad': () => ad(() => { meta.log('bola_anuncio'); persist(); C.extraBall(); }),
      '#guard': () => { if (meta.spend(guard)) { meta.log('guardou'); persist(); Sfx.upgrade(); C.endPhase(true); } }, '#stop': () => { Sfx.tap(); C.endPhase(false); }
    });
  }
  function ad(done) {
    screen(`<div class="card end"><h1>Anúncio simulado</h1><p>Aqui entraria um vídeo de até 30 segundos.</p><div class="bar run"><div><i></i></div></div></div>`);
    setTimeout(done, 2500);
  }
  function result(S) {
    if (S.x && S.x.q.casa) return casa.result(S);
    const won = S.won, v = save.votes, key = S.key, c = S.card, d = S.suit, city = !S.x && !S.lab && !S.stage, who = S.newHero && HEROES[S.newHero], k = c && LIST[c.i], isLab = S.lab, last = S.stage === 4 && S.boss, full = S.stars > 2, need = S.marks[2] - S.score, left = C.missing(), q = S.sum;
    const title = d ? d.foil ? 'Carta foil!' : DECK[d.i].joker ? 'Você tirou o Coringa!' : 'Nova carta!' : c && c.newFoil ? 'Carta foil!' : c ? (!c.was ? 'Nova carta!' : c.now > c.was ? `Subiu para o nível ${c.now}!` : k.name) : isLab && S.caught ? 'Carta conquistada!' : won ? full && !city ? 'A carta escapou' : S.hard ? 'Difícil vencido!' : 'Fase vencida!' : left < 3 && S.act === S.rounds - 1 ? 'Quase lá!' : 'Não foi desta vez', x = S.x, xi = x ? Mecs.L.indexOf(x.q) : -1, xn = x && Mecs.L[xi + 1];
    const text = c ? (c.n > 1 ? 'Dois Mega Jackpots: valeu por duas cópias.' : c.now < 3 ? `${save.own[c.i]} cópia${save.own[c.i] > 1 ? 's' : ''}. Próximo nível com ${c.now === 1 ? 2 : 4}.` : 'Nível máximo.')
      : x ? (won ? `${x.q.name} em ${mmss(S.time)}. Vale a pena no jogo?` : `${x.why} Vale a pena no jogo?`) : isLab ? comboName(key) : d ? '' : won && city ? '' : won ? full ? 'Fase vencida com 3 estrelas. Na próxima, haverá mais tempo para pegá-la.' : `Falt${need === 1 ? 'ou' : 'aram'} ${fmt(need)} pontos para a terceira estrela, que libera a carta${S.hard ? ' foil' : ''}.` : `${left > 1 ? `Faltaram ${left} diamantes` : 'Faltou 1 diamante'} para ${S.act < S.rounds - 1 ? 'a segunda mesa' : 'vencer'}.`;
    const next = won && !isLab && !last, boss = won && S.boss, hot = won && !isLab && !S.hard && (full || (city && save.deck[S.phase] < 2));
    const step = () => { if (boss) { save.stage++; save.phase = 0; } else save.phase++; persist(); };
    const streak = q && (q.streak.kept ? `Sequência de ${m.streak} guardada` : won ? `Sequência: ${m.streak}` : q.streak.was > 1 ? `A sequência de ${q.streak.was} acabou` : '');
    screen(`<div class="card end">${q ? top() : ''}<h1>${x ? (won ? 'Conseguiu!' : 'Não foi desta vez') : title}</h1>${won ? Scene.stars(S.stars, 'big', S.hard ? S.stars : 0) : ''}${c ? `<div class="cc zoom won g${RARITY[k.rarity].id}">${Cards.face(c.i, c.now, c.foil)}</div>` : ''}${d ? `<div class="big2 won">${Cards.deckCard(d.i, true, d.foil)}</div>` : ''}${who ? `<button class="nudge" id="hero"><img class="face" src="${Cards.portrait(who.i)}" alt="" /><span><b>${who.name} ${who.i === 2 ? 'liberada' : 'liberado'}!</b>Toque para usar na mesa</span></button>` : ''}${S.first ? `<p class="unlocked">${FLAME}Modo Difícil liberado!</p>` : ''}<p>${boss ? `<b>Estágio ${S.stage + 1} completo!</b>` : ''}${text ? `${text}\n` : ''}${fmt(S.score)} pontos${q && q.record ? ', novo recorde' : ''}</p>
${q ? `<div class="earn">${COIN}<b>+${fmt(q.coins)}</b><small>${[q.x > 1 ? `${S.lv.name} ×${q.x}` : '', q.bonus ? `bônus de ${Math.round(q.bonus * 100)}%` : ''].filter(Boolean).join(', ')}${streak ? `<br />${streak}` : ''}</small></div>${casa.nudge()}${q.bars.slice(0, 3).map(bar).join('')}${q.notes.length ? `<ul class="notes">${q.notes.map((n) => `<li>${n}</li>`).join('')}</ul>` : ''}` : ''}
<div class="cta">${q && m.vaults ? `<button class="ghost gold" id="vault">Abrir Cofre Secreto (${m.vaults})</button>` : ''}<button class="primary" id="go">${next ? (boss ? 'Próximo estágio' : 'Próxima fase') : 'Jogar de novo'}</button></div>
${hot ? '<button class="primary hotbtn" id="hard">Jogar no Difícil</button>' : ''}<div class="row">${next ? `<button class="ghost" id="re">${c || d || (city && full) ? 'Repetir a fase' : full ? 'Tentar a carta de novo' : 'Buscar 3 estrelas'}</button>` : ''}${xn ? '<button class="ghost" id="xn">Próxima mecânica</button>' : ''}<button class="ghost" id="hm">${x ? 'Lista' : isLab ? 'Laboratório' : 'Mapa'}</button></div>
<div class="row vote" role="group" aria-label="O que achou desta combinação?"><button class="ghost">Chata</button><button class="ghost">Mais ou menos</button><button class="ghost">Divertida</button></div></div>`, {
      '#go': () => { if (next) { step(); if (boss) return home(); } C.start(isLab, !next && S.hard); }, '#re': () => C.start(false, S.hard), '#hard': () => C.start(false, true), '#xn': () => C.start(xn.id), '#nudge': () => { if (next && !S.hard) step(); casa.home(); }, '#hero': (e) => { use(S.newHero); e.disabled = true; e.querySelector('span').innerHTML = `<b>${who.name}</b>Já está na mesa`; }, '#hm': () => { if (x) return mecs(); if (isLab) return lab(); if (next && !S.hard) step(); home(); }, '#vault': () => vault(() => { S.sum = { ...q, bars: q.bars.map((z) => ({ ...z, a: z.b })), seen: true }; result(S); }),
      '.vote button': (e, i) => { if (box.querySelector('.vote .sel')) return; e.classList.add('sel'); (v[key] = v[key] || [0, 0, 0])[i]++; persist(); Sfx.tap(); }
    });
    if (won && !(q && q.seen)) for (let i = 1; i <= S.stars; i++) setTimeout(() => { if (box.querySelector('.trio.big')) Sfx.star(i); }, 150 + i * 260);
    if (q && !q.seen) { if (c || d) Sfx.card(); const e = box.querySelector('.coins b'); if (q.coins) fly(box.querySelector('.earn'), box.querySelector('.coins'), Math.min(14, 4 + Math.floor(q.coins / 40))); roll(e, q.from, m.coins, 1000); roll(box.querySelector('.earn b'), 0, q.coins, 500, '+'); }
  }

  // ---------- Teste ----------
  let install = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install = e; });
  // Som: música e efeitos, cada um com liga e desliga e volume. Aparece na pausa e na aba Teste.
  const sound = () => { const row = (k, name, on, v) => `<div class="snd"><b id="${k}n">${name}</b><button class="sw${on ? ' on' : ''}" id="${k}" role="switch" aria-checked="${on}" aria-labelledby="${k}n"><i></i></button><input type="range" id="${k}v" min="0" max="100" step="5" value="${Math.round(v * 100)}" style="--v:${Math.round(v * 100)}%" aria-label="Volume: ${name.toLowerCase()}" ${on ? '' : 'disabled'} /></div>`; return `<div class="sounds">${row('mus', 'Música', Sfx.set.music, Sfx.set.mv)}${row('fxs', 'Efeitos', !Sfx.isMuted(), Sfx.set.fv)}</div>`; };
  function soundOn() {
    const flip = (k, f) => { const e = $(k); if (!e) return; e.onclick = () => { const on = f(); e.classList.toggle('on', on); e.setAttribute('aria-checked', on); $(`${k}v`).disabled = !on; }; };
    flip('mus', () => Sfx.toggleMusic()); flip('fxs', () => !Sfx.toggleMute());
    for (const [k, id] of [['mv', 'musv'], ['fv', 'fxsv']]) { const e = $(id); if (!e) continue; e.oninput = () => { e.style.setProperty('--v', `${e.value}%`); Sfx.volume(k, e.value / 100); }; e.onchange = () => { if (k === 'fv') Sfx.gem(4); }; }
  }
  const LOGS = { Normal: 'Fases no Normal', 'Difícil': 'Fases no Difícil', viu_oferta: 'Viu a oferta de bola extra', bola_moedas: 'Pagou com moedas', bola_anuncio: 'Viu o anúncio', guardou: 'Guardou a sequência', viu_cofrinho: 'Tocou no cofrinho', cofrinho: 'Simulou a compra', bolas: 'Bolas compradas' };
  const stats = () => [...new Set(save.runs.map((x) => x.k))].map((k) => {
    const q = save.runs.filter((x) => x.k === k), t = q.map((x) => x.s).sort((a, b) => a - b), v = save.votes[k] || [0, 0, 0];
    return `${comboName(k)}: ${q.length}x, ${mmss(t[t.length >> 1])}, ${Math.round(q.filter((x) => x.v).length / q.length * 100)}% vitórias. Votos: ${v[2]} divertida, ${v[1]} mais ou menos, ${v[0]} chata`;
  }).concat(Object.entries(LOGS).filter(([k]) => m.log[k]).map(([k, t]) => `${t}: ${m.log[k]}`)).join('\n') || 'Jogue uma fase para ver os números.';
  function testing(msg = '') {
    C.toMenu(); const TOOLS = [['Avançar 1 dia', () => { m.shift++; meta.refresh(); }], ['+500 moedas', () => { m.coins += 500; }], ['Encher o cofrinho', () => { m.pig = RULES.pigCap; }], ['+1 Cofre Secreto', () => { m.vaults++; }], ['+1 na sequência', () => { m.streak++; m.best = Math.max(m.best, m.streak); }], [save.all ? 'Bloquear fases' : 'Liberar fases e Difícil', () => { save.all = !save.all; }], [save.heroes ? 'Bloquear personagens' : 'Liberar personagens', () => { save.heroes = !save.heroes; C.face(save.hero || 0); }], ['Ganhar as cartas da Cidade', () => { for (const k of DECK) save.deck[k.i] = Math.max(save.deck[k.i] || 0, 1 + k.i % 2); }]];
    screen(`<div class="card">${top()}<h1>Teste</h1>${casa.tools()}<section><h2>Mecânicas novas</h2><p>Objetivos, peças, flippers extras e andares, fora do mapa.</p><button class="primary" id="mecs">Testar mecânicas</button></section><section><h2>Atalhos</h2><p>Para ver em minutos o que levaria dias.</p><div class="opts" id="tools">${TOOLS.map(([t]) => `<button class="ghost">${t}</button>`).join('')}</div>${msg ? `<p role="status">${msg}</p>` : ''}</section>
<section><h2>Som</h2>${sound()}</section><section><h2>Jogo</h2><div class="opts"><button class="ghost" id="lab">Laboratório</button><button class="ghost" id="cam">Câmera: ${save.cam3d === false ? 'de cima' : '3D inclinada'}</button><button class="ghost" id="mv">Movimento: ${save.still ? 'mínimo' : 'suave'}</button><button class="ghost" id="hits">Ver colisão: ${save.hits ? 'sim' : 'não'}</button>${install ? '<button class="ghost" id="inst">Instalar no celular</button>' : ''}</div></section>
<section><h2>Seus dados</h2><p>${stats()}</p><div class="row"><button class="ghost" id="cp">Copiar dados</button><button class="ghost" id="zero">Zerar progresso</button></div></section></div>`, {
      '#tools button': (_, i) => { TOOLS[i][1](); persist(); Sfx.gem(i); const e = meta.event(); testing(i ? 'Feito.' : `Dia avançado. ${e.name}, ${leftTxt(e.left)}. Missões trocadas.`); },
      '#cam': () => { save.cam3d = save.cam3d === false; persist(); C.applyCam(); Sfx.tap(); testing(); },
      '#mv': () => { save.still = !save.still; persist(); location.reload(); }, '#hits': () => { save.hits = !save.hits; persist(); Sfx.tap(); testing(); }, '#lab': () => lab(), '#mecs': () => mecs(), '#inst': () => { install.prompt(); install = null; testing(); },
      '#cp': async (e) => { const t = JSON.stringify({ runs: save.runs, votes: save.votes, meta: { ...m.log, moedas: m.coins, melhor: m.best } }); try { await navigator.clipboard.writeText(t); e.textContent = 'Copiado'; } catch (_) { e.closest('section').querySelector('p').textContent = t; } },
      '#zero': (e) => { if (e.dataset.ok) C.wipe(); else { e.dataset.ok = 1; e.textContent = 'Toque de novo para apagar tudo'; } }
      , ...casa.toolsOn((t) => { Sfx.gem(4); const y = box.scrollTop; testing(); box.scrollTop = y; const p = document.createElement('p'); p.setAttribute('role', 'status'); p.textContent = t; $('htools').after(p); })
    }, 'teste'); soundOn();
  }
  // Mecânicas em teste: cada fase é uma ideia. O voto do fim da fase aparece aqui e vai junto em "Copiar dados".
  function mecs() {
    C.toMenu(); const said = (id) => { const v = save.votes[`x:${id}`]; if (!v) return ''; const k = v.indexOf(Math.max(...v)); return `<em class="v${k}">${['Chata', 'Mais ou menos', 'Divertida'][k]}</em>`; }, seen = new Set(save.runs.map((r) => r.k)), G = [...new Set(Mecs.L.map((q) => q.g))], n = Mecs.L.filter((q) => save.votes[`x:${q.id}`]).length;
    screen(`<div class="card mecs"><h1>Mecânicas em teste</h1><p>${Mecs.L.length} fases curtas, uma ideia por fase. Vote no fim de cada uma: ${n} de ${Mecs.L.length} avaliadas.</p>${G.map((g) => `<section><h2>${g}</h2><div class="mlist">${Mecs.L.filter((q) => q.g === g).map((q) => `<button data-x="${q.id}"${seen.has(`x:${q.id}`) ? ' class="seen"' : ''}><i>${Mecs.L.indexOf(q) + 1}</i><span><b>${q.name}</b>${q.how}</span>${said(q.id)}</button>`).join('')}</div></section>`).join('')}</div>`, { '[data-x]': (e) => { Sfx.tap(); C.start(e.dataset.x); } }, 'teste');
  }
  // Um material de cada vez, com desenho e peças sorteados, para descobrir qual diverte mais.
  function lab() {
    C.toMenu(); const t = save.lab;
    screen(`<div class="card"><h1>Laboratório</h1><p>Escolha um material. A mesa e os diamantes são sorteados. Aqui não há moedas, sequência nem carta para a coleção.</p>
<div class="opts" id="om">${Object.values(MATS).map((q) => `<button class="ghost${q.id === t ? ' sel' : ''}" data-id="${q.id}">${q.name}</button>`).join('')}</div><p>${MATS[t].hint}</p>
<button class="primary" id="go">Testar</button></div>`, {
      '#om button': (e) => { save.lab = e.dataset.id; persist(); Sfx.tap(); lab(); }, '#go': () => C.start(true)
    }, 'teste');
  }
  function pause(S, hint) {
    const lose = !S.lab && S.launched && m.streak > 0;
    screen(`<div class="card"><h1>Pausado</h1><p>${hint}</p>${sound()}<button class="primary" id="go">Continuar</button>${S.x?.q.casa && Casa.planOf(S.x.q.house) ? '<button class="ghost" id="dec">Decorar a casa<small>muda só a aparência</small></button>' : ''}<div class="row"><button class="ghost" id="hm">Sair da fase</button></div>${lose ? `<p class="tip">Sair conta como derrota e zera a sequência de ${m.streak}.</p>` : ''}</div>`, {
      '#go': () => C.resume(), '#hm': () => C.quit(), '#dec': () => { Sfx.tap(); casa.live(S, () => pause(S, hint)); }
    }); soundOn();
  }
  // Voltar do Android: fecha a camada atual. Só sai do jogo a partir da aba Jogar.
  function back(mode) {
    if (mode === 'play' || box.querySelector('.vault .doors') || mode === 'offer') return true;
    if (mode === 'pause') { C.resume(); return true; }
    const s = box.querySelector('.sheet'); if (s) { s.remove(); return true; }
    if (casa.back()) return true;
    if (box.querySelector('nav [data-go=jogar].sel')) return false;
    home(); return true;
  }
  const GO = { jogar: home, casa: () => casa.home(), desafios: challenges, cartas: () => album(), loja: () => shop(), teste: () => testing() };
  const casa = CasaTelas(C, { screen, box, fmt, roll, fly, top, hero, COIN, LOCK, map: () => home(), testing: () => testing() });
  return { casa: (h) => casa.home(h), leave: (q) => casa.leave(q), home, challenges, album, detail, shop, testing, lab, mecs, pause, offer, result, vault, back, fmt, hide() { box.hidden = true; } };
};
