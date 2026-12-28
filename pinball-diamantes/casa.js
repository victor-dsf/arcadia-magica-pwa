// Casa do Coelho (protótipo, fora do mapa): cartas liberam móveis, o ouro constrói e o cômodo pronto vira mesa de pinball.
// Aqui ficam o baralho, os móveis, o gerador da mesa e as regras dela. As telas estão em casa-telas.js.
// O cômodo e a mesa usam as mesmas coordenadas (400 x 720): o móvel fica na mesa exatamente onde o jogador o colocou.
window.Casa = (() => {
  const INK = '#24073d', HELP = 5, PRICE = 250, GOLD = 1000, PAY = { first: 100, win: 150, hard: 450, jack: 25, home: [200, 300] };

  // ---------- Baralho da Cidade: uma carta por fase, uma peça da casa por carta ----------
  // [valor, nome, fase, móvel, bicho (como em cards.js) ou índice de um bicho que já existe, frase]
  const DECK = [
    ['A', 'Miquinho', 0, 'Banca de bananas, juros de ouro.'], ['2', 'Sapo Níquel', 1, 'Coaxa toda vez que cai uma moeda.'],
    ['3', 'Pombo Expresso', [['#a9b4cc', '#3a4466', '#e9eef8'], 'none', 'beak', 'owl', 'feather', 'two', 'bow'], 'Entrega tudo. Às vezes, no endereço certo.'],
    ['4', 'Capivara Zen', [['#b27a48', '#55300f', '#e8c79a'], 'round', 'snout', '', '', 'sleepy', 'chain'], 'Nunca correu. Nunca chegou atrasada.'],
    ['5', 'Oncinha', 2, 'Cada pinta vale um quilate.'],
    ['6', 'Quati Chaveiro', [['#c98a52', '#4a2410', '#ffe6c4'], 'round', 'snout', 'mask', 'paw', 'two', 'coin'], 'Abre qualquer porta, inclusive a da geladeira.'],
    ['7', 'Tucano Topázio', 3, 'O bico abre qualquer fechadura.'],
    ['8', 'Jacaré Borracheiro', [['#58b85a', '#164d28', '#d6f5b8'], 'frog', 'teeth', '', '', 'frog', 'chain'], 'Troca um pneu antes de você piscar.'],
    ['9', 'Arara Mecânica', [['#f0433a', '#6e0f1e', '#ffe9b8'], 'none', 'beak', 'owl', 'feather', 'happy', 'bow'], 'Repete o orçamento até você aceitar.'],
    ['10', 'Tatu Tanque-cheio', [['#a08c86', '#40302f', '#f0dccb'], 'mouse', 'snout', '', '', 'big', 'shades'], 'Se enrola, mas sempre chega.'],
    ['J', 'Tigrão', 5, 'A sorte não vem até ele. Ela pede licença.'],
    ['Q', 'Pantera Dama', [['#3b3357', '#140c26', '#ffc8ea'], 'cat', 'muzzle', '', '', 'sly', 'crown'], 'Passa e o semáforo abre sozinho.'],
    ['K', 'Leão de Ouro', 4, 'Penteia a juba com um lingote.'],
    ['★', 'Coelho Taxista', null, 'Leva a bola a qualquer lugar. Bandeira dois.']
  ];
  const ITEMS = ['tapete', 'abajur', 'sofa', 'quadro', 'tv', 'estante', 'lustre', 'pneu', 'caixa', 'bomba', 'armario', 'moto', 'carro'];
  const CARDS = DECK.map(([rank, name, who, line], i) => ({ i, rank, name, line, item: ITEMS[i] || null, joker: i === 13,
    who: Array.isArray(who) ? { colors: who[0], ears: who[1], face: who[2], mark: who[3], side: who[4], eyes: who[5], acc: who[6] } : who == null ? null : Cards.LIST[who] }));

  // ---------- Fases: uma por carta. Misturam mesas da Cidade e mecânicas já testadas ----------
  const SRC = [['Avenida', 'avenida #b3'], ['Viaduto', 'viaduto Rb2 #y3'], '@fujao', ['Obra', 'obra #g3 Tp1'], '@gol', ['Quarteirão', 'quarteirao Gg2 #b3 t1'], '@ordem', ['Arranha-céu', 'arranhaceu #b4 By2 h4 t1'], '@multi', '@portal', '@ladrao', '@andares2', '@lado', '@torre3'];
  const PHASES = SRC.map((s, i) => {
    const o = typeof s === 'string' ? Mecs.find(s.slice(1)) : { name: s[0], t: [`bloco/${s[1]}`], how: 'Pegue todos os diamantes.' };
    return { ...o, id: `c${i}`, st: 0, casa: 'fase', card: i, loose: 15, small: `Fase ${i + 1} da Cidade` };
  });
  const HARD = PHASES.map((q) => ({ ...q, id: `${q.id}h`, hard: true, balls: 1, loose: 0, small: `${q.small}, Difícil` }));

  // ---------- Móveis ----------
  // w, h: tamanho. body: corpos de colisão, relativos ao centro (c: círculo, r: retângulo). n: batidas até soltar o diamante. kick: força do rebote.
  const F = {
    tapete: { name: 'Tapete', w: 136, h: 60, body: [], floor: true, n: 2, does: 'Passou por cima, a bola voa de volta.' },
    abajur: { name: 'Abajur', w: 50, h: 58, body: [['r', 0, -13, 44, 30], ['c', 0, 13, 14]], n: 1, kick: 260, does: 'Acende e vale pontos.' },
    sofa: { name: 'Sofá', w: 94, h: 52, body: [['r', 0, 0, 92, 48]], n: 2, kick: 560, does: 'Mola: joga a bola longe.' },
    quadro: { name: 'Quadro', w: 66, h: 54, body: [['r', 0, 0, 64, 52]], n: 2, kick: 220, does: 'Balança e solta o diamante escondido atrás.' },
    tv: { name: 'TV', w: 80, h: 56, body: [['r', 0, 0, 78, 52]], n: 3, kick: 240, does: 'Dura na queda. Quando solta o diamante, chovem moedas.' },
    estante: { name: 'Estante', w: 96, h: 88, body: [], shelf: true, n: 6, does: 'Cheia de blocos para quebrar.' },
    lustre: { name: 'Lustre', w: 56, h: 56, body: [['c', 0, 0, 26]], n: 2, kick: 340, swing: 20, does: 'Balança no alto e rebate a bola.' },
    pneu: { name: 'Pneus', w: 54, h: 54, body: [['c', 0, 0, 26]], n: 3, kick: 470, does: 'Rebatedor de borracha.' },
    caixa: { name: 'Caixa de ferramentas', w: 72, h: 50, body: [['r', 0, 3, 68, 42]], n: 2, kick: 220, does: 'Bata até a tampa abrir.' },
    bomba: { name: 'Bomba de gasolina', w: 50, h: 72, body: [['r', 0, 0, 44, 68]], n: 1, kick: 260, does: 'Abastece a bola: fogo por 5 segundos.' },
    armario: { name: 'Armário', w: 96, h: 88, body: [], shelf: true, n: 6, does: 'Cheio de blocos para quebrar.' },
    moto: { name: 'Moto', w: 80, h: 50, body: [['c', -25, 11, 13], ['c', 25, 11, 13], ['r', 0, -3, 44, 26]], n: 2, kick: 330, swing: 26, does: 'Vai e volta sem parar.' },
    carro: { name: 'Carro', w: 104, h: 58, body: [['r', 0, 8, 98, 24], ['r', -2, -14, 54, 22], ['c', -28, 18, 10], ['c', 28, 18, 10]], n: 3, kick: 420, does: 'O para-choque devolve com força.' }
  };
  const STYLES = [
    { name: 'Clássico', m: '#c9472f', d: '#74190f', l: '#f3aa62', a: '#ffd34d', w: '#b06c30', k: '#5e300f' },
    { name: 'Moderno', m: '#2ca89f', d: '#0d5254', l: '#dcf4ea', a: '#ff9a4a', w: '#f0dfbd', k: '#a67f4e' },
    { name: 'Neon', m: '#8d42f2', d: '#371079', l: '#ff92ea', a: '#74f6ff', w: '#4b3790', k: '#1c1240' },
    { name: 'Dourado', m: '#ffcb35', d: '#9c5a00', l: '#fff2ac', a: '#ffffff', w: '#f0a81c', k: '#8a4e00', gold: true }
  ];
  const el = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, box = (x, y, w, h, r, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`, dot = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`, NO = 'stroke="none"';
  const SKY = `<g ${NO}>${box(-26, -20, 52, 40, 2, '#3a2a86')}${dot(14, -9, 6, '#ffe9a0')}${[[-26, -2, 10, 22], [-15, -10, 11, 30], [-3, -1, 9, 21], [7, 2, 9, 18], [17, -3, 9, 23]].map(([x, y, w, h], i) => box(x, y, w, h, 0, i % 2 ? '#e0569a' : '#7a4ae0')).join('')}${[[-12, -5], [-8, 2], [-23, 4], [10, 7], [20, 3], [0, 5]].map(([x, y]) => box(x, y, 3, 4, 0, '#ffe27a')).join('')}</g>`;
  const ART = {
    tapete: (P) => box(-65, -27, 130, 54, 26, P.d) + box(-59, -21, 118, 42, 20, 'url(#f)') + `<rect x="-48" y="-13" width="96" height="26" rx="13" fill="none" stroke="${P.a}" stroke-width="3" stroke-dasharray="7 5"/>` + el('M0 -11L16 0L0 11L-16 0Z', P.l),
    abajur: (P) => dot(0, 13, 13, 'url(#f)') + box(-14, 23, 28, 5, 2.5, P.d) + box(-3, 0, 6, 6, 0, P.k) + el('M-14 -28H14L23 2H-23Z', P.l) + el('M-14 -28H-5L-9 2H-23Z', '#fff', `opacity=".45" ${NO}`) + el('M-21 -4H21L23 2H-23Z', P.a),
    sofa: (P) => box(-38, 18, 8, 7, 2, P.k) + box(30, 18, 8, 7, 2, P.k) + box(-38, -25, 76, 34, 11, 'url(#f)') + el('M0 -23V2', 'none', 'stroke-width="2" opacity=".55"') + box(-32, 0, 32, 17, 6, P.l) + box(0, 0, 32, 17, 6, P.l) + box(-47, -11, 18, 32, 8, P.m) + box(29, -11, 18, 32, 8, P.m) + box(-30, 14, 60, 8, 3, P.d) + dot(-38, -3, 3.4, P.a) + dot(38, -3, 3.4, P.a),
    quadro: (P) => box(-32, -26, 64, 52, 5, P.w) + SKY + `<rect x="-26" y="-20" width="52" height="40" rx="2" fill="none"/>` + [[-29, -23], [29, -23], [-29, 23], [29, 23]].map(([x, y]) => dot(x, y, 2.6, P.a, 'stroke-width="1.4"')).join(''),
    tv: (P) => box(-39, -26, 78, 50, 9, 'url(#f)') + box(-28, 20, 12, 6, 2, P.k) + box(16, 20, 12, 6, 2, P.k) + box(-33, -20, 48, 37, 8, '#120a2a') + box(-29, -16, 40, 29, 6, '#7fe7ff', NO) + el('M-29 4L-18 -6L-8 3L2 -8L11 2V7Q11 13 5 13H-23Q-29 13 -29 7Z', '#2f7ad8', NO) + el('M-26 -12L-17 -14L-24 0Z', '#fff', `opacity=".6" ${NO}`) + dot(27, -11, 5, P.l) + dot(27, 3, 5, P.l) + box(21, 12, 12, 3.5, 1.5, P.a, 'stroke-width="1.2"'),
    estante: (P) => box(-47, -43, 94, 86, 7, P.w) + box(-42, -38, 84, 76, 2, P.k) + [-13, 12.5].map((y) => el(`M-42 ${y}H42`, 'none', `stroke="${P.w}" stroke-width="3"`)).join('') + el('M-47 -36Q0 -50 47 -36V-43Q0 -47 -47 -43Z', P.m) + dot(0, -42, 3, P.a),
    lustre: (P) => dot(0, 0, 26, P.d) + dot(0, 0, 19, 'url(#f)') + Array.from({ length: 8 }, (_, i) => dot((Math.cos(i * 0.785) * 21).toFixed(1), (Math.sin(i * 0.785) * 21).toFixed(1), 4.4, '#fff6c4', 'stroke-width="1.8"')).join('') + el('M-10 -4L-5 -10H5L10 -4L0 11Z', P.a) + el('M-10 -4H10M-5 -10L0 -4L5 -10M0 -4V11', 'none', 'stroke-width="1.6"'),
    pneu: (P) => dot(0, 0, 25.5, '#2b2536') + Array.from({ length: 12 }, (_, i) => `<path d="M0 -25V-19" stroke="#5a5070" stroke-width="4" transform="rotate(${i * 30})"/>`).join('') + dot(0, 0, 16, 'url(#f)') + dot(0, 0, 7, P.l) + [0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-11.4" r="2" fill="${P.a}" stroke-width="1" transform="rotate(${a})"/>`).join(''),
    caixa: (P) => `<path d="M-14 -16V-21Q-14 -24 -10 -24H10Q14 -24 14 -21V-16" fill="none" stroke-width="8"/><path d="M-14 -16V-21Q-14 -24 -10 -24H10Q14 -24 14 -21V-16" fill="none" stroke="${P.a}" stroke-width="3.6"/>` + box(-34, -4, 68, 27, 4, 'url(#f)') + box(-34, -18, 68, 16, 5, P.l) + box(-7, -8, 14, 12, 3, P.a) + el('M-26 14H-12M12 14H26', 'none', `stroke="${P.d}"`),
    bomba: (P) => box(-22, -34, 44, 68, 9, 'url(#f)') + box(-15, -27, 30, 20, 4, '#120a2a') + `<g stroke="${P.a}" stroke-width="2.4" fill="none"><path d="M-9 -20V-14M-3 -22V-14M3 -20V-14M9 -22V-14"/></g>` + box(-15, -3, 30, 22, 4, P.l) + el('M0 0Q9 9 0 16Q-9 9 0 0Z', P.a, 'stroke-width="2"') + el('M22 -12Q18 -4 18 4V20', 'none', `stroke="${INK}" stroke-width="4"`) + box(-22, 25, 44, 9, 3, P.d),
    armario: (P) => box(-47, -43, 94, 86, 5, P.m) + box(-42, -38, 84, 76, 2, P.d) + [-13, 12.5].map((y) => el(`M-42 ${y}H42`, 'none', `stroke="${P.l}" stroke-width="3"`)).join('') + [-44.5, 44.5].map((x) => box(x - 1.5, -10, 3, 20, 1.5, P.a, NO)).join(''),
    moto: (P) => [-25, 25].map((x) => dot(x, 11, 12.5, '#2b2536') + dot(x, 11, 5.5, P.l)).join('') + el('M-24 8L-14 -9H8L22 9L12 11Q0 -1 -12 11Z', 'url(#f)') + box(-6, 0, 14, 11, 3, '#8a93b2') + el('M-26 -14Q-12 -18 -2 -9L-6 -4Q-16 -9 -24 -8Z', P.d) + el('M10 -9L15 -20H24M15 -20L22 6', 'none', 'stroke-width="4"') + dot(19, -8, 5, P.a),
    carro: (P) => el('M-29 -2L-20 -21Q-18 -25 -13 -25H11Q16 -25 18 -21L25 -2Z', 'url(#f)') + el('M-22 -3L-15 -18H-4V-3Z', '#a8ecff') + el('M0 -3V-18H11L18 -3Z', '#a8ecff') + box(-49, -4, 98, 24, 10, 'url(#f)') + box(-49, 9, 98, 8, 4, P.d) + Array.from({ length: 10 }, (_, i) => box(-40 + i * 8, i % 2 ? -1 : 3, 8, 4, 0, i % 2 ? INK : P.l, NO)).join('') + dot(44, 3, 3.6, '#fff6b8', 'stroke-width="1.6"') + dot(-28, 18, 10, '#2b2536') + dot(28, 18, 10, '#2b2536') + dot(-28, 18, 4, P.l) + dot(28, 18, 4, P.l)
  };
  const PAT = (P, s) => s === 3 ? `<linearGradient id="f" x2=".7" y2="1"><stop stop-color="#fffbd0"/><stop offset=".4" stop-color="#ffcf3a"/><stop offset=".62" stop-color="#e2920e"/><stop offset="1" stop-color="#ffe88a"/></linearGradient>`
    : `<pattern id="f" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${P.m}"/>${['<path d="M0 6L6 0L12 6L6 12Z" fill="none" stroke="#fff" stroke-width="1" opacity=".28"/>', `<rect width="5" height="12" fill="${P.l}" opacity=".55"/>`, `<path d="M6 1.6L7.3 4.7L10.4 6L7.3 7.3L6 10.4L4.7 7.3L1.6 6L4.7 4.7Z" fill="${P.a}" opacity=".85"/>`][s]}</pattern>`;
  const uri = (s) => `data:image/svg+xml,${encodeURIComponent(s)}`, memo = {};
  // full: estante com caixas, só na tela da casa. Na mesa, os blocos de verdade ocupam o lugar delas.
  const LOAD = (P) => Array.from({ length: 9 }, (_, i) => box(-39 + (i % 3) * 26.5, -36 + Math.floor(i / 3) * 25.5, 24, 21, 3, i % 2 ? '#d99a54' : '#b8743a', 'stroke-width="1.8"')).join('') + [-26, 0.5, 27].map((x) => box(x - 4, -29, 8, 5, 1, P.a, NO)).join('');
  const pic = (id, s, full) => (memo[id + s + (full ? 'f' : '')] ||= uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${F[id].w * 4}" height="${F[id].h * 4}" viewBox="${-F[id].w / 2} ${-F[id].h / 2} ${F[id].w} ${F[id].h}"><defs>${PAT(STYLES[s], s)}</defs><g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${ART[id](STYLES[s])}${full && F[id].shelf ? LOAD(STYLES[s]) : ''}</g></svg>`));

  // ---------- Cômodos ----------
  const V = [200, 232], SPOTS = [[200, 94], [88, 142], [312, 142], [84, 332], [316, 332], [200, 352]], RUG = [200, 442];
  const ROOMS = [
    { id: 'sala', name: 'Sala', items: ['lustre', 'quadro', 'tv', 'abajur', 'estante', 'sofa', 'tapete'] },
    { id: 'garagem', name: 'Garagem', items: ['pneu', 'bomba', 'caixa', 'armario', 'moto', 'carro'] }
  ];   // a ordem é o lugar inicial de cada um em SPOTS
  const roomOf = (item) => ROOMS.findIndex((r) => r.items.includes(item));
  // Fundo: o mesmo desenho no cômodo e na mesa. Contraste baixo, para a bola e os móveis aparecerem.
  const BACK = [
    `<defs><linearGradient id="w" y2="1"><stop stop-color="#1c4f63"/><stop offset="1" stop-color="#2c6f78"/></linearGradient><linearGradient id="c" y2="1"><stop stop-color="#7a4a2c"/><stop offset="1" stop-color="#4a2917"/></linearGradient><pattern id="p" width="40" height="46" patternUnits="userSpaceOnUse"><path d="M20 8L26 17L20 26L14 17ZM0 31L6 40L0 49M40 31L34 40L40 49" fill="#fff" opacity=".055"/></pattern></defs>
<rect width="400" height="392" fill="url(#w)"/><rect width="400" height="392" fill="url(#p)"/><g opacity=".6"><rect x="122" y="22" width="156" height="152" rx="8" fill="#123247"/><rect x="130" y="30" width="140" height="136" rx="4" fill="#2b2a74"/><circle cx="238" cy="58" r="12" fill="#ffeab0"/><g fill="#171a4e"><rect x="130" y="112" width="26" height="54"/><rect x="160" y="92" width="22" height="74"/><rect x="186" y="118" width="28" height="48"/><rect x="218" y="100" width="20" height="66"/><rect x="242" y="124" width="28" height="42"/></g><g fill="#ffd977" opacity=".8"><rect x="136" y="122" width="5" height="6"/><rect x="146" y="134" width="5" height="6"/><rect x="166" y="102" width="5" height="6"/><rect x="173" y="118" width="5" height="6"/><rect x="194" y="128" width="5" height="6"/><rect x="224" y="112" width="5" height="6"/><rect x="250" y="134" width="5" height="6"/></g><path d="M200 30V166M130 98H270" stroke="#123247" stroke-width="5"/><path d="M116 18Q146 90 118 182H104V18ZM284 18Q254 90 282 182H296V18Z" fill="#8c3350"/></g>
<rect y="312" width="400" height="80" fill="#18404f" opacity=".5"/><path d="M0 312H400" stroke="#8fc9c4" stroke-width="3" opacity=".3"/><rect y="384" width="400" height="12" fill="#3a1f10"/><rect y="396" width="400" height="324" fill="url(#c)"/><g stroke="#2c1509" stroke-width="2" opacity=".55" fill="none"><path d="M0 424H400M0 462H400M0 510H400M0 570H400M0 644H400M90 396V424M250 396V424M40 424V462M180 424V462M330 424V462M110 462V510M280 462V510M60 510V570M210 510V570M350 510V570M150 570V644M300 570V644"/></g>`,
    `<defs><linearGradient id="w" y2="1"><stop stop-color="#3c3f5e"/><stop offset="1" stop-color="#565a7c"/></linearGradient><linearGradient id="c" y2="1"><stop stop-color="#4f5468"/><stop offset="1" stop-color="#2e3142"/></linearGradient><pattern id="p" width="44" height="28" patternUnits="userSpaceOnUse"><path d="M0 1H44M0 15H44M10 1V15M32 15V29" stroke="#1d1f36" stroke-width="2" opacity=".42"/></pattern></defs>
<rect width="400" height="392" fill="url(#w)"/><rect width="400" height="392" fill="url(#p)"/><g opacity=".6"><rect x="112" y="16" width="176" height="164" rx="6" fill="#23253c"/><g fill="#6d7296"><rect x="120" y="24" width="160" height="25" rx="3"/><rect x="120" y="53" width="160" height="25" rx="3"/><rect x="120" y="82" width="160" height="25" rx="3"/><rect x="120" y="111" width="160" height="25" rx="3"/><rect x="120" y="140" width="160" height="32" rx="3"/></g><rect x="184" y="150" width="32" height="8" rx="4" fill="#23253c"/></g>
<rect y="376" width="400" height="20" fill="#23253c"/><g fill="#e0a92a" opacity=".6"><path d="M0 396L20 376H40L20 396ZM40 396L60 376H80L60 396ZM80 396L100 376H120L100 396ZM120 396L140 376H160L140 396ZM160 396L180 376H200L180 396ZM200 396L220 376H240L220 396ZM240 396L260 376H280L260 396ZM280 396L300 376H320L300 396ZM320 396L340 376H360L340 396ZM360 396L380 376H400L380 396Z"/></g><rect y="396" width="400" height="324" fill="url(#c)"/><g fill="#fff" opacity=".05">${Array.from({ length: 30 }, (_, i) => `<rect x="${(i % 5) * 80 + (Math.floor(i / 5) % 2) * 40}" y="${396 + Math.floor(i / 5) * 54}" width="40" height="54"/>`).join('')}</g><g stroke="#ffe08a" stroke-width="5" stroke-dasharray="22 14" opacity=".2"><path d="M64 410V640M336 410V640"/></g>`
  ];
  const back = (r) => (memo[`b${r}`] ||= uri(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1440" viewBox="0 0 400 720">${BACK[r]}</svg>`));
  // Quepe de taxista do Coelho (Coringa). Dourado na versão foil.
  const cap = (foil) => (memo[`cap${foil}`] ||= uri(`<svg xmlns="http://www.w3.org/2000/svg" width="336" height="200" viewBox="0 0 84 50"><g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M8 26Q4 6 26 6Q42 0 58 6Q80 6 76 26Q42 16 8 26Z" fill="${foil ? '#ffe98a' : '#ffc928'}"/><path d="M10 25Q42 14 74 25V35Q42 25 10 35Z" fill="${foil ? '#ff9f1a' : '#24073d'}"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${14 + i * 8.2}" y="${(24.6 - 5 * Math.sin((i + 0.5) / 7 * Math.PI)).toFixed(1)}" width="4.4" height="4.4" fill="#fff" stroke="none"/>`).join('')}<path d="M12 35Q42 25 72 35Q62 46 42 45Q22 46 12 35Z" fill="${foil ? '#e08a00' : '#3c1a66'}"/><circle cx="42" cy="13" r="6" fill="${foil ? '#fff' : '#ff4d6a'}"/></g></svg>`));

  // ---------- Estado ----------
  let save = null, persist = () => {};
  const fresh = () => ({ gold: 0, card: {}, foil: {}, own: {}, use: {}, spot: {}, seen: {}, wins: 0, day: 0, wear: true });
  function bind(s, p) { save = s; persist = p; s.casa = { ...fresh(), ...(s.casa || {}) }; }
  const D = () => save.casa, reset = () => { save.casa = fresh(); persist(); };
  const built = (id) => D().use[id] != null, count = (r) => ROOMS[r].items.filter(built).length, ready = (r) => count(r) === ROOMS[r].items.length;
  const order = (r) => { const s = D().spot[r]; return s && s.length === SPOTS.length ? s : ROOMS[r].items.slice(0, SPOTS.length); };
  const where = (id) => { const r = roomOf(id), k = order(r).indexOf(id); return k < 0 ? RUG : SPOTS[k]; };
  function swap(a, b) { const r = roomOf(a), L = [...order(r)], i = L.indexOf(a), j = L.indexOf(b); if (i < 0 || j < 0) return false; [L[i], L[j]] = [L[j], L[i]]; D().spot[r] = L; persist(); return true; }
  const cardOf = (id) => CARDS[ITEMS.indexOf(id)], open = (i) => !i || !!D().card[i - 1], price = (s) => (s === 3 ? GOLD : PRICE);
  const has = (id, s) => (D().own[id] || []).includes(s), may = (id, s) => !!(s === 3 ? D().foil : D().card)[cardOf(id).i];
  // Compra um estilo, ou troca para um que já é do jogador.
  function build(id, s) {
    const d = D(); if (!may(id, s)) return false;
    if (!has(id, s)) { if (d.gold < price(s)) return false; d.gold -= price(s); (d.own[id] = d.own[id] || []).push(s); }
    d.use[id] = s; persist(); return true;
  }
  // Fim de fase: a primeira vitória no Normal dá a carta; no Difícil, a foil.
  function finish(S) {
    const d = D(), q = S.x.q, out = { from: d.gold, gold: 0, card: null, foil: false }; if (!S.won) return out;
    if (q.casa === 'mesa') { out.gold = PAY.home[q.t.length - 1]; d.wins++; } else {
      const L = q.hard ? d.foil : d.card, fresh = !L[q.card]; out.gold = (q.hard ? PAY.hard : PAY.win) + (fresh && !q.hard ? PAY.first : 0);
      if (fresh) { L[q.card] = 1; if (q.hard) d.card[q.card] = 1; out.card = CARDS[q.card]; out.foil = !!q.hard; }
    }
    out.gold += Math.min(8, S.jacks) * PAY.jack; d.gold += out.gold; persist(); return out;
  }

  // ---------- Gerador: cômodo pronto -> mesa ----------
  // Cada dia muda o jeito de jogar a mesma casa. Com duas salas não há multibola: as bolas ficariam em telas diferentes.
  const DAYS = [{ name: 'Dia calmo', how: '' }, { name: 'Dia de vento', wind: true, how: ' Hoje venta: cada toque também sopra a bola para o lado.' }, { name: 'Dia de festa', multi: true, how: ' Hoje tem festa: a cada 3 batidas, o Coelho solta mais uma bola.' }];
  const today = (n = 1) => DAYS[D().day % (n > 1 ? 2 : 3)];
  function table(r) {
    const g = order(r).flatMap((id, k) => (F[id].shelf ? [[SPOTS[k][0] - 42, 10 + (SPOTS[k][1] - 37.5 - 10) / 1.18, '###/###/###']] : []));
    Levels.TABLES[`h_${r}`] = { name: ROOMS[r].name, v: [V[0], 10 + (V[1] - 10) / 1.18], g, S: r ? 3 : 2 };
    return `bloco/h_${r} h0`;
  }
  function mesa(id) {
    const rs = id === 'casa' ? [0, 1] : [ROOMS.findIndex((r) => r.id === id)]; if (rs[0] < 0) return null; const day = today(rs.length);
    return { ...day, id: `h_${id}`, casa: 'mesa', rooms: rs, name: id === 'casa' ? 'Sua casa' : `Sua ${ROOMS[rs[0]].name.toLowerCase()}`, small: `${day.name}, mesa feita por você`, t: rs.map(table), st: 0, obj: 'home', map: rs.length > 1 ? [[0, 0], [1, 0]] : null, how: `Cada móvel esconde um diamante. Ache ${rs.length > 1 ? 'os 13, nos dois cômodos' : `os ${ROOMS[rs[0]].items.length}`}. O Coelho ajuda: a cada ${HELP} batidas, ele acha um.${day.how}` };
  }
  const find = (id) => PHASES.find((q) => q.id === id) || HARD.find((q) => q.id === id) || (id.startsWith('h_') ? mesa(id.slice(2)) : null);
  Mecs.more = find;

  // ---------- Regras da mesa gerada ----------
  // Bitmaps prontos: vetor desenhado uma vez, para não pesar a cada quadro.
  const bits = {}, bitmap = (src, w, h, k = 3) => { if (!(src in bits)) { bits[src] = null; const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); bits[src] = c; }; im.src = src; } return bits[src]; };
  function rules(G, H, { tick }) {
    const { VAULT, TAU } = G, here = (x) => x.home[x.floor], left = (o) => !o.got;
    function found(S, x, o, helped) {
      o.got = true; o.hit = 1; G.word(helped ? `O Coelho achou: ${F[o.id].name}!` : `${F[o.id].name}!`, 200, 500, helped ? 28 : 38, '#7dffb0'); G.coinPop(o.x, o.y, o.id === 'tv' ? 34 : 12); G.burst(o.x, o.y, STYLES[o.s].a, 14); tick(S, x, o.x, o.y, 600);
    }
    function strike(S, x, o) {
      o.hit = 1; o.cd = 0.28; S.dry = 0; G.punch(1.2); G.fx(o.id === 'pneu' || o.id === 'sofa' ? 'bolha' : ['tv', 'lustre', 'quadro'].includes(o.id) ? 'vidro' : 'bloco', false, 1);
      if (o.id === 'bomba' && !(o.rest > 0)) { o.rest = 9; S.turboT = Math.max(S.turboT, 5); G.word('Tanque cheio!', 200, 420, 34, '#ffb02e'); }
      if (o.got) { G.hit(60, o.x, o.y, true); return; } if (--o.left > 0) G.hit(120, o.x, o.y, true); else found(S, x, o);
    }
    return { home: {
      setup(S, x) {
        const more = x.q.rooms.length > 1 ? 0 : 1;   // um cômodo só pede uma batida a mais por móvel; a casa inteira já é longa
        x.hops = 0; x.home = x.q.rooms.map((r, f) => ROOMS[r].items.map((id, n) => {
          const [X, y] = where(id), Q = F[id], o = { id, s: D().use[id] ?? 0, x: X, y, x0: X, t: n * 1.7, c: (n + r) % 4, left: Q.n + more, n: Q.n + more, got: false, hit: 0, cd: 0, rest: 0, amp: Q.swing ? Math.min(Q.swing, Math.min(X, 400 - X) - Q.w / 2 - 34) : 0 };
          if (Q.shelf) o.list = x.floors[f].blocks; return o;
        }));
        x.need = x.home.flat().length; for (const o of x.home.flat()) bitmap(pic(o.id, o.s), F[o.id].w, F[o.id].h); x.q.rooms.forEach((r) => bitmap(back(r), 400, 720, 2)); bitmap(cap(!!D().foil[13]), 84, 50);
      },
      step(S, x, g) {
        for (const o of here(x)) {
          o.hit = Math.max(0, o.hit - g * 4); o.cd = Math.max(0, o.cd - g); o.rest = Math.max(0, o.rest - g); o.t += g;
          if (o.amp > 0) { const X = o.x0 + Math.sin(o.t * 1.3) * o.amp; o.v = g ? (X - o.x) / g : 0; o.x = X; }
          if (o.list && !o.got) { const n = o.n - o.list.filter((p) => p.out).length; if (n < o.left) { o.left = n; o.hit = 0.5; } if (n <= 0) found(S, x, o); }
        }
      },
      ball(S, x, b) {
        for (const o of here(x)) {
          const Q = F[o.id];
          if (Q.floor) { if (Math.hypot((b.x - o.x) / 62, (b.y - o.y) / 25) < 1 && b.vy > 0 && o.cd <= 0) { strike(S, x, o); o.cd = 3.2; b.vy = -780; b.vx += (200 - b.x) * 0.6 + (Math.random() - 0.5) * 220; G.ring(o.x, o.y, 90, '#ffe98a'); G.sfx('ramp'); } continue; }
          for (const [k, dx, dy, w, h] of Q.body) if (k === 'c' ? G.circle(b, { x: o.x + dx, y: o.y + dy, r: w }, 0.5, Q.kick) : G.rect(b, { x: o.x + dx, y: o.y + dy, w, h }, 0.5, Q.kick)) { if (o.v) b.vx += o.v; if (o.cd <= 0) strike(S, x, o); break; }
        }
      },
      vault(S, x) {
        if (x.q.multi) return; const L = here(x).filter(left); if (!L.length || ++x.hops < HELP) return; x.hops = 0;
        found(S, x, L.sort((a, b) => b.left - a.left)[0], true);
      },
      clear: (S, x, i) => !x.home[i].some(left),
      targets: (S, x) => here(x).filter(left).flatMap((o) => (o.list ? o.list.filter((p) => !p.out).sort((a, b) => b.r - a.r).slice(0, 2) : [o])),
      hud: (S, x) => `<span class="need">${Gems.svg(3)}<b>${x.got}/${x.need}</b></span>`,
      back(S, g, x) {
        const im = bitmap(back(x.q.rooms[x.floor]), 400, 720, 2); if (!im) return; g.save(); g.beginPath();
        for (const [a, b] of [[12, 84], [31, 40], [81, 12], [319, 12], [369, 40], [388, 84], [388, 566], [284, 643], [284, 720], [116, 720], [116, 643], [12, 566]]) g.lineTo(a, b); g.closePath(); g.clip(); g.drawImage(im, 0, 0, 400, 720); g.restore();
      },
      under(S, x, g, time) {
        for (const o of [...here(x)].sort((a, b) => (F[b.id].floor ? 1 : 0) - (F[a.id].floor ? 1 : 0))) {
          const Q = F[o.id], im = bitmap(pic(o.id, o.s), Q.w, Q.h), k = 1 + o.hit * 0.09;
          if (!Q.floor) { g.fillStyle = 'rgba(6, 1, 18, .4)'; for (const [t, dx, dy, w, h] of Q.shelf ? [['r', 0, 0, 94, 86]] : Q.body) { g.beginPath(); if (t === 'c') g.arc(o.x + dx, o.y + dy + 6, w + 1, 0, TAU); else g.roundRect(o.x + dx - w / 2 - 1, o.y + dy - h / 2 + 6, w + 2, h + 2, 7); g.fill(); } }
          if (o.id === 'lustre') { g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(o.x0, o.y - 60); g.lineTo(o.x, o.y - 24); g.stroke(); g.strokeStyle = '#ffd86a'; g.lineWidth = 2; g.stroke(); }
          if (o.id === 'abajur' && o.got) { g.globalAlpha = 0.3; G.disc(g, o.x, o.y - 8, 56, '#ffe9a0'); g.globalAlpha = 1; }
          if (im) g.drawImage(im, o.x - Q.w * k / 2, o.y - Q.h * k / 2, Q.w * k, Q.h * k);
          if (o.s === 3 && Math.sin(time * 2 + o.t) > 0.7) { g.fillStyle = '#fff'; const X = o.x - Q.w * 0.3 + (Math.floor(time * 0.6 + o.x0) % 3) * Q.w * 0.3, y = o.y - Q.h * 0.28; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 2 : 7; g.lineTo(X + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
        }
      },
      // Diamante de cada móvel, com as batidas que faltam. Verde: já achado.
      over(S, x, g, time) {
        for (const o of here(x)) {
          if (o.got) continue; const Q = F[o.id], y = o.y - (Q.floor ? 0 : Q.h / 2 + 7) + Math.sin(time * 4 + o.t) * 2, X = o.x + (Q.floor ? 0 : 0);
          G.disc(g, X, y, 13, INK); G.disc(g, X, y, 11, '#fff6d8'); G.gemAt(o.c, X, y, 0.72);
          if (o.left > 1) for (let i = 0; i < o.left; i++) { const a = X + (i - (o.left - 1) / 2) * 9; G.disc(g, a, y + 15, 4.6, INK); G.disc(g, a, y + 15, 3, '#ffe05a'); }
        }
      },
      top(S, x, g) {
        if (!x.q.multi && !S.open) for (let i = 0; i < HELP; i++) { const X = VAULT.x + (i - (HELP - 1) / 2) * 15; G.disc(g, X, VAULT.y + 60, 6.5, INK); G.disc(g, X, VAULT.y + 60, 4.6, i < x.hops ? '#7dffb0' : '#6a4a94'); }
      },
      shapes: (x) => here(x).flatMap((o) => F[o.id].body.map(([k, dx, dy, w, h]) => (k === 'c' ? ['c', o.x + dx, o.y + dy, w] : ['r', o.x + dx, o.y + dy, w, h])))
    } };
  }
  // O Coelho veste a roupa do Coringa em toda mesa da casa.
  const dress = (S, g, v) => { const d = D(); if (!S.x.q.casa || !d.card[13] || !d.wear || S.open || S.tapT > 0) return; const im = bitmap(cap(!!d.foil[13]), 84, 50); if (im) g.drawImage(im, v.x - 33, v.y - 47, 66, 39); };

  return { CARDS, ITEMS, PHASES, HARD, F, STYLES, ROOMS, SPOTS, RUG, V, PRICE, GOLD, DAYS, bind, D, reset, find, mesa, today, built, count, ready, order, where, swap, cardOf, open, price, has, may, build, finish, roomOf, pic, back, cap, rules, dress, save: () => persist() };
})();
