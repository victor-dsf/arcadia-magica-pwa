// Telas da Casa do Coelho (protótipo): casa, baralho, fim de fase e atalhos de teste. As regras estão em casa.js.
window.CasaTelas = (C, K) => {
  const { screen, box, fmt, roll, fly, COIN, LOCK } = K, { CARDS, F, STYLES, ROOMS, SPOTS, V } = Casa, D = Casa.D;
  const own = { list: [['casa', 'Casa', 'nav-casa'], ['baralho', 'Baralho', 'nav-cards'], ['atalhos', 'Atalhos', 'nav-lab'], ['sair', 'Sair', 'nav-sair']], go: { casa: () => home(), baralho: () => deck(), atalhos: () => tools(), sair: () => K.testing() } };
  const show = (html, on, tab) => { screen(html, on, `${tab} casa-on`, own); box.querySelectorAll('nav .ic').forEach((e) => { if (/nav-(casa|sair)\.png/.test(e.src)) e.src = e.src.replace('.png', '.svg'); }); };
  let room = 0, moving = null;   // moving: móvel escolhido para trocar de lugar
  const have = (i) => !!D().card[i], foil = (i) => !!D().foil[i], n = (L) => Object.keys(L).length, artOf = (id, s) => `<img src="${Casa.pic(id, s)}" alt="" draggable="false" />`;
  const top = () => `<div class="htop"><span class="chip coins" aria-label="${fmt(D().gold)} de ouro">${COIN}<b>${fmt(D().gold)}</b></span><span class="chip"><b>${n(D().card)}/14</b> cartas</span><span class="chip foilchip"><b>${n(D().foil)}/14</b> foil</span></div>`;
  const SUIT = '<img class="suit" src="./assets/badge-city.png" alt="" />';
  // Carta de baralho. Verso enquanto o jogador não a tem.
  function card(i, shiny = foil(i), open = have(i)) {
    const k = CARDS[i], corner = `<b>${k.rank}</b>${SUIT}`;
    if (!open) return `<div class="pc shut"><div class="co">${corner}</div>${LOCK}<small>Fase ${i + 1}</small></div>`;
    return `<div class="pc${shiny ? ' holo' : ''}${k.joker ? ' joker' : ''}"><div class="co">${corner}</div><div class="pa">${k.joker ? `<img src="./assets/coelho.jpg" alt="" /><img class="cap" src="${Casa.cap(shiny)}" alt="" />` : Cards.bust(k.who)}</div><div class="pn">${k.name}</div><div class="pi">${k.item ? `${artOf(k.item, shiny ? 3 : 0)}<span>${F[k.item].name}</span>` : '<span>Roupa de taxista</span>'}</div><div class="co end">${corner}</div>${shiny ? '<div class="foil"></div><div class="spark"></div>' : ''}</div>`;
  }

  // ---------- Casa ----------
  const pct = (v, m) => `${(v / m * 100).toFixed(3)}%`;
  function piece(id) {
    const q = F[id], [x, y] = Casa.where(id), s = D().use[id], c = Casa.cardOf(id), can = have(c.i), pos = `left:${x - q.w / 2}px;top:${y - q.h / 2}px;width:${q.w}px;height:${q.h}px`;
    const st = s != null ? 'mine' : can ? 'can' : 'shut', label = s != null ? `${q.name}, ${STYLES[s].name}` : can ? `${q.name}, pronto para construir` : `${q.name}, precisa da carta ${c.rank}`;
    return `<button class="it ${st}${moving === id ? ' moving' : ''}${s === 3 ? ' lux' : ''}" data-it="${id}" style="${pos}" aria-label="${label}">${`<img src="${Casa.pic(id, s ?? 0, st === 'mine')}" alt="" draggable="false" />`}${st === 'can' ? `<em>${COIN}${Casa.PRICE}</em>` : st === 'shut' ? `<em class="need">${c.rank}${SUIT}</em>` : ''}</button>`;
  }
  const scene = (r) => `<div class="rin"><img class="rbg" src="${Casa.back(r)}" alt="" />${[...ROOMS[r].items].sort((a, b) => (F[b].floor ? 1 : 0) - (F[a].floor ? 1 : 0)).map(piece).join('')}<div class="rab" style="left:${V[0]}px;top:${V[1]}px"><img src="./assets/coelho.jpg" alt="Coelho" /><img class="ring" src="./assets/vault-ring.png" alt="" />${have(13) && D().wear ? `<img class="cap" src="${Casa.cap(foil(13))}" alt="" />` : ''}</div><img class="fl l" src="./assets/flipper-gold.png" alt="" /><img class="fl r" src="./assets/flipper-gold.png" alt="" /></div>`;
  const fit = () => { const e = box.querySelector('.room'); if (e) e.style.setProperty('--k', e.clientWidth / 400); }; addEventListener('resize', fit);
  function home(q) {
    C.toMenu(); if (q && q.casa === 'mesa') room = q.rooms[0]; moving = null; draw();
  }
  function draw() {
    const r = room, R = ROOMS[r], done = Casa.ready(r), all = ROOMS.every((_, i) => Casa.ready(i)), next = CARDS.find((c) => !have(c.i)), can = R.items.find((id) => !Casa.built(id) && have(Casa.cardOf(id).i));
    const tip = moving ? `Toque em outro móvel para trocar de lugar com: ${F[moving].name}.` : done ? 'Este cômodo já é uma mesa. Mude os móveis de lugar e ela muda junto.' : can ? `Toque em: ${F[can].name}. A carta já liberou.` : next ? `Próxima carta: ${next.rank} da Cidade, na fase ${next.i + 1}.` : '';
    show(`<div class="card house">${top()}<div class="tabs2">${ROOMS.map((q, i) => `<button class="${i === r ? 'sel' : ''}" data-r="${i}">${q.name} <b>${Casa.ready(i) ? '✓' : `${Casa.count(i)}/${q.items.length}`}</b></button>`).join('')}</div>
<div class="room${done ? ' done' : ''}">${scene(r)}</div><p class="tip" role="status">${tip}</p>
${done ? `<button class="primary" data-play="${R.id}">Jogar na sua ${R.name.toLowerCase()}</button>${all ? '<button class="ghost gold" data-play="casa">Jogar na casa inteira</button>' : ''}<p class="tip">${Casa.today().name}: ${Casa.today().how.trim() || 'sem efeito extra.'}</p>` : next ? `<button class="primary" id="next">Jogar a fase ${next.i + 1}<small>vale a carta ${next.joker ? 'Coringa' : next.rank}</small></button>` : ''}</div>`, {
      '[data-r]': (e) => { Sfx.tap(); room = +e.dataset.r; moving = null; draw(); }, '#next': () => C.start(`c${next.i}`), '[data-play]': (e) => C.start(`h_${e.dataset.play}`), '.it': (e) => touch(e.dataset.it)
    }, 'casa'); fit();
  }
  function touch(id) {
    if (moving) { const a = moving; moving = null; if (a !== id && Casa.swap(a, id)) Sfx.upgrade(); else Sfx.tap(); draw(); return; }
    Sfx.tap(); sheet(id);
  }
  function over(html, on) {
    box.querySelector('.sheet')?.remove(); const e = document.createElement('div'); e.className = 'sheet'; e.setAttribute('role', 'dialog'); e.innerHTML = `<div class="card"><button class="x" aria-label="Fechar">✕</button>${html}</div>`; box.append(e);
    const shut = () => { Sfx.tap(); e.remove(); }; e.onclick = (ev) => { if (ev.target === e) shut(); }; e.querySelector('.x').onclick = shut;
    for (const [s, f] of Object.entries(on)) e.querySelectorAll(s).forEach((b) => { b.onclick = () => f(b); }); return e;
  }
  // Um móvel: que carta libera, que estilo usar e onde ele fica.
  function sheet(id) {
    const q = F[id], c = Casa.cardOf(id), can = have(c.i), use = D().use[id];
    const styles = STYLES.map((p, s) => { const mine = Casa.has(id, s), ok = Casa.may(id, s), cost = Casa.price(s); return `<button class="sty${use === s ? ' sel' : ''}${ok ? '' : ' off'}" data-s="${s}" ${!ok || use === s || (!mine && D().gold < cost) ? 'disabled' : ''}>${artOf(id, s)}<b>${p.name}</b><small>${use === s ? 'Em uso' : mine ? 'Usar' : ok ? `${COIN}${fmt(cost)}` : 'Carta foil'}</small></button>`; }).join('');
    over(`<h1>${q.name}</h1><div class="duo"><div class="mini2">${card(c.i)}</div><div><p>${can ? c.line : `A carta ${c.rank} da Cidade libera este móvel. Ela está na fase ${c.i + 1}.`}</p><p><b>Na mesa</b>${q.does}</p></div></div>
${can ? `<div class="stys">${styles}</div>${D().gold < Casa.PRICE && use == null ? '<p class="tip">Falta ouro. Vença mais fases ou jogue no Difícil.</p>' : ''}${foil(c.i) ? '' : `<p class="tip">O dourado precisa da carta foil: vença a fase ${c.i + 1} no Difícil.</p>`}` : ''}
<div class="row">${can ? '' : `<button class="primary" id="play" ${Casa.open(c.i) ? '' : 'disabled'}>${Casa.open(c.i) ? `Jogar a fase ${c.i + 1}` : `Vença a fase ${c.i} antes`}</button>`}${use != null && !q.floor ? '<button class="ghost" id="mv">Mudar de lugar</button>' : ''}${can && !foil(c.i) ? '<button class="ghost" id="hard">Jogar no Difícil</button>' : ''}</div>`, {
      '#play': () => C.start(`c${c.i}`), '#hard': () => C.start(`c${c.i}h`), '#mv': () => { moving = id; Sfx.tap(); draw(); },
      '.sty': (b) => {
        const s = +b.dataset.s, from = D().gold, was = Casa.ready(room); if (!Casa.build(id, s)) return; Sfx.upgrade(); draw();
        const e = box.querySelector(`[data-it="${id}"]`); e.classList.add('pop2'); if (D().gold < from) roll(box.querySelector('.coins b'), from, D().gold, 700);
        if (!was && Casa.ready(room)) setTimeout(() => { if (e.isConnected) morph(); }, 900);
      }
    });
  }
  // O momento da virada: o cômodo cresce, os flippers sobem e ele vira mesa.
  function morph() {
    const R = ROOMS[room]; Sfx.jackpot();
    screen(`<div class="card house end morph"><h1>${R.name} completa!</h1><div class="room">${scene(room)}</div><p><b>${room ? 'A garagem' : 'A sala'} virou uma mesa de pinball</b>Os móveis ficam onde você colocou. Cada um esconde um diamante.</p><button class="primary" id="go">Jogar na sua ${R.name.toLowerCase()}</button><button class="ghost" id="hm">Voltar para a casa</button></div>`, { '#go': () => C.start(`h_${R.id}`), '#hm': () => { Sfx.tap(); draw(); } }, ''); fit();
    setTimeout(() => { box.querySelector('.morph')?.classList.add('go'); Sfx.table('gate'); }, 500);
  }

  // ---------- Baralho: cada carta é uma fase ----------
  function deck() {
    C.toMenu();
    show(`<div class="card house">${top()}<h1>Cidade</h1><p>Cada carta é uma fase. Vença no Normal para ganhar a carta e no Difícil para ela virar foil.</p><div class="deck">${CARDS.map((c) => `<button data-c="${c.i}" class="${Casa.open(c.i) ? '' : 'far'}${Casa.open(c.i) && !have(c.i) ? ' now' : ''}" aria-label="Carta ${c.joker ? 'Coringa' : c.rank}, fase ${c.i + 1}${have(c.i) ? foil(c.i) ? ', foil' : ', ganha' : Casa.open(c.i) ? ', disponível' : ', bloqueada'}">${card(c.i)}</button>`).join('')}</div></div>`, { '[data-c]': (e) => { Sfx.tap(); detail(+e.dataset.c); } }, 'baralho');
  }
  function detail(i) {
    const c = CARDS[i], q = Casa.PHASES[i], ok = Casa.open(i), got = have(i);
    over(`<h1>${c.joker ? 'Coringa' : `${c.rank} da Cidade`}</h1><div class="big2">${card(i)}</div><p><b>Fase ${i + 1}: ${q.name}</b>${q.how}</p><p class="tip">${c.item ? `Libera: ${F[c.item].name}, na ${ROOMS[Casa.roomOf(c.item)].name.toLowerCase()}.` : 'Libera a roupa de taxista do Coelho.'}</p>
<button class="primary" id="play" ${ok ? '' : 'disabled'}>${ok ? got ? 'Jogar de novo' : 'Jogar' : `Vença a fase ${i} antes`}</button>${got ? `<button class="primary hotbtn" id="hard">Difícil${foil(i) ? '' : '<small>uma bola só, vale a carta foil</small>'}</button>` : ''}${c.joker && got ? `<button class="ghost" id="wear">Roupa de taxista: ${D().wear ? 'sim' : 'não'}</button>` : ''}`, {
      '#play': () => C.start(`c${i}`), '#hard': () => C.start(`c${i}h`), '#wear': () => { D().wear = !D().wear; Casa.save(); Sfx.tap(); detail(i); }
    });
  }

  // ---------- Fim de fase ----------
  function result(S) {
    const q = S.x.q, o = S.x.sum || (S.x.sum = Casa.finish(S)), mesa = q.casa === 'mesa', c = o.card, i = q.card, item = c && c.item, next = !mesa && i < 13 && Casa.open(i + 1);
    if (item) room = Casa.roomOf(item);
    const title = mesa ? S.won ? 'Casa em ordem!' : 'Não foi desta vez' : c ? o.foil ? 'Carta foil!' : c.joker ? 'Você tirou o Coringa!' : 'Nova carta!' : S.won ? 'Fase vencida!' : 'Não foi desta vez';
    const text = c ? o.foil ? (item ? `Liberou a versão dourada: ${F[item].name}.` : 'O Coelho ganhou o quepe dourado.') : item ? `Liberou: ${F[item].name}, na ${ROOMS[room].name.toLowerCase()}.` : 'O Coelho agora usa a roupa de taxista em todas as mesas da casa.' : S.won ? (mesa ? `Você achou os ${S.x.need} diamantes.` : 'Você já tinha esta carta.') : mesa ? `Você achou ${S.x.got} de ${S.x.need} diamantes.` : S.x.why || 'As bolas acabaram.';
    const lose = !S.won, back = c && item ? 'Ver na casa' : mesa ? 'Voltar para a casa' : 'Casa';
    screen(`<div class="card house end">${top()}<h1>${title}</h1>${c ? `<div class="big2 won">${card(c.i, o.foil, true)}</div>` : S.won ? Scene.stars(S.stars, 'big', 0) : ''}<p>${text}</p>${o.gold ? `<div class="earn">${COIN}<b>+${fmt(o.gold)}</b></div>` : ''}
<div class="cta">${lose ? '<button class="primary" id="re">Tentar de novo</button>' : `<button class="primary" id="hm">${back}</button>`}</div><div class="row">${lose ? `<button class="ghost" id="hm">${mesa ? 'Mudar os móveis' : 'Casa'}</button>` : ''}${S.won && next ? '<button class="ghost" id="nx">Próxima fase</button>' : ''}${S.won && !mesa && !q.hard && !foil(i) ? '<button class="ghost" id="hard">Tentar a foil</button>' : ''}${S.won && mesa ? '<button class="ghost" id="re">Jogar de novo</button>' : ''}</div></div>`, {
      '#re': () => C.start(q.id), '#hm': () => { Sfx.tap(); if (mesa) room = q.rooms[0]; home(); }, '#nx': () => C.start(`c${i + 1}`), '#hard': () => C.start(`c${i}h`)
    });
    if (o.gold && !o.seen) { o.seen = true; if (c) Sfx.card(); fly(box.querySelector('.earn'), box.querySelector('.coins'), 9); roll(box.querySelector('.coins b'), o.from, D().gold, 1000); }
  }

  // ---------- Atalhos de teste ----------
  const every = (f) => { for (const c of CARDS) f(c); };
  const furnish = (r) => { for (const id of ROOMS[r].items) { const c = Casa.cardOf(id); D().card[c.i] = 1; if (!Casa.built(id)) { D().own[id] = [c.i % 3]; D().use[id] = c.i % 3; } } room = r; };
  const TOOLS = [
    ['+1.000 de ouro', () => { D().gold += 1000; }], ['Ganhar a próxima carta', () => { const c = CARDS.find((z) => !have(z.i)); if (c) D().card[c.i] = 1; }],
    ['Ganhar as 14 cartas', () => every((c) => { D().card[c.i] = 1; })], ['Ganhar as 14 foil', () => every((c) => { D().card[c.i] = D().foil[c.i] = 1; })],
    ['Mobiliar a sala', () => furnish(0)], ['Mobiliar a casa toda', () => { furnish(1); furnish(0); }], ['Mudar o dia', () => { D().day = (D().day + 1) % 6; }]
  ];
  function tools(msg = '') {
    C.toMenu();
    show(`<div class="card house">${top()}<h1>Atalhos</h1><p>Só para testar. No jogo final, cartas e ouro vêm das fases.</p><div class="opts">${TOOLS.map(([t]) => `<button class="ghost" data-t>${t}</button>`).join('')}</div>${msg ? `<p role="status">${msg}</p>` : ''}<section><h2>Recomeçar</h2><p>Apaga cartas, móveis e ouro deste protótipo. O mapa não muda.</p><button class="ghost" id="zero">Zerar a casa</button></section></div>`, {
      '#zero': (e) => { if (e.dataset.ok) { Casa.reset(); tools('Casa zerada.'); } else { e.dataset.ok = 1; e.textContent = 'Toque de novo para apagar'; } }
    }, 'atalhos');
    box.querySelectorAll('[data-t]').forEach((e, i) => { e.onclick = () => { TOOLS[i][1](); Casa.save(); Sfx.gem(i); tools(i === 6 ? `Hoje: ${Casa.today().name}.` : `Feito: ${TOOLS[i][0].toLowerCase()}.`); }; });
  }
  const back = () => { if (moving) { moving = null; draw(); } else if (box.querySelector('nav [data-go=casa].sel')) K.testing(); else home(); };
  return { home, deck, tools, result, back };
};
