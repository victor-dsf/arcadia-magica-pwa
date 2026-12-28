// Casa com planta fixa: a mesa é desenhada por nós e o jogador só muda a aparência (móveis, parede, piso e janela).
// Por enquanto só a Casa da Cidade usa este formato; as outras seguem as regras antigas de casa.js. Aqui ficam planta, decoração e regras dos pedidos.
window.Planta = (() => {
  const flat = (y) => 10 + (y - 10) / 1.18, INK = '#24073d';   // flat: de medida de tela para a medida das mesas de levels.js
  // at: centro de cada móvel. v: personagem. stairs: entrada da escada (rampa), que leva ao flipper do alto. first: pedidos das duas primeiras rodadas, que ensinam a mesa.
  const PLANS = { 0: {
    v: [212, 318], stairs: [104, 462],
    at: { lustre: [204, 92], quadro: [296, 128], tv: [112, 264], abajur: [292, 304], estante: [96, 132], sofa: [322, 424], tapete: [196, 456] },
    ramp: [[104, 462], [62, 380], [30, 290], [24, 170], [52, 74], [140, 32], [250, 30], [330, 54], [358, 136]],
    kick: { sofa: 170, abajur: 120, tv: 130, quadro: 180, lustre: 260 },   // rebote mais curto que o do móvel comum: a bola volta logo para os flippers
    first: [['abajur', 'tv', 'sofa'], ['escada', 'lustre', 'quadro', 'estante']],
    table: { w: [[[390, flat(178)], [366, flat(209)]]], F: [[364, flat(221), -1, 50]], S: 2 },
    does: { lustre: 'Balança no alto. Mire nele do sofá ou do flipper do alto.', quadro: 'Fica no alto, à direita. É por ele que se sai da passagem secreta.', tv: 'Dois acertos para ligar.', abajur: 'Um acerto acende.', estante: 'Atendido o pedido, ela abre uma passagem secreta.', sofa: 'Segura a bola: mire e toque para lançar. Depois a mola descansa.', tapete: 'Passou por cima, a bola voa de volta.' },
    how: 'O personagem pede, você acerta o que acender. Atendeu todos, começa a festa: tudo vale diamante.'
  } };
  for (const P of Object.values(PLANS)) P.table.R = P.ramp.map(([x, y]) => [x, flat(y)]);
  const NAMES = { escada: 'Escada' };

  // ---------- Decoração: só aparência ----------
  const DECO = {
    wall: { name: 'Parede', price: 200, list: [
      { name: 'Losangos', c: ['#1c4f63', '#2c6f78'], pat: '<path d="M20 8L26 17L20 26L14 17ZM0 31L6 40L0 49M40 31L34 40L40 49" fill="#fff" opacity=".055"/>' },
      { name: 'Folhas', c: ['#1d4f36', '#2f7550'], pat: '<path d="M20 6Q32 18 20 34Q8 18 20 6ZM0 28Q10 38 0 50M40 28Q30 38 40 50" fill="#d8ffb8" opacity=".09"/>' },
      { name: 'Listras', c: ['#5a1f3c', '#7e3350'], pat: '<path d="M0 0H12V46H0ZM20 0H23V46H20Z" fill="#ffd0a0" opacity=".09"/>' },
      { name: 'Estrelas', c: ['#2a2468', '#473a92'], pat: '<path d="M20 8L23 17L32 17L25 23L28 32L20 26L12 32L15 23L8 17L17 17Z" fill="#ffe9a0" opacity=".12"/>' }] },
    floor: { name: 'Piso', price: 200, list: [
      { name: 'Tábua', c: ['#7a4a2c', '#4a2917'], draw: '<path d="M0 424H400M0 462H400M0 510H400M0 570H400M0 644H400M90 396V424M250 396V424M40 424V462M180 424V462M330 424V462M110 462V510M280 462V510M60 510V570M210 510V570M350 510V570M150 570V644M300 570V644" fill="none" stroke="#2c1509" stroke-width="2" opacity=".55"/>' },
      { name: 'Xadrez', c: ['#4c5a78', '#28324c'], draw: `<g fill="#fff" opacity=".09">${Array.from({ length: 36 }, (_, i) => `<rect x="${(i % 4) * 100 + (Math.floor(i / 4) % 2) * 50}" y="${396 + Math.floor(i / 4) * 40}" width="50" height="40"/>`).join('')}</g>` },
      { name: 'Taco', c: ['#8a5a30', '#54331a'], draw: `<path d="${Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => `M${c * 50 - 25} ${396 + r * 40}l25 20l25 -20`).join('')).join('')}" fill="none" stroke="#2f1a0a" stroke-width="2.4" opacity=".5"/>` },
      { name: 'Carpete', c: ['#5b2a6e', '#331244'], draw: `<g fill="#ffb8f0" opacity=".13">${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i % 8) * 54 + (Math.floor(i / 8) % 2) * 27}" cy="${416 + Math.floor(i / 8) * 42}" r="6"/>`).join('')}</g>` }] },
    win: { name: 'Janela', price: 150, list: [
      { name: 'Noite', c: ['#1c1c5c', '#3b3a92'], b: '#171a4e', l: '#ffd977', x: '<circle cx="238" cy="58" r="12" fill="#ffeab0"/>' },
      { name: 'Pôr do sol', c: ['#c2487a', '#ffb35c'], b: '#5a2358', l: '#ffe9a0', x: '<circle cx="200" cy="112" r="24" fill="#fff0b0"/>' },
      { name: 'Chuva', c: ['#33475e', '#5f7a90'], b: '#22303f', l: '#ffd977', x: `<path d="${Array.from({ length: 30 }, (_, i) => `M${136 + (i * 37) % 130} ${34 + (i * 23) % 116}l-4 11`).join('')}" stroke="#d8f0ff" stroke-width="2" opacity=".7"/>` },
      { name: 'Fogos', c: ['#150c40', '#2c1f74'], b: '#120d38', l: '#ffd977', x: [[162, 62, '#ff7ad8'], [236, 56, '#ffe05a'], [206, 92, '#7dffb0']].map(([x, y, c]) => `<path d="${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; return `M${(x + Math.cos(a) * 6).toFixed(1)} ${(y + Math.sin(a) * 6).toFixed(1)}L${(x + Math.cos(a) * 17).toFixed(1)} ${(y + Math.sin(a) * 17).toFixed(1)}`; }).join('')}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`).join('') }] }
  };
  const grad = (id, [a, b]) => `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const SKYLINE = '<path d="M130 112H156V166H130ZM160 92H182V166H160ZM186 118H214V166H186ZM218 100H238V166H218ZM242 124H270V166H242Z"/>', LIT = '<path d="M136 122h5v6h-5zM146 134h5v6h-5zM166 102h5v6h-5zM173 118h5v6h-5zM194 128h5v6h-5zM224 112h5v6h-5zM250 134h5v6h-5z"/>';
  const pane = (w) => `<rect x="130" y="30" width="140" height="136" rx="4" fill="url(#s)"/>${w.x}<g fill="${w.b}">${SKYLINE}</g><g fill="${w.l}">${LIT}</g><path d="M200 30V166M130 98H270" stroke="#123247" stroke-width="5"/>`;
  function backdrop(d) {
    const w = DECO.wall.list[d.wall], f = DECO.floor.list[d.floor], v = DECO.win.list[d.win];
    return `<defs>${grad('w', w.c)}${grad('c', f.c)}${grad('s', v.c)}<pattern id="p" width="40" height="46" patternUnits="userSpaceOnUse">${w.pat}</pattern></defs><rect width="400" height="392" fill="url(#w)"/><rect width="400" height="392" fill="url(#p)"/><g opacity=".7"><rect x="122" y="22" width="156" height="152" rx="8" fill="#123247"/>${pane(v)}<path d="M116 18Q146 90 118 182H104V18ZM284 18Q254 90 282 182H296V18Z" fill="#8c3350"/></g>
<rect y="312" width="400" height="80" fill="#06141f" opacity=".22"/><path d="M0 312H400" stroke="#fff" stroke-width="3" opacity=".2"/><rect y="384" width="400" height="12" fill="#3a1f10"/><rect y="396" width="400" height="324" fill="url(#c)"/>${f.draw}`;
  }
  // Amostra de cada opção, para o painel de decoração.
  function swatch(kind, i) {
    const q = DECO[kind].list[i], [vb, body] = kind === 'win' ? ['122 22 156 152', `<rect x="122" y="22" width="156" height="152" rx="8" fill="#123247"/>${pane(q)}`] : kind === 'wall' ? ['0 0 120 116', '<rect width="120" height="116" fill="url(#s)"/><rect width="120" height="116" fill="url(#p)"/>'] : ['0 396 160 154', `<rect y="396" width="400" height="324" fill="url(#s)"/>${q.draw}`];
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="156" height="152" viewBox="${vb}"><defs>${grad('s', q.c)}<pattern id="p" width="40" height="46" patternUnits="userSpaceOnUse">${q.pat || ''}</pattern></defs>${body}</svg>`)}`;
  }

  // ---------- Regras ----------
  // Rodada: o personagem faz pedidos (peças acesas). Atendidos todos, festa: por alguns segundos cada peça vale diamante. Depois vem outra rodada, mais rápida.
  // Rotas: três jogadas ensaiadas, um diamante a mais cada, uma vez por rodada.
  const PARTY = 12, REST = 15, ROUTE = { mola: 'Rota: do sofá ao lustre!', alto: 'Rota: tiro do alto!', secreta: 'Passagem secreta!' };
  function rules(G, H, { tick, home, F, STYLES }) {
    const { VAULT, TAU } = G, all = (x) => [...x.home, x.stairs], by = (x, id) => (id === 'escada' ? x.stairs : x.home.find((o) => o.id === id)), title = (o) => NAMES[o.id] || F[o.id].name, broken = (o) => o.list.filter((p) => p.out).length;
    const help = (x) => Math.min(9, 5 + x.round);
    const need = (x, o) => (o.list ? (x.party ? 3 : 4) : x.party ? 1 : (o.id === 'tv' ? 2 : 1) + Math.min(o.id === 'sofa' || o.id === 'escada' ? 1 : 2, Math.floor((x.round - 1) / 2)));
    const refill = (o) => { o.back = true; o.open = false; o.base = 0; o.list.forEach((p, i) => { if (p.out) p.wait = 0.05 + i * 0.05; }); };
    function light(x, o) { o.lit = true; o.got = false; o.n = o.left = need(x, o); o.hit = 1; if (o.list) { if (o.open || broken(o) + o.n > 9) refill(o); else o.base = broken(o); } G.ring(o.x, o.y, 60, '#ffe98a'); }
    // Pedidos da rodada: as duas primeiras ensinam a mesa; depois é sorteio, sempre com algo que se alcança do alto.
    function ask(S, x) {
      x.speed = Math.min(1.9, 1 + (x.round - 1) * 0.16); x.hops = 0; x.routes = {}; x.party = 0;
      let L = x.plan.first[x.round - 1]; if (!L) { const pool = all(x).map((o) => o.id).sort(() => Math.random() - 0.5), up = pool.find((id) => 'lustre quadro estante'.includes(id)); L = [up, ...pool.filter((id) => id !== up)].slice(0, Math.min(5, 2 + x.round)); }
      for (const o of all(x)) o.lit = false; for (const id of L) light(x, by(x, id));
      G.word(`Rodada ${x.round}`, 200, 392, 48, '#ffe98a'); G.say(`${L.length} pedidos`); H.pop();
    }
    function party(S, x) { x.party = PARTY; for (const o of all(x)) { o.again = 0; light(x, o); } S.saveT = Math.max(S.saveT, PARTY); S.saved = false; G.word('Festa!', 200, 392, 64, '#7dffb0'); G.punch(3.5); G.sfx('gate'); }
    function done(S, x, o, helped) {
      o.lit = false; o.got = true; o.again = 6; G.word(helped ? `Ajuda: ${title(o)}!` : `${title(o)}!`, 200, 500, helped ? 28 : 34, '#7dffb0'); G.coinPop(o.x, o.y, 14); G.burst(o.x, o.y, '#ffe05a', 14); tick(S, x, o.x, o.y, x.party ? 150 : 350);   // poucos pontos: o jackpot não pode interromper a festa toda hora
      if (o.list && !x.party && !x.routes.secreta) { for (const p of o.list) if (!p.out) H.M.crash(S, p); o.open = true; o.back = false; G.say('Passagem aberta na estante!'); }
      if (x.party) return; const left = all(x).filter((z) => z.lit).length; if (left) return;
      x.wait = 1.1; S.saveT = Math.max(S.saveT, 4); S.saved = false; G.hit(500, 200, 300, true); G.say('Todos os pedidos!');
    }
    function route(S, x, k, o) { if (x.routes[k] || x.wait > 0) return; x.routes[k] = true; x.count++; G.word(ROUTE[k], 200, 540, 28, '#a8f3ff'); G.ring(o.x, o.y, 90, '#a8f3ff'); tick(S, x, o.x, o.y, 500); }
    const score = (S, x, o) => { if (!o.lit) { G.hit(60, o.x, o.y, true); return; } S.dry = 0; if (--o.left > 0) G.hit(150, o.x, o.y, true); else done(S, x, o); };
    function strike(S, x, o, b) {
      o.hit = 1; o.cd = 0.28; G.punch(1.2); G.fx(F[o.id].fx || 'bloco', false, 1);
      if (o.id === 'lustre' && b.from === 'sofa') route(S, x, 'mola', o); if (b.from === 'alto' && !F[o.id].floor && o.y < 290) route(S, x, 'alto', o);
      b.from = ''; score(S, x, o);
      // O sofá segura a bola e deixa mirar: um toque lança. Depois a mola descansa, e ele só rebate.
      if (o.id === 'sofa' && x.seat.rest <= 0) { x.seat.rest = REST; b.mag = { o: x.seat, t: 2.6, w: Math.random() * 3, a: -Math.PI / 2 }; b.from = 'sofa'; o.cd = 0.6; G.sfx('hole'); } else if (o.id === 'sofa' && b.y < o.y) b.vx -= 170;
    }
    return { ...home,
      // Festa: luzes coloridas passeiam pela casa.
      under(S, x, g, time) {
        if (x.party) for (let i = 0; i < 5; i++) { g.globalAlpha = 0.17; G.disc(g, 200 + Math.cos(time * 0.9 + i * 1.3) * 140, 260 + Math.sin(time * 1.2 + i * 2.1) * 200, 62, ['#ff7ad8', '#ffe05a', '#7dffb0', '#74f6ff', '#ff9a4a'][i]); } g.globalAlpha = 1;
        home.under(S, x, g, time);
      },
      setup(S, x) {
        home.setup(S, x); const P = x.plan = PLANS[x.q.house], [sx, sy] = P.at.sofa; Object.assign(x, { party: 0, routes: {}, count: 0, strike: (o, b) => strike(S, x, o, b), stairs: { id: 'escada', x: P.stairs[0], y: P.stairs[1], hit: 0, cd: 0, t: 0 }, seat: { x: sx, y: sy - 46, hit: 0, cd: 0, rest: 0 } });
        for (const o of x.home) { o.got = false; o.lit = false; o.amp = o.id === 'lustre' ? 14 : 0; o.kick = P.kick[o.id]; } x.wait = -1; ask(S, x);
      },
      step(S, x, g) {
        x.seat.rest = Math.max(0, x.seat.rest - g);
        for (const o of all(x)) {
          o.hit = Math.max(0, o.hit - g * 4); o.cd = Math.max(0, o.cd - g); o.t += g; if (o.amp > 0) { const X = o.x0 + Math.sin(o.t * 1.3) * o.amp; o.v = g ? (X - o.x) / g : 0; o.x = X; }
          if (x.party && !o.lit && (o.again -= g) <= 0) light(x, o);
          if (!o.list) continue; const out = broken(o);
          if (o.back) { if (!out) o.back = false; } else if (o.lit && !(x.wait > 0)) { const n = o.n - (out - o.base); if (n < o.left) { o.left = n; o.hit = 0.5; S.dry = 0; } if (n <= 0) done(S, x, o); }
        }
        for (const b of S.balls) {
          if (b.rail) b.climb = true; else if (b.climb) { b.climb = false; b.from = 'alto'; b.fromT = 4; score(S, x, x.stairs); G.say('Flipper do alto!'); }
          if (b.fromT > 0 && (b.fromT -= g) <= 0 && b.from === 'alto') b.from = ''; if (b.y > 470 && b.vy > 0) b.from = '';
        }
        const E = by(x, 'estante'); if (E.who) { const b = E.who; if (!S.balls.includes(b)) E.who = null; else if ((E.hold -= g) <= 0) { const q = by(x, 'quadro'); E.who = null; b.x = q.x; b.y = q.y + 42; b.vx = -70; b.vy = 190; b.trail = []; q.hit = 1; q.cd = 0.5; refill(E); G.sfx('out'); route(S, x, 'secreta', q); G.coinPop(q.x, q.y, 24); } }
        if (x.wait > 0 && (x.wait -= g) <= 0) party(S, x);
        else if (x.party > 0 && (x.party -= g) <= 0) { x.party = 0; x.round++; ask(S, x); }
        x.label = x.party ? `Festa: ${Math.ceil(x.party)}` : `Rodada ${x.round}`;
        // A proteção da bola encurta a cada rodada: é o que faz a partida acabar.
        if (!x.party && !(x.wait > 0) && x.round > 1) S.saveT = Math.min(S.saveT, Math.max(1.5, 7 - (x.round - 1) * 1.5));
      },
      ball(S, x, b) {
        const E = by(x, 'estante'); if (E.open && !E.who && !b.up && Math.abs(b.x - E.x) < 36 && Math.abs(b.y - E.y) < 32) { E.who = b; E.hold = 0.8; E.hit = 1; S.dry = 0; G.sfx('hole'); G.ring(E.x, E.y, 70, '#a8f3ff'); }
        home.ball(S, x, b);
      },
      vault(S, x) {
        if (x.party) { if (x.t > (x.bonus || 0)) { x.bonus = x.t + 3; tick(S, x, VAULT.x, VAULT.y, 200); } return; } const L = all(x).filter((o) => o.lit); if (!L.length || ++x.hops < help(x)) return; x.hops = 0; done(S, x, L.sort((a, b) => b.left - a.left)[0], true);
      },
      targets(S, x) {
        const L = all(x).filter((o) => o.lit).flatMap((o) => (o.list ? o.list.filter((p) => !p.out).sort((a, b) => b.r - a.r).slice(0, 2) : [o])), E = by(x, 'estante'); if (E.open) L.push(E); if (x.party) L.push(VAULT); return L;
      },
      // Peça acesa: halo, seta e as batidas que faltam. O resto da mesa fica sem marca nenhuma.
      over(S, x, g, time) {
        const mark = (o, w, h, c, n, under) => {
          const k = 0.5 + Math.sin(time * 5 + o.t) * 0.5; g.save(); g.strokeStyle = c; g.globalAlpha = 0.55 + k * 0.45; g.lineWidth = 4; g.beginPath(); g.roundRect(o.x - w / 2 - 6 - k * 2, o.y - h / 2 - 6 - k * 2, w + 12 + k * 4, h + 12 + k * 4, 14); g.stroke(); g.globalAlpha = 1;
          const y = under ? o.y : o.y - h / 2 - 9 + Math.sin(time * 4 + o.t) * 2; G.disc(g, o.x, y, 14, INK); G.disc(g, o.x, y, 12, '#fff6d8'); G.gemAt(o.c ?? 1, o.x, y, 0.78);
          if (n > 1) for (let i = 0; i < n; i++) { const X = o.x + (i - (n - 1) / 2) * 11; G.disc(g, X, y + 18, 5.4, INK); G.disc(g, X, y + 18, 3.7, '#ffe05a'); } g.restore();
        };
        for (const o of x.home) if (o.lit) mark(o, F[o.id].w, F[o.id].h, '#ffe05a', o.left, F[o.id].floor);
        if (x.seat.rest <= 0) { const X = x.seat.x, y = x.seat.y + 4 + Math.sin(time * 6) * 3; g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[9, INK], [4.5, '#a8f3ff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(X + 22, y + 6); g.lineTo(X + 31, y - 4); g.lineTo(X + 40, y + 6); g.stroke(); } }   // mola pronta
        if (x.stairs.lit) mark(x.stairs, 34, 34, '#ffe05a', x.stairs.left); const E = by(x, 'estante'); if (E.open) { g.fillStyle = '#0c0420'; g.beginPath(); g.roundRect(E.x - 40, E.y - 36, 80, 72, 6); g.fill(); mark(E, 96, 88, '#7dffb0', 0, true); }
      },
      top(S, x, g) { if (x.party || S.open) return; const n = help(x); for (let i = 0; i < n; i++) { const X = VAULT.x + (i - (n - 1) / 2) * 13; G.disc(g, X, VAULT.y + 60, 5.8, INK); G.disc(g, X, VAULT.y + 60, 4, i < x.hops ? '#7dffb0' : '#6a4a94'); } }
    };
  }
  return { PLANS, DECO, backdrop, swatch, rules };
})();
