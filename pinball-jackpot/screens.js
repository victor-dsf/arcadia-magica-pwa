// Telas fora da mesa: cinco abas (Jogar, Desafios, Cartas, Loja, Teste) e as telas de fim de fase.
// Nada abre sozinho por cima do jogo: ofertas e prêmios ficam na aba ou no fim da fase.
window.Screens = (C) => {
  const { save, persist, meta, MODES, ACTS, REDUCED } = C, { THEMES, LIST, RARITY } = Cards, { m, RULES, SKINS } = meta;
  const $ = (id) => document.getElementById(id), box = $('modal');
  const fmt = (n) => Math.round(n).toLocaleString('pt-BR'), mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const svg = (d, k = 'ic') => `<svg class="${k}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const COIN = svg('<circle cx="12" cy="12" r="10" fill="#b85c00"/><circle cx="12" cy="11.4" r="8.6" fill="#ffb800"/><circle cx="12" cy="11.4" r="6" fill="#ffe27a"/><path d="M12 8v7" stroke="#d98200" stroke-width="2.6"/>');
  const FIRE = svg('<path d="M12 1c1 5 7 7 7 14a7 7 0 0 1-14 0c0-3 2-4 2.5-7 1.5 1 2 2 2.5 3.5C11.5 9 12.5 5 12 1z" fill="#ff5a1f"/><path d="M12 12c.5 2.5 3 3 3 6a3 3 0 0 1-6 0c0-2.5 2.5-3 3-6z" fill="#ffe27a"/>');
  const SAFE = svg('<rect x="2" y="3" width="20" height="17" rx="3" fill="#64209a"/><rect x="4.5" y="5.5" width="15" height="12" rx="2" fill="#ffb800"/><circle cx="12" cy="11.5" r="4" fill="#fff3c4" stroke="#7a3a00" stroke-width="1.8"/><path d="M12 7.5v8M8 11.5h8" stroke="#7a3a00" stroke-width="1.5"/><path d="M5 20v2.5M19 20v2.5" stroke="#64209a" stroke-width="3"/>');
  const LOCK = svg('<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor"/>', 'lk');
  const PIG = '<svg class="pig" viewBox="0 0 120 96" aria-hidden="true"><g stroke="#8a2450" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M30 78v12h14V80M76 80v10h14V76" fill="#ff8fb4"/><path d="M104 40q10-2 8-12" fill="none"/><path d="M28 24L22 8l20 8z" fill="#ff8fb4"/><ellipse cx="62" cy="50" rx="46" ry="34" fill="#ffaccb"/><ellipse cx="20" cy="54" rx="11" ry="13" fill="#ff8fb4"/><path d="M54 18h22" stroke-width="6"/></g><g fill="#8a2450"><circle cx="17" cy="52" r="2.5"/><circle cx="24" cy="52" r="2.5"/><circle cx="38" cy="40" r="4.5"/></g><path d="M40 28q14-8 26-7" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/></svg>';
  const NAV = [['jogar', 'Jogar', '<path d="M7 4l13 8-13 8z" fill="currentColor"/>'], ['desafios', 'Desafios', '<path d="M7 3h10v5a5 5 0 0 1-10 0zM10.5 13h3v4h-3zM7 17h10v4H7z" fill="currentColor"/><path d="M7 5H3q0 6 5 6M17 5h4q0 6-5 6" fill="none" stroke="currentColor" stroke-width="2"/>'],
    ['cartas', 'Cartas', '<rect x="3" y="6" width="11" height="15" rx="2" fill="currentColor" opacity=".55"/><rect x="9" y="3" width="12" height="16" rx="2" fill="currentColor"/>'], ['loja', 'Loja', '<path d="M3 9l2-6h14l2 6z" fill="currentColor"/><path d="M5 11h14v10H5z" fill="currentColor" opacity=".65"/>'], ['teste', 'Teste', '<path d="M9 3h6v6l5 9q1 3-2 3H6q-3 0-2-3l5-9z" fill="currentColor"/>']];

  function screen(html, on = {}, tab = '') {
    const dot = { desafios: m.vaults > 0, loja: m.pig >= RULES.pigCap };
    box.hidden = false; box.className = tab ? 'modal tabbed' : 'modal'; box.scrollTop = 0;
    box.innerHTML = html + (tab ? `<nav>${NAV.map(([id, n, d]) => `<button data-go="${id}" class="${id === tab ? 'sel' : ''}"${id === tab ? ' aria-current="page"' : ''}>${svg(d)}${n}${dot[id] ? '<i class="dot" aria-label="novidade"></i>' : ''}</button>`).join('')}</nav>` : '');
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

  // ---------- Jogar ----------
  const stageOpen = (i) => save.all || !i || (save.done[i - 1] || 0) >= 6, phaseOpen = (i, p) => stageOpen(i) && (save.all || p <= (save.done[i] || 0));
  const comboName = (k) => k.split(' ').map((q) => { const [t, a] = q.split('+'); return `${MODES[t].name} + ${ACTS.list[a].name}`; }).join(', ');
  const betCost = (x) => RULES.bets.find((b) => b.x === x).cost;
  function home() {
    C.toMenu(); const ev = meta.event(), st = save.stage, open = stageOpen(st), done = save.done[st] || 0, g = STAGES[st];
    if (!phaseOpen(st, save.phase)) save.phase = Math.min(5, open ? done : 0);
    if (m.coins < betCost(m.bet)) m.bet = 1;
    const ph = save.phase, k = LIST[st * 6 + ph], n = save.own[k.i], rec = m.rec[`${st}:${ph}`];
    screen(`<div class="card home">${top()}<h1>Pinball Jackpot</h1>
<div class="themes">${THEMES.map((t, i) => `<button class="${i === st ? 'sel' : ''}" style="--c:${t.color}" aria-label="Estágio ${i + 1}, ${t.name}${stageOpen(i) ? '' : ', bloqueado'}"><img src="${Cards.sprite(i * 6 + 5)}" alt="" />${stageOpen(i) ? '' : LOCK}${t.name}<small>${save.done[i] || 0}/6</small></button>`).join('')}</div>
<p><b>Estágio ${st + 1}: ${THEMES[st].full}</b>${g.mix ? 'Mesas e ações misturadas' : `${MODES[g.table].name} + ${ACTS.list[g.act].name}`}</p>
<div class="path" style="--c:${THEMES[st].color}">${Array.from({ length: 6 }, (_, p) => { const i = st * 6 + p, ok = phaseOpen(st, p); return `<button class="${p === ph ? 'sel ' : ''}${p < done ? 'done' : ''}" ${ok ? '' : 'disabled'} aria-label="${p === 5 ? 'Chefe' : `Fase ${p + 1}`}${ok ? '' : ', bloqueada'}">${save.own[i] ? `<img src="${Cards.sprite(i)}" alt="" />` : ok ? `<span>${p + 1}</span>` : LOCK}<small>${p === 5 ? 'Chefe' : save.own[i] ? p + 1 : ''}</small></button>`; }).join('')}</div>
<p>${open ? `${C.newsOf(st, ph)}\n${n ? `Carta: ${k.name} (${n} cópia${n > 1 ? 's' : ''})` : `Carta ${RARITY[k.rarity].name.toLowerCase()}, ainda não encontrada`}${rec ? `. Recorde: ${fmt(rec)}` : ''}` : `Vença o chefe do estágio ${st} para abrir.`}</p>
${open ? `<div class="bets" role="group" aria-label="Risco da fase">${RULES.bets.map((b) => `<button class="${b.x === m.bet ? 'sel' : ''}" ${m.coins < b.cost ? 'disabled' : ''} aria-pressed="${b.x === m.bet}"><b>×${b.x}</b><small>${b.cost ? `${COIN}${b.cost}` : 'Grátis'}</small></button>`).join('')}</div>
<p class="tip">${m.bet > 1 ? `Vitória paga ×${m.bet}. Derrota custa ${betCost(m.bet)} moedas.` : 'Arrisque moedas e multiplique o prêmio.'}</p>` : ''}
<div class="cta"><button class="primary" id="go" ${open ? '' : 'disabled'}>${open ? `Jogar ${ph === 5 ? 'o chefe' : `fase ${ph + 1}`}` : 'Bloqueado'}${open && m.bet > 1 ? `<small>Risco ×${m.bet}: ${betCost(m.bet)} moedas</small>` : ''}</button></div>
<button class="evline" data-go="desafios">${bar(evBar(ev))}</button></div>`, {
      '.themes button': (_, i) => { save.stage = i; save.phase = Math.min(5, save.done[i] || 0); persist(); Sfx.tap(); home(); },
      '.path button': (_, i) => { save.phase = i; persist(); Sfx.tap(); home(); },
      '.bets button': (_, i) => { m.bet = RULES.bets[i].x; persist(); Sfx.gem(i * 3); home(); },
      '#go': () => C.start()
    }, 'jogar');
  }
  const leftTxt = (n) => (n === 1 ? 'termina hoje' : `faltam ${n} dias`);
  const evBar = (ev) => { const lo = ev.got ? ev.marks[ev.got - 1].at : 0, k = ev.next ? (ev.pts - lo) / (ev.next.at - lo) : 1; return { name: `${ev.name}, ${leftTxt(ev.left)}`, txt: ev.next ? `${ev.pts}/${ev.next.at}` : 'Completo', a: k, b: k }; };

  // ---------- Desafios ----------
  function challenges() {
    C.toMenu(); const ev = meta.event(), L = meta.missions(), gift = meta.nextGift(), lv = Math.min(3, m.streak);
    const prize = (k) => (k.skin ? `<img src="${C.ballPic(ev.skin)}" alt="Bola ${SKINS[ev.skin].name}" />` : k.vault ? SAFE : COIN);
    screen(`<div class="card">${top()}<h1>Desafios</h1>
${m.vaults ? `<button class="primary" id="vault">Abrir Cofre Secreto (${m.vaults})</button>` : ''}
<section><h2>${ev.name}<small>${leftTxt(ev.left)}</small></h2><p>${ev.how} O risco multiplica.</p>${bar({ ...evBar(ev), name: ev.next ? 'Próximo prêmio' : 'Todos os prêmios ganhos' })}
<ol class="marks">${ev.marks.map((k, i) => `<li class="${i < ev.got ? 'done' : ''}">${prize(k)}<span>${k.skin ? 'Bola' : k.vault ? 'Cofre' : k.coins}</span><small>${i < ev.got ? 'Ganho' : k.at}</small></li>`).join('')}</ol></section>
<section><h2>Missões de hoje<small>as três dão um Cofre</small></h2>${L.map((q) => bar({ name: `${q.t} (+${q.pay})`, txt: q.done ? 'Feito' : q.n > 999 ? `${Math.floor(q.at / 1000)}/${q.n / 1000} mil` : `${q.at}/${q.n}`, a: q.at / q.n, b: q.at / q.n })).join('')}</section>
<section><h2>Sequência: ${m.streak}<small>recorde ${m.best}</small></h2><div class="steps">${[1, 2, 3].map((i) => `<div class="${lv >= i ? 'on' : ''}">${FIRE}<b>${i === 3 ? '3 ou mais' : i}</b><small>Cofre ${Math.round(RULES.streakFill[i] * 100)}% cheio</small></div>`).join('')}</div>
<p>Cada vitória seguida melhora o começo da fase. Perder zera. Próximo Cofre Secreto na ${gift}ª.</p></section></div>`, { '#vault': () => vault(challenges) }, 'desafios');
  }

  // ---------- Cofre Secreto ----------
  const FACES = [['#c0763a', '#ffd9b0'], ['#8fa3c8', '#f4f7ff'], ['#e09a00', '#fff3b0']];
  const symbol = (k) => `<svg viewBox="0 0 40 40" aria-hidden="true">${k === 2 ? '<path d="M6 30L4 11l9 7 7-12 7 12 9-7-2 19z" fill="#ffd23f" stroke="#7a3a00" stroke-width="3" stroke-linejoin="round"/>' : k === 1 ? '<path d="M10 9h20l7 9-17 17L3 18z" fill="#6ad4ff" stroke="#14406e" stroke-width="3" stroke-linejoin="round"/><path d="M3 18h34M14 18l6 17 6-17" fill="none" stroke="#14406e" stroke-width="2"/>' : '<circle cx="20" cy="20" r="14" fill="#ffb27a" stroke="#6e3209" stroke-width="3"/><path d="M20 13v14" stroke="#6e3209" stroke-width="4"/>'}</svg>`;
  function vault(back) {
    const deal = meta.dealVault(); if (!deal) return back(); const seen = [0, 0, 0]; let over = false; const names = ['moeda', 'diamante', 'coroa'];
    screen(`<div class="card vault">${top()}<h1>Cofre Secreto</h1><p id="msg" aria-live="polite">Abra as portas. Três símbolos iguais levam o prêmio.</p>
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
  const owned = () => Object.values(save.own).filter(Boolean).length;
  function album(theme = save.stage) {
    C.toMenu();
    screen(`<div class="card"><h1>Coleção ${owned()}/${LIST.length}</h1><div class="themes">${THEMES.map((t, i) => `<button class="${i === theme ? 'sel' : ''}" style="--c:${t.color}">${t.name}</button>`).join('')}</div>
<div class="grid">${LIST.filter((k) => k.theme === theme).map((k) => { const n = C.level(k.i); return `<button class="cc mini${n ? '' : ' miss'}${save.eq === k.i ? ' eq' : ''}" data-i="${k.i}" ${n ? '' : 'disabled'} aria-label="${n ? k.name : 'Carta não encontrada'}">${n ? Cards.face(k.i, n) : Cards.back(theme)}</button>`; }).join('')}</div></div>`, {
      '.themes button': (_, i) => { Sfx.tap(); album(i); }, '.grid button': (e) => detail(+e.dataset.i)
    }, 'cartas');
  }
  function detail(i) {
    const n = save.own[i], lv = C.level(i); Sfx.card();
    screen(`<div class="pack"><div class="cc zoom tilt">${Cards.face(i, lv)}</div><p>${lv < 3 ? `${n} cópia${n > 1 ? 's' : ''}. Próximo nível com ${lv === 1 ? 2 : 4}.` : `Nível máximo, ${n} cópias`}</p>
<div class="card"><button class="primary" id="eq">${save.eq === i ? 'Em uso' : 'Usar este poder'}</button><button class="ghost" id="bk">Voltar</button></div></div>`, {
      '#eq': () => { save.eq = i; persist(); Sfx.upgrade(); album(LIST[i].theme); }, '#bk': () => album(LIST[i].theme)
    });
    const e = box.querySelector('.tilt'); e.style.touchAction = 'none';   // inclina com o dedo e move o brilho
    e.onpointermove = (ev) => { const q = e.getBoundingClientRect(), x = (ev.clientX - q.left) / q.width, y = (ev.clientY - q.top) / q.height; e.style.setProperty('--px', x * 100); if (!REDUCED) e.style.transform = `perspective(700px) rotateY(${(x - 0.5) * 26}deg) rotateX(${(0.5 - y) * 22}deg)`; };
    e.onpointerleave = () => { e.style.transform = ''; };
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
    screen(`<div class="card vault"><div class="full">${PIG}</div><h1>${fmt(m.pig)} moedas</h1><p><b>Compra simulada</b>Nada será cobrado. Este botão só registra se você abriria o cofrinho por ${RULES.pigPrice}.</p><button class="primary" id="yes">Simular compra</button><button class="ghost" id="no">Agora não</button></div>`, {
      '#yes': () => { const from = m.coins, src = box.querySelector('.pig').getBoundingClientRect(); meta.breakPig(); Sfx.jackpot(); shop(); fly({ getBoundingClientRect: () => src }, box.querySelector('.coins'), 16); roll(box.querySelector('.coins b'), from, m.coins, 1400); }, '#no': () => shop()
    });
  }

  // ---------- Fim de fase ----------
  // Uma única oferta por fase, só quando há algo a perder. Os números são os da partida.
  function offer(S) {
    const left = Math.max(1, Math.round((1 - S.fill) * 100)), n = m.streak, near = S.fill >= 0.6, guard = RULES.guard(n), online = navigator.onLine; meta.log('viu_oferta'); persist(); Sfx.tension(2);
    screen(`<div class="card end">${top()}<h1>${near ? `Faltaram só ${left}%!` : 'Última bola perdida'}</h1>${bar({ name: `Cofre ${S.act + 1} de ${S.rounds}`, txt: `${100 - left}%`, a: 0, b: 1 - left / 100 })}
<p>${[n >= 2 ? `Sequência de ${n} vitórias em jogo.` : '', S.bet > 1 ? `Risco ×${S.bet} em jogo.` : ''].filter(Boolean).join(' ') || 'Você continua de onde parou.'}</p>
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
    const won = S.won, v = save.votes, key = S.key, c = S.card, k = c && LIST[c.i], isLab = S.lab, last = S.stage === 4 && S.phase === 5, left = S.rounds - S.act, q = S.sum;
    const title = c ? (!c.was ? 'Nova carta!' : c.now > c.was ? `Subiu para o nível ${c.now}!` : k.name) : isLab && S.caught ? 'Carta conquistada!' : won ? 'A carta escapou' : left === 1 && S.fill >= 0.6 ? 'Quase lá!' : 'Não foi desta vez';
    const text = c ? (c.n > 1 ? 'Mega Jackpot: valeu por duas cópias.' : c.now < 3 ? `${save.own[c.i]} cópia${save.own[c.i] > 1 ? 's' : ''}. Próximo nível com ${c.now === 1 ? 2 : 4}.` : 'Nível máximo.')
      : isLab ? comboName(key) : won ? 'Fase vencida. Se voltar, a carta estará mais fácil.' : `Faltou abrir ${left} cofre${left > 1 ? 's' : ''}.`;
    const next = won && !isLab && !last, boss = won && S.boss, bet = m.coins >= betCost(m.bet) ? m.bet : 1;
    const streak = q && (q.streak.kept ? `Sequência de ${m.streak} guardada` : won ? `Sequência: ${m.streak}` : q.streak.was > 1 ? `A sequência de ${q.streak.was} acabou` : '');
    screen(`<div class="card end">${q ? top() : ''}<h1>${title}</h1>${c ? `<div class="cc zoom won g${RARITY[k.rarity].id}">${Cards.face(c.i, c.now)}</div>` : ''}<p>${boss ? `<b>Estágio ${S.stage + 1} completo!</b>` : ''}${text}\n${fmt(S.score)} pontos${q && q.record ? ', novo recorde' : ''}</p>
${q ? `<div class="earn">${COIN}<b>+${fmt(q.coins)}</b><small>${[q.bet > 1 ? `Risco ×${q.bet}` : S.bet > 1 && !won ? 'Risco perdido' : '', q.bonus ? `bônus de ${Math.round(q.bonus * 100)}%` : ''].filter(Boolean).join(', ')}${streak ? `<br />${streak}` : ''}</small></div>${q.bars.slice(0, 3).map(bar).join('')}${q.notes.length ? `<ul class="notes">${q.notes.map((n) => `<li>${n}</li>`).join('')}</ul>` : ''}` : ''}
<div class="cta">${q && m.vaults ? `<button class="ghost gold" id="vault">Abrir Cofre Secreto (${m.vaults})</button>` : ''}<button class="primary" id="go">${next ? (boss ? 'Próximo estágio' : 'Próxima fase') : 'Jogar de novo'}${!isLab && bet > 1 ? `<small>Risco ×${bet}: ${betCost(bet)} moedas</small>` : ''}</button></div>
<div class="row">${next ? `<button class="ghost" id="re">${c ? 'Repetir a fase' : 'Tentar a carta de novo'}</button>` : ''}<button class="ghost" id="hm">${isLab ? 'Laboratório' : 'Mapa'}</button></div>
<div class="row vote" role="group" aria-label="O que achou desta combinação?"><button class="ghost">Chata</button><button class="ghost">Mais ou menos</button><button class="ghost">Divertida</button></div></div>`, {
      '#go': () => { if (next) { if (boss) { save.stage++; save.phase = 0; } else save.phase++; persist(); } C.start(isLab); }, '#re': () => C.start(), '#hm': () => (isLab ? lab() : home()), '#vault': () => vault(() => { S.sum = { ...q, bars: q.bars.map((z) => ({ ...z, a: z.b })), seen: true }; result(S); }),
      '.vote button': (e, i) => { if (box.querySelector('.vote .sel')) return; e.classList.add('sel'); (v[key] = v[key] || [0, 0, 0])[i]++; persist(); Sfx.tap(); }
    });
    if (q && !q.seen) { if (c) Sfx.card(); const e = box.querySelector('.coins b'); if (q.coins) fly(box.querySelector('.earn'), box.querySelector('.coins'), Math.min(14, 4 + Math.floor(q.coins / 40))); roll(e, q.from, m.coins, 1000); roll(box.querySelector('.earn b'), 0, q.coins, 500, '+'); }
  }

  // ---------- Teste ----------
  let install = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install = e; });
  const soundLabel = () => `Som: ${Sfx.isMuted() ? 'desligado' : 'ligado'}`;
  const LOGS = { risco1: 'Fases sem risco', risco2: 'Fases com risco ×2', risco5: 'Fases com risco ×5', viu_oferta: 'Viu a oferta de bola extra', bola_moedas: 'Pagou com moedas', bola_anuncio: 'Viu o anúncio', guardou: 'Guardou a sequência', viu_cofrinho: 'Tocou no cofrinho', cofrinho: 'Simulou a compra', bolas: 'Bolas compradas' };
  const stats = () => [...new Set(save.runs.map((x) => x.k))].map((k) => {
    const q = save.runs.filter((x) => x.k === k), t = q.map((x) => x.s).sort((a, b) => a - b), v = save.votes[k] || [0, 0, 0];
    return `${comboName(k)}: ${q.length}x, ${mmss(t[t.length >> 1])}, ${Math.round(q.filter((x) => x.v).length / q.length * 100)}% vitórias. Votos: ${v[2]} divertida, ${v[1]} mais ou menos, ${v[0]} chata`;
  }).concat(Object.entries(LOGS).filter(([k]) => m.log[k]).map(([k, t]) => `${t}: ${m.log[k]}`)).join('\n') || 'Jogue uma fase para ver os números.';
  function testing(msg = '') {
    C.toMenu(); const TOOLS = [['Avançar 1 dia', () => { m.shift++; meta.refresh(); }], ['+500 moedas', () => { m.coins += 500; }], ['Encher o cofrinho', () => { m.pig = RULES.pigCap; }], ['+1 Cofre Secreto', () => { m.vaults++; }], ['+1 na sequência', () => { m.streak++; m.best = Math.max(m.best, m.streak); }], [save.all ? 'Bloquear fases' : 'Liberar todas as fases', () => { save.all = !save.all; }]];
    screen(`<div class="card">${top()}<h1>Teste</h1><section><h2>Atalhos</h2><p>Para ver em minutos o que levaria dias.</p><div class="opts" id="tools">${TOOLS.map(([t]) => `<button class="ghost">${t}</button>`).join('')}</div>${msg ? `<p role="status">${msg}</p>` : ''}</section>
<section><h2>Jogo</h2><div class="opts"><button class="ghost" id="lab">Laboratório</button><button class="ghost" id="snd">${soundLabel()}</button>${install ? '<button class="ghost" id="inst">Instalar no celular</button>' : ''}</div></section>
<section><h2>Seus dados</h2><p>${stats()}</p><div class="row"><button class="ghost" id="cp">Copiar dados</button><button class="ghost" id="zero">Zerar progresso</button></div></section></div>`, {
      '#tools button': (_, i) => { TOOLS[i][1](); persist(); Sfx.gem(i); const e = meta.event(); testing(i ? 'Feito.' : `Dia avançado. ${e.name}, ${leftTxt(e.left)}. Missões trocadas.`); },
      '#lab': () => lab(), '#snd': (e) => { Sfx.toggleMute(); e.textContent = soundLabel(); }, '#inst': () => { install.prompt(); install = null; testing(); },
      '#cp': async (e) => { const t = JSON.stringify({ runs: save.runs, votes: save.votes, meta: { ...m.log, moedas: m.coins, melhor: m.best } }); try { await navigator.clipboard.writeText(t); e.textContent = 'Copiado'; } catch (_) { e.closest('section').querySelector('p').textContent = t; } },
      '#zero': (e) => { if (e.dataset.ok) C.wipe(); else { e.dataset.ok = 1; e.textContent = 'Toque de novo para apagar tudo'; } }
    }, 'teste');
  }
  // Qualquer mesa com qualquer ação, para descobrir quais pares divertem.
  function lab() {
    C.toMenu(); const [t, a] = save.lab, opt = (o, sel) => Object.values(o).map((q) => `<button class="ghost${q.id === sel ? ' sel' : ''}" data-id="${q.id}">${q.name}</button>`).join('');
    screen(`<div class="card"><h1>Laboratório</h1><p>Combine uma mesa com uma ação. Aqui não há moedas, sequência nem carta para a coleção.</p>
<p><b>Mesa</b>${MODES[t].hint}</p><div class="opts" id="om">${opt(MODES, t)}</div><p><b>Ação</b>${ACTS.list[a].how}</p><div class="opts" id="oa">${opt(ACTS.list, a)}</div>
<button class="primary" id="go">Testar</button></div>`, {
      '#om button': (e) => { save.lab = [e.dataset.id, a]; persist(); Sfx.tap(); lab(); }, '#oa button': (e) => { save.lab = [t, e.dataset.id]; persist(); Sfx.tap(); lab(); }, '#go': () => C.start(true)
    }, 'teste');
  }
  function pause(S, hint) {
    const lose = !S.lab && S.launched && (m.streak > 0 || S.bet > 1);
    screen(`<div class="card"><h1>Pausado</h1><p>${hint}</p><button class="primary" id="go">Continuar</button><div class="row"><button class="ghost" id="hm">Sair</button><button class="ghost" id="snd">${soundLabel()}</button></div>${lose ? `<p class="tip">Sair conta como derrota${m.streak > 0 ? ` e zera a sequência de ${m.streak}` : ''}.</p>` : ''}</div>`, {
      '#go': () => C.resume(), '#hm': () => C.quit(), '#snd': (e) => { Sfx.toggleMute(); e.textContent = soundLabel(); }
    });
  }
  // Voltar do Android: fecha a camada atual. Só sai do jogo a partir da aba Jogar.
  function back(mode) {
    if (mode === 'play' || box.querySelector('.vault .doors') || mode === 'offer') return true;
    if (mode === 'pause') { C.resume(); return true; }
    if (box.querySelector('nav [data-go=jogar].sel')) return false;
    home(); return true;
  }
  const GO = { jogar: home, desafios: challenges, cartas: () => album(), loja: () => shop(), teste: () => testing() };
  return { home, challenges, album, detail, shop, testing, lab, pause, offer, result, vault, back, fmt, hide() { box.hidden = true; } };
};
