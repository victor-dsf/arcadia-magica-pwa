// Telas fora da mesa: seis abas (Jogar, Quadros, Desafios, Cartas, Loja, Teste) e as telas de fim de fase.
// Nada abre sozinho por cima do jogo: ofertas e prêmios ficam na aba ou no fim da fase.
window.Screens = (C) => {
  const { save, persist, meta, MATS, REDUCED } = C, { THEMES, LIST, RARITY, DECK, HEROES } = Cards, { m, RULES, SKINS } = meta, FO = Quadros;
  const $ = (id) => document.getElementById(id), box = $('modal');
  const fmt = (n) => Math.round(n).toLocaleString('pt-BR'), mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const COIN = '<img class="ic" src="./assets/icon-coin.png" alt="" aria-hidden="true" />';
  const FIRE = '<img class="ic" src="./assets/icon-fire.png" alt="" aria-hidden="true" />';
  const ART = '<img class="ic" src="./assets/nav-art.svg" alt="" aria-hidden="true" />';
  const LOCK = '<img class="lk" src="./assets/icon-lock.png" alt="" aria-hidden="true" />';
  const PIG = '<div class="pig-frame"><img src="./assets/cofrinho.jpg" alt="Cofrinho" /></div>';
  const PIG_BIG = '<div class="pig-frame big"><img src="./assets/cofrinho.jpg" alt="Cofrinho" /></div>';
  const NAV = [['jogar', 'Jogar', 'nav-play.png'], ['quadros', 'Quadros', 'nav-art.svg'], ['desafios', 'Desafios', 'nav-trophy.png'], ['cartas', 'Cartas', 'nav-cards.png'], ['loja', 'Loja', 'nav-shop.png'], ['teste', 'Teste', 'nav-lab.png']];

  function screen(html, on = {}, tabs = '') {
    const [tab, extra = ''] = tabs.split(' '); box.onscroll = null;
    const dot = { loja: m.pig >= RULES.pigCap, quadros: FO.canBuy() }; Mesa.look = null;
    box.hidden = false; box.className = tab ? `modal tabbed ${extra}` : 'modal'; box.scrollTop = 0;
    box.innerHTML = html + (tab ? `<nav style="--n:${NAV.length}">${NAV.map(([id, n, ic]) => `<button data-go="${id}" class="${id === tab ? 'sel' : ''}"${id === tab ? ' aria-current="page"' : ''}><img class="ic" src="./assets/${ic}" alt="" aria-hidden="true" />${n}${dot[id] ? '<i class="dot" aria-label="novidade"></i>' : ''}</button>`).join('')}</nav>` : '');
    const all = { '[data-go]': (e) => { Sfx.tap(); GO[e.dataset.go](); }, ...on };
    for (const [sel, f] of Object.entries(all)) box.querySelectorAll(sel).forEach((e, i) => { e.onclick = () => { Sfx.unlock(); f(e, i); }; });
  }
  // ---------- Peças ----------
  const chip = (icon, txt, label, go = '', k = '') => `<button class="chip ${k}"${go ? ` data-go="${go}"` : ' disabled'} aria-label="${label}">${icon}<b>${txt}</b></button>`;
  const top = () => `<div class="top">${chip(COIN, fmt(m.coins), `${fmt(m.coins)} moedas`, 'loja', 'coins')}${chip(FIRE, m.streak, `Sequência de ${m.streak} vitórias`, 'desafios', m.streak ? '' : 'off')}${chip(ART, `${FO.owned()}/${FO.ALL}`, `Coleção: ${FO.owned()} de ${FO.ALL} quadros`, 'quadros', FO.owned() ? 'worth' : 'worth off')}</div>`;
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
  const comboName = (k) => k.startsWith('c:') ? `Cidade ${+k.slice(2) + 1}` : k.startsWith('x:') ? `Mecânica ${Mecs.find(k.slice(2))?.name || k}` : k.split(' ').map((q) => MATS[q].name).join(', ');
  const roundsOf = (st, p) => phase(st, p).plan.length, nameOf = (p) => `${THEMES[save.stage].name} ${p + 1}`;
  // O mapa: uma trilha que sobe, estágio por estágio. As molduras ao lado são os quadros do estágio: ficam escuras até o jogador terminar de pintar.
  const STEP = 84, FOOT = 132, HIGH = FOOT + PER * STEP + 26, xOf = (p) => 50 + 27 * Math.sin(p * 0.9), yOf = (p) => FOOT + p * STEP + 24;
  function trail() {
    const pts = Array.from({ length: PER }, (_, p) => [xOf(p), HIGH - yOf(p)]); pts.unshift([50, HIGH]); pts.push([50, 0]);
    return pts.slice(1).reduce((d, [x, y], i) => { const [a, b] = pts[i], m = (b + y) / 2; return `${d}C${a.toFixed(1)} ${m} ${x.toFixed(1)} ${m} ${x.toFixed(1)} ${y}`; }, `M50 ${HIGH}`);
  }
  function node(st, p) {
    const id = `${st}:${p}`, card = phase(st, p).card, got = st ? save.pick[id] || (CARDS.includes(p) && save.own[card]) : save.deck[p], ok = phaseOpen(st, p), done = p < (save.done[st] || 0), now = st === save.stage && p === save.phase, boss = p === PER - 1, hot = save.hard[id] || 0;
    return `<button class="node${done ? ' done' : ''}${hot ? ' hot' : ''}${hot > 2 ? ' full' : ''}${now ? ' now' : ''}${boss ? ' boss' : ''}" data-n="${st}:${p}" style="left:${xOf(p)}%;bottom:${yOf(p)}px" ${ok ? '' : 'disabled'} aria-label="${THEMES[st].name}, ${boss ? 'fase final' : `fase ${p + 1}`}${done ? ', vencida' : ok ? '' : ', bloqueada'}${done ? `, ${save.stars[id] || 0} de 3 estrelas${hot ? `, ${hot} no Difícil` : ''}` : ''}"><b>${p + 1}</b>${boss ? '<small>Final</small>' : ''}${got ? `<img class="got${got > 1 && (!st || save.pick[id] > 1) ? ' fo' : ''}" src="${st ? Cards.sprite(card) : Cards.deckPic(p)}" alt="" />` : ''}${done ? Scene.stars(save.stars[id] || 0, '', hot) : ''}${!st && !done && phase(st, p).novo ? '<em>Nova</em>' : ''}${now ? `<img class="you" src="${hero()}" alt="" />` : ''}</button>`;
  }
  const sum = (L, st) => Array.from({ length: PER }, (_, p) => L[`${st}:${p}`] || 0).reduce((a, b) => a + b, 0);
  function zone(t, st) {
    const open = stageOpen(st), done = save.done[st] || 0;
    return `<section class="zone${open ? '' : ' shut'}" data-z="${st}" style="--c:${t.color};--d:${t.dark};height:${HIGH}px"><svg viewBox="0 0 100 ${HIGH}" preserveAspectRatio="none" aria-hidden="true"><path class="r1" d="${trail()}"/><path class="r2" d="${trail()}"/><path class="r3" d="${trail()}"/></svg>
${[2, 5, 9, 12].map((p, lv) => { const ok = FO.built(st) > lv; return `<figure role="button" tabindex="0" data-f="${st}" aria-label="Quadro ${lv + 1}: ${ok ? Scene.BUILD[st][lv] : 'ainda escuro'}" class="${ok ? 'up' : ''}" style="left:${xOf(p) > 50 ? 17 : 83}%;bottom:${yOf(p) - 18}px">${frame(st, lv)}<figcaption>${ok ? Scene.BUILD[st][lv] : `Quadro ${lv + 1}`}</figcaption></figure>`; }).join('')}${Array.from({ length: PER }, (_, p) => node(st, p)).join('')}
<header><h2>${open ? '' : LOCK}Estágio ${st + 1}: ${t.name}</h2>${open ? `<div class="sum">${Scene.STAR}<b>${sum(save.stars, st)}/${PER * 3}</b>${sum(save.hard, st) ? `${Scene.BLAZE}<b>${sum(save.hard, st)}/${PER * 3}</b>` : ''}</div>` : ''}<p>${open ? `${FO.title(st) ? `<b>${FO.title(st)}</b>, ` : ''}${st === 4 ? 'Cofrinhos e tudo misturado' : MATS[Levels.STAGES[st].mat].name}, ${done}/${PER}` : `Vença a fase final: ${THEMES[st - 1].name}`}</p></header></section>`;
  }
  function home(jump) {
    C.toMenu(); if (!phaseOpen(save.stage, save.phase)) { save.stage = stageOpen(save.stage) ? save.stage : 0; save.phase = Math.min(PER - 1, save.done[save.stage] || 0); }
    const st = save.stage;
    screen(`<div class="maptop">${top()}<div class="jump" role="group" aria-label="Ir para o estágio">${THEMES.map((t, i) => `<button class="${i === st ? 'sel' : ''}" style="--c:${t.color}">${stageOpen(i) ? '' : LOCK}${t.name}</button>`).join('')}</div></div>
<div class="map">${THEMES.map(zone).join('')}</div><div class="mapgo"><button class="primary" id="go">Jogar ${nameOf(save.phase)}</button></div>`, {
      '.jump button': (_, i) => { Sfx.tap(); see(`${i}:${i === save.stage ? save.phase : Math.min(PER - 1, save.done[i] || 0)}`, true); }, '.node': (e) => { [save.stage, save.phase] = e.dataset.n.split(':').map(Number); persist(); Sfx.tap(); mark(e); sheet(); }, '[data-f]': (e) => { Sfx.tap(); quadros(+e.dataset.f); }, '#go': () => C.start()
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
    const st = save.stage, p = save.phase, P = phase(st, p), k = P.card >= 0 && LIST[P.card], n = k && save.own[P.card], rec = m.rec[`${st}:${p}`], need = P.plan.map((q) => Mecs.needs(q)).join('');
    box.querySelector('.sheet')?.remove(); const e = document.createElement('div'); e.className = 'sheet'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', `${THEMES[st].name} ${p + 1}`);
    e.innerHTML = `<div class="card"><button class="x" aria-label="Fechar">✕</button><h1>${P.boss ? 'Fase final' : `${THEMES[st].name} ${p + 1}`}</h1>${P.plan.length > 1 ? Scene.way(0, P.plan.length, false, !st || !!k) : ''}<p><b>${[...new Set(P.plan.map((q) => q.title || q.name))].join(' · ')}</b></p><div class="plan">${need}</div><p>${Levels.news(st, p, MATS)}</p>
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
    const prize = (k) => (k.skin ? `<img src="${C.ballPic(ev.skin)}" alt="Bola ${SKINS[ev.skin].name}" />` : COIN);
    screen(`<div class="card">${top()}<h1>Desafios</h1>
<section><h2>${ev.name}<small>${leftTxt(ev.left)}</small></h2><p>${ev.how} No Difícil vale o triplo.</p>${bar({ ...evBar(ev), name: ev.next ? 'Próximo prêmio' : 'Todos os prêmios ganhos' })}
<ol class="marks">${ev.marks.map((k, i) => `<li class="${i < ev.got ? 'done' : ''}">${prize(k)}<span>${k.skin ? 'Bola' : k.coins}</span><small>${i < ev.got ? 'Ganho' : k.at}</small></li>`).join('')}</ol></section>
<section><h2>Missões de hoje<small>as três dão +${RULES.bonus}</small></h2>${L.map((q) => bar({ name: `${q.t} (+${q.pay})`, txt: q.done ? 'Feito' : q.n > 999 ? `${Math.floor(q.at / 1000)}/${q.n / 1000} mil` : `${q.at}/${q.n}`, a: q.at / q.n, b: q.at / q.n })).join('')}</section>
<section><h2>Sequência: ${m.streak}<small>recorde ${m.best}</small></h2><div class="steps">${[1, 2, 3].map((i) => `<div class="${lv >= i ? 'on' : ''}">${FIRE}<b>${i === 3 ? '3 ou mais' : i}</b><small>Jackpot ${Math.round(RULES.streakFill[i] * 100)}% cheio</small></div>`).join('')}</div>
<p>Cada vitória seguida melhora o começo da fase. Perder zera. Próximo bônus de ${RULES.bonus} moedas na ${gift}ª.</p></section></div>`, {}, 'desafios');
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

  // ---------- Quadros ----------
  // Moldura pequena: a pintura pronta, ou tela escura. A imagem só é carregada depois de pronta, para não entregar a surpresa.
  const frame = (st, lv, ok = FO.built(st) > lv) => `<span class="pic${ok ? ' ok' : ''}">${ok ? `<img src="${Scene.vignette(st, lv)}" alt="" />` : '<b>?</b>'}</span>`;
  // Um quadro por vez no cavalete: um botão com o preço e a parte pintada na hora. `view` é um quadro pronto que o jogador quis rever.
  let fst = 0;
  const parts = (n) => (n === 1 ? 'Falta 1 parte' : `Faltam ${n} partes`);
  function quadros(st, view) {
    C.toMenu(); fst = st ?? FO.goal()?.st ?? save.stage; const n = FO.count(fst), open = FO.open(fst), q = FO.next(fst), lv = view ?? (q ? q.lv : FO.SETS - 1), old = view != null && (!q || view !== q.lv), have = open ? Math.max(0, Math.min(FO.PIECES, n - lv * FO.PIECES)) : 0, full = have === FO.PIECES, names = Scene.BUILD[fst], lack = q ? q.price - m.coins : 0;
    const gift = Mesa.giftOf(fst), prize = gift && `${gift.cat.name}: ${gift.q.name}`, wear = '<button class="primary" id="wear">Usar o prêmio na mesa</button>';
    const act = !open ? '<button class="ghost" id="map">Ver o mapa</button>' : old ? q ? '<button class="ghost" id="now">Voltar para a pintura</button>' : wear : !q ? wear : lack > 0 ? `<button class="primary" id="map">Faltam ${fmt(lack)} moedas<small>A próxima parte custa ${fmt(q.price)}. Ganhe jogando as fases</small></button>` : `<button class="primary" id="paint">Pintar a parte ${q.k + 1} de ${FO.PIECES}<small>${COIN}${fmt(q.price)}</small></button>`;
    screen(`<div class="card fort">${top()}<div class="jump" role="group" aria-label="Escolher o estágio">${THEMES.map((t, i) => `<button data-s="${i}" class="${i === fst ? 'sel' : ''}" style="--c:${t.color}">${FO.open(i) ? '' : LOCK}${t.name}</button>`).join('')}</div>
<h2 class="fname"><span>${full ? names[lv] : `Quadro ${lv + 1}`}</span><small>${full ? FO.title(fst) : open ? parts(FO.PIECES - have) : ''}</small></h2>
<div class="fview${open ? '' : ' shut'}"><canvas width="520" height="520" role="img" aria-label="${full ? names[lv] : `Quadro ${lv + 1}, ${have} de ${FO.PIECES} partes pintadas`}"></canvas>${open ? '' : LOCK}</div>
<div class="fsets">${names.map((t, i) => { const ok = FO.built(fst) > i; return `<button data-v="${i}" class="${i === lv ? 'sel' : ''}" aria-label="Quadro ${i + 1}${ok ? `: ${t}` : ', ainda escuro'}" ${ok || (q && i === q.lv && open) ? '' : 'disabled'}>${frame(fst, i)}<small>${ok ? t : i + 1}</small></button>`; }).join('')}</div>
<p class="tip" role="status">${!open ? `Vença a fase final do estágio ${THEMES[fst - 1].name} para abrir.` : !q ? `Os 4 quadros são seus. Prêmio: ${prize}.` : `Terminar este quadro dá o título ${FO.STAGES[fst].titles[q.lv]}.${q.lv === FO.SETS - 1 ? ` E o prêmio ${prize}.` : ''}`}</p>${act}<button class="ghost" id="wall">Minha coleção: ${FO.owned()} de ${FO.ALL}</button></div>`, {
      '[data-s]': (e) => { Sfx.tap(); quadros(+e.dataset.s); }, '[data-v]': (e) => { Sfx.tap(); quadros(fst, +e.dataset.v); }, '#now': () => { Sfx.tap(); quadros(fst); }, '#map': () => { Sfx.tap(); home(); },
      '#wear': () => { Mesa.get(gift.cat.id, gift.i); Sfx.upgrade(); shop(gift.cat.id); }, '#paint': () => stroke(fst), '#wall': () => { Sfx.tap(); wall(); }
    }, 'quadros');
    const cv = box.querySelector('.fview canvas'), show = () => cv.isConnected && !FO.paint(cv, fst, lv, have, 1, open && !old) && setTimeout(show, 120); show();
  }
  // A parede com a coleção inteira. Tocar num quadro pronto abre ele no cavalete.
  function wall() {
    const k = FO.owned();
    screen(`<div class="card fort">${top()}<h1>Minha coleção</h1><p>${k ? `${k} de ${FO.ALL} quadros. Valor em tinta: ${fmt(FO.worth())}.` : 'Nenhum quadro pronto ainda. Pinte o primeiro!'}</p>${THEMES.map((t, st) => `<section class="wall"><h2>${FO.open(st) ? '' : LOCK}${t.name}<small>${FO.title(st) || `${FO.built(st)} de ${FO.SETS}`}</small></h2><div class="fsets">${Scene.BUILD[st].map((name, lv) => { const ok = FO.built(st) > lv; return `<button data-q="${st}:${lv}" ${ok ? '' : 'disabled'} aria-label="${ok ? name : `Quadro ${lv + 1}, ainda escuro`}">${frame(st, lv)}<small>${ok ? name : '???'}</small></button>`; }).join('')}</div></section>`).join('')}<button class="primary" id="now">Voltar a pintar</button></div>`, {
      '[data-q]': (e) => { Sfx.tap(); quadros(...e.dataset.q.split(':').map(Number)); }, '#now': () => { Sfx.tap(); quadros(); }
    }, 'quadros');
  }
  function stroke(st) {
    const from = m.coins, r = FO.buy(st); if (!r) return; const view = box.querySelector('.fview'), cv = view.querySelector('canvas'), [x, y] = FO.spot(st, r.lv, r.k), b = view.getBoundingClientRect(), wait = $('paint');
    wait.disabled = true; fly(box.querySelector('.coins'), { getBoundingClientRect: () => ({ left: b.left + x * b.width - 16, top: b.top + y * b.height, height: 0 }) }, 7); roll(box.querySelector('.coins b'), from, m.coins, 600); Sfx.tap();
    const done = () => { if (!cv.isConnected) return; if (r.set) return complete(r); quadros(st); const e = document.createElement('em'); e.textContent = r.name; e.style.cssText = `left:${Math.min(76, Math.max(24, x * 100))}%;top:${Math.min(86, y * 100)}%`; box.querySelector('.fview').append(e); setTimeout(() => e.remove(), 1500); };
    if (REDUCED) { Sfx.upgrade(); done(); return; }
    let t0 = 0; const f = (t) => { if (!cv.isConnected) return; t0 = t0 || t; const k = Math.min(1, (t - t0) / 900); FO.paint(cv, st, r.lv, r.k + 1, k); if (k < 1) requestAnimationFrame(f); else done(); };
    setTimeout(() => { Sfx.upgrade(); requestAnimationFrame(f); }, 520);
  }
  // Quadro pronto: aparece o nome, vai para a coleção e dá o título novo do estágio. No último, o prêmio visual da mesa.
  function complete(r) {
    const names = Scene.BUILD[r.st], g = r.all && Mesa.giftOf(r.st); Sfx.jackpot();
    screen(`<div class="card end fdone">${top()}<h1>${r.all ? 'Coleção do estágio completa!' : names[r.lv]}</h1><div class="fview won"><canvas width="520" height="520" role="img" aria-label="${names[r.lv]}"></canvas></div><p>${FO.owned()} de ${FO.ALL} quadros. Novo título<b>${FO.STAGES[r.st].titles[r.lv]}</b></p>
${g ? `<div class="fgift"><img src="${Mesa.pic(g.cat.id, g.i, C.ballPic)}" alt="" /><span>Prêmio para a sua mesa<b>${g.cat.name}: ${g.q.name}</b></span></div><button class="primary" id="wear">Usar na mesa</button><button class="ghost" id="ok">Agora não</button>` : `<button class="primary" id="ok">Começar o próximo quadro</button><button class="ghost" id="map">Jogar fases</button>`}</div>`, {
      '#ok': () => { Sfx.tap(); quadros(r.all ? undefined : r.st); }, '#map': () => { Sfx.tap(); home(); }, '#wear': () => { Mesa.get(g.cat.id, g.i); Sfx.upgrade(); shop(g.cat.id); }
    }, 'quadros'); FO.paint(box.querySelector('.fview canvas'), r.st, r.lv, FO.PIECES);
  }
  // Fim de fase: quanto falta para a próxima parte do quadro, ou que ela já pode ser pintada.
  function nudge() {
    const g = FO.goal(); if (!g) return ''; const lack = g.price - m.coins, rest = FO.PIECES - g.k;
    return `<button class="nudge" id="nudge">${frame(g.st, g.lv, false)}<span><b>${lack > 0 ? `Faltam ${fmt(lack)} moedas` : 'Já dá para pintar!'}</b>${rest === 1 ? 'Última parte do quadro' : `Quadro ${g.lv + 1}: ${parts(rest).toLowerCase()}`}<i style="--b:${Math.min(1, m.coins / g.price)}"></i></span></button>`;
  }

  // ---------- Loja ----------
  // Mesa personalizada: escolhe, vê na vitrine e compra pelo preço que está escrito.
  let tab = 'ball';
  function shop(id = tab, i) {
    C.toMenu(); tab = id; const K = Mesa.cat(id), use = Mesa.used(id), sel = i ?? use, q = K.L[sel], has = Mesa.has(id, sel), full = m.pig >= RULES.pigCap, lock = q.st != null ? `Prêmio dos quadros: ${THEMES[q.st].name}` : q.ev != null ? `Prêmio final: ${meta.EVENTS[q.ev].name}` : '';
    const keep = (k, v) => { const y = box.scrollTop; shop(k, v); box.scrollTop = y; };
    screen(`<div class="card">${top()}<h1>Sua mesa</h1><div class="show"><canvas aria-label="Como fica na mesa" role="img"></canvas></div>
<button class="primary" id="buy" ${sel === use || (!has && (lock || m.coins < q.price)) ? 'disabled' : ''}>${sel === use ? 'Em uso' : has ? `Usar ${q.name}` : lock || (m.coins < q.price ? `Faltam ${fmt(q.price - m.coins)} moedas` : `Comprar ${q.name}<small>${COIN}${fmt(q.price)}</small>`)}</button>
<div class="cats" role="group" aria-label="Parte da mesa">${Mesa.CATS.map((c) => `<button data-c="${c.id}" class="${c.id === id ? 'sel' : ''}">${c.name}</button>`).join('')}</div>
<div class="items">${K.L.map((k, j) => `<button data-i="${j}" class="${j === sel ? 'sel' : ''}${Mesa.has(id, j) ? '' : ' off'}"><img src="${Mesa.pic(id, j, C.ballPic)}" alt="" /><span>${k.name}<small>${j === use ? 'Em uso' : Mesa.has(id, j) ? 'Seu' : k.st != null ? 'Quadros' : k.ev != null ? 'Evento' : `${COIN}${fmt(k.price)}`}</small></span></button>`).join('')}</div><p class="tip">Só aparência: a mesa joga igual.</p>
<section class="pigbox"><div class="${full ? 'full' : ''}">${PIG}</div><div><h2>Cofrinho</h2><p>${m.pig < RULES.pigMin ? `Guarda parte do que você ganha. Abre com ${RULES.pigMin}.` : full ? 'Cheio. Não cabe mais nada até abrir.' : 'Continua enchendo a cada fase.'}</p>${bar({ name: 'Guardadas', txt: `${fmt(m.pig)}/${fmt(RULES.pigCap)}`, a: m.pig / RULES.pigCap, b: m.pig / RULES.pigCap })}
<button class="ghost sel" id="pig" ${m.pig < RULES.pigMin ? 'disabled' : ''}>Abrir por ${RULES.pigPrice}</button></div></section></div>`, {
      '[data-c]': (e) => { Sfx.tap(); keep(e.dataset.c); }, '[data-i]': (e, j) => { Sfx.gem(j); keep(id, j); },
      '#buy': () => { const from = m.coins; if (!Mesa.get(id, sel)) return; Sfx.upgrade(); keep(id, sel); roll(box.querySelector('.coins b'), from, m.coins); },
      '#pig': () => { meta.log('viu_cofrinho'); persist(); pay(); }
    }, 'loja'); Mesa.look = { [id]: sel }; C.demo(box.querySelector('.show canvas'), id);
  }
  function pay() {
    screen(`<div class="card vault"><div class="full">${PIG_BIG}</div><h1>${fmt(m.pig)} moedas</h1><p><b>Compra simulada</b>Nada será cobrado. Este botão só registra se você abriria o cofrinho por ${RULES.pigPrice}.</p><button class="primary" id="yes">Simular compra</button><button class="ghost" id="no">Agora não</button></div>`, {
      '#yes': () => { const from = m.coins, src = box.querySelector('.pig-frame').getBoundingClientRect(); meta.breakPig(); Sfx.jackpot(); shop(); fly({ getBoundingClientRect: () => src }, box.querySelector('.coins'), 16); roll(box.querySelector('.coins b'), from, m.coins, 1400); }, '#no': () => shop()
    });
  }

  // ---------- Fim de fase ----------
  // Uma única oferta por fase, só quando há algo a perder. Os números são os da partida.
  function offer(S) {
    const left = C.missing(), what = C.left(), n = m.streak, near = C.share() >= 0.6, guard = RULES.guard(n), online = navigator.onLine; meta.log('viu_oferta'); persist(); Sfx.tension(2);
    screen(`<div class="card end">${top()}<h1>${near || left < 3 ? `Falt${left > 1 ? 'aram' : 'ou'} só ${what}!` : 'Última bola perdida'}</h1>${bar({ name: S.rounds > 1 ? `Objetivo, mesa ${S.act + 1} de ${S.rounds}` : 'Objetivo', txt: `falta${left > 1 ? 'm' : ''} ${what}`, a: 0, b: C.share() })}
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
  const HARD_FROM = 5;   // na Cidade, o convite para o Difícil só aparece depois destas fases: antes, o iniciante entraria nele sem querer
  // O que vem depois: mecânica nova na próxima fase ou, no fim do estágio, a sombra do que há no seguinte.
  function ahead(S) {
    if (!S.won || S.lab || S.hard || S.stage) return ''; if (S.boss) return `<div class="ahead"><img src="./assets/mover-boat.png" alt="" /><b>Vem aí: ${THEMES[1].name}</b></div>`;
    const n = phase(0, S.phase + 1); return n.novo ? `<div class="ahead"><b>${n.boss ? 'Agora é a fase final: o chefe!' : `Novidade na próxima fase: ${n.plan[0].title}`}</b></div>` : '';
  }
  function result(S) {
    const won = S.won, v = save.votes, key = S.key, c = S.card, d = S.suit, city = !S.lab && !S.stage, who = S.newHero && HEROES[S.newHero], k = c && LIST[c.i], isLab = S.lab, last = S.stage === 4 && S.boss, full = S.stars > 2, need = S.marks[2] - S.score, left = C.missing(), q = S.sum;
    const title = d ? d.foil ? 'Carta foil!' : DECK[d.i].joker ? 'Você tirou o Coringa!' : 'Nova carta!' : c && c.newFoil ? 'Carta foil!' : c ? (!c.was ? 'Nova carta!' : c.now > c.was ? `Subiu para o nível ${c.now}!` : k.name) : isLab && S.caught ? 'Carta conquistada!' : won ? full && !city ? 'A carta escapou' : S.hard ? 'Difícil vencido!' : 'Fase vencida!' : left < 3 && S.act === S.rounds - 1 ? 'Quase lá!' : 'Não foi desta vez', x = S.lab && S.x, xi = x ? Mecs.L.indexOf(x.q) : -1, xn = x && Mecs.L[xi + 1];
    const text = c ? (c.n > 1 ? 'Dois Mega Jackpots: valeu por duas cópias.' : c.now < 3 ? `${save.own[c.i]} cópia${save.own[c.i] > 1 ? 's' : ''}. Próximo nível com ${c.now === 1 ? 2 : 4}.` : 'Nível máximo.')
      : x ? (won ? `${x.q.name} em ${mmss(S.time)}. Vale a pena no jogo?` : `${x.why} Vale a pena no jogo?`) : isLab ? comboName(key) : d ? '' : won && city ? '' : won ? full ? 'Fase vencida com 3 estrelas. Na próxima, haverá mais tempo para pegá-la.' : `Falt${need === 1 ? 'ou' : 'aram'} ${fmt(need)} pontos para a terceira estrela, que libera a carta${S.hard ? ' foil' : ''}.` : `${left > 1 ? 'Faltaram' : 'Faltou'} ${C.left()} para ${S.act < S.rounds - 1 ? 'a segunda mesa' : 'vencer'}.`;
    const next = won && !isLab && !last, boss = won && S.boss, hot = won && !isLab && !S.hard && (!city || save.done[0] >= HARD_FROM) && (full || (city && save.deck[S.phase] < 2));
    const step = () => { if (boss) { save.stage++; save.phase = 0; } else save.phase++; persist(); };
    const streak = q && (q.streak.kept ? `Sequência de ${m.streak} guardada` : won ? `Sequência: ${m.streak}` : q.streak.was > 1 ? `A sequência de ${q.streak.was} acabou` : '');
    screen(`<div class="card end">${q ? top() : ''}<h1>${x ? (won ? 'Conseguiu!' : 'Não foi desta vez') : title}</h1>${won ? Scene.stars(S.stars, 'big', S.hard ? S.stars : 0) : ''}${c ? `<div class="cc zoom won g${RARITY[k.rarity].id}">${Cards.face(c.i, c.now, c.foil)}</div>` : ''}${d ? `<div class="big2 won">${Cards.deckCard(d.i, true, d.foil)}</div>` : ''}${who ? `<button class="nudge" id="hero"><img class="face" src="${Cards.portrait(who.i)}" alt="" /><span><b>${who.name} ${who.i === 2 ? 'liberada' : 'liberado'}!</b>Toque para usar na mesa</span></button>` : ''}${ahead(S)}${S.first && (!city || S.phase === HARD_FROM - 1) ? `<p class="unlocked">${FLAME}Modo Difícil liberado!</p>` : ''}<p>${boss ? `<b>Estágio ${S.stage + 1} completo!</b>` : ''}${text ? `${text}\n` : ''}${fmt(S.score)} pontos${q && q.record ? ', novo recorde' : ''}</p>
${q ? `<div class="earn">${COIN}<b>+${fmt(q.coins)}</b><small>${[q.x > 1 ? `${S.lv.name} ×${q.x}` : '', q.bonus ? `bônus de ${Math.round(q.bonus * 100)}%` : ''].filter(Boolean).join(', ')}${streak ? `<br />${streak}` : ''}</small></div>${nudge()}${q.bars.slice(0, 3).map(bar).join('')}${q.notes.length ? `<ul class="notes">${q.notes.map((n) => `<li>${n}</li>`).join('')}</ul>` : ''}` : ''}
<div class="cta"><button class="primary" id="go">${next ? (boss ? 'Próximo estágio' : 'Próxima fase') : 'Jogar de novo'}</button></div>
${hot ? '<button class="primary hotbtn" id="hard">Jogar no Difícil</button>' : ''}<div class="row">${next ? `<button class="ghost" id="re">${c || d || (city && full) ? 'Repetir a fase' : full ? 'Tentar a carta de novo' : 'Buscar 3 estrelas'}</button>` : ''}${xn ? '<button class="ghost" id="xn">Próxima mecânica</button>' : ''}<button class="ghost" id="hm">${x ? 'Lista' : isLab ? 'Laboratório' : 'Mapa'}</button></div>
<div class="row vote" role="group" aria-label="O que achou desta combinação?"><button class="ghost">Chata</button><button class="ghost">Mais ou menos</button><button class="ghost">Divertida</button></div></div>`, {
      '#go': () => { if (next) { step(); if (boss) return home(); } C.start(isLab, !next && S.hard); }, '#re': () => C.start(false, S.hard), '#hard': () => C.start(false, true), '#xn': () => C.start(xn.id), '#nudge': () => { if (next && !S.hard) step(); quadros(); }, '#hero': (e) => { use(S.newHero); e.disabled = true; e.querySelector('span').innerHTML = `<b>${who.name}</b>Já está na mesa`; }, '#hm': () => { if (x) return mecs(); if (isLab) return lab(); if (next && !S.hard) step(); home(); },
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
  const LOGS = { Normal: 'Fases no Normal', 'Difícil': 'Fases no Difícil', viu_oferta: 'Viu a oferta de bola extra', bola_moedas: 'Pagou com moedas', bola_anuncio: 'Viu o anúncio', guardou: 'Guardou a sequência', viu_cofrinho: 'Tocou no cofrinho', cofrinho: 'Simulou a compra', quadros: 'Partes de quadros pintadas', mesa: 'Itens da mesa comprados' };
  const stats = () => [...new Set(save.runs.map((x) => x.k))].map((k) => {
    const q = save.runs.filter((x) => x.k === k), t = q.map((x) => x.s).sort((a, b) => a - b), v = save.votes[k] || [0, 0, 0];
    return `${comboName(k)}: ${q.length}x, ${mmss(t[t.length >> 1])}, ${Math.round(q.filter((x) => x.v).length / q.length * 100)}% vitórias. Votos: ${v[2]} divertida, ${v[1]} mais ou menos, ${v[0]} chata`;
  }).concat(Object.entries(LOGS).filter(([k]) => m.log[k]).map(([k, t]) => `${t}: ${m.log[k]}`)).join('\n') || 'Jogue uma fase para ver os números.';
  function testing(msg = '') {
    C.toMenu(); const TOOLS = [['Avançar 1 dia', () => { m.shift++; meta.refresh(); }], ['+500 moedas', () => { m.coins += 500; }], ['Encher o cofrinho', () => { m.pig = RULES.pigCap; }], ['+1 na sequência', () => { m.streak++; m.best = Math.max(m.best, m.streak); }], [save.all ? 'Bloquear fases' : 'Liberar fases e Difícil', () => { save.all = !save.all; }], [save.heroes ? 'Bloquear personagens' : 'Liberar personagens', () => { save.heroes = !save.heroes; C.face(save.hero || 0); }], ['Ganhar as cartas da Cidade', () => { for (const k of DECK) save.deck[k.i] = Math.max(save.deck[k.i] || 0, 1 + k.i % 2); }]];
    const FT = [['+3.000 moedas', () => { m.coins += 3000; }], ['Completar um quadro', () => { const g = FO.goal(); if (g) FO.fill(g.st, (g.lv + 1) * FO.PIECES); }], ['Completar um estágio', () => { const g = FO.goal(); if (g) FO.fill(g.st, FO.LEVELS); }], ['Liberar itens da mesa', () => Mesa.all()], ['Zerar quadros e mesa', () => { FO.reset(); Mesa.reset(); }]];
    screen(`<div class="card">${top()}<h1>Teste</h1><section><h2>Quadros e mesa</h2><p>Para ver tudo sem juntar moedas.</p><div class="opts" id="ftools">${FT.map(([t]) => `<button class="ghost">${t}</button>`).join('')}</div></section><section><h2>Mecânicas novas</h2><p>Objetivos, peças, flippers extras e andares, fora do mapa.</p><button class="primary" id="mecs">Testar mecânicas</button></section><section><h2>Atalhos</h2><p>Para ver em minutos o que levaria dias.</p><div class="opts" id="tools">${TOOLS.map(([t]) => `<button class="ghost">${t}</button>`).join('')}</div>${msg ? `<p role="status">${msg}</p>` : ''}</section>
<section><h2>Som</h2>${sound()}</section><section><h2>Jogo</h2><div class="opts"><button class="ghost" id="lab">Laboratório</button><button class="ghost" id="cam">Câmera: ${save.cam3d === false ? 'de cima' : '3D inclinada'}</button><button class="ghost" id="mv">Movimento: ${save.still ? 'mínimo' : 'suave'}</button><button class="ghost" id="hits">Ver colisão: ${save.hits ? 'sim' : 'não'}</button>${install ? '<button class="ghost" id="inst">Instalar no celular</button>' : ''}</div></section>
<section><h2>Seus dados</h2><p>${stats()}</p><div class="row"><button class="ghost" id="cp">Copiar dados</button><button class="ghost" id="zero">Zerar progresso</button></div></section></div>`, {
      '#tools button': (_, i) => { TOOLS[i][1](); persist(); Sfx.gem(i); const e = meta.event(); testing(i ? 'Feito.' : `Dia avançado. ${e.name}, ${leftTxt(e.left)}. Missões trocadas.`); },
      '#cam': () => { save.cam3d = save.cam3d === false; persist(); C.applyCam(); Sfx.tap(); testing(); },
      '#mv': () => { save.still = !save.still; persist(); location.reload(); }, '#hits': () => { save.hits = !save.hits; persist(); Sfx.tap(); testing(); }, '#lab': () => lab(), '#mecs': () => mecs(), '#inst': () => { install.prompt(); install = null; testing(); },
      '#cp': async (e) => { const t = JSON.stringify({ runs: save.runs, votes: save.votes, meta: { ...m.log, moedas: m.coins, melhor: m.best } }); try { await navigator.clipboard.writeText(t); e.textContent = 'Copiado'; } catch (_) { e.closest('section').querySelector('p').textContent = t; } },
      '#zero': (e) => { if (e.dataset.ok) C.wipe(); else { e.dataset.ok = 1; e.textContent = 'Toque de novo para apagar tudo'; } },
      '#ftools button': (_, i) => { FT[i][1](); persist(); Sfx.gem(i); const y = box.scrollTop; testing('Feito.'); box.scrollTop = y; }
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
    screen(`<div class="card"><h1>Pausado</h1><p>${hint}</p>${sound()}<button class="primary" id="go">Continuar</button><div class="row"><button class="ghost" id="hm">Sair da fase</button></div>${lose ? `<p class="tip">Sair conta como derrota e zera a sequência de ${m.streak}.</p>` : ''}</div>`, {
      '#go': () => C.resume(), '#hm': () => C.quit()
    }); soundOn();
  }
  // Voltar do Android: fecha a camada atual. Só sai do jogo a partir da aba Jogar.
  function back(mode) {
    if (mode === 'play' || mode === 'offer') return true;
    if (mode === 'pause') { C.resume(); return true; }
    const s = box.querySelector('.sheet'); if (s) { s.remove(); return true; }
    if (box.querySelector('nav [data-go=jogar].sel')) return false;
    home(); return true;
  }
  const GO = { jogar: home, quadros: () => quadros(), desafios: challenges, cartas: () => album(), loja: () => shop(), teste: () => testing() };
  return { quadros, home, challenges, album, detail, shop, testing, lab, mecs, pause, offer, result, back, fmt, hide() { box.hidden = true; } };
};
