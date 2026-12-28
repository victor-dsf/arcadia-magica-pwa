// Casas: um módulo do menu, separado das fases. Cada estágio tem a sua casa; ela é comprada e mobiliada com as moedas das fases.
// Casa com os 7 móveis vira uma mesa sem fim, jogada por recorde. Aqui ficam móveis, loja, gerador da mesa e regras; as telas estão em casa-telas.js.
// A casa e a mesa usam as mesmas coordenadas (400 x 720): o móvel fica na mesa exatamente onde o jogador o colocou.
window.Casa = (() => {
  const INK = '#24073d';
  // Preços: a casa, cada móvel (qualquer estilo comum) e o dourado, que custa 4 vezes o móvel. pay: moedas por diamante achado, teto por partida e bônus de recorde.
  const HOUSES = [
    { name: 'Casa da Cidade', price: 150, piece: 250, S: 2, items: ['lustre', 'quadro', 'tv', 'abajur', 'estante', 'sofa', 'tapete'] },
    { name: 'Casa do Iate', price: 600, piece: 300, S: 3, items: ['timao', 'escotilha', 'aquario', 'boia', 'bordo', 'cadeira', 'piscina'] },
    { name: 'Casa das Joias', price: 900, piece: 350, S: 2, items: ['pingente', 'espelho', 'balanca', 'vaso', 'vitrine', 'diva', 'passadeira'] },
    { name: 'Casa da Noite', price: 1200, piece: 400, S: 3, items: ['globo', 'som', 'jukebox', 'letreiro', 'bar', 'limusine', 'pista'] },
    { name: 'Casa do Banco', price: 1500, piece: 450, S: 2, items: ['relogio', 'porta', 'cofre', 'porquinho', 'arquivo', 'mesa', 'notas'] }
  ];   // items: a ordem é o lugar inicial de cada um em SPOTS; o último é sempre o do chão
  const PAY = { each: 3, max: 90, record: 50 }, HELP = 5;

  // ---------- Móveis ----------
  // w, h: tamanho. body: corpos de colisão, relativos ao centro (c: círculo, r: retângulo). n: batidas até soltar o diamante. kick: força do rebote.
  // swing: vaivém. turn: gira no desenho. floor: fica no chão e lança a bola. shelf: cheio de blocos. coins: chuva de moedas.
  // hold: engole e devolve a bola. twin: cria uma segunda bola. pulse: empurra a bola de tempos em tempos. fling: arremessa para o lado do giro. lamp: acende.
  const F = {
    lustre: { name: 'Lustre', w: 56, h: 56, body: [['c', 0, 0, 26]], n: 2, kick: 340, swing: 20, hang: true, fx: 'vidro', does: 'Balança e rebate a bola.' },
    quadro: { name: 'Quadro', w: 66, h: 54, body: [['r', 0, 0, 64, 52]], n: 2, kick: 220, fx: 'vidro', does: 'Solta o diamante escondido atrás.' },
    tv: { name: 'TV', w: 80, h: 56, body: [['r', 0, 0, 78, 52]], n: 3, kick: 240, coins: true, fx: 'vidro', does: 'Dura na queda. Quando solta o diamante, chovem moedas.' },
    abajur: { name: 'Abajur', w: 50, h: 58, body: [['r', 0, -13, 44, 30], ['c', 0, 13, 14]], n: 1, kick: 260, lamp: true, does: 'Uma batida só: acende e entrega.' },
    estante: { name: 'Estante', w: 96, h: 88, body: [], shelf: true, n: 6, does: 'Cheia de blocos para quebrar.' },
    sofa: { name: 'Sofá', w: 94, h: 52, body: [['r', 0, 0, 92, 48]], n: 2, kick: 560, fx: 'bolha', does: 'Mola: joga a bola longe.' },
    tapete: { name: 'Tapete', w: 136, h: 60, body: [], floor: true, n: 2, does: 'Passou por cima, a bola voa de volta.' },
    timao: { name: 'Timão', w: 60, h: 60, body: [['c', 0, 0, 27]], n: 2, kick: 340, swing: 20, turn: 1.1, does: 'Navega de um lado para o outro.' },
    escotilha: { name: 'Escotilha', w: 62, h: 62, body: [['c', 0, 0, 29]], n: 2, kick: 0, hold: true, does: 'Engole a bola e devolve com força.' },
    aquario: { name: 'Aquário', w: 82, h: 58, body: [['r', 0, 0, 80, 54]], n: 3, kick: 240, coins: true, fx: 'vidro', does: 'Dura na queda. Quando solta o diamante, chovem moedas.' },
    boia: { name: 'Boia', w: 56, h: 56, body: [['c', 0, 0, 26]], n: 2, kick: 470, fx: 'bolha', does: 'Rebatedor de borracha.' },
    bordo: { name: 'Armário de bordo', w: 96, h: 88, body: [], shelf: true, n: 6, does: 'Cheio de caixas para quebrar.' },
    cadeira: { name: 'Espreguiçadeira', w: 98, h: 50, body: [['r', 6, 10, 84, 20], ['r', -36, -4, 20, 30]], n: 2, kick: 560, fx: 'bolha', does: 'Mola: joga a bola longe.' },
    piscina: { name: 'Piscina', w: 136, h: 60, body: [], floor: true, n: 2, does: 'A bola mergulha e volta num jato.' },
    pingente: { name: 'Pingente', w: 58, h: 58, body: [['c', 0, 0, 26]], n: 2, kick: 340, swing: 20, hang: true, fx: 'vidro', does: 'Balança e rebate a bola.' },
    espelho: { name: 'Espelho mágico', w: 56, h: 76, body: [['c', 0, -11, 25], ['c', 0, 11, 25]], n: 2, kick: 300, twin: true, fx: 'vidro', does: 'Faz uma segunda bola. Demora a recarregar.' },
    balanca: { name: 'Balança de ouro', w: 86, h: 60, body: [['r', 0, 0, 82, 54]], n: 3, kick: 240, coins: true, does: 'Dura na queda. Quando solta o diamante, chovem moedas.' },
    vaso: { name: 'Vaso', w: 48, h: 62, body: [['c', 0, 7, 20], ['r', 0, -17, 26, 24]], n: 1, kick: 260, lamp: true, fx: 'vidro', does: 'Uma batida só: brilha e entrega.' },
    vitrine: { name: 'Vitrine', w: 96, h: 88, body: [], shelf: true, n: 6, does: 'Cheia de estojos para quebrar.' },
    diva: { name: 'Divã', w: 100, h: 52, body: [['r', 0, 8, 98, 26], ['r', -34, -8, 28, 28]], n: 2, kick: 560, fx: 'bolha', does: 'Mola: joga a bola longe.' },
    passadeira: { name: 'Tapete vermelho', w: 136, h: 60, body: [], floor: true, n: 2, does: 'Passou por cima, a bola voa de volta.' },
    globo: { name: 'Globo de luz', w: 58, h: 58, body: [['c', 0, 0, 26]], n: 2, kick: 340, swing: 20, hang: true, fx: 'vidro', does: 'Balança e rebate a bola.' },
    som: { name: 'Caixa de som', w: 58, h: 76, body: [['r', 0, 0, 54, 72]], n: 2, kick: 300, pulse: 2.2, does: 'A cada batida da música, empurra a bola que estiver perto.' },
    jukebox: { name: 'Jukebox', w: 60, h: 76, body: [['r', 0, 3, 56, 66]], n: 3, kick: 240, coins: true, does: 'Dura na queda. Quando solta o diamante, chovem moedas.' },
    letreiro: { name: 'Letreiro', w: 74, h: 48, body: [['r', 0, 0, 70, 44]], n: 1, kick: 260, lamp: true, fx: 'vidro', does: 'Uma batida só: acende e entrega.' },
    bar: { name: 'Bar', w: 96, h: 88, body: [], shelf: true, n: 6, does: 'Cheio de caixas para quebrar.' },
    limusine: { name: 'Limusine', w: 104, h: 58, body: [['r', 0, 8, 98, 24], ['r', -2, -14, 54, 22], ['c', -28, 18, 10], ['c', 28, 18, 10]], n: 2, kick: 520, fx: 'steel', does: 'O para-choque devolve com força.' },
    pista: { name: 'Pista de dança', w: 136, h: 60, body: [], floor: true, spin: true, n: 2, does: 'Gira a bola e solta para um lado, depois para o outro.' },
    relogio: { name: 'Pêndulo', w: 58, h: 58, body: [['c', 0, 0, 26]], n: 2, kick: 340, swing: 44, hang: true, does: 'Vai longe para os dois lados.' },
    porta: { name: 'Porta giratória', w: 64, h: 64, body: [['c', 0, 0, 29]], n: 2, kick: 260, turn: 2.6, fling: 420, does: 'Arremessa a bola para o lado do giro.' },
    cofre: { name: 'Cofre-forte', w: 78, h: 64, body: [['r', 0, 0, 74, 60]], n: 4, kick: 260, coins: true, fx: 'steel', does: 'O mais duro de todos. Aberto, chove o dobro de moedas.' },
    porquinho: { name: 'Porquinho', w: 60, h: 50, body: [['c', 0, 0, 24]], n: 2, kick: 470, fx: 'porco', does: 'Rebatedor que faz tilintar.' },
    arquivo: { name: 'Arquivo', w: 96, h: 88, body: [], shelf: true, n: 6, does: 'Cheio de gavetas para quebrar.' },
    mesa: { name: 'Mesa do gerente', w: 100, h: 54, body: [['r', 0, 7, 98, 36]], n: 2, kick: 560, does: 'Mola: joga a bola longe.' },
    notas: { name: 'Tapete de notas', w: 136, h: 60, body: [], floor: true, n: 2, does: 'Passou por cima, a bola voa de volta.' }
  };
  const STYLES = [
    { name: 'Clássico', m: '#c9472f', d: '#74190f', l: '#f3aa62', a: '#ffd34d', w: '#b06c30', k: '#5e300f' },
    { name: 'Moderno', m: '#2ca89f', d: '#0d5254', l: '#dcf4ea', a: '#ff9a4a', w: '#f0dfbd', k: '#a67f4e' },
    { name: 'Neon', m: '#8d42f2', d: '#371079', l: '#ff92ea', a: '#74f6ff', w: '#4b3790', k: '#1c1240' },
    { name: 'Dourado', m: '#ffcb35', d: '#9c5a00', l: '#fff2ac', a: '#ffffff', w: '#f0a81c', k: '#8a4e00', gold: true }
  ];
  const el = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, box = (x, y, w, h, r, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`, dot = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`, NO = 'stroke="none"';
  const SKY = `<g ${NO}>${box(-26, -20, 52, 40, 2, '#3a2a86')}${dot(14, -9, 6, '#ffe9a0')}${[[-26, -2, 10, 22], [-15, -10, 11, 30], [-3, -1, 9, 21], [7, 2, 9, 18], [17, -3, 9, 23]].map(([x, y, w, h], i) => box(x, y, w, h, 0, i % 2 ? '#e0569a' : '#7a4ae0')).join('')}${[[-12, -5], [-8, 2], [-23, 4], [10, 7], [20, 3], [0, 5]].map(([x, y]) => box(x, y, 3, 4, 0, '#ffe27a')).join('')}</g>`;
  const G5 = (r, f) => dot(0, 0, r, f), ray = (n, fn) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i * 360 / n).toFixed(1)})">${fn(i)}</g>`).join('');
  // Armário aberto com três prateleiras; top: o enfeite de cada casa.
  const RACK = (P, top) => box(-47, -43, 94, 86, 6, P.w) + box(-42, -38, 84, 76, 2, P.k) + [-13, 12.5].map((y) => el(`M-42 ${y}H42`, 'none', `stroke="${P.w}" stroke-width="3"`)).join('') + top;
  const MAT = (P, mid) => box(-65, -27, 130, 54, 26, P.d) + box(-59, -21, 118, 42, 20, 'url(#f)') + mid;
  const ART = {
    tapete: (P) => box(-65, -27, 130, 54, 26, P.d) + box(-59, -21, 118, 42, 20, 'url(#f)') + `<rect x="-48" y="-13" width="96" height="26" rx="13" fill="none" stroke="${P.a}" stroke-width="3" stroke-dasharray="7 5"/>` + el('M0 -11L16 0L0 11L-16 0Z', P.l),
    abajur: (P) => dot(0, 13, 13, 'url(#f)') + box(-14, 23, 28, 5, 2.5, P.d) + box(-3, 0, 6, 6, 0, P.k) + el('M-14 -28H14L23 2H-23Z', P.l) + el('M-14 -28H-5L-9 2H-23Z', '#fff', `opacity=".45" ${NO}`) + el('M-21 -4H21L23 2H-23Z', P.a),
    sofa: (P) => box(-38, 18, 8, 7, 2, P.k) + box(30, 18, 8, 7, 2, P.k) + box(-38, -25, 76, 34, 11, 'url(#f)') + el('M0 -23V2', 'none', 'stroke-width="2" opacity=".55"') + box(-32, 0, 32, 17, 6, P.l) + box(0, 0, 32, 17, 6, P.l) + box(-47, -11, 18, 32, 8, P.m) + box(29, -11, 18, 32, 8, P.m) + box(-30, 14, 60, 8, 3, P.d) + dot(-38, -3, 3.4, P.a) + dot(38, -3, 3.4, P.a),
    quadro: (P) => box(-32, -26, 64, 52, 5, P.w) + SKY + `<rect x="-26" y="-20" width="52" height="40" rx="2" fill="none"/>` + [[-29, -23], [29, -23], [-29, 23], [29, 23]].map(([x, y]) => dot(x, y, 2.6, P.a, 'stroke-width="1.4"')).join(''),
    tv: (P) => box(-39, -26, 78, 50, 9, 'url(#f)') + box(-28, 20, 12, 6, 2, P.k) + box(16, 20, 12, 6, 2, P.k) + box(-33, -20, 48, 37, 8, '#120a2a') + box(-29, -16, 40, 29, 6, '#7fe7ff', NO) + el('M-29 4L-18 -6L-8 3L2 -8L11 2V7Q11 13 5 13H-23Q-29 13 -29 7Z', '#2f7ad8', NO) + el('M-26 -12L-17 -14L-24 0Z', '#fff', `opacity=".6" ${NO}`) + dot(27, -11, 5, P.l) + dot(27, 3, 5, P.l) + box(21, 12, 12, 3.5, 1.5, P.a, 'stroke-width="1.2"'),
    estante: (P) => box(-47, -43, 94, 86, 7, P.w) + box(-42, -38, 84, 76, 2, P.k) + [-13, 12.5].map((y) => el(`M-42 ${y}H42`, 'none', `stroke="${P.w}" stroke-width="3"`)).join('') + el('M-47 -36Q0 -50 47 -36V-43Q0 -47 -47 -43Z', P.m) + dot(0, -42, 3, P.a),
    lustre: (P) => dot(0, 0, 26, P.d) + dot(0, 0, 19, 'url(#f)') + Array.from({ length: 8 }, (_, i) => dot((Math.cos(i * 0.785) * 21).toFixed(1), (Math.sin(i * 0.785) * 21).toFixed(1), 4.4, '#fff6c4', 'stroke-width="1.8"')).join('') + el('M-10 -4L-5 -10H5L10 -4L0 11Z', P.a) + el('M-10 -4H10M-5 -10L0 -4L5 -10M0 -4V11', 'none', 'stroke-width="1.6"'),
    timao: (P) => ray(8, () => box(-3, -29, 6, 14, 3, P.w)) + G5(21, P.w) + G5(14, P.k) + ray(4, () => box(-2, -15, 4, 15, 1, P.w, 'stroke-width="1.6"')) + G5(7, 'url(#f)') + G5(2.6, P.a),
    escotilha: (P) => G5(29, P.m) + G5(22, P.d) + G5(18, '#0d2f63') + el('M-17 3Q-9 -4 0 3T17 3Q15 17 0 18Q-15 17 -17 3Z', '#3fb4ea', NO) + el('M-11 -8Q-6 -14 2 -13', 'none', 'stroke="#fff" stroke-width="3" opacity=".7"') + ray(8, () => dot(0, -25.4, 2, P.a, 'stroke-width="1.2"')),
    aquario: (P) => box(-40, -27, 80, 54, 7, P.w) + box(-35, -20, 70, 41, 4, '#1a6fc0') + el('M-35 -10Q-24 -16 -12 -10T12 -10T35 -10V21H-35Z', '#54c9f5', NO) + el('M-30 21Q-28 8 -24 21M-22 21Q-19 4 -16 21', 'none', 'stroke="#2f9e42" stroke-width="3"') + el('M-4 2Q6 -7 15 2L22 -4V9L15 3Q6 12 -4 2Z', P.m, 'stroke-width="2"') + dot(2, 1, 1.6, INK, NO) + [[25, -4, 2], [28, 6, 1.4], [-10, -2, 1.8]].map(([x, y, r]) => dot(x, y, r, '#fff', 'stroke="none" opacity=".8"')).join('') + box(-40, -27, 80, 7, 3, P.d),
    boia: (P) => G5(26, P.l) + ray(4, () => el('M-8 -24.7A26 26 0 0 1 8 -24.7L4 -11.5A12 12 0 0 0 -4 -11.5Z', P.m, 'stroke-width="1.8"')) + G5(12, 'none') + `<circle r="26" fill="none"/>` + G5(11, P.d) + el('M-16 -14Q-10 -20 -3 -21', 'none', 'stroke="#fff" stroke-width="3" opacity=".7"'),
    bordo: (P) => RACK(P, el('M-47 -36H47V-39Q47 -43 42 -43H-42Q-47 -43 -47 -39Z', P.m) + dot(0, -40, 3, P.a)),
    cadeira: (P) => el('M-40 18V22M32 18V22M-20 18V22', 'none', `stroke="${P.k}" stroke-width="5"`) + el('M-47 -20Q-44 -25 -38 -22L-16 2H44Q49 2 49 8V14Q49 19 44 19H-26Q-31 19 -34 14L-47 -12Z', P.w) + el('M-41 -19L-18 7H44V12H-24Q-28 12 -30 9L-43 -14Z', 'url(#f)') + box(-41, -20, 16, 9, 4, P.a, 'transform="rotate(48 -33 -15)"'),
    piscina: (P) => box(-65, -27, 130, 54, 26, P.l) + box(-57, -20, 114, 40, 19, '#38b4ec') + el('M-46 -4Q-36 -11 -26 -4T-6 -4T14 -4T34 -4M-34 9Q-24 2 -14 9T6 9T26 9', 'none', 'stroke="#dff8ff" stroke-width="3"') + ray(1, () => dot(40, 4, 9, P.m) + dot(40, 4, 3.6, '#38b4ec')),
    pingente: (P) => G5(26, P.d) + el('M-19 -6L-10 -17H10L19 -6L0 20Z', '#aef0ff') + el('M-19 -6H19M-10 -17L-6 -6L0 20L6 -6L10 -17M-6 -6L0 -17L6 -6', 'none', 'stroke-width="1.6"') + el('M-14 -8L-8 -14H-2L-8 -8Z', '#fff', `opacity=".8" ${NO}`) + ray(10, () => dot(0, -23.4, 2.1, P.a, 'stroke-width="1"')),
    espelho: (P) => `<ellipse rx="26" ry="36" fill="url(#f)"/><ellipse rx="19" ry="28" fill="#c9f3ff"/>` + el('M-14 8L8 -22M-8 18L14 -10', 'none', 'stroke="#fff" stroke-width="5" opacity=".85"') + el('M-9 -35Q0 -43 9 -35L5 -29H-5Z', P.a) + dot(0, 36, 4, P.a, 'stroke-width="1.6"') + dot(-25, 0, 3, P.a, 'stroke-width="1.4"') + dot(25, 0, 3, P.a, 'stroke-width="1.4"'),
    balanca: (P) => box(-41, -27, 82, 54, 8, P.k) + box(-22, 20, 44, 9, 4, P.d) + box(-3.5, -18, 7, 40, 2, P.w) + el('M-34 -14H34', 'none', 'stroke-width="8"') + el('M-34 -14H34', 'none', `stroke="${P.a}" stroke-width="3.6"`) + dot(0, -20, 6, 'url(#f)') + [-30, 30].map((x) => el(`M${x} -12L${x - 11} 6M${x} -12L${x + 11} 6`, 'none', 'stroke-width="2"') + el(`M${x - 13} 6H${x + 13}Q${x + 10} 17 ${x} 17Q${x - 10} 17 ${x - 13} 6Z`, P.m)).join('') + [[-34, 2], [-26, 2], [-30, -3]].map(([x, y]) => dot(x, y, 4, '#ffd23f', 'stroke-width="1.6"')).join('') + el('M23 1L27 -5H33L37 1L30 6Z', '#ff5a8c', 'stroke-width="1.8"'),
    vaso: (P) => el('M-10 -28H10Q14 -28 12 -23Q8 -16 9 -11Q21 -4 20 9Q18 28 8 28H-8Q-18 28 -20 9Q-21 -4 -9 -11Q-8 -16 -12 -23Q-14 -28 -10 -28Z', 'url(#f)') + el('M-20 5Q0 13 20 5L19 14Q0 21 -19 14Z', P.l) + dot(0, 12, 3.4, P.a, 'stroke-width="1.4"') + el('M-13 -2Q-15 4 -14 9', 'none', 'stroke="#fff" stroke-width="3" opacity=".6"'),
    vitrine: (P) => RACK(P, el('M-47 -36L-40 -43H40L47 -36Z', P.m) + el('M-6 -40H6L0 -34Z', '#aef0ff', 'stroke-width="1.4"')),
    diva: (P) => box(-40, 17, 7, 8, 2, P.k) + box(34, 17, 7, 8, 2, P.k) + el('M-47 18V-10Q-47 -25 -34 -23Q-20 -20 -18 -4H44Q49 -4 49 2V12Q49 20 42 20H-42Q-47 20 -47 18Z', 'url(#f)') + el('M-47 8H49', 'none', `stroke="${P.d}"`) + `<rect x="24" y="-13" width="22" height="11" rx="5.5" fill="${P.a}"/>` + [-34, -26].map((x, i) => dot(x, -11 + i * 7, 2.2, P.a, 'stroke-width="1.2"')).join(''),
    passadeira: (P) => MAT(P, `<rect x="-52" y="-15" width="104" height="30" rx="15" fill="none" stroke="${P.a}" stroke-width="4"/>` + el('M-13 7L-16 -8L-7 -1L0 -11L7 -1L16 -8L13 7Z', P.a)),
    globo: (P) => G5(26, P.l) + `<g fill="none" stroke-width="1.5" opacity=".75"><ellipse rx="9" ry="26"/><ellipse rx="19" ry="26"/><path d="M-25 -8H25M-25 8H25M-18 -18.5H18M-18 18.5H18M0 -26V26"/></g>` + [[-14, -14, P.m], [4, -14, '#fff'], [14, 0, P.a], [-5, 0, P.m], [-14, 12, P.a], [4, 13, P.m]].map(([x, y, f]) => box(x - 4, y - 4, 8, 8, 1, f, `${NO} opacity=".9"`)).join('') + el('M-17 -12Q-11 -20 -3 -21', 'none', 'stroke="#fff" stroke-width="3.4"'),
    som: (P) => box(-27, -36, 54, 72, 7, 'url(#f)') + box(-21, -30, 42, 60, 4, '#1c1240') + dot(0, 11, 17, P.d) + dot(0, 11, 11, P.l) + dot(0, 11, 5, INK) + dot(0, -18, 8.5, P.d) + dot(0, -18, 3.6, P.a) + [[-16, -26], [16, -26], [-16, 26], [16, 26]].map(([x, y]) => dot(x, y, 1.8, P.a, NO)).join(''),
    jukebox: (P) => el('M-28 36V-10Q-28 -36 0 -36Q28 -36 28 -10V36Z', 'url(#f)') + el('M-20 4V-9Q-20 -28 0 -28Q20 -28 20 -9V4Z', '#ffe9a0') + dot(0, -10, 11, '#2b2536') + dot(0, -10, 4, P.m) + [-14, -5, 4].map((x, i) => box(x, 10, 7, 6, 1.5, [P.l, P.a, P.l][i], 'stroke-width="1.4"')).join('') + box(-18, 21, 36, 10, 3, P.d) + el('M-24 34V-9M24 34V-9', 'none', `stroke="${P.a}" stroke-width="2.4"`),
    letreiro: (P) => box(-36, -23, 72, 46, 10, P.d) + `<rect x="-30" y="-17" width="60" height="34" rx="7" fill="#160a30" stroke="${P.a}" stroke-width="2.4"/>` + el('M0 -11L3.4 -3.6L11 -3L5 2L7 10L0 5.6L-7 10L-5 2L-11 -3L-3.4 -3.6Z', P.l, `stroke="${P.m}" stroke-width="2"`) + [-22, 22].map((x) => el(`M${x} -8V8`, 'none', `stroke="${P.m}" stroke-width="4"`)).join(''),
    bar: (P) => RACK(P, box(-49, -44, 98, 10, 4, P.m) + [-30, -10, 10, 30].map((x, i) => dot(x, -39, 2.4, i % 2 ? P.l : P.a, 'stroke-width="1"')).join('')),
    limusine: (P) => el('M-34 -4L-27 -21Q-25 -25 -20 -25H16Q21 -25 23 -21L31 -4Z', 'url(#f)') + [[-26, -19, -14], [-12, -19, 4], [6, -19, 22]].map(([a, y, b], i) => el(i === 0 ? `M${a - 3} -5L${a + 4} ${y}H${b}V-5Z` : i === 2 ? `M${a} -5V${y}H${b - 5}L${b + 3} -5Z` : `M${a} ${y}H${b}V-5H${a}Z`, '#a8ecff', 'stroke-width="2"')).join('') + box(-49, -5, 98, 25, 9, 'url(#f)') + el('M-44 7H44', 'none', `stroke="${P.a}" stroke-width="3"`) + dot(44, 1, 3.6, '#fff6b8', 'stroke-width="1.6"') + box(-49, -1, 5, 6, 2, P.d, 'stroke-width="1.4"') + dot(-28, 18, 10, '#2b2536') + dot(28, 18, 10, '#2b2536') + dot(-28, 18, 4, P.l) + dot(28, 18, 4, P.l),
    pista: (P) => box(-65, -27, 130, 54, 26, P.d) + `<g stroke-width="1.6">${Array.from({ length: 15 }, (_, i) => box(-50 + (i % 5) * 20, -18 + Math.floor(i / 5) * 12, 20, 12, 1, [P.m, P.l, P.a][(i + Math.floor(i / 5)) % 3])).join('')}</g><rect x="-59" y="-22" width="118" height="44" rx="21" fill="none" stroke="${P.a}" stroke-width="3"/>`,
    relogio: (P) => G5(26, 'url(#f)') + G5(19, '#fff8e4') + ray(12, (i) => box(-1, -17, 2, i % 3 ? 3 : 5, 0, INK, NO)) + el('M0 0V-12M0 0L8 5', 'none', 'stroke-width="3.2"') + dot(0, 0, 3, P.a, 'stroke-width="1.4"'),
    porta: (P) => G5(30, P.w) + G5(25, '#bfeaff') + ray(4, () => box(-2.5, -25, 5, 23, 1, P.m, 'stroke-width="1.8"')) + G5(7, 'url(#f)') + ray(8, () => dot(0, -27.6, 1.6, P.a, NO)),
    cofre: (P) => box(-30, 24, 12, 7, 2, P.k) + box(18, 24, 12, 7, 2, P.k) + box(-37, -30, 74, 56, 7, 'url(#f)') + box(-30, -24, 60, 44, 4, P.d) + dot(-4, -2, 16, P.l) + ray(1, () => `<g transform="translate(-4 -2)">${ray(4, () => el('M0 0V-13', 'none', 'stroke-width="4"'))}</g>`) + dot(-4, -2, 5, P.a) + [-14, 10].map((y) => box(22, y - 4, 6, 9, 2, P.a, 'stroke-width="1.6"')).join(''),
    porquinho: (P) => box(-16, 14, 8, 10, 3, P.d) + box(8, 14, 8, 10, 3, P.d) + el('M-16 -13L-20 -23L-7 -18Z', P.m) + `<ellipse rx="25" ry="22" fill="url(#f)"/><ellipse cx="-19" cy="3" rx="7" ry="6" fill="${P.l}"/>` + dot(-21, 3, 1.3, INK, NO) + dot(-17, 3, 1.3, INK, NO) + dot(-11, -6, 2.4, INK, NO) + box(-4, -18, 14, 4, 2, INK, NO) + el('M24 -3Q31 -7 26 -12', 'none') + dot(5, -21, 5, '#ffd23f', 'stroke-width="1.6"'),
    arquivo: (P) => RACK(P, box(-47, -43, 94, 8, 3, P.d) + box(-10, -42, 20, 5, 2, P.a, 'stroke-width="1.2"')),
    mesa: (P) => box(-42, 0, 26, 25, 3, P.w) + box(16, 0, 26, 25, 3, P.w) + [-29, 29].map((x) => box(x - 4, 9, 8, 3.4, 1.6, P.a, 'stroke-width="1.2"')).join('') + box(-49, -11, 98, 13, 5, 'url(#f)') + el('M-34 -11L-30 -21H-18L-14 -11Z', '#2f9e42') + el('M-24 -11V-14', 'none') + box(12, -18, 22, 7, 2, '#fff8e4', 'stroke-width="1.8"') + box(14, -23, 18, 5, 1.5, P.l, 'stroke-width="1.8"'),
    notas: (P) => MAT(P, [-34, 0, 34].map((x) => box(x - 15, -10, 30, 20, 3, P.l, 'stroke-width="2"') + dot(x, 0, 5.4, P.a, 'stroke-width="1.8"')).join(''))
  };
  const PAT = (P, s) => s === 3 ? `<linearGradient id="f" x2=".7" y2="1"><stop stop-color="#fffbd0"/><stop offset=".4" stop-color="#ffcf3a"/><stop offset=".62" stop-color="#e2920e"/><stop offset="1" stop-color="#ffe88a"/></linearGradient>`
    : `<pattern id="f" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${P.m}"/>${['<path d="M0 6L6 0L12 6L6 12Z" fill="none" stroke="#fff" stroke-width="1" opacity=".28"/>', `<rect width="5" height="12" fill="${P.l}" opacity=".55"/>`, `<path d="M6 1.6L7.3 4.7L10.4 6L7.3 7.3L6 10.4L4.7 7.3L1.6 6L4.7 4.7Z" fill="${P.a}" opacity=".85"/>`][s]}</pattern>`;
  const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`, memo = {};
  // full: armário com caixas, só na tela da casa. Na mesa, os blocos de verdade ocupam o lugar delas.
  const LOAD = (P) => Array.from({ length: 9 }, (_, i) => box(-39 + (i % 3) * 26.5, -36 + Math.floor(i / 3) * 25.5, 24, 21, 3, i % 2 ? '#d99a54' : '#b8743a', 'stroke-width="1.8"')).join('') + [-26, 0.5, 27].map((x) => box(x - 4, -29, 8, 5, 1, P.a, NO)).join('');
  const pic = (id, s, full) => (memo[id + s + (full ? 'f' : '')] ||= uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${F[id].w * 4}" height="${F[id].h * 4}" viewBox="${-F[id].w / 2} ${-F[id].h / 2} ${F[id].w} ${F[id].h}"><defs>${PAT(STYLES[s], s)}</defs><g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${ART[id](STYLES[s])}${full && F[id].shelf ? LOAD(STYLES[s]) : ''}</g></svg>`));

  // ---------- Fundo de cada casa ----------
  // O mesmo desenho na casa e na mesa. Contraste baixo, para a bola e os móveis aparecerem.
  const V = [200, 232], SPOTS = [[200, 94], [88, 142], [312, 142], [84, 332], [316, 332], [200, 352]], RUG = [200, 442];
  // wall e floor: cores de cima e de baixo. pat: papel de parede (40 x 46). win: o que há atrás. base: rodapé. deck: linhas do piso.
  const room = ({ wall, floor, pat, win, base, deck }) => `<defs><linearGradient id="w" y2="1"><stop stop-color="${wall[0]}"/><stop offset="1" stop-color="${wall[1]}"/></linearGradient><linearGradient id="c" y2="1"><stop stop-color="${floor[0]}"/><stop offset="1" stop-color="${floor[1]}"/></linearGradient><pattern id="p" width="40" height="46" patternUnits="userSpaceOnUse">${pat}</pattern></defs>
<rect width="400" height="392" fill="url(#w)"/><rect width="400" height="392" fill="url(#p)"/><g opacity=".6">${win}</g><rect y="384" width="400" height="12" fill="${base}"/><rect y="396" width="400" height="324" fill="url(#c)"/>${deck}`;
  const tiles = (f, o) => `<g fill="${f}" opacity="${o}">${Array.from({ length: 30 }, (_, i) => `<rect x="${(i % 5) * 80 + (Math.floor(i / 5) % 2) * 40}" y="${396 + Math.floor(i / 5) * 54}" width="40" height="54"/>`).join('')}</g>`;
  const BACK = [
    `<defs><linearGradient id="w" y2="1"><stop stop-color="#1c4f63"/><stop offset="1" stop-color="#2c6f78"/></linearGradient><linearGradient id="c" y2="1"><stop stop-color="#7a4a2c"/><stop offset="1" stop-color="#4a2917"/></linearGradient><pattern id="p" width="40" height="46" patternUnits="userSpaceOnUse"><path d="M20 8L26 17L20 26L14 17ZM0 31L6 40L0 49M40 31L34 40L40 49" fill="#fff" opacity=".055"/></pattern></defs>
<rect width="400" height="392" fill="url(#w)"/><rect width="400" height="392" fill="url(#p)"/><g opacity=".6"><rect x="122" y="22" width="156" height="152" rx="8" fill="#123247"/><rect x="130" y="30" width="140" height="136" rx="4" fill="#2b2a74"/><circle cx="238" cy="58" r="12" fill="#ffeab0"/><g fill="#171a4e"><rect x="130" y="112" width="26" height="54"/><rect x="160" y="92" width="22" height="74"/><rect x="186" y="118" width="28" height="48"/><rect x="218" y="100" width="20" height="66"/><rect x="242" y="124" width="28" height="42"/></g><g fill="#ffd977" opacity=".8"><rect x="136" y="122" width="5" height="6"/><rect x="146" y="134" width="5" height="6"/><rect x="166" y="102" width="5" height="6"/><rect x="173" y="118" width="5" height="6"/><rect x="194" y="128" width="5" height="6"/><rect x="224" y="112" width="5" height="6"/><rect x="250" y="134" width="5" height="6"/></g><path d="M200 30V166M130 98H270" stroke="#123247" stroke-width="5"/><path d="M116 18Q146 90 118 182H104V18ZM284 18Q254 90 282 182H296V18Z" fill="#8c3350"/></g>
<rect y="312" width="400" height="80" fill="#18404f" opacity=".5"/><path d="M0 312H400" stroke="#8fc9c4" stroke-width="3" opacity=".3"/><rect y="384" width="400" height="12" fill="#3a1f10"/><rect y="396" width="400" height="324" fill="url(#c)"/><g stroke="#2c1509" stroke-width="2" opacity=".55" fill="none"><path d="M0 424H400M0 462H400M0 510H400M0 570H400M0 644H400M90 396V424M250 396V424M40 424V462M180 424V462M330 424V462M110 462V510M280 462V510M60 510V570M210 510V570M350 510V570M150 570V644M300 570V644"/></g>`,
    room({ wall: ['#1d5a8e', '#2f7fae'], floor: ['#b98a55', '#6b4a2a'], base: '#e4d3a8', pat: '<path d="M0 45H40M0 22H40" stroke="#0c3357" stroke-width="2" opacity=".35"/>',
      win: '<rect x="96" y="20" width="208" height="150" rx="75" fill="#0c3357"/><rect x="106" y="30" width="188" height="130" rx="65" fill="#ffb978"/><circle cx="200" cy="104" r="26" fill="#ffe9a0"/><path d="M106 104H294A65 65 0 0 1 229 160H171A65 65 0 0 1 106 104Z" fill="#1f6fb4"/><path d="M176 116H224M184 128H216M192 140H208" stroke="#ffe9a0" stroke-width="4" stroke-linecap="round"/><path d="M200 30V160M112 95H288" stroke="#0c3357" stroke-width="5"/><g fill="none" stroke="#e8d9b0" stroke-width="7"><circle cx="36" cy="250" r="18"/><circle cx="364" cy="250" r="18"/></g>',
      deck: `<g stroke="#4a3018" stroke-width="2" opacity=".55">${Array.from({ length: 13 }, (_, i) => `<path d="M${200 + (i - 6) * 26} 396L${200 + (i - 6) * 46} 720"/>`).join('')}</g>` }),
    room({ wall: ['#6b1830', '#932c46'], floor: ['#a9808a', '#54303e'], base: '#d6a13a', pat: '<path d="M20 5L31 23L20 41L9 23Z" fill="none" stroke="#ffd98a" stroke-width="1.6" opacity=".14"/>',
      win: '<path d="M112 176V84A88 72 0 0 1 288 84V176Z" fill="#3a0a1c"/><path d="M122 168V86A78 62 0 0 1 278 86V168Z" fill="#4e1a5c"/><path d="M200 44L236 78L200 140L164 78Z" fill="#8fe6ff"/><path d="M164 78H236M200 44L184 78L200 140L216 78Z" fill="none" stroke="#3a0a1c" stroke-width="3"/><g fill="#ffe9a0"><circle cx="140" cy="70" r="4"/><circle cx="260" cy="70" r="4"/><circle cx="146" cy="130" r="4"/><circle cx="254" cy="130" r="4"/></g><g fill="#d6a13a"><rect x="24" y="196" width="24" height="188"/><rect x="352" y="196" width="24" height="188"/><rect x="16" y="186" width="40" height="12" rx="3"/><rect x="344" y="186" width="40" height="12" rx="3"/></g>',
      deck: tiles('#fff', 0.07) }),
    room({ wall: ['#251055', '#43207e'], floor: ['#2c1a58', '#140a30'], base: '#ff5ac8', pat: '<path d="M20 6V40" stroke="#ff9be8" stroke-width="2" opacity=".09"/>',
      win: '<rect x="104" y="20" width="192" height="152" rx="10" fill="#0c0528"/><rect x="112" y="28" width="176" height="136" rx="6" fill="#3b1f86"/><circle cx="256" cy="54" r="13" fill="#ffe9f8"/><g fill="#12083a"><rect x="112" y="100" width="30" height="64"/><rect x="146" y="76" width="26" height="88"/><rect x="176" y="108" width="32" height="56"/><rect x="212" y="84" width="24" height="80"/><rect x="240" y="112" width="48" height="52"/></g><g fill="#ff7ad8"><rect x="120" y="110" width="6" height="7"/><rect x="154" y="88" width="6" height="7"/><rect x="220" y="96" width="6" height="7"/><rect x="250" y="122" width="6" height="7"/></g><g fill="#74f6ff"><rect x="130" y="126" width="6" height="7"/><rect x="154" y="112" width="6" height="7"/><rect x="186" y="120" width="6" height="7"/><rect x="270" y="136" width="6" height="7"/></g><g fill="#c86aff" opacity=".28"><path d="M20 0H60L150 384H40Z"/><path d="M380 0H340L250 384H360Z"/></g>',
      deck: tiles('#ff7ad8', 0.1) }),
    room({ wall: ['#0f5a5c', '#1c7c78'], floor: ['#2f6a5e', '#123a3c'], base: '#d6a13a', pat: '<path d="M20 12A11 11 0 1 1 19.9 12" fill="none" stroke="#fff" stroke-width="1.6" opacity=".08"/>',
      win: '<circle cx="200" cy="98" r="80" fill="#062c34"/><circle cx="200" cy="98" r="70" fill="#7f9a9e"/><circle cx="200" cy="98" r="52" fill="#4d6a70"/><g stroke="#d6a13a" stroke-width="8" stroke-linecap="round"><path d="M200 58V138M160 98H240M172 70L228 126M228 70L172 126"/></g><circle cx="200" cy="98" r="14" fill="#d6a13a"/><g fill="#d8e6da"><rect x="18" y="60" width="34" height="324"/><rect x="348" y="60" width="34" height="324"/><rect x="8" y="46" width="54" height="16" rx="3"/><rect x="338" y="46" width="54" height="16" rx="3"/></g><path d="M28 64V384M41 64V384M359 64V384M372 64V384" stroke="#7f9a9e" stroke-width="3"/>',
      deck: tiles('#ffe9a0', 0.07) })
  ];
  const back = (h, demo) => { const d = planOf(h) && deco(h, demo), k = d ? `b${h}${d.wall}${d.floor}${d.win}` : `b${h}`; return (memo[k] ||= uri(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1440" viewBox="0 0 400 720">${d ? Planta.backdrop(d) : BACK[h]}</svg>`)); };

  // ---------- Estado ----------
  // house: casas compradas. own: estilos comprados de cada móvel. use: estilo em uso. spot: ordem dos móveis em SPOTS. best: recorde de diamantes. free: atalho de teste que põe todas à venda.
  let save = null, persist = () => {};
  // deco: parede, piso e janela em uso; paint: as opções compradas. Só nas casas com planta fixa (casa-planta.js).
  const fresh = () => ({ v: 2, house: {}, own: {}, use: {}, spot: {}, best: {}, deco: {}, paint: {}, free: false });
  const planOf = (h) => Planta.PLANS[h], bestKey = (h) => (planOf(h) ? `p${h}` : h), best = (h) => D().best[bestKey(h)] || 0, center = (h) => planOf(h)?.v || V;   // regra nova, recorde novo
  // Demonstração da aba Teste: decora de graça, só na memória.
  const trial = { use: {}, deco: {} }, deco = (h, demo) => ({ wall: 0, floor: 0, win: 0, ...((demo ? trial.deco[h] : null) || D().deco?.[h]) });
  const styleOf = (id, demo) => (demo ? trial.use[id] : null) ?? D().use[id] ?? (demo ? HOUSES[houseOf(id)].items.indexOf(id) % 3 : null);
  function bind(s, p) { save = s; persist = p; if (!s.casa || s.casa.v !== 2) s.casa = fresh(); }   // v 1 era o protótipo com cartas e ouro próprio
  const D = () => save.casa, reset = () => { save.casa = fresh(); persist(); };
  const open = (h) => !h || save.all || D().free || (save.done[h - 1] || 0) >= Levels.PER, mine = (h) => !!D().house[h];
  const built = (id) => D().use[id] != null, count = (h) => HOUSES[h].items.filter(built).length, ready = (h) => mine(h) && count(h) === HOUSES[h].items.length;
  const houseOf = (id) => HOUSES.findIndex((q) => q.items.includes(id));
  const order = (h) => { const s = D().spot[h]; return s && s.length === SPOTS.length ? s : HOUSES[h].items.slice(0, SPOTS.length); };
  const where = (id) => { const P = planOf(houseOf(id)); if (P) return P.at[id]; const k = order(houseOf(id)).indexOf(id); return k < 0 ? RUG : SPOTS[k]; };
  function swap(a, b) { const h = houseOf(a), L = [...order(h)], i = L.indexOf(a), j = L.indexOf(b); if (i < 0 || j < 0) return false; [L[i], L[j]] = [L[j], L[i]]; D().spot[h] = L; persist(); return true; }
  const price = (id, s = 0) => HOUSES[houseOf(id)].piece * (s === 3 ? 4 : 1), has = (id, s) => (D().own[id] || []).includes(s);
  const spend = (n) => { if (save.m.coins < n) return false; save.m.coins -= n; return true; };
  function buy(h) { if (mine(h) || !open(h) || !spend(HOUSES[h].price)) return false; D().house[h] = 1; persist(); return true; }
  // Compra um estilo, ou troca para um que já é do jogador.
  function build(id, s) { if (!mine(houseOf(id))) return false; if (!has(id, s)) { if (!spend(price(id, s))) return false; (D().own[id] = D().own[id] || []).push(s); } D().use[id] = s; persist(); return true; }
  const painted = (h, kind, i) => !i || !!D().paint?.[`${h}${kind}${i}`];
  // Decorar: aplica um estilo de móvel ou uma parede, piso ou janela, comprando se preciso. Nunca muda a mesa.
  function decorate(h, kind, i, demo, id) {
    if (kind === 'movel') { if (demo) { trial.use[id] = i; return true; } return build(id, i); }
    if (demo) { trial.deco[h] = { ...deco(h, true), [kind]: i }; return true; }
    const d = D(); d.deco ||= {}; d.paint ||= {}; if (!painted(h, kind, i)) { if (!spend(Planta.DECO[kind].price)) return false; d.paint[`${h}${kind}${i}`] = 1; } d.deco[h] = { ...deco(h), [kind]: i }; persist(); return true;
  }
  // A mesa em jogo passa a usar o que acabou de ser escolhido, sem recomeçar.
  const restyle = (S) => { for (const o of S.x.home) o.s = styleOf(o.id, S.x.q.demo); };
  // A próxima compra: é o que liga as fases à casa no fim de cada partida.
  function goal() {
    for (let h = 0; h < HOUSES.length; h++) { if (!open(h)) return null; if (!mine(h)) return { h, name: HOUSES[h].name, cost: HOUSES[h].price }; const id = HOUSES[h].items.find((z) => !built(z)); if (id) return { h, id, name: F[id].name, cost: price(id) }; }
    return null;
  }
  const canBuy = () => { const g = goal(); return !!g && save.m.coins >= g.cost; };
  // Atalho de teste: entrega a casa pronta, com estilos misturados.
  function furnish(h) { D().house[h] = 1; HOUSES[h].items.forEach((id, i) => { if (!built(id)) { D().own[id] = [i % 3]; D().use[id] = i % 3; } }); }
  // Fim da partida na casa: só o recorde e umas moedas. A demonstração da aba Teste não vale nada.
  function finish(S) {
    const h = S.x.q.house, n = S.x.got, was = best(h), out = { from: save.m.coins, n, best: was, round: S.x.round, coins: 0, record: false }; if (S.x.q.demo) return out;
    out.record = n > was; out.coins = Math.min(PAY.max, n * PAY.each) + (out.record ? PAY.record : 0); if (out.record) D().best[bestKey(h)] = n; save.m.coins += out.coins; persist(); return out;
  }

  // ---------- Gerador: casa pronta -> mesa ----------
  function table(h) {
    const P = planOf(h); if (P) { const [x, y] = P.at[HOUSES[h].items.find((id) => F[id].shelf)], f = (v) => 10 + (v - 10) / 1.18; Levels.TABLES[`h_${h}`] = { name: HOUSES[h].name, ...P.table, v: [P.v[0], f(P.v[1])], g: [[x - 42, f(y - 37.5), '###/###/###']] }; return `bloco/h_${h} h0`; }
    const g = order(h).flatMap((id, k) => (F[id].shelf ? [[SPOTS[k][0] - 42, 10 + (SPOTS[k][1] - 37.5 - 10) / 1.18, '###/###/###']] : []));
    Levels.TABLES[`h_${h}`] = { name: HOUSES[h].name, v: [V[0], 10 + (V[1] - 10) / 1.18], g, S: HOUSES[h].S };
    return `bloco/h_${h} h0`;
  }
  // h_0 a h_4: a casa do jogador. t_0 a t_4: a mesma mesa pela aba Teste, com os móveis que faltam.
  function find(id) {
    const m = /^([ht])_([0-4])$/.exec(id); if (!m) return null; const h = +m[2], demo = m[1] === 't', top = best(h), P = planOf(h);
    return { id, casa: true, demo, house: h, name: HOUSES[h].name, small: demo ? 'Teste, sem recorde' : top ? `Recorde: ${top} diamantes` : 'Primeira vez na mesa', t: [table(h)], st: h, obj: P ? 'plan' : 'home', how: P?.how || 'Cada móvel esconde um diamante. Achou os 7, começa outra rodada: mais rápida e mais difícil. Vá o mais longe que puder.' };
  }
  Mecs.more = find;

  // ---------- Regras da mesa ----------
  // Bitmaps prontos: vetor desenhado uma vez, para não pesar a cada quadro.
  const bits = {}, bitmap = (src, w, h, k = 3) => { if (!(src in bits)) { bits[src] = null; const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); bits[src] = c; }; im.src = src; } return bits[src]; };
  function rules(G, H, { tick }) {
    const { VAULT, TAU } = G, left = (o) => !o.got, help = (x) => Math.min(9, HELP + x.round - 1);
    // Batidas de cada móvel na rodada: uma a mais por rodada. O armário só tem 9 blocos.
    const fill = (x, o) => { const Q = F[o.id]; o.n = o.left = Q.shelf ? Math.min(9, Q.n + x.round - 1) : Q.n + Math.min(3, x.round - 1); o.got = false; };
    function found(S, x, o, helped) {
      const Q = F[o.id]; o.got = true; o.hit = 1; G.word(helped ? `Ajuda: ${Q.name}!` : `${Q.name}!`, 200, 500, helped ? 28 : 36, '#7dffb0'); G.coinPop(o.x, o.y, Q.coins ? (o.id === 'cofre' ? 60 : 34) : 12); G.burst(o.x, o.y, STYLES[o.s].a, 14); tick(S, x, o.x, o.y, 500 + 100 * x.round);
      if (x.home.some(left)) return; x.wait = 1.3; S.saveT = Math.max(S.saveT, 5); S.saved = false; G.hit(2000 * x.round, 200, 300, true); G.punch(3); G.say(`Rodada ${x.round} completa!`); G.sfx('gate');
    }
    // Rodada nova: os diamantes voltam, mais duros, e a mesa acelera.
    function again(S, x) {
      x.round++; x.speed = Math.min(2, 1 + (x.round - 1) * 0.16); x.hops = 0; for (const o of x.home) { fill(x, o); o.hit = 1; if (o.list) { o.back = true; o.list.forEach((p, i) => { if (p.out) p.wait = 0.05 + i * 0.05; }); } G.ring(o.x, o.y, 60, '#ffe98a'); }
      G.word(`Rodada ${x.round}`, 200, 330, 56, '#ffe98a'); H.pop();
    }
    function strike(S, x, o, b) {
      if (x.strike) { x.strike(o, b); return; }
      const Q = F[o.id]; o.hit = 1; o.cd = 0.28; S.dry = 0; G.punch(1.2); G.fx(Q.fx || 'bloco', false, 1);
      if (Q.twin && o.rest <= 0 && S.balls.length < 2) { o.rest = 20 + x.round * 10; S.balls.push({ ...b, x: b.x, vx: -b.vx || 160, trail: [], at: null, zone: null }); G.word('Bola em dobro!', 200, 420, 34, '#a8f3ff'); G.ring(o.x, o.y, 90, '#a8f3ff'); }
      if (o.got) { G.hit(60, o.x, o.y, true); return; } if (--o.left > 0) G.hit(120, o.x, o.y, true); else found(S, x, o);
    }
    function release(o, b) {
      const up = o.y > 200; o.who = null; o.cd = 0.7; o.hit = 1; b.y = o.y + (up ? -38 : 38); b.vx = (200 - o.x) * 1.4 + (Math.random() - 0.5) * 120; b.vy = up ? -780 : 240; b.trail = []; G.sfx('out'); G.ring(o.x, o.y, 70, '#a8f3ff');
    }
    const home = {
      setup(S, x) {
        const h = x.q.house; Object.assign(x, { round: 1, speed: 1, wait: 0, hops: 0, need: Infinity });
        x.home = HOUSES[h].items.map((id, i) => {
          const [X, y] = where(id), Q = F[id], o = { id, s: styleOf(id, x.q.demo) ?? i % 3, x: X, y, x0: X, t: i * 1.7, c: i % 4, hit: 0, cd: 0, rest: 0, beat: i * 0.3, who: null, side: 1, amp: Q.swing ? Math.min(Q.swing, Math.min(X, 400 - X) - Q.w / 2 - 14) : 0 };
          fill(x, o); if (Q.shelf) o.list = x.floors[0].blocks; bitmap(pic(id, o.s), Q.w, Q.h); return o;
        });
        bitmap(back(h, x.q.demo), 400, 720, 2);
      },
      step(S, x, g) {
        if (x.wait > 0 && (x.wait -= g) <= 0) again(S, x);
        for (const o of x.home) {
          const Q = F[o.id]; o.hit = Math.max(0, o.hit - g * 4); o.cd = Math.max(0, o.cd - g); o.rest = Math.max(0, o.rest - g); o.t += g;
          if (o.amp > 0) { const X = o.x0 + Math.sin(o.t * 1.3) * o.amp; o.v = g ? (X - o.x) / g : 0; o.x = X; }
          if (o.who) { if (!S.balls.includes(o.who)) o.who = null; else if ((o.hold -= g) <= 0) release(o, o.who); }
          if (Q.pulse && (o.beat += g) > Q.pulse) {
            o.beat = 0; o.hit = Math.max(o.hit, 0.6); let near = false;
            for (const b of S.balls) { const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1; if (d > 125 || b.chute || b.up) continue; near = true; b.vx += dx / d * 380; b.vy += dy / d * 380; }
            G.ring(o.x, o.y, 120, STYLES[o.s].l); if (near) G.sfx('gate');
          }
          if (!o.list) continue; const out = o.list.filter((p) => p.out).length;
          if (o.back) { if (!out) o.back = false; } else if (!o.got && !x.wait) { const n = o.n - out; if (n < o.left) { o.left = n; o.hit = 0.5; } if (n <= 0) found(S, x, o); }
        }
      },
      ball(S, x, b) {
        for (const o of x.home) {
          const Q = F[o.id];
          if (o.who === b) { b.x = o.x; b.y = o.y; b.vx = b.vy = 0; b.trail = []; b.still = b.loop = b.pen = 0; return; }
          if (Q.floor) {
            if (Math.hypot((b.x - o.x) / 62, (b.y - o.y) / 25) < 1 && b.vy > 0 && o.cd <= 0) { strike(S, x, o, b); o.cd = 2 + x.round * 1.4; b.vy = -780; if (Q.spin) { o.side *= -1; b.vx = o.side * 250; } else b.vx += (200 - b.x) * 0.6 + (Math.random() - 0.5) * 220; G.ring(o.x, o.y, 90, '#ffe98a'); G.sfx('ramp'); }
            continue;
          }
          for (const [k, dx, dy, w, h] of Q.body) {
            if (!(k === 'c' ? G.circle(b, { x: o.x + dx, y: o.y + dy, r: w }, 0.5, o.kick ?? Q.kick) : G.rect(b, { x: o.x + dx, y: o.y + dy, w, h }, 0.5, o.kick ?? Q.kick))) continue;
            if (o.v) b.vx += o.v;
            if (Q.fling) { const ax = b.x - o.x, ay = b.y - o.y, d = Math.hypot(ax, ay) || 1; b.vx -= ay / d * Q.fling; b.vy += ax / d * Q.fling; }
            if (o.cd <= 0) { strike(S, x, o, b); if (Q.hold && !o.who) { o.who = b; o.hold = 0.55; G.sfx('hole'); } }
            break;
          }
        }
      },
      // O personagem da mesa também ajuda: a cada tantas batidas nele, um móvel entrega o diamante.
      vault(S, x) {
        const L = x.home.filter(left); if (!L.length || ++x.hops < help(x)) return; x.hops = 0; found(S, x, L.sort((a, b) => b.left - a.left)[0], true);
      },
      clear: () => false,
      targets: (S, x) => x.home.filter(left).flatMap((o) => (o.list ? o.list.filter((p) => !p.out).sort((a, b) => b.r - a.r).slice(0, 2) : [o])),
      hud: (S, x) => `<span class="need">${Gems.svg(3)}<b>${x.got}</b></span>`,
      back(S, g, x) {
        const im = bitmap(back(x.q.house, x.q.demo), 400, 720, 2) || x.wasBack; if (!im) return; x.wasBack = im; g.save(); g.beginPath();
        for (const [a, b] of [[12, 84], [31, 40], [81, 12], [319, 12], [369, 40], [388, 84], [388, 566], [284, 643], [284, 720], [116, 720], [116, 643], [12, 566]]) g.lineTo(a, b); g.closePath(); g.clip(); g.drawImage(im, 0, 0, 400, 720); g.restore();
      },
      under(S, x, g, time) {
        g.textAlign = 'center'; g.font = '700 30px Fredoka, sans-serif'; g.fillStyle = 'rgba(255, 244, 200, .5)'; g.fillText(x.label || `Rodada ${x.round}`, 200, 512);
        for (const o of [...x.home].sort((a, b) => (F[b.id].floor ? 1 : 0) - (F[a.id].floor ? 1 : 0))) {
          const Q = F[o.id], im = bitmap(pic(o.id, o.s), Q.w, Q.h), k = 1 + o.hit * 0.09;
          if (!Q.floor) { g.fillStyle = 'rgba(6, 1, 18, .4)'; for (const [t, dx, dy, w, h] of Q.shelf ? [['r', 0, 0, 94, 86]] : Q.body) { g.beginPath(); if (t === 'c') g.arc(o.x + dx, o.y + dy + 6, w + 1, 0, TAU); else g.roundRect(o.x + dx - w / 2 - 1, o.y + dy - h / 2 + 6, w + 2, h + 2, 7); g.fill(); } }
          if (Q.hang) { g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(o.x0, o.y - 60); g.lineTo(o.x, o.y - 24); g.stroke(); g.strokeStyle = '#ffd86a'; g.lineWidth = 2; g.stroke(); }
          if (Q.lamp && o.got) { g.globalAlpha = 0.3; G.disc(g, o.x, o.y - 8, 56, '#ffe9a0'); g.globalAlpha = 1; }
          if (im) { g.save(); g.translate(o.x, o.y); if (Q.turn) g.rotate(o.t * Q.turn); g.globalAlpha = Q.twin && o.rest > 0 ? 0.55 : 1; g.drawImage(im, -Q.w * k / 2, -Q.h * k / 2, Q.w * k, Q.h * k); g.restore(); }
          if (o.s === 3 && Math.sin(time * 2 + o.t) > 0.7) { g.fillStyle = '#fff'; const X = o.x - Q.w * 0.3 + (Math.floor(time * 0.6 + o.x0) % 3) * Q.w * 0.3, y = o.y - Q.h * 0.28; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 2 : 7; g.lineTo(X + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
        }
      },
      // Diamante de cada móvel, com as batidas que faltam.
      over(S, x, g, time) {
        for (const o of x.home) {
          if (o.got) continue; const Q = F[o.id], y = o.y - (Q.floor ? 0 : Q.h / 2 + 7) + Math.sin(time * 4 + o.t) * 2;
          G.disc(g, o.x, y, 13, INK); G.disc(g, o.x, y, 11, '#fff6d8'); G.gemAt(o.c, o.x, y, 0.72);
          if (o.left > 1) for (let i = 0; i < o.left; i++) { const a = o.x + (i - (o.left - 1) / 2) * 9; G.disc(g, a, y + 15, 4.6, INK); G.disc(g, a, y + 15, 3, '#ffe05a'); }
        }
      },
      top(S, x, g) { const n = help(x); if (!S.open) for (let i = 0; i < n; i++) { const X = VAULT.x + (i - (n - 1) / 2) * 14; G.disc(g, X, VAULT.y + 60, 6.2, INK); G.disc(g, X, VAULT.y + 60, 4.4, i < x.hops ? '#7dffb0' : '#6a4a94'); } },
      shapes: (x) => x.home.flatMap((o) => F[o.id].body.map(([k, dx, dy, w, h]) => (k === 'c' ? ['c', o.x + dx, o.y + dy, w] : ['r', o.x + dx, o.y + dy, w, h])))
    };
    return { home, plan: Planta.rules(G, H, { tick, home, F, STYLES }) };
  }

  return { planOf, best, center, deco, styleOf, painted, decorate, restyle, HOUSES, F, STYLES, SPOTS, V, bind, D, reset, find, open, mine, buy, built, count, ready, order, where, swap, price, has, build, goal, canBuy, furnish, finish, houseOf, pic, back, rules, save: () => persist() };
})();
