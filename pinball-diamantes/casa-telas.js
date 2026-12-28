// Telas das casas: comprar, mobiliar, mudar de lugar, a virada para mesa e o fim da partida. As regras estão em casa.js.
window.CasaTelas = (C, K) => {
  const { screen, box, fmt, roll, fly, top, COIN, LOCK } = K, { HOUSES, F, STYLES, V } = Casa, { THEMES } = Cards, D = Casa.D, m = C.meta.m;
  let cur = 0, moving = null;   // cur: casa na tela. moving: móvel escolhido para trocar de lugar
  const artOf = (id, s) => `<img src="${Casa.pic(id, s, true)}" alt="" draggable="false" />`, cost = (n) => `${COIN}${fmt(n)}`;

  // ---------- Casa ----------
  function piece(id, sale) {
    const q = F[id], [x, y] = Casa.where(id), s = D().use[id], have = s != null, pos = `left:${x - q.w / 2}px;top:${y - q.h / 2}px;width:${q.w}px;height:${q.h}px`;
    return `<button class="it ${have ? 'mine' : sale ? 'can' : 'shut'}${moving === id ? ' moving' : ''}${s === 3 ? ' lux' : ''}" data-it="${id}" ${sale || have ? '' : 'disabled'} style="${pos}" aria-label="${have ? `${q.name}, ${STYLES[s].name}` : `${q.name}, ${fmt(Casa.price(id))} moedas`}"><img src="${Casa.pic(id, s ?? 0, true)}" alt="" draggable="false" />${!have && sale ? `<em>${cost(Casa.price(id))}</em>` : ''}</button>`;
  }
  const scene = (h, sale) => `<div class="rin"><img class="rbg" src="${Casa.back(h)}" alt="" />${[...HOUSES[h].items].sort((a, b) => (F[b].floor ? 1 : 0) - (F[a].floor ? 1 : 0)).map((id) => piece(id, sale)).join('')}<div class="rab" style="left:${V[0]}px;top:${V[1]}px"><img src="${K.hero()}" alt="" /><img class="ring" src="./assets/vault-ring.png" alt="" /></div><img class="fl l" src="./assets/flipper-gold.png" alt="" /><img class="fl r" src="./assets/flipper-gold.png" alt="" /></div>`;
  const fit = () => { const e = box.querySelector('.room'); if (e) e.style.setProperty('--k', e.clientWidth / 400); }; addEventListener('resize', fit);
  // Sem escolha, abre a primeira casa que ainda tem o que comprar.
  function home(h) { C.toMenu(); const g = Casa.goal(); cur = h ?? (g && !Casa.ready(cur) ? g.h : cur); moving = null; draw(); }
  function draw() {
    const h = cur, H = HOUSES[h], open = Casa.open(h), mine = Casa.mine(h), done = Casa.ready(h), n = Casa.count(h), best = D().best[h];
    const next = H.items.filter((id) => !Casa.built(id)).sort((a, b) => Casa.price(a) - Casa.price(b))[0], lack = (v) => v - m.coins;
    const tip = moving ? `Toque em outro móvel para trocar de lugar com: ${F[moving].name}.` : !open ? `Vença a fase final do estágio ${THEMES[h - 1].name} para abrir.` : !mine ? `Compre a casa e depois mobilie: 7 móveis de ${fmt(H.piece)}.`
      : done ? best ? `Seu recorde: ${best} diamantes.` : 'Casa pronta. Mude os móveis de lugar e a mesa muda junto.' : lack(H.piece) > 0 ? `Faltam ${fmt(lack(H.piece))} moedas para o próximo móvel.` : `Toque no móvel que você quer comprar. Faltam ${7 - n}.`;
    const act = !open ? '<button class="ghost" id="map">Ver o mapa</button>' : !mine ? lack(H.price) > 0 ? `<button class="primary" id="map">Faltam ${fmt(lack(H.price))} moedas<small>ganhe jogando as fases</small></button>` : `<button class="primary" id="buy">Comprar a casa<small>${fmt(H.price)} moedas</small></button>`
      : done ? '<button class="primary" id="play">Jogar na sua casa</button>' : `<button class="${lack(H.piece) > 0 ? 'primary' : 'ghost'}" id="map">Jogar fases<small>para ganhar moedas</small></button>`;
    screen(`<div class="card house">${top()}<div class="jump" role="group" aria-label="Escolher a casa">${HOUSES.map((_, i) => `<button data-h="${i}" class="${i === h ? 'sel' : ''}" style="--c:${THEMES[i].color}" aria-label="${HOUSES[i].name}">${Casa.open(i) ? '' : LOCK}${THEMES[i].name}${Casa.ready(i) ? ' ✓' : ''}</button>`).join('')}</div>
<h2 class="hname">${H.name}<small>${!open ? 'Fechada' : !mine ? 'À venda' : done ? 'Pronta' : `${n} de 7 móveis`}</small></h2><div class="room${mine ? '' : ' empty'}${open ? '' : ' closed'}">${scene(h, mine)}${open ? '' : LOCK}</div><p class="tip" role="status">${tip}</p>${act}</div>`, {
      '[data-h]': (e) => { Sfx.tap(); cur = +e.dataset.h; moving = null; draw(); }, '#map': () => { Sfx.tap(); K.map(); }, '#play': () => C.start(`h_${h}`), '.it': (e) => touch(e.dataset.it),
      '#buy': () => { const from = m.coins; if (!Casa.buy(h)) return; Sfx.jackpot(); draw(); paid(from); }
    }, 'casa'); fit();
  }
  const paid = (from) => roll(box.querySelector('.coins b'), from, m.coins, 700);
  function touch(id) {
    if (moving) { const a = moving; moving = null; if (a !== id && Casa.built(id) && Casa.swap(a, id)) Sfx.upgrade(); else Sfx.tap(); draw(); return; }
    Sfx.tap(); sheet(id);
  }
  function over(html, on) {
    box.querySelector('.sheet')?.remove(); const e = document.createElement('div'); e.className = 'sheet'; e.setAttribute('role', 'dialog'); e.innerHTML = `<div class="card"><button class="x" aria-label="Fechar">✕</button>${html}</div>`; box.append(e);
    const shut = () => { Sfx.tap(); e.remove(); }; e.onclick = (ev) => { if (ev.target === e) shut(); }; e.querySelector('.x').onclick = shut;
    for (const [s, f] of Object.entries(on)) e.querySelectorAll(s).forEach((b) => { b.onclick = () => f(b); });
  }
  // Um móvel: o que ele faz na mesa, que estilo usar e onde ele fica.
  function sheet(id) {
    const q = F[id], use = D().use[id], h = Casa.houseOf(id), poor = use == null && m.coins < Casa.price(id);
    over(`<h1>${q.name}</h1><p><b>Na mesa</b>${q.does}</p><div class="stys">${STYLES.map((p, s) => { const mine = Casa.has(id, s), c = Casa.price(id, s); return `<button class="sty${use === s ? ' sel' : ''}" data-s="${s}" ${use === s || (!mine && m.coins < c) ? 'disabled' : ''}>${artOf(id, s)}<b>${p.name}</b><small>${use === s ? 'Em uso' : mine ? 'Usar' : cost(c)}</small></button>`; }).join('')}</div>
<p class="tip">${poor ? `Faltam ${fmt(Casa.price(id) - m.coins)} moedas.` : 'O estilo muda só a aparência.'}</p>${use != null && !q.floor ? '<button class="ghost" id="mv">Mudar de lugar</button>' : ''}`, {
      '#mv': () => { moving = id; Sfx.tap(); draw(); },
      '.sty': (b) => {
        const from = m.coins, was = Casa.ready(h); if (!Casa.build(id, +b.dataset.s)) return; Sfx.upgrade(); draw();
        const e = box.querySelector(`[data-it="${id}"]`); e.classList.add('pop2'); if (m.coins < from) paid(from);
        if (!was && Casa.ready(h)) setTimeout(() => { if (e.isConnected) morph(); }, 900);
      }
    });
  }
  // O momento da virada: a casa cresce, os flippers sobem e ela vira mesa.
  function morph() {
    Sfx.jackpot();
    screen(`<div class="card house end morph"><h1>Casa pronta!</h1><div class="room">${scene(cur, false)}</div><p><b>Ela virou uma mesa de pinball</b>Os móveis ficam onde você colocou. Jogue pelo recorde.</p><button class="primary" id="go">Jogar na sua casa</button><button class="ghost" id="hm">Voltar para a casa</button></div>`, { '#go': () => C.start(`h_${cur}`), '#hm': () => { Sfx.tap(); draw(); } }, ''); fit();
    setTimeout(() => { box.querySelector('.morph')?.classList.add('go'); Sfx.table('gate'); }, 500);
  }

  // ---------- Fim da partida ----------
  function result(S) {
    const q = S.x.q, o = S.x.sum || (S.x.sum = Casa.finish(S)), v = C.save.votes, key = S.key;
    screen(`<div class="card house end">${top()}<h1>${o.record ? 'Novo recorde!' : 'Fim de jogo'}</h1><div class="tally">${Gems.svg(3)}<b>${o.n}</b></div><p><b>Você chegou à rodada ${o.round}</b>${q.demo ? 'Partida de teste: não vale recorde nem moedas.' : o.record ? o.best ? `O recorde era ${o.best}.` : 'Primeiro recorde desta casa.' : o.best ? `Seu recorde é ${o.best}.` : 'Ainda sem recorde nesta casa.'}</p>${o.coins ? `<div class="earn">${COIN}<b>+${fmt(o.coins)}</b></div>` : ''}
<div class="cta"><button class="primary" id="re">Jogar de novo</button></div><button class="ghost" id="hm">${q.demo ? 'Voltar aos testes' : 'Mudar os móveis'}</button><div class="row vote" role="group" aria-label="O que achou desta mesa?"><button class="ghost">Chata</button><button class="ghost">Mais ou menos</button><button class="ghost">Divertida</button></div></div>`, {
      '#re': () => C.start(q.id), '#hm': () => { Sfx.tap(); leave(q); },
      '.vote button': (e, i) => { if (box.querySelector('.vote .sel')) return; e.classList.add('sel'); (v[key] = v[key] || [0, 0, 0])[i]++; C.persist(); Sfx.tap(); }
    });
    if (o.coins && !o.seen) { fly(box.querySelector('.earn'), box.querySelector('.coins'), 9); roll(box.querySelector('.coins b'), o.from, m.coins, 1000); } o.seen = true;
  }
  const leave = (q) => (q.demo ? K.testing() : home(q.house));
  const back = () => { if (!moving) return false; moving = null; draw(); return true; };

  // ---------- Fim de fase e aba Teste ----------
  // Uma linha no fim de cada fase: quanto falta para a próxima compra.
  function nudge() { const g = Casa.goal(); if (!g) return ''; const lack = g.cost - m.coins, k = Math.min(1, m.coins / g.cost); return `<button class="nudge" id="nudge">${g.id ? artOf(g.id, 0) : '<img src="./assets/nav-casa.svg" alt="" />'}<span><b>${g.name}</b>${lack > 0 ? `Faltam ${fmt(lack)} moedas` : 'Você já pode comprar'}<i style="--b:${k}"></i></span></button>`; }
  const TOOLS = [
    ['+5.000 moedas', () => { m.coins += 5000; }, 'Moedas somadas.'], ['Pôr as 5 casas à venda', () => { D().free = true; }, 'As 5 casas estão à venda, sem depender do mapa.'],
    ['Mobiliar as 5 casas', () => { D().free = true; HOUSES.forEach((_, h) => Casa.furnish(h)); }, 'As 5 casas estão prontas na aba Casa.'], ['Zerar as casas', () => { Casa.reset(); }, 'Casas zeradas. As moedas continuam.']
  ];
  const tools = () => `<section><h2>Casas</h2><p>Jogue agora numa casa pronta, sem comprar nada. Não muda o seu progresso.</p><div class="opts five">${THEMES.map((t, i) => `<button class="ghost" data-demo="t_${i}">${t.name}</button>`).join('')}</div><p>Para testar as compras na aba Casa:</p><div class="opts" id="htools">${TOOLS.map(([t]) => `<button class="ghost">${t}</button>`).join('')}</div></section>`;
  const toolsOn = (say) => ({ '[data-demo]': (e) => C.start(e.dataset.demo), '#htools button': (_, i) => { TOOLS[i][1](); Casa.save(); say(TOOLS[i][2]); } });
  return { home, result, leave, back, nudge, tools, toolsOn };
};
