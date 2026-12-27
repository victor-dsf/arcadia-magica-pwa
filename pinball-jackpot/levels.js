// As fases: 14 por estágio. Cada uma junta uma planta (onde ficam Coelho, pedras e peças), obstáculos, regras e jackpots.
// Código de uma rodada: mesa(s) + número da planta + ' (espelhada) + ~ (o Coelho anda) + -letras dos obstáculos + +ação.
// Ex.: "ab0'-s" = trilhos com sinuca, planta 0 espelhada, com cata-ventos. A primeira mesa manda na captura da carta.
window.Levels = (() => {
  const W = 400, PER = 14, CARDS = [1, 3, 6, 8, 11, 13];   // fases (de 0 a 13) que dão carta
  // v: Coelho; b: pedras que rebatem; r: trilhos; k: caçapas; rk: ponta do triângulo de joias; g: sacos; s: caixas-fortes.
  // ob: p pinos [x, y]; o barreira móvel [x, y, vai e vem]; c catavento [x, y]; x caixa [x, y].
  const TOP = [[112, 122], [288, 122], [200, 92]], LR = [['L', 82, 352], ['R', 318, 352]], SIDE = [[28, 176], [372, 176], [28, 330], [372, 330]];
  const PLANS = {
    a0: { v: [200, 238], b: TOP, r: LR, ob: { p: [[200, 330], [150, 410], [250, 410]], o: [[200, 420, 70]], c: [[200, 370]], x: [[155, 335], [245, 335]] } },
    a1: { v: [200, 238], b: TOP, r: [LR[0], ['M', 1, 130], LR[1]], ob: { p: [[255, 400], [195, 420], [285, 440]], o: [[225, 440, 60]], x: [[312, 262], [88, 262]] } },
    a2: { v: [200, 165], b: [[92, 262], [308, 262]], r: [['L', 82, 390], ['M', 1, 130], ['R', 318, 390]], ob: { p: [[200, 360], [250, 410], [185, 440]], o: [[200, 440, 70]], c: [[205, 375]], x: [[275, 330], [205, 370]] } },
    a3: { v: [200, 300], b: [[120, 150], [280, 150], [200, 110]], r: [['L', 82, 330], ['M', 1, 130], ['R', 318, 330]], ob: { p: [[100, 225], [300, 225], [300, 440]], o: [[200, 195, 60]], c: [[200, 195]], x: [[85, 430], [315, 430]] } },
    a4: { v: [140, 230], b: [[245, 120], [310, 190], [165, 95]], r: [['M', -1, 270], LR[1]], ob: { p: [[285, 270], [180, 420], [110, 420]], o: [[170, 430, 60]], c: [[292, 270]], x: [[60, 400], [120, 430]] } },
    a5: { v: [200, 130], b: [[92, 130], [308, 130], [200, 235]], r: [['H', 62, 400, 78, 130], ['H', 338, 400, -78, 270]], ob: { p: [[175, 320], [225, 320], [200, 375]], o: [[200, 320, 45]], c: [[200, 350]], x: [[200, 320], [200, 400]] } },
    a6: { v: [255, 185], b: [[110, 135], [120, 235], [185, 92]], r: [['L', 82, 390], ['M', 1, 140]], ob: { p: [[315, 320], [330, 400], [180, 330]], o: [[240, 420, 70]], c: [[325, 340]], x: [[330, 330], [290, 410]] } },
    b0: { v: [200, 238], b: TOP, k: SIDE, rk: [200, 420], ob: { p: [[100, 220], [300, 220], [100, 290], [300, 290]], c: [[92, 250], [308, 250]], x: [[95, 250], [305, 250]] } },
    b1: { v: [200, 150], b: [[78, 175], [322, 175]], k: [[28, 280], [372, 280], [28, 415], [372, 415]], rk: [200, 430], ob: { p: [[140, 260], [200, 250], [260, 260]], o: [[200, 265, 90]], c: [[200, 270]], x: [[115, 290], [285, 290]] } },
    b2: { v: [110, 230], b: [[230, 120], [310, 180], [300, 80]], k: [[372, 300], [372, 110], [28, 390], [28, 110]], rk: [250, 430], ob: { p: [[205, 290], [235, 230], [300, 290]], o: [[255, 275, 50]], c: [[225, 240]], x: [[205, 230], [290, 275]] } },
    b3: { v: [200, 110], b: [[200, 225], [58, 150], [342, 150]], k: [[110, 235], [290, 235], [28, 370], [372, 370]], rk: [200, 435], ob: { p: [[155, 300], [200, 290], [245, 300]], o: [[200, 295, 80]], c: [[60, 285], [340, 285]], x: [[55, 280], [345, 280]] } },
    b4: { v: [200, 330], b: [[80, 145], [320, 145]], k: [[28, 235], [372, 235], [28, 385], [372, 385]], rk: [200, 225], ob: { p: [[110, 250], [290, 250], [110, 420], [290, 420]], o: [[200, 75, 80]], c: [[95, 300], [305, 300]], x: [[100, 290], [300, 290]] } },
    b5: { v: [300, 250], b: [[95, 110], [200, 85], [180, 195]], k: [[28, 180], [28, 330], [372, 110], [372, 400]], rk: [150, 430], ob: { p: [[90, 250], [150, 290], [210, 285]], o: [[165, 285, 35]], c: [[170, 285]], x: [[85, 240], [100, 305]] } },
    c0: { v: [200, 238], b: TOP, g: [[82, 316], [200, 352], [318, 316]], ob: { p: [[130, 415], [270, 415], [200, 445]], o: [[200, 440, 80]], c: [[120, 425], [280, 425]], x: [[115, 415], [285, 415]] } },
    c1: { v: [200, 330], b: [[120, 105], [280, 105]], g: [[82, 225], [200, 195], [318, 225]], ob: { p: [[85, 320], [315, 320], [130, 410], [270, 410]], o: [[200, 435, 90]], c: [[90, 335], [310, 335]], x: [[95, 330], [305, 330]] } },
    c2: { v: [105, 175], b: [[170, 95], [345, 78]], g: [[290, 170], [170, 300], [290, 395]], ob: { p: [[55, 270], [80, 390], [150, 420]], o: [[115, 430, 40]], c: [[70, 400]], x: [[60, 380], [130, 410]] } },
    c3: { v: [200, 135], b: [[85, 145], [315, 145], [200, 265]], g: [[85, 255], [200, 385], [315, 255]], ob: { p: [[92, 345], [308, 345], [80, 420], [320, 420]], c: [[75, 385], [325, 385]], x: [[75, 380], [325, 380]] } },
    c4: { v: [95, 260], b: [[100, 130], [162, 82]], g: [[260, 145], [260, 260], [260, 375]], ob: { p: [[70, 370], [140, 370], [105, 425]], o: [[100, 410, 45]], c: [[95, 385]], x: [[75, 375], [130, 415]] } },
    d0: { v: [200, 238], b: TOP, s: [[92, 326], [308, 326], [200, 398]], ob: { p: [[110, 425], [290, 425], [60, 240], [340, 240]], c: [[75, 220], [325, 220]], x: [[90, 430], [310, 430]] } },
    d1: { v: [200, 340], b: [[105, 115], [295, 115]], s: [[90, 250], [310, 250], [200, 185]], ob: { p: [[90, 360], [310, 360], [140, 430], [260, 430]], o: [[200, 440, 90]], c: [[95, 390], [305, 390]], x: [[100, 390], [300, 390]] } },
    d2: { v: [110, 180], b: [[205, 95], [340, 95]], s: [[290, 190], [120, 350], [280, 355]], ob: { p: [[200, 240], [200, 300], [200, 430]], o: [[200, 440, 80]], c: [[205, 262]], x: [[200, 235], [200, 420]] } },
    d3: { v: [200, 125], b: [[80, 135], [320, 135]], s: [[95, 250], [305, 250], [200, 385]], ob: { p: [[85, 370], [315, 370], [200, 300]], c: [[200, 260]], x: [[85, 385], [315, 385]] } },
    d4: { v: [300, 285], b: [[195, 100], [300, 100]], s: [[95, 185], [185, 315], [90, 415]], ob: { p: [[235, 205], [265, 400], [335, 420]], o: [[280, 420, 45]], c: [[300, 190]], x: [[245, 420], [325, 400]] } },
    ab0: { v: [200, 180], b: [[80, 120], [320, 120]], r: [['M', 1, 130]], k: [[28, 230], [372, 230], [28, 380], [372, 380]], rk: [200, 440], ob: { c: [[80, 300], [320, 300]], x: [[80, 290], [320, 290]] } },
    ab1: { v: [130, 198], b: [[260, 120], [315, 205]], r: [['M', -1, 270]], k: [[372, 300], [372, 110], [28, 110], [28, 400]], rk: [215, 440], ob: { c: [[305, 305]], x: [[290, 300], [70, 340]] } },
    ac0: { v: [200, 170], b: [[110, 130], [290, 130]], r: LR, g: [[200, 295], [145, 420], [255, 420]], ob: { p: [[95, 230], [305, 230]], x: [[110, 240], [290, 240]] } },
    ac1: { v: [140, 230], b: [[205, 95], [85, 110]], r: [['M', -1, 270]], g: [[310, 150], [310, 260], [310, 370]], ob: { p: [[60, 380], [110, 430]], o: [[125, 430, 50]] } },
    ad0: { v: [200, 175], b: [[110, 130], [290, 130]], r: LR, s: [[200, 305], [145, 415], [255, 415]], ob: { p: [[100, 240], [300, 240]], x: [[105, 245], [295, 245]] } },
    ad1: { v: [200, 115], b: [[92, 125], [308, 125]], r: [['H', 58, 400, 72, 130], ['H', 342, 400, -72, 270]], s: [[200, 245], [200, 370]], ob: { p: [[90, 200], [310, 200]] } },
    bc0: { v: [200, 130], b: [[90, 125], [310, 125]], k: [[28, 340], [372, 340], [28, 440], [372, 440]], rk: [200, 445], g: [[85, 235], [200, 265], [315, 235]], ob: { p: [[85, 325], [315, 325]], x: [[90, 330], [310, 330]] } },
    bc1: { v: [105, 200], b: [[205, 135], [100, 95]], k: [[28, 310], [28, 430], [372, 445], [205, 50]], rk: [150, 440], g: [[300, 140], [300, 250], [300, 360]], ob: { p: [[205, 235], [190, 300]], c: [[205, 265]] } },
    bd0: { v: [200, 150], b: [[95, 135], [305, 135]], k: [[28, 200], [372, 200], [28, 400], [372, 400]], rk: [200, 440], s: [[95, 290], [305, 290]], ob: { p: [[175, 270], [225, 270]], c: [[200, 275]], x: [[200, 265]] } },
    bd1: { v: [110, 180], b: [[205, 125], [340, 95]], k: [[28, 300], [28, 420], [372, 430], [205, 50]], rk: [150, 440], s: [[290, 205], [290, 335]], ob: { p: [[200, 230], [165, 290]], c: [[185, 280]] } },
    cd0: { v: [200, 235], b: [], g: [[80, 185], [200, 110], [320, 185]], s: [[95, 335], [305, 335], [200, 400]], ob: { p: [[90, 430], [310, 430]], x: [[90, 435], [310, 435]] } },
    cd1: { v: [290, 340], b: [[310, 240]], g: [[90, 145], [200, 145], [310, 145]], s: [[95, 280], [175, 390]], ob: { p: [[210, 260], [60, 380]], c: [[205, 260]] } }
  };

  // [rodadas, nível das regras]. O nível liga as novidades de cada mesa (modes.js, `news`).
  const STAGES = [
    { act: 'impulso', ph: [['a0', 0], ['a5', 0], ['a1 a1', 1], ['a2-x', 1], ['a3 a0-p', 2], ['a4-o', 2], ['a5-c a2', 3], ['a6-p', 3], ["a1-o a4'-o", 3], ["a3-c a6'", 4], ['a5-x a2-c', 4], ["a4-c a1-x", 4], ["a6'-o a3-x", 4], ['a2-p a3-c a1-o', 5]] },
    { act: 'golpe', ph: [['b0', 0], ['b1', 0], ['b2 b0', 1], ['b3-x', 2], ['ab0 ab0', 2], ['b4~', 2], ["ab1 b5-c", 3], ["b2'-o", 3], ['b1~ ab0-c', 3], ["b3-o b5'", 4], ["ab1'-x ab0", 4], ['b4-c b1-p', 4], ["ab0-x b2-c", 4], ["b1-c ab1-c b4-o", 5]] },
    { act: 'dedo', ph: [['c0', 0], ['c3', 0], ['c1 c0', 1], ['c2-x', 2], ['ca0 ca0', 2], ['c4-o', 2], ["cb0 c3-c", 3], ["ca1'", 3], ["c1-o cb1", 3], ["c2'-c c4'", 4], ['cb0-x ca0', 4], ['c0-o ca1-o', 4], ["cb1'-c c3-p", 4], ["c1-c cb0 ca0-x", 5]] },
    { act: 'ima', ph: [['d0', 0], ['d3', 0], ['d1 d0', 1], ['d2-o', 2], ['da0 da0', 2], ['d4-x', 2], ["dc0 d3-c", 3], ["db0", 3], ["d1-c da1", 3], ["dc1 d2'-c", 4], ["db1-c d4'-p", 4], ["da0-x dc0-x", 4], ["d1-o db0-c", 4], ["d3-x dc1-c da1-p", 5]] },
    { act: 'ima', ph: [['a1+ima', 2], ['ab0+impulso', 2], ["c1+golpe ca0+golpe", 2], ['db0+dedo', 2], ['a5-c+rebate da1+rebate', 3], ['cb1+ima', 3], ["dc0+golpe b1~+impulso", 3], ["ad0-x+dedo", 3], ["bc0+golpe d4-o+rebate", 3], ["ab1'-c+ima cd1+dedo", 4], ["bd1-c+impulso a3-c+golpe", 4], ["ca1-o+dedo c2'-x+rebate", 4], ["dc0-x+golpe ab0-x+dedo", 4], ["bd0-c+ima ac0-x+impulso dc1-c+rebate", 5]] }
  ];

  const flip = (L) => {
    const m = (q) => (q ? q.map(([x, ...z]) => [W - x, ...z]) : q), ob = {}; for (const k in L.ob) ob[k] = m(L.ob[k]);
    return { ...L, v: [W - L.v[0], L.v[1]], b: m(L.b), k: m(L.k), g: m(L.g), s: m(L.s), rk: L.rk && [W - L.rk[0], L.rk[1]], ob,
      r: L.r && L.r.map(([t, a, b, w, ex]) => (t === 'M' ? ['M', -a, W - b] : t === 'H' ? ['H', W - a, b, -w, W - ex] : [t === 'L' ? 'R' : 'L', W - a, b])) };
  };
  function parse(code, act) {
    const [, t, n, mir, walk, ob, a] = code.match(/^([a-d]+)(\d)('?)(~?)(?:-([a-z]+))?(?:\+(\w+))?$/), L = PLANS[[...t].sort().join('') + n];
    return { t, act: a || act, L: mir ? flip(L) : L, walk: walk ? 45 : 0, ob: ob || '' };
  }
  const phase = (st, ph) => { const [c, f] = STAGES[st].ph[ph], card = CARDS.indexOf(ph); return { plan: c.split(' ').map((q) => parse(q, STAGES[st].act)), f, card: card < 0 ? -1 : st * 6 + card, boss: ph === PER - 1 }; };
  // Laboratório: planta sorteada, para as mesas não ficarem sempre iguais.
  function any(t, act) { const k = [...t].sort().join(''), P = Object.keys(PLANS).filter((q) => q.replace(/\d/, '') === k), n = P[Math.floor(Math.random() * P.length)], o = ['', ...Object.keys(PLANS[n].ob)]; return parse(`${t}${n.slice(-1)}${Math.random() < 0.5 ? "'" : ''}-${o[Math.floor(Math.random() * o.length)] || 'n'}`, act); }

  // ---------- O que a fase traz de novo ----------
  const NAMES = { p: ['Cones de obra', 'Boias', 'Colunas', 'Refletores', 'Pilhas de moedas'], o: ['Um ônibus atravessa a mesa', 'Um barco atravessa a mesa', 'Uma vitrine atravessa a mesa', 'Uma limusine atravessa a mesa', 'Uma barra de ouro atravessa a mesa'],
    c: ['Cata-ventos', 'Lemes', 'Catracas', 'Hélices', 'Volantes'], x: ['Caixas', 'Baús', 'Porta-joias', 'Malas', 'Cofres pequenos'] };
  const tell = (st, k) => (k === 'o' ? `${NAMES.o[st]}.` : `${NAMES[k][st]} ${k === 'p' ? 'desviam a bola' : k === 'c' ? 'giram e arremessam a bola' : 'quebram com duas batidas e pagam moedas'}.`);
  function news(st, ph, modes) {
    const P = phase(st, ph), out = [], seen = { f: -1, t: new Set(), o: new Set(), walk: false };
    for (let i = 0; i < ph; i++) { const q = phase(st, i); seen.f = Math.max(seen.f, q.f); for (const r of q.plan) { seen.t.add(r.t); for (const k of r.ob) seen.o.add(k); seen.walk = seen.walk || !!r.walk; } }
    if (P.boss) out.push('O chefe: o Barão joga pedras de ônix. Toque nelas para rebater.');
    if (!ph) out.push(modes[P.plan[0].t].hint);
    for (const r of P.plan) if (r.t.length > 1 && !seen.t.has(r.t)) { seen.t.add(r.t); out.push(`Mistura: ${modes[r.t].name.toLowerCase()} na mesma mesa.`); }
    const M = modes[P.plan[0].t[0]]; if (!P.boss && P.f > seen.f && ph && M.news[P.f] && st < 4) out.push(`Novo: ${M.news[P.f]}.`);
    for (const r of P.plan) { for (const k of r.ob) if (!seen.o.has(k)) { seen.o.add(k); out.push(tell(st, k)); } if (r.walk && !seen.walk) { seen.walk = true; out.push('O Coelho não fica parado.'); } }
    if (!out.length) out.push(P.plan.length > 1 ? 'O Coelho troca de lugar a cada jackpot.' : 'O Coelho e as peças mudaram de lugar.');
    return out.slice(0, 2).join(' ');
  }
  return { PER, CARDS, PLANS, STAGES, phase, any, news };
})();

// Obstáculos: não carregam o cofre (só a caixa paga), mas mudam o caminho da bola e das joias.
window.Obstacles = (G) => {
  const { TAU } = G, INK = '#2b0a4a', TINT = [['#ff8a2a', '#ffd9b0'], ['#ff4a5e', '#fff'], ['#b04ae0', '#f0d0ff'], ['#ff5ab8', '#ffe0f4'], ['#1fae58', '#c8ffd8']];
  function make(spec) {
    const out = [];
    for (const k of spec.ob) for (const [x, y, amp] of spec.L.ob[k] || []) out.push({ k, x, y, x0: x, amp: amp || 0, w: k === 'o' ? 62 : 28, h: k === 'o' ? 20 : 28, r: k === 'p' ? 7 : k === 'c' ? 5 : 0, l: 27, a: 0, v: 0, hp: 2, dead: 0, hit: 0, t: out.length * 2 });
    return out;
  }
  function step(L, g) {
    for (const o of L) {
      o.hit = Math.max(0, o.hit - g * 5); if (o.dead > 0) { o.dead -= g; if (o.dead <= 0) { o.hp = 2; o.hit = 1; } }
      if (o.k === 'o') { o.t += g; const x = o.x0 + Math.sin(o.t * 0.9) * o.amp; o.v = g ? (x - o.x) / g : 0; o.x = x; }
      if (o.k === 'c') { o.spd = (o.spd || 2.4) + (2.4 - (o.spd || 2.4)) * Math.min(1, g); o.a += o.spd * g * (o.x0 > 200 ? -1 : 1); }
    }
  }
  // Ponto do obstáculo mais perto de (x, y).
  function near(o, x, y) {
    if (o.k === 'p') return [o.x, o.y];
    if (o.k === 'c') { const c = Math.cos(o.a), s = Math.sin(o.a), t = Math.max(-o.l, Math.min(o.l, (x - o.x) * c + (y - o.y) * s)); return [o.x + c * t, o.y + s * t]; }
    return [Math.max(o.x - o.w / 2, Math.min(o.x + o.w / 2, x)), Math.max(o.y - o.h / 2, Math.min(o.y + o.h / 2, y))];
  }
  // Serve para a bola e para as joias. Devolve true se bateu.
  function touch(o, b, R) {
    if (o.dead > 0) return false;
    let [qx, qy] = near(o, b.x, b.y), dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy); const rr = R + o.r;
    if (d >= rr) return false;
    if (d < 0.01) { dx = 0; dy = b.y < o.y ? -1 : 1; d = 1; if (o.w && o.k !== 'p' && o.k !== 'c') qy = o.y + dy * o.h / 2; }
    const nx = dx / d, ny = dy / d; let sx = 0, sy = 0;
    if (o.k === 'o') sx = o.v; if (o.k === 'c') { const w = o.spd * (o.x0 > 200 ? -1 : 1); sx = -(qy - o.y) * w * 2; sy = (qx - o.x) * w * 2; }
    b.x = qx + nx * rr; b.y = qy + ny * rr;
    const vn = (b.vx - sx) * nx + (b.vy - sy) * ny, kick = { p: 110, o: 170, c: 210, x: 220 }[o.k];
    if (vn < 0) { b.vx -= 1.65 * vn * nx; b.vy -= 1.65 * vn * ny; }
    const now = b.vx * nx + b.vy * ny; if (now < kick) { b.vx += (kick - now) * nx; b.vy += (kick - now) * ny; }
    return true;
  }
  function ball(L, b) {
    if (b.ghost > 0) return;
    for (const o of L) {
      const vx = b.vx, vy = b.vy; if (!touch(o, b, G.size(b))) continue;
      const fresh = o.hit < 0.5; o.hit = 1; if (!fresh) continue;
      if (o.k === 'c') o.spd = Math.min(9, (o.spd || 2.4) + 3);
      if (o.k !== 'x') { G.hit(o.k === 'p' ? 10 : 25, o.x, o.y - 20); continue; }
      o.hp -= b.comet > 0 ? 2 : 1; G.hit(60, o.x, o.y - 22); G.burst(o.x, o.y, '#ffcf3a', 8);
      if (o.hp > 0) continue;
      o.dead = 14; o.hit = 0; b.vx = vx * 0.8; b.vy = vy * 0.8;   // a caixa quebra e a bola atravessa
      G.gain(G.S.need * 0.05, o.x, o.y); G.coinPop(o.x, o.y, 14); G.notes(o.x, o.y, 6); G.burst(o.x, o.y, '#d98a3a', 16); G.quake(6); G.ring(o.x, o.y, 60); G.word('Quebrou!', o.x < 120 ? 120 : o.x > 280 ? 280 : o.x, o.y - 34, 26, '#ffe98a');
    }
  }
  function draw(L, ctx, st) {
    const [c, l] = TINT[st], box = (x, y, w, h, r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
    for (const o of L) {
      if (o.dead > 0) { ctx.globalAlpha = o.dead < 1 ? 0.6 : 0.16; box(o.x - 14, o.y - 14, 28, 28, 6, INK); ctx.globalAlpha = 1; continue; }
      const k = 1 + o.hit * 0.14; ctx.save(); ctx.translate(o.x, o.y); ctx.scale(k, k);
      if (o.k === 'p') { G.disc(ctx, 0, 3, 11, 'rgba(28,6,48,.35)'); G.disc(ctx, 0, 0, 10.5, INK); G.disc(ctx, 0, 0, 8.5, o.hit > 0.2 ? '#fff' : c); G.disc(ctx, 0, 0, 5.4, l); G.disc(ctx, 0, 0, 3, c); }
      if (o.k === 'c') {
        ctx.rotate(o.a); ctx.lineCap = 'round';
        for (const [w, f] of [[15, INK], [10, '#e0921a'], [6, '#ffdc50']]) { ctx.lineWidth = w; ctx.strokeStyle = f; ctx.beginPath(); ctx.moveTo(-o.l, 0); ctx.lineTo(o.l, 0); ctx.stroke(); }
        for (const s of [-1, 1]) { G.disc(ctx, s * o.l, 0, 6.5, INK); G.disc(ctx, s * o.l, 0, 4.6, c); } G.disc(ctx, 0, 0, 11, INK); G.disc(ctx, 0, 0, 8.6, c); G.disc(ctx, 0, 0, 4, l);
      }
      if (o.k === 'x') {
        box(-16, -13, 32, 32, 7, 'rgba(28,6,48,.35)'); box(-16.5, -16.5, 33, 33, 7, INK); box(-14, -14, 28, 28, 5, st === 4 ? '#8a96b8' : '#c9803a'); box(-14, -14, 28, 9, 4, st === 4 ? '#b8c2dc' : '#e8a85a'); box(-14, -4, 28, 3, 0, INK); box(-5.5, -7, 11, 11, 3, INK); box(-3.5, -5, 7, 7, 2, '#ffdc50');
        if (o.hp < 2) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-12, -9); ctx.lineTo(-4, 1); ctx.lineTo(-9, 7); ctx.lineTo(1, 13); ctx.moveTo(12, -4); ctx.lineTo(5, 6); ctx.stroke(); }
      }
      if (o.k === 'o') {
        const s = o.v < 0 ? -1 : 1; ctx.scale(s, 1); box(-32, -8, 64, 22, 8, 'rgba(28,6,48,.35)');
        if (st === 1) { G.poly([[-34, -5], [34, -5], [24, 14], [-24, 14]], INK); G.poly([[-30, -2], [30, -2], [22, 11], [-22, 11]], '#fff'); box(-24, 2, 48, 3, 0, c); box(-15, -13, 26, 11, 3, INK); box(-13, -11, 22, 9, 2, '#8fd8ff'); }
        else if (st === 4) { G.poly([[-34, 13], [-26, -13], [26, -13], [34, 13]], INK); G.poly([[-30, 10.5], [-24, -10.5], [24, -10.5], [30, 10.5]], '#f0a81c'); G.poly([[-21, -7], [21, -7], [24, 5], [-24, 5]], '#ffdc50'); }
        else if (st === 2) { box(-33.5, -12.5, 67, 25, 6, INK); box(-31, -10, 62, 20, 4, '#cfeeff'); for (const [x, q] of [[-19, 3], [0, 0], [19, 2]]) G.gem(q, x, 0, 0.55); box(-31, 7, 62, 3, 0, '#f0a81c'); }
        else { box(-33.5, -12.5, 67, 24, 7, INK); box(-31, -10, 62, 19, 5, st ? '#fff' : '#ff8a2a'); for (let i = 0; i < 4; i++) box(-26 + i * 13, -7, 10, 7, 2, st ? '#4a2a7a' : '#d8f4ff'); box(-31, 3, 62, 2.4, 0, st ? '#f7bb2c' : '#fff'); for (const x of [-18, 18]) { G.disc(ctx, x, 11, 5.5, INK); G.disc(ctx, x, 11, 2.4, '#d8dff0'); } }
      }
      ctx.restore();
    }
  }
  return { make, step, ball, touch, draw };
};
