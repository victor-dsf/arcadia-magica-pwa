// Mecânicas em teste: uma fase curta por ideia, fora do mapa. Nada aqui mexe na campanha, nas moedas ou nas cartas.
// Cada fase é uma linha de LIST. O motor (game.js) só chama este arquivo quando S.x existe.
window.Mecs = (() => {
  const Y = (y) => 10 + (y - 10) * 1.18, OFF = [200, -900];   // Y: mesma escala das mesas de levels.js. OFF: mesa sem o Coelho
  // ---------- Mesas ----------
  const CAMARA = [[[110, 14], [110, 160], [180, 192]], [[290, 14], [290, 160], [220, 192]]];
  Object.assign(Levels.TABLES, {
    x_resgate: { name: 'Zoológico', v: [200, 300], g: [[24, 60, '##/##/##/##/##'], [172, 46, '##/##/##/##/##'], [320, 60, '##/##/##/##/##']], B: [[126, 150], [274, 150]], p: [[126, 270], [274, 270]], S: 2 },
    x_lama: { name: 'Pântano', v: [200, 190], g: [], B: [[112, 130], [288, 130], [200, 300]], S: 3 },
    x_entrega: { name: 'Correio', v: [200, 270], g: [], R: [[112, 374], [86, 280], [82, 160], [126, 74], [216, 46], [300, 76], [332, 170], [334, 290], [318, 386]], p: [[140, 330], [260, 330]], z: [[126, 92, 150, 200]], S: 2 },
    x_ordem: { name: 'Sinfonia', v: [200, 190], g: [], c: [[200, 90]], p: [[60, 320], [340, 320], [200, 330]], S: 3 },
    x_pintura: { name: 'Ateliê', v: [200, 220], g: [], B: [[96, 120], [304, 120], [120, 310], [280, 310]], c: [[200, 120]], S: 2 },
    x_chefe: { name: 'Arena', v: OFF, g: [], B: [[62, 230], [338, 230]], p: [[130, 330], [270, 330]], z: [[60, 40, 280, 200]], S: 3 },
    x_defesa: { name: 'Muralha', v: OFF, g: [], p: [[80, 330], [320, 330]], S: 2 },
    x_gelo: { name: 'Geleira', v: [200, 270], g: [[46, 60, '####/####/####'], [242, 60, '####/####/####']], B: [[200, 170]], p: [[90, 290], [310, 290]] },
    x_portal: { name: 'Portais', v: [200, 320], g: [[144, 62, '####/####']], w: CAMARA, B: [[60, 120], [340, 120]], S: 2 },
    x_cor: { name: 'Tinturaria', v: [200, 310], g: [[30, 60, '###/###'], [158, 60, '###/###'], [286, 60, '###/###']], p: [[136, 130], [264, 130]] },
    x_ima: { name: 'Ímãs', v: [200, 190], g: [[22, 50, '###/###'], [294, 50, '###/###'], [172, 50, '##/##']], w: [[[118, 40], [118, 118]], [[282, 40], [282, 118]]], S: 3 },
    x_bomba: { name: 'Pavio curto', v: [200, 290], g: [[46, 66, '####/####/####'], [242, 66, '####/####/####']], B: [[200, 190]], S: 3 },
    x_troca: { name: 'Comutador', v: [200, 310], g: [[26, 76, '####/####'], [262, 76, '####/####']], w: [[[146, 30], [146, 140]], [[254, 30], [254, 140]]], p: [[90, 280], [310, 280]] },
    x_dupla: { name: 'Cofre duplo', v: [200, 320], g: [[144, 56, '####/####']], w: [[[120, 14], [120, 136]], [[280, 14], [280, 136]]], S: 3 },
    x_canto: { name: 'Flipper do alto', v: [230, 300], g: [[34, 72, '####/####']], w: [[[10, 158], [120, 170]], [[390, 150], [366, 178]]], F: [[364, 188, -1, 50]], B: [[250, 70]], p: [[90, 270]], S: 2 },
    x_quatro: { name: 'Quatro mãos', v: [200, 190], g: [[46, 60, '###/###'], [158, 46, '###/###'], [270, 60, '###/###']], w: [[[10, 212], [28, 232]], [[390, 212], [372, 232]]], F: [[30, 242, 1, 50], [370, 242, -1, 50]], p: [[200, 310]] },
    x_mezanino: { name: 'Mezanino', v: [200, 130], g: [[40, 56, '###/###'], [276, 56, '###/###']], w: [[[10, 186], [110, 222]], [[390, 186], [290, 222]]], F: [[112, 232, 1, 54], [288, 232, -1, 54]], T: [[15, 280, 3, 0, 26]], B: [[120, 312], [280, 312]], S: 2 },
    x_terreo: { name: 'Térreo', v: OFF, g: [[270, 92, '###/###/###']], R: [[112, 374], [70, 290], [56, 180], [90, 90], [176, 64]], B: [[170, 230], [270, 260]], p: [[330, 330]], S: 2 },
    x_segundo: { name: '2º andar', v: [200, 180], g: [[40, 60, '###/###/###'], [276, 60, '###/###/###']], B: [[110, 270], [290, 270]], S: 3 },
    x_torre1: { name: 'Portaria', v: OFF, g: [], B: [[100, 220], [300, 220], [200, 280]], c: [[200, 150]], w: [[[128, 50], [150, 84]], [[272, 50], [250, 84]]], S: 2 },
    x_torre2: { name: 'Escritório', v: OFF, g: [[60, 130, '##/##'], [284, 130, '##/##']], o: [[200, 140, 90]], B: [[200, 220]], p: [[100, 290], [300, 290]], S: 3 },
    x_torre3: { name: 'Cobertura', v: [200, 110], g: [], B: [[96, 180], [304, 180]], c: [[120, 280], [280, 280]], S: 2 }
  });

  // ---------- As fases ----------
  // t: mesas (andares, de baixo para cima). st: cores. loose: segundos até o último diamante se soltar (0 nunca; 'alvo' acende um alvo).
  const L = [
    { g: 'Objetivos', id: 'resgate', name: 'Resgate', t: ['bloco/x_resgate h0'], st: 0, how: 'Quebre os blocos de baixo para os bichos descerem até a saída.', obj: 'pets' },
    { g: 'Objetivos', id: 'tiros', name: 'Tiros contados', t: ['bloco/quarteirao #b3 #y3'], st: 0, how: 'Cada batida de flipper gasta um tiro. Pegue tudo antes que acabem. Perder a bola custa 2.', shots: 36, loose: 0 },
    { g: 'Objetivos', id: 'gosma', name: 'Contaminação', t: ['bloco/x_lama h0'], st: 1, how: 'A gosma cresce sem parar. Limpe tudo antes que ela tome a mesa.', obj: 'slime' },
    { g: 'Objetivos', id: 'entrega', name: 'Entrega', t: ['bloco/x_entrega h0'], st: 4, how: 'Complete a rampa para pegar a chave e leve até o cofre. Se a bola cair, a chave se perde.', obj: 'key' },
    { g: 'Objetivos', id: 'ordem', name: 'Sequência', t: ['bloco/x_ordem h0'], st: 3, how: 'Acerte as cores na ordem mostrada no alto. São duas sequências.', obj: 'order' },
    { g: 'Objetivos', id: 'pintura', name: 'Pintura', t: ['bloco/x_pintura h0'], st: 3, how: 'Passe a bola pelo chão para pintar. A tinta seca e some depois de um tempo.', obj: 'paint' },
    { g: 'Objetivos', id: 'chefe', name: 'Chefe', t: ['bloco/x_chefe h0'], st: 2, how: 'Só o ponto brilhante machuca, e ele muda de lugar. De tempos em tempos, o chefe ergue um muro.', obj: 'boss' },
    { g: 'Objetivos', id: 'defesa', name: 'Defesa', t: ['bloco/x_defesa h0'], st: 4, how: 'Não deixe os cofrinhos passarem da linha vermelha.', obj: 'raid' },
    { g: 'Peças novas', id: 'gelo', name: 'Gelo', t: ['bloco/x_gelo #b2 #g2'], st: 1, how: 'A primeira batida racha o gelo. Quebre logo: ele congela de novo em 6 segundos.', ice: 10, loose: 15 },
    { g: 'Peças novas', id: 'portal', name: 'Portais', t: ['bloco/x_portal #p4'], st: 3, how: 'A sala é fechada. Entre por um dos portais dos lados.', set: 'portal', loose: 0 },
    { g: 'Peças novas', id: 'cor', name: 'Bola colorida', t: ['bloco/x_cor h0'], st: 0, how: 'Passe por uma argola para pintar a bola. Ela só quebra blocos da mesma cor.', tint: [0, 2, 3], each: 1, set: 'cor', loose: 0 },
    { g: 'Peças novas', id: 'ima', name: 'Ímã', t: ['bloco/x_ima #g4'], st: 2, how: 'O ímã segura a bola. Toque quando a seta apontar para o alvo.', set: 'ima', loose: 15 },
    { g: 'Peças novas', id: 'pavio', name: 'Bomba-relógio', t: ['bloco/x_bomba #b3 #y2'], st: 0, how: 'Acerte a bomba antes do zero e ela abre caminho. Se zerar, tranca os vizinhos por 10 segundos.', fuse: 4, loose: 15 },
    { g: 'Peças novas', id: 'troca', name: 'Interruptor', t: ['bloco/x_troca #b2 #p2'], st: 4, how: 'O botão do centro abre um lado e fecha o outro. Quem está dentro sempre sai.', set: 'troca', loose: 0 },
    { g: 'Peças novas', id: 'dupla', name: 'Bola dupla', t: ['bloco/x_dupla #y3'], st: 4, how: 'Duas bolas. Cada uma precisa acender uma placa, quase juntas, para abrir o cofre.', set: 'dupla', two: true, loose: 0 },
    { g: 'Combinações', id: 'corportal', name: 'Cor e portal', t: ['bloco/x_portal h0'], st: 1, how: 'Pinte a bola antes de entrar no portal.', set: 'portal corportal', tint: [0, 3], loose: 0 },
    { g: 'Combinações', id: 'gelopavio', name: 'Gelo e bomba', t: ["bloco/x_bomba' #g3 #p2"], st: 1, how: 'A bomba quebra o gelo em volta de uma vez.', ice: 14, fuse: 4, loose: 15 },
    { g: 'Combinações', id: 'imatiros', name: 'Ímã e tiros contados', t: ['bloco/x_ima #b2 #y2'], st: 2, how: 'Poucos tiros. Soltar do ímã não gasta nenhum.', set: 'ima', shots: 18, loose: 0 },
    { g: 'Flippers extras', id: 'canto', name: 'Flipper no alto', t: ['bloco/x_canto #b2'], st: 0, how: 'Há um flipper pequeno no alto, à direita. Os blocos só se alcançam de lá.', loose: 0 },
    { g: 'Flippers extras', id: 'quatro', name: 'Quatro flippers', t: ['bloco/x_quatro #b3 #p3'], st: 3, how: 'Dois flippers nas laterais mexem junto com os de baixo.', loose: 15 },
    { g: 'Andares', id: 'mezanino', name: 'Mezanino', t: ['bloco/x_mezanino #y2 Tp1'], st: 2, how: 'Dois níveis na mesma tela. Suba pelo vão do meio ou pelo elevador e jogue lá em cima.', set: 'mezanino', loose: 0 },
    { g: 'Andares', id: 'andares', name: 'Dois andares', t: ['bloco/x_terreo #b2', 'bloco/x_segundo #y3'], st: 0, sts: [0, 3], how: 'Limpe o térreo para abrir a subida no fim da rampa. Quem cai do 2º andar volta para o térreo sem perder a bola.', set: 'andares', gate: true, loose: 0 },
    { g: 'Andares', id: 'torre', name: 'Torre', t: ['bloco/x_torre1 h0', 'bloco/x_torre2 h0', 'bloco/x_torre3 h0'], st: 4, sts: [4, 2, 3], how: 'Três andares. Chegue ao topo e acerte o Coelho 3 vezes.', set: 'torre', obj: 'top' },
    { g: 'Diamante solto', id: 'solto', name: 'Normal, 15 segundos', t: ["bloco/avenida' #g4"], st: 0, how: 'Como nas fases do mapa, mas o último diamante demora 15 segundos para se soltar.', loose: 15 },
    { g: 'Diamante solto', id: 'alvo', name: 'Difícil, alvo aceso', t: ['pedra/garimpo #y3'], st: 2, how: 'Uma bola só. Após 15 segundos sem diamante, um alvo acende na lateral. Só ele solta o próximo.', loose: 'alvo', balls: 1 }
  ];
  const find = (id) => L.find((q) => q.id === id);
  const plan = (q) => q.t.map((c, i) => { const p = Levels.parse(c, 'bloco'); return { ...p, st: (q.sts || [])[i] ?? q.st, seed: 7000 + L.indexOf(q) * 10 + i, deep: 0.35 }; });

  // ---------- Motor ----------
  // G: o que as peças usam (API de game.js). H: o que só estas fases precisam do núcleo.
  function run(G, H) {
    const { TAU, VAULT } = G, INK = '#24073d', C = Gems.COLORS, GROW = 3.8, FULL = 44;
    const pic = (n) => `<img class="gem" src="./assets/${n}" alt="" aria-hidden="true" />`, chip = (icon, txt) => `<span class="need">${icon}<b>${txt}</b></span>`;
    const pets = {}; const petPic = (i) => { if (!pets[i]) { pets[i] = new Image(); pets[i].src = Cards.sprite(i); } return pets[i]; };
    const near = (px, py, [ax, ay, bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return [ax + dx * t, ay + dy * t]; };
    function wall(b, s, rest = 0.45) {
      const [qx, qy] = near(b.x, b.y, s), dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy), R = G.size(b) + 5; if (d >= R || !d) return false;
      const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = qx + nx * R; b.y = qy + ny * R; if (vn < 0) { b.vx -= (1 + rest) * vn * nx; b.vy -= (1 + rest) * vn * ny; } return true;
    }
    const shut = (S, o) => o.up && S.x.q.gate && S.goals.some((q) => q.got < q.n && S.blocks.some((p) => !p.out && p.gem === q.c));   // subida fechada enquanto o andar tem diamante pedido
    const above = (b, [a, c, d, e]) => b.y < c + (e - c) * (b.x - a) / (d - a);   // barreira de mão única: quem está dentro sempre consegue sair
    const here = (x) => x.things.filter((o) => (o.f || 0) === x.floor);
    const thing = (k, x, y, more) => ({ k, x, y: Y(y), hit: 0, cd: 0, ...more }), line = (a, b, c, d) => [a, Y(b), c, Y(d)];

    // Peças de cada fase.
    const SETS = {
      portal: () => [thing('portal', 46, 240, { to: 'a', c: 0, aim: true }), thing('portal', 354, 240, { to: 'b', c: 3, aim: true }), thing('out', 134, 138, { id: 'a', c: 0, v: [120, -300] }), thing('out', 266, 138, { id: 'b', c: 3, v: [-120, -300] }), thing('portal', 200, 192, { to: 'c', c: 1 }), thing('out', 200, 250, { id: 'c', c: 1, v: [0, 60] })],
      corportal: () => [thing('tint', 110, 290, { c: 0 }), thing('tint', 290, 290, { c: 3 })],
      cor: () => [thing('tint', 72, 200, { c: 0 }), thing('tint', 200, 180, { c: 2 }), thing('tint', 328, 200, { c: 3 })],
      ima: () => [thing('mag', 100, 230), thing('mag', 300, 230)],
      troca: () => [thing('sw', 200, 150), thing('bar', 0, 0, { s: line(146, 140, 10, 176), on: 0 }), thing('bar', 0, 0, { s: line(254, 140, 390, 176), on: 1 })],
      dupla: () => [thing('bar', 0, 0, { s: line(120, 136, 280, 136), door: true }), thing('plate', 60, 190), thing('plate', 340, 190), thing('cage', 200, 220)],
      mezanino: () => [thing('lift', 344, 300, { to: [330, Y(150)], v: [-160, -120] })],
      andares: () => [thing('lift', 190, 64, { f: 0, up: true })],
      torre: () => [thing('lift', 200, 58, { f: 0, up: true }), thing('lift', 200, 58, { f: 1, up: true })]
    };

    // ---------- Montagem ----------
    function setup(S) {
      const q = S.x.q, x = S.x; Object.assign(x, { floor: 0, floors: [], things: [], gate: 0, t: 0, need: 0, got: 0, why: '', shots: q.shots || 0, lives: 3, lit: null, snap: null, slide: 0 });
      for (const k of (q.set || '').split(' ').filter(Boolean)) x.things.push(...SETS[k]());
      const n = S.plan.length;
      for (let i = n - 1; i >= 0; i--) { const p = S.plan[i]; H.M.init(S, p); x.floors[i] = { p, blocks: S.blocks, tab: H.TAB.make(p) }; }
      S.goals = S.plan.flatMap((p) => p.need).map((z) => ({ ...z, got: 0 })); enter(S, 0);
      const B = S.blocks, plain = (p) => p.kind === 'n' && !p.lock, pick = (L, k) => L.map((p) => [Math.sin(p.x * 12.9 + p.y * 78.2) * 1000 % 1, p]).sort((a, b) => (b[1].gem >= 0) - (a[1].gem >= 0) || a[0] - b[0]).slice(0, k).map((z) => z[1]);
      if (q.ice) for (const p of pick(B.filter(plain), q.ice)) p.ice = p.iced = 1;
      if (q.fuse) { const free = B.filter((p) => plain(p) && p.gem < 0), L = []; for (const p of free.sort((a, b) => B.filter((z) => z.gem >= 0 && beside(z, b)).length - B.filter((z) => z.gem >= 0 && beside(z, a)).length)) if (L.length < q.fuse && !L.some((z) => beside(z, p))) L.push(p); L.forEach((p, i) => { p.kind = 'bomb'; p.ice = p.iced = 0; p.fuse = 12 + i * 4; }); }
      if (q.tint) {   // cada grupo (ou cada metade de um grupo só) com a sua cor, e dois diamantes dela
        const one = new Set(B.map((p) => p.n)).size === 1, max = Math.max(...B.map((p) => p.c));
        for (const p of B) p.tint = q.tint[one ? Math.floor((p.c % 20) / ((max % 20) + 1) * q.tint.length) : p.n];
        S.goals = q.tint.map((c) => ({ src: '#', c, n: q.each || 2, got: 0 })); for (const c of q.tint) B.filter((p) => p.tint === c).forEach((p, i) => { p.gem = (q.each ? [3, 4] : [1, 3, 5]).includes(i) || (one && i < 3) ? c : -1; });
      }
      if (OBJ[q.obj]) OBJ[q.obj].setup(S, x);
      if (q.balls) S.ballsLeft = q.balls - 1;
      S.marks = q.obj ? [2000, 5000, 9000] : [2500, 5000, 8000];
    }
    const beside = (a, b) => a !== b && a.n === b.n && Math.abs(a.c - b.c) < 2 && Math.abs(a.r - b.r) < 2;
    function enter(S, i) {
      const x = S.x, F = x.floors[i]; x.floor = i; S.blocks = F.blocks; S.tab = F.tab; S.v = F.p.v; [VAULT.x, VAULT.y] = F.p.v; S.later = []; S.theme = F.p.st;
      for (const f of F.tab.flips) { f.on = false; f.a = 0.46; }
    }
    // Troca de andar: a tela desliza e a bola continua viva.
    function climb(S, b, dir) {
      const x = S.x; x.snap = H.snapshot(); x.slide = 1; x.dir = dir; enter(S, x.floor + dir); H.scenery(S.theme); H.calm();
      b.trail = []; b.lift = b.mag = b.rail = b.hole = null; b.at = b.zone = null; b.loop = b.pen = b.still = 0;
      if (dir > 0) { b.x = 200; b.y = 600; b.vx = (Math.random() - 0.5) * 160; b.vy = -900; b.ghost = 0.25; S.saveT = Math.max(S.saveT, 3); G.sfx('ramp'); } else { b.x = Math.max(60, Math.min(340, b.x)); b.y = 40; b.vx *= 0.4; b.vy = 80; G.sfx('hole'); }
      S.freeze = 0.12; G.word(dir > 0 ? `Subiu! Andar ${x.floor + 1}` : `Andar ${x.floor + 1}`, 200, 470, 34, dir > 0 ? '#7dffb0' : '#ffe98a');
    }

    // ---------- Objetivos ----------
    const tick = (S, x, X, y, pts = 500) => { x.got++; S.dry = 0; G.hit(pts, X, y, true); G.ring(X, y, 70, '#ffe98a'); G.glow(X, y, 80, '#ffe98a'); G.sparks(X, y, '#ffe98a', 14, 280, true); G.gem(Math.min(10, x.got)); H.pop(); if (x.got >= x.need) win(S); };
    const OBJ = {
      pets: {
        setup(S, x) { x.need = 3; x.icon = `<img class="gem" src="${Cards.sprite(6)}" alt="" />`; [6, 12, 18].forEach((i, n) => { const p = S.blocks.find((z) => z.n === n && z.r === 0); p.pet = i; petPic(i); }); },
        step(S, x) { for (const p of S.blocks) if (p.pet != null && !p.out && !p.fall && !S.blocks.some((z) => !z.out && z.c === p.c && z.r > p.r)) { p.out = true; x.fly = { pet: p.pet, x: p.x, y: p.y, t: 0 }; G.word('Salvo!', 200, 500, 40, '#7dffb0'); tick(S, x, p.x, p.y, 1000); } },
        targets: (S) => S.blocks.filter((p) => p.pet != null && !p.out).map((p) => S.blocks.filter((z) => !z.out && z.c === p.c && z.pet == null).sort((a, b) => b.r - a.r)[0]).filter(Boolean)
      },
      slime: {
        setup(S, x) {
          x.need = 1; x.cells = new Map(); x.grow = GROW; x.free = (c, r) => { const X = 32 + c * 28, y = 60 + r * 28; return c >= 0 && c < 13 && r >= 0 && r < 13 && Math.hypot(X - VAULT.x, y - VAULT.y) > 48 && S.tab.parts.every((o) => !'BpM'.includes(o.k) || Math.hypot(o.x - X, o.y - y) > o.r + 15); };
          for (const [c, r] of [[1, 2], [2, 2], [1, 3], [2, 3], [2, 1], [11, 2], [10, 2], [11, 3], [10, 3], [6, 1]]) if (x.free(c, r)) x.cells.set(`${c},${r}`, { c, r, t: 1 });
        },
        step(S, x, g) {
          for (const z of x.cells.values()) z.t = Math.min(1, z.t + g * 3); x.grow -= g; if (x.grow > 0) return; x.grow = GROW;
          const L = []; for (const z of x.cells.values()) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x.free(z.c + a, z.r + b) && !x.cells.has(`${z.c + a},${z.r + b}`)) L.push([z.c + a, z.r + b]);
          if (L.length) { const [c, r] = L[Math.floor(Math.random() * L.length)]; x.cells.set(`${c},${r}`, { c, r, t: 0 }); }
          if (x.cells.size >= FULL) lose(S, 'A gosma tomou a mesa.');
        },
        ball(S, x, b) { for (const [k, z] of x.cells) { const X = 32 + z.c * 28, y = 60 + z.r * 28; if (Math.hypot(b.x - X, b.y - y) < 20) { x.cells.delete(k); x.grow = Math.max(x.grow, 1.4); b.vx *= 0.94; b.vy *= 0.94; G.fx('bolha', true, 1); G.hit(60, X, y, true); G.burst(X, y, '#8cf04a', 9); if (!x.cells.size) tick(S, x, X, y, 1000); } } },
        targets: (S, x) => [...x.cells.values()].map((z) => ({ x: 32 + z.c * 28, y: 60 + z.r * 28 })),
        hud: (S, x) => chip(pic('x-slime.svg'), `${x.cells.size}/${FULL}`)
      },
      key: {
        setup(S, x) { x.need = 3; x.spots = [[200, 130], [150, 190], [250, 190]].map(([a, b]) => [a, Y(b)]); x.at = 0; x.hit = 0; },
        step(S, x, g) {
          x.hit = Math.max(0, x.hit - g * 4);
          for (const b of S.balls) { if (b.rail) b.rode = true; else if (b.rode) { b.rode = false; if (!b.key) { b.key = true; G.fx('key'); G.word('Pegou a chave!', 200, 500, 34, '#ffe98a'); G.ring(b.x, b.y, 50, '#ffe98a'); S.dry = 0; } } }
        },
        ball(S, x, b) { const [X, y] = x.spots[x.at]; if (!G.circle(b, { x: X, y, r: 24 }, 0.6, 260)) return; x.hit = 1; if (b.key) { b.key = false; x.at = (x.at + 1) % 3; G.word('Entregue!', 200, 500, 40, '#7dffb0'); G.coinPop(X, y, 16); tick(S, x, X, y, 1500); } else { G.hit(30, X, y, true); G.sfx('door'); } },
        targets(S, x) { const o = S.tab.parts.find((z) => z.k === 'R'); return S.balls.some((b) => b.key) ? [{ x: x.spots[x.at][0], y: x.spots[x.at][1] }] : [{ x: o.x, y: o.y }]; },
        hud: (S, x) => chip(pic('icon-safe.png'), `${x.got}/${x.need}`) + (S.balls.some((b) => b.key) ? pic('power-key.png') : '')
      },
      order: {
        setup(S, x) { x.need = 2; x.orbs = [[84, 110, 0], [316, 110, 3], [116, 236, 2], [284, 236, 1]].map(([a, b, c]) => ({ x: a, y: Y(b), c, r: 24, hit: 0, cd: 0 })); this.next(x); },
        next(x) { const n = 3; x.seq = []; while (x.seq.length < n) { const c = Math.floor(Math.random() * 4); if (c !== x.seq[x.seq.length - 1]) x.seq.push(c); } x.pos = 0; },
        step(S, x, g) { for (const o of x.orbs) { o.hit = Math.max(0, o.hit - g * 4); o.cd = Math.max(0, o.cd - g); } },
        ball(S, x, b) {
          for (const o of x.orbs) if (G.circle(b, o, 0.6, 300) && o.cd <= 0) {
            o.cd = 0.5; o.hit = 1; G.ring(o.x, o.y, 46, C[o.c][0]);
            if (x.seq[x.pos] === o.c) { x.pos++; S.dry = 0; G.hit(300, o.x, o.y, true); G.gem(x.pos * 2); H.pop(); if (x.pos >= x.seq.length) { G.word('Sequência completa!', 200, 500, 34, '#7dffb0'); tick(S, x, o.x, o.y, 1000); this.next(x); } }
            else { G.hit(20, o.x, o.y, true); G.sfx('bump'); }
          }
        },
        targets: (S, x) => x.orbs.filter((o) => o.c === x.seq[x.pos]),
        hud: (S, x) => x.seq.map((c, i) => `<span class="need${i < x.pos ? ' ok' : ''}${i === x.pos ? ' now' : ''}">${Gems.svg(c)}</span>`).join('') + `<b class="tot">${x.got}/${x.need}</b>`
      },
      paint: {
        setup(S, x) { x.need = 1; x.goal = 58; x.tiles = []; for (let r = 0; r < 9; r++) for (let c = 0; c < 8; c++) x.tiles.push({ x: 20 + c * 45, y: 40 + r * 45, c: (r + c) % 4, t: 0, k: 0 }); x.n = 0; },
        step(S, x, g) { x.n = 0; for (const z of x.tiles) { z.t = Math.max(0, z.t - g); z.k = Math.max(0, z.k - g * 3); if (z.t > 0) x.n++; } for (const b of S.balls) if (!b.up && !b.chute) for (const z of x.tiles) if (b.x >= z.x && b.x < z.x + 45 && b.y >= z.y && b.y < z.y + 45) { if (z.t <= 0) { z.k = 1; x.n++; G.hit(80, b.x, b.y, true); G.sfx('lane'); } z.t = 26; } if (x.n >= x.goal && !S.endT) tick(S, x, 200, 300, 1000); },
        targets: (S, x) => x.tiles.filter((z) => z.t <= 0).map((z) => ({ x: z.x + 22, y: z.y + 22 })),
        hud: (S, x) => chip(pic('x-paint.svg'), `${Math.min(x.goal, x.n)}/${x.goal}`)
      },
      boss: {
        setup(S, x) { x.need = 4; x.b = { x: 200, y: 160, r: 40, hit: 0, cd: 0, a: Math.PI / 2, to: Math.PI / 2, turn: 5, wall: 0, next: 9, t: 0 }; },
        step(S, x, g) {
          const o = x.b; o.t += g; o.x = 200 + Math.sin(o.t * 0.55) * 78; o.hit = Math.max(0, o.hit - g * 3); o.cd = Math.max(0, o.cd - g); o.a += (o.to - o.a) * Math.min(1, g * 5);
          if ((o.turn -= g) <= 0) this.spin(o);
          if (o.wall > 0) o.wall -= g; else if ((o.next -= g) <= 0) { o.next = 9; o.wall = 4; G.word('Muro!', 200, 500, 32, '#ff9f6a'); G.sfx('door'); }
        },
        spin(o) { const L = [0.5, 0.18, 0.82, 1.0, 0].map((k) => k * Math.PI).filter((a) => Math.abs(a - o.to) > 0.4); o.to = L[Math.floor(Math.random() * L.length)]; o.turn = 5; },
        walls: (x) => (x.b.wall > 0 ? [[x.b.x - 62, x.b.y + 74, x.b.x + 62, x.b.y + 74]] : []),
        ball(S, x, b) {
          for (const s of this.walls(x)) if (wall(b, s)) G.sfx('door');
          const o = x.b, a = Math.atan2(b.y - o.y, b.x - o.x); if (!G.circle(b, o, 0.6, 330) || o.cd > 0) return; o.cd = 0.3;
          const off = Math.abs(Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a)));
          if (off < 1) { o.hit = 1; G.punch(3.5, 0.04); G.burst(b.x, b.y, '#ff5a7a', 20); G.fx('bomb'); G.word('Acertou!', 200, 500, 34, '#ffe98a'); tick(S, x, b.x, b.y, 600); this.spin(o); } else { G.fx('steel'); G.sparks(b.x, b.y, '#cfe4ff', 8, 220); G.hit(20, b.x, b.y, true); }
        },
        targets: (S, x) => [{ x: x.b.x + Math.cos(x.b.a) * 40, y: x.b.y + Math.sin(x.b.a) * 40 }],
        hud: (S, x) => chip(pic('x-boss.svg'), x.need - x.got)
      },
      raid: {
        setup(S, x) { x.need = 16; x.foes = []; x.made = 0; x.next = 0.4; x.line = 480; },
        step(S, x, g) {
          if ((x.next -= g) <= 0 && x.made < x.need + 6 && x.foes.length < 12) { x.next = Math.max(2, 3 - x.made * 0.05); x.made++; const big = x.made % 5 === 0; x.foes.push({ x: 40 + Math.random() * 320, y: 34, hp: big ? 2 : 1, big, v: big ? 8 : 10 + x.made * 0.2, hit: 0, cd: 0, p: Math.random() * 6 }); }
          for (const o of x.foes) { o.y += o.v * g; o.hit = Math.max(0, o.hit - g * 4); o.cd = Math.max(0, o.cd - g); if (o.y > x.line) { o.gone = true; x.lives--; x.made--; G.word('Um passou!', 200, 420, 32, '#ff8f8f'); H.hurt(); if (x.lives <= 0) lose(S, 'Três cofrinhos passaram da linha.'); } }
          x.foes = x.foes.filter((o) => !o.gone);
        },
        ball(S, x, b) { for (const o of x.foes) { const r = o.big ? 20 : 15; if (o.gone || o.cd > 0 || Math.hypot(b.x - o.x, b.y - o.y) > r + 7.5) continue; o.cd = 0.25; o.hp--; o.hit = 1; if (o.hp > 0) { G.circle(b, { x: o.x, y: o.y, r }, 0.6, 200); G.fx('porco', false); G.hit(50, o.x, o.y, true); } else { o.gone = true; b.vx *= 0.92; b.vy *= 0.92; G.fx('porco', true, 2); G.coinPop(o.x, o.y, 10); tick(S, x, o.x, o.y, 150); } } },
        targets: (S, x) => x.foes,
        hud: (S, x) => chip(pic('block-piggy.png'), x.need - x.got) + chip(pic('x-heart.svg'), Math.max(0, x.lives))
      },
      top: {
        setup(S, x) { x.need = 3; }, step() {},
        targets: (S, x) => (x.floor === 2 ? [{ x: VAULT.x, y: VAULT.y }] : []),
        hud: (S, x) => chip('<img class="gem round-pic" src="./assets/coelho.jpg" alt="" />', `${x.got}/${x.need}`)
      }
    };
    const obj = (x) => OBJ[x.q.obj];

    // ---------- Fim ----------
    function win(S) { if (S.endT || S.won) return; S.won = true; S.endT = 1.6; H.win(); }
    function lose(S, why) { if (S.endT || S.won) return; S.x.why = why; S.endT = 1; H.over(); }
    // Bola perdida. Devolve true quando a fase cuida disso do próprio jeito.
    function lost(S) {
      const x = S.x; if (!x.q.shots) { if (!S.ballsLeft && !(S.saveT > 0)) x.why = 'As bolas acabaram.'; return false; }
      if (S.saveT > 0) return false; if (x.shots <= 0) { lose(S, 'Os tiros acabaram.'); return true; }
      x.shots = Math.max(0, x.shots - 2); S.launchT = 0.6; S.combo = 0; S.mult = 1; G.say('Bola perdida: 2 tiros a menos'); H.hurt(); return true;
    }
    // Toque num flipper. Devolve true se o toque foi usado aqui (soltar do ímã, ou sem tiros).
    function press(S, i) {
      const x = S.x, b = S.balls.find((z) => z.mag && z.mag.t < 2.4);
      if (b) { free(b); return true; }
      if (x.q.shots) { if (x.shots <= 0) return true; x.shots--; H.pop(); if (x.shots === 5) G.word('Só 5 tiros!', 200, 420, 34, '#ff8f8f'); if (!x.shots) G.say('Último tiro!'); }
      return false;
    }
    function free(b) { const a = b.mag.a, o = b.mag.o; b.vx = Math.cos(a) * 860; b.vy = Math.sin(a) * 860; b.mag = null; b.ghost = 0.05; o.cd = 1.5; o.hit = 1; b.at = b.zone = null; G.sfx('out'); G.ring(o.x, o.y, 44, '#ffe98a'); G.sparks(b.x, b.y, '#fff2a8', 10, 260); }

    // ---------- Passo ----------
    function step(S, g) {
      const x = S.x, q = x.q; x.t += g; if (S.endT) return;
      for (const o of x.things) { o.hit = Math.max(0, o.hit - g * 4); o.cd = Math.max(0, o.cd - g); if (o.t > 0) o.t = Math.max(0, o.t - g); }
      if (x.fly && (x.fly.t += g) > 1.1) x.fly = null;
      for (const p of S.blocks) {
        if (p.out) continue;
        if (p.iced && !p.ice && (p.thaw -= g) <= 0) { p.ice = 1; p.hp = p.max; G.ring(p.x, p.y, 24, '#bff0ff'); }
        if (p.jail > 0 && (p.jail -= g) <= 0) p.lock = false;
        if (p.fuse > 0 && (p.fuse -= g) <= 0) { p.fuse = 16; for (const z of S.blocks) if (!z.out && beside(z, p) && z.fuse == null) { z.lock = true; z.jail = 10; z.hit = 1; } G.word('Trancou!', 200, 500, 32, '#ff8f8f'); G.ring(p.x, p.y, 60, '#ff5a5a'); G.sfx('door'); }
      }
      if (q.two && !x.second && S.balls.length === 1 && S.launched && S.balls[0].chute == null && !x.paired) { x.paired = true; second(S); }
      if (x.lit) { x.lit.t += g; } else if (q.loose === 'alvo' && S.dry > 15 && !S.loose) { x.lit = { x: Math.random() < 0.5 ? 16 : 384, y: 330, t: 0 }; G.say('Alvo aceso na lateral!'); G.ring(x.lit.x, x.lit.y, 70, '#7dffb0'); G.sfx('gate'); }
      obj(x)?.step?.(S, x, g);
    }
    function second(S) { const b = H.newBall(); S.balls.push(b); S.saveT = Math.max(S.saveT, 7); H.cannon(S.lastSide ? 0 : 1, b); }
    // Bola que passa do fundo num andar de cima cai no de baixo.
    function drain(S) { const x = S.x; if (x.floor > 0) for (const b of S.balls) if (b.y > 730) { climb(S, b, -1); return; } }
    const vfx = (S, dt) => { const x = S.x; if (x.slide > 0 && (x.slide = Math.max(0, x.slide - dt / 0.42)) === 0) x.snap = null; };

    // ---------- Bola ----------
    function carry(S, b, dt) {
      if (b.lift) { b.vx = b.vy = 0; b.lift.t -= dt; b.still = 0; if (b.lift.t <= 0) { const o = b.lift.o; b.lift = null; if (o.up) climb(S, b, 1); else { [b.x, b.y] = o.to; [b.vx, b.vy] = o.v; b.trail = []; o.cd = 1.5; G.sfx('out'); G.ring(b.x, b.y, 40, '#7dffb0'); } } return true; }
      if (b.mag) { const q = b.mag; q.t -= dt; q.w += dt; q.a = -Math.PI / 2 + Math.sin(q.w * 2.3) * 1.15; b.x = q.o.x; b.y = q.o.y; b.vx = b.vy = 0; b.trail = []; b.still = b.loop = b.pen = 0; if (q.t <= 0) free(b); return true; }
      return false;
    }
    // Devolve true quando a bola mudou de lugar e o resto da física deste passo não vale mais.
    function ball(S, b) {
      const x = S.x; if (S.endT) return false;
      for (const o of here(x)) {
        const d = Math.hypot(b.x - o.x, b.y - o.y);
        if (o.k === 'bar') { if ((o.door ? !o.open : x.gate === o.on) && !above(b, o.s) && wall(b, o.s) && o.cd <= 0) { o.cd = 0.3; o.hit = 1; G.sfx('door'); } }
        else if (o.k === 'portal') { if (d < 17 && o.cd <= 0) { const z = x.things.find((e) => e.id === o.to); o.cd = 0.9; o.hit = z.hit = 1; G.ring(o.x, o.y, 44, C[o.c][1]); b.x = z.x; b.y = z.y; [b.vx, b.vy] = z.v; b.vx += (Math.random() - 0.5) * 70; b.trail = []; b.at = b.zone = null; b.loop = b.pen = 0; G.ring(z.x, z.y, 44, C[o.c][1]); G.glow(z.x, z.y, 50, C[o.c][0]); G.sfx('out'); return true; } }
        else if (o.k === 'tint') { if (d < 24 && b.tint !== o.c) { b.tint = o.c; o.hit = 1; G.ring(o.x, o.y, 44, C[o.c][0]); G.burst(b.x, b.y, C[o.c][0], 12); G.gem(4 + o.c); } }
        else if (o.k === 'mag') { if (d < 23 && o.cd <= 0 && !b.up) { b.mag = { o, t: 2.6, w: Math.random() * 3, a: -Math.PI / 2 }; o.hit = 1; b.tint = b.tint; G.sfx('hole'); G.ring(o.x, o.y, 40, '#ff8fa8'); return true; } }
        else if (o.k === 'sw') { if (G.circle(b, { x: o.x, y: o.y, r: 19 }, 0.6, 280) && o.cd <= 0) { o.cd = 0.6; o.hit = 1; x.gate ^= 1; S.dry = 0; G.hit(80, o.x, o.y, true); G.sfx('gate'); G.ring(o.x, o.y, 54, '#ffe98a'); G.punch(1.8); } }
        else if (o.k === 'plate') {
          if (d < 24 && !(o.t > 4)) { if (!(o.t > 0)) { G.sfx('lane'); G.ring(o.x, o.y, 44, '#7dffb0'); G.hit(100, o.x, o.y, true); } o.t = 5; o.b = b; const P = here(x).filter((z) => z.k === 'plate'), D = here(x).find((z) => z.door); if (!D.open && P.every((z) => z.t > 0) && P[0].b !== P[1].b) { D.open = true; G.sfx('gate'); G.word('Cofre aberto!', 200, 500, 38, '#7dffb0'); G.punch(3); } }
        }
        else if (o.k === 'cage') { if (G.circle(b, { x: o.x, y: o.y, r: 21 }, 0.6, 280) && o.cd <= 0) { o.cd = 0.3; o.hit = 1; G.hit(60, o.x, o.y, true); G.sfx('bump'); if (S.balls.length < 2 && ++o.n >= 2) { o.n = 0; G.word('Bola extra!', 200, 500, 36, '#7dffb0'); second(S); } if (S.balls.length > 1) o.n = 0; o.n = o.n || 0; } }
        else if (o.k === 'lift') { if (d < 21 && !shut(S, o) && o.cd <= 0 && !b.up) { b.rail = null; b.lift = { o, t: 0.45 }; b.x = o.x; b.y = o.y; o.hit = 1; G.sfx('hole'); G.ring(o.x, o.y, 50, '#7dffb0'); G.hit(300, o.x, o.y, true); return true; } }
      }
      if (x.lit && !S.loose && G.rect(b, { x: x.lit.x, y: x.lit.y, w: 12, h: 54 }, 0.6, 200)) { G.fx('key'); G.ring(x.lit.x, x.lit.y, 80, '#7dffb0'); x.lit = null; S.dry = 0; H.setFree(); }
      obj(x)?.ball?.call(obj(x), S, x, b); return false;
    }
    const vault = (S) => { if (S.x.q.obj === 'top' && !(S.x.cd > S.x.t)) { S.x.cd = S.x.t + 0.4; G.word(['Um!', 'Dois!', 'Três!'][S.x.got] || '', 200, 500, 44, '#ffe98a'); tick(S, S.x, VAULT.x, VAULT.y, 1000); } };
    // Para onde a ajuda de mira olha.
    function targets(S, base) {
      const x = S.x, tintOf = S.balls[0] && S.balls[0].tint, out = base.filter((p) => p.tint == null || p.tint === tintOf), L = here(x);
      if (x.q.tint) out.push(...L.filter((o) => o.k === 'tint' && o.c !== tintOf && S.goals.some((q) => q.c === o.c && q.got < q.n)));
      out.push(...L.filter((o) => (o.k === 'portal' && o.aim) || (o.k === 'sw' && !out.some((p) => G.sees(200, 400, p.x, p.y))) || (o.k === 'plate' && !(o.t > 0) && !L.some((z) => z.open)) || (o.k === 'lift' && (!out.length || !o.up) && !shut(S, o))));
      if (x.lit) out.push(x.lit); if (obj(x)?.targets) out.push(...obj(x).targets(S, x)); return out;
    }

    // ---------- Desenho ----------
    const put = (g, n, x, y, w, h = w, k = 1) => Sprites.draw(g, n, x, y, w * k, h * k);
    const text = (g, t, x, y, s, c = '#fff') => { g.font = `700 ${s}px Fredoka, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = s * 0.34; g.strokeStyle = INK; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
    function bar(g, [a, b, c, d], on, hit) {
      if (!on) { g.globalAlpha = 0.35; g.setLineDash([4, 9]); g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = '#ffe98a'; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; return; }
      const n = Math.hypot(c - a, d - b); g.save(); g.translate((a + c) / 2, (b + d) / 2 + hit * 2); g.rotate(Math.atan2(d - b, c - a)); if (!Sprites.draw(g, 'table-door', 0, 0, n + 4, 22)) { g.fillStyle = '#7b8bb2'; g.fillRect(-n / 2, -6, n, 12); } g.restore();
    }
    // Chão: por baixo dos blocos.
    function under(S, g, time) {
      const x = S.x, q = x.q;
      if (x.tiles) for (const z of x.tiles) { const on = z.t > 0; g.globalAlpha = on ? Math.min(1, z.t / 5) * 0.62 + z.k * 0.3 : 0.16; g.fillStyle = on ? C[z.c][0] : '#fff'; g.beginPath(); g.roundRect(z.x + 1.5, z.y + 1.5, 42, 42, 8); if (on) g.fill(); else { g.lineWidth = 1.6; g.strokeStyle = '#fff'; g.stroke(); } g.globalAlpha = 1; }
      if (q.obj === 'raid') { g.globalAlpha = 0.75; g.strokeStyle = '#ff4d5e'; g.lineWidth = 4; g.setLineDash([12, 9]); g.beginPath(); g.moveTo(14, x.line); g.lineTo(386, x.line); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      for (const o of here(x)) {
        const k = 1 + o.hit * 0.18;
        if (o.k === 'portal') { g.save(); g.translate(o.x, o.y); g.globalAlpha = 0.4; G.disc(g, 0, 0, 25, C[o.c][0]); g.globalAlpha = 1; g.rotate(time * 2.4); put(g, 'x-portal', 0, 0, 42, 42, k); g.restore(); g.strokeStyle = C[o.c][0]; g.lineWidth = 3; g.beginPath(); g.arc(o.x, o.y, 21 * k, 0, TAU); g.stroke(); }
        if (o.k === 'out') { g.globalAlpha = 0.75; g.setLineDash([5, 6]); g.lineDashOffset = -time * 20; g.strokeStyle = C[o.c][0]; g.lineWidth = 3.5; g.beginPath(); g.arc(o.x, o.y, 15 * k, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
        if (o.k === 'tint') { for (const [w, c] of [[11, INK], [7, C[o.c][0]], [2.2, C[o.c][1]]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(o.x, o.y, 21 * k, 0, TAU); g.stroke(); } g.globalAlpha = 0.3 + o.hit * 0.4; G.disc(g, o.x, o.y, 17, C[o.c][0]); g.globalAlpha = 1; }
        if (o.k === 'mag') { if (o.cd <= 0) { g.globalAlpha = 0.22 + Math.sin(time * 5) * 0.08; G.disc(g, o.x, o.y, 32, '#ff5a7a'); } g.globalAlpha = o.cd > 0 ? 0.55 : 1; put(g, 'x-magnet', o.x, o.y, 46, 46, k); g.globalAlpha = 1; }
        if (o.k === 'sw') put(g, 'x-switch', o.x, o.y, 46, 46, k);
        if (o.k === 'plate') { put(g, o.t > 0 ? 'x-plate-on' : 'x-plate', o.x, o.y, 46, 46, k); if (o.t > 0) { g.lineWidth = 5; g.strokeStyle = '#ffe47a'; g.beginPath(); g.arc(o.x, o.y, 27, -Math.PI / 2, -Math.PI / 2 + TAU * o.t / 5); g.stroke(); } }
        if (o.k === 'cage') { put(g, 'x-cage', o.x, o.y, 50, 50, k); if (S.balls.length < 2) text(g, `${2 - (o.n || 0)}`, o.x, o.y + 8, 22, '#7dffb0'); }
        if (o.k === 'lift') { if (shut(S, o)) { g.globalAlpha = 0.6; put(g, 'x-lift', o.x, o.y, 42); g.globalAlpha = 1; put(g, 'icon-lock', o.x, o.y, 28); continue; } g.globalAlpha = 0.28 + Math.sin(time * 5) * 0.1; G.disc(g, o.x, o.y, 32, '#4dff9a'); g.globalAlpha = 1; put(g, 'x-lift', o.x, o.y, 44, 44, k); }
        if (o.k === 'bar') bar(g, o.s, o.door ? !o.open : x.gate === o.on, o.hit);
      }
      if (x.lit) { const k = 1 + Math.sin(time * 8) * 0.12; g.save(); g.translate(x.lit.x, x.lit.y); g.globalAlpha = 0.35; G.disc(g, 0, 0, 40, '#7dffb0'); g.globalAlpha = 1; g.rotate(Math.PI / 2); put(g, 'x-lamp', 0, 0, 62, 62, k); g.restore(); }
    }
    // Por cima dos blocos.
    function over(S, g, time) {
      const x = S.x, q = x.q;
      for (const p of S.blocks) {
        if (p.out || p.t < 0) continue; const y = p.y - 2.4;
        if (p.tint != null) { g.globalAlpha = 0.5; g.fillStyle = C[p.tint][0]; g.beginPath(); g.roundRect(p.x - 13, y - 11.5, 26, 23, 5); g.fill(); g.globalAlpha = 1; g.lineWidth = 2.4; g.strokeStyle = C[p.tint][1]; g.stroke(); if (p.gem >= 0) G.gemAt(p.gem, p.x, y, 0.8); }
        if (p.pet != null) { G.disc(g, p.x, y, 17, INK); G.disc(g, p.x, y, 15, '#fff6d8'); const im = petPic(p.pet); if (im.complete && im.naturalWidth) g.drawImage(im, p.x - 15, y - 15, 30, 30); }
        if (p.ice) put(g, 'x-ice', p.x, y, 30, 28);
        if (p.iced && !p.ice) { g.globalAlpha = 0.85; g.lineWidth = 3; g.strokeStyle = '#bff0ff'; g.beginPath(); g.arc(p.x, y, 13, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - p.thaw / 6)); g.stroke(); g.globalAlpha = 1; }
        if (p.fuse > 0) { const hot = p.fuse < 5; text(g, Math.ceil(p.fuse), p.x, y + 7 + (hot ? Math.sin(time * 16) : 0), hot ? 21 : 17, hot ? '#ff6a5a' : '#fff'); }
      }
      if (x.cells) for (const z of x.cells.values()) put(g, 'x-slime', 32 + z.c * 28, 60 + z.r * 28 + Math.sin(time * 3 + z.c) * 1.4, 33, 33, 0.4 + z.t * 0.6);
      if (x.spots) { const [X, y] = x.spots[x.at], has = S.balls.some((b) => b.key), k = 1 + x.hit * 0.15 + (has ? Math.sin(time * 7) * 0.06 : 0); g.globalAlpha = has ? 0.45 : 0.2; G.disc(g, X, y, 38, '#ffe47a'); g.globalAlpha = 1; put(g, 'icon-safe', X, y, 56, 56, k); if (!has) { const o = S.tab.parts.find((z) => z.k === 'R'); put(g, 'power-key', o.x, o.y - 4 + Math.sin(time * 5) * 3, 34); } }
      if (x.orbs) for (const o of x.orbs) { const on = x.seq[x.pos] === o.c, k = 1 + o.hit * 0.16; if (on) { g.globalAlpha = 0.4 + Math.sin(time * 6) * 0.15; G.disc(g, o.x, o.y, 34, C[o.c][0]); g.globalAlpha = 1; } G.disc(g, o.x, o.y + 5, 26 * k, INK); G.disc(g, o.x, o.y, 25 * k, '#f2b22c'); G.disc(g, o.x, o.y, 20 * k, C[o.c][2]); G.gemAt(o.c, o.x, o.y, 1.15 * k); }
      if (x.b) {
        const o = x.b, k = 1 + o.hit * 0.12; for (const s of obj(x).walls(x)) bar(g, s, true, 0);
        G.disc(g, o.x, o.y + 9, o.r + 3, 'rgba(6,1,18,.45)'); put(g, 'x-boss', o.x, o.y, o.r * 2.24, o.r * 2.24, k); if (o.hit > 0.3) { g.globalAlpha = o.hit * 0.5; G.disc(g, o.x, o.y, o.r, '#fff'); g.globalAlpha = 1; }
        for (const [w, c] of [[15, INK], [10, '#ff3d62'], [4, '#ffd0da']]) { g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(o.x, o.y, o.r + 4 + Math.sin(time * 8) * 1.5, o.a - 0.8, o.a + 0.8); g.stroke(); }
        const w = 120, X = o.x - w / 2, y = o.y - o.r - 22; g.fillStyle = INK; g.beginPath(); g.roundRect(X - 3, y - 3, w + 6, 14, 7); g.fill(); g.fillStyle = '#ff3d62'; g.beginPath(); g.roundRect(X, y, Math.max(8, w * (1 - x.got / x.need)), 8, 4); g.fill();
      }
      if (x.foes) for (const o of x.foes) { const s = o.big ? 46 : 34; G.disc(g, o.x, o.y + 6, s * 0.42, 'rgba(6,1,18,.4)'); put(g, 'block-piggy', o.x, o.y + Math.sin(time * 7 + o.p) * 1.6, s, s, 1 + o.hit * 0.15); if (o.big && o.hp > 1) { g.lineWidth = 3; g.strokeStyle = '#e6eefc'; g.beginPath(); g.arc(o.x, o.y, s * 0.48, 0, TAU); g.stroke(); } }
      if (x.fly) { const f = x.fly, im = petPic(f.pet), k = 1 + f.t * 1.4; g.globalAlpha = Math.max(0, 1 - f.t / 1.1); if (im.complete && im.naturalWidth) g.drawImage(im, f.x - 17 * k, f.y - 17 * k - f.t * 60, 34 * k, 34 * k); g.globalAlpha = 1; }
    }
    // Sobre a bola: cor, chave e seta do ímã.
    function onBall(S, g, time) {
      for (const b of S.balls) {
        if (b.tint != null) { g.lineWidth = 3.4; g.strokeStyle = C[b.tint][0]; g.beginPath(); g.arc(b.x, b.y - 1, 10.5, 0, TAU); g.stroke(); g.globalAlpha = 0.45; G.disc(g, b.x, b.y - 1, 8, C[b.tint][0]); g.globalAlpha = 1; }
        if (b.key) put(g, 'power-key', b.x, b.y - 19 + Math.sin(time * 6) * 2, 24);
        if (b.mag) { const q = b.mag; g.save(); g.translate(b.x, b.y); g.rotate(q.a); for (const [w, c] of [[9, INK], [5, '#ffe47a']]) { g.lineCap = g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(18, 0); g.lineTo(66, 0); g.moveTo(54, -10); g.lineTo(67, 0); g.lineTo(54, 10); g.stroke(); } g.restore(); g.lineWidth = 4; g.strokeStyle = '#7dffb0'; g.beginPath(); g.arc(b.x, b.y, 28, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, q.t / 2.6)); g.stroke(); }
      }
      const x = S.x; if (x.floors.length > 1) for (let i = 0; i < x.floors.length; i++) { const y = 300 - i * 25; G.disc(g, 377, y, 11, INK); G.disc(g, 377, y, 9, i === x.floor ? '#ffe05a' : '#6a4a94'); g.font = '700 13px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillStyle = i === x.floor ? INK : '#e6d8ff'; g.fillText(i + 1, 377, y + 4.6); }
    }
    function hud(S) {
      const x = S.x, o = obj(x); let h = o ? (o.hud ? o.hud(S, x) : chip(x.icon, `${x.got}/${x.need}`)) : S.goals.map((q) => `<span class="need${q.got >= q.n ? ' ok' : ''}">${Gems.svg(q.c)}<b>${q.got >= q.n ? '✓' : q.n - q.got}</b></span>`).join('');
      if (x.q.shots) h += chip(pic('x-shot.svg'), x.shots); return h;
    }
    return { setup, step, vfx, drain, carry, ball, vault, targets, press, lost, win, under, over, onBall, hud };
  }
  return { L, find, plan, run };
})();
