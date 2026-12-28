// Quadros: o que o jogador pinta com moedas em cada estágio. Só cosmético: nenhuma fase depende deles.
// Cada estágio tem 4 quadros e cada quadro, 5 partes, pintadas em ordem: um botão, um preço, uma mudança na tela.
// O que ainda não foi pintado fica escuro: a graça é descobrir a imagem. Não há sorteio: o quadro e a ordem são sempre os mesmos, e o preço aparece antes.
// Estágio novo = uma linha em STAGES e uma em Scene.BUILD (nomes dos quadros).
window.Quadros = (() => {
  const SETS = 4, PIECES = 5, LEVELS = SETS * PIECES, SIZE = 520, MASK = 130;
  // Parte: nome (só aparece depois de pintada) e as elipses que ela ocupa no quadro (x, y, raio x, raio y, de 0 a 1). Cada ponto da arte é da parte mais próxima.
  // titles: um por quadro pronto. São do estágio, então cada estágio novo traz os seus.
  const STAGES = [
    { titles: ['Pintor de rua', 'Pintor do bairro', 'Artista do Centro', 'Mestre da Cidade'], sets: [
      [['Placa', .5, .83, .2, .12], ['Trator', .2, .58, .18, .12], ['Betoneira', .84, .58, .16, .13], ['Guindaste', .36, .27, .19, .24], ['Prédio', .7, .38, .14, .18]],
      [['Pracinha', .56, .87, .2, .12], ['Bonde', .42, .7, .12, .1], ['Casa azul', .32, .2, .17, .19], ['Sobrado', .68, .32, .18, .2], ['Vila', .17, .54, .16, .17, .83, .57, .16, .16]],
      [['Chafariz', .53, .87, .2, .12], ['Museu', .17, .62, .18, .16], ['Grande hotel', .5, .49, .15, .14], ['Torre roxa', .34, .28, .09, .27], ['Torre azul', .54, .2, .08, .18]],
      [['Palácio', .17, .64, .18, .15], ['Trem expresso', .72, .72, .28, .13], ['Edifício', .26, .34, .1, .22], ['Arranha-céu', .73, .38, .1, .22], ['Torre dourada', .5, .36, .1, .33]]
    ] },
    { titles: ['Pintor do cais', 'Pintor de velas', 'Artista do mar', 'Mestre do Iate'], sets: [
      [['Vitória-régia', .84, .88, .15, .1], ['Peixe', .67, .8, .1, .09], ['Lampião', .75, .3, .08, .13], ['Remos', .33, .42, .15, .05, .78, .66, .12, .1], ['Casco', .45, .58, .3, .16]],
      [['Bandeira', .54, .1, .12, .1], ['Vela da frente', .28, .52, .1, .18], ['Vela de trás', .71, .34, .09, .18], ['Vela grande', .49, .38, .13, .22], ['Casco', .53, .74, .3, .14]],
      [['Espuma', .72, .74, .22, .09, .82, .2, .2, .1], ['Bancos', .64, .41, .12, .08], ['Para-brisa', .45, .43, .11, .09], ['Motor', .87, .44, .1, .1], ['Casco vermelho', .35, .62, .27, .13]],
      [['Antenas', .7, .19, .1, .1], ['Toldo', .57, .31, .15, .08], ['Deque', .22, .62, .13, .09], ['Cabines', .58, .5, .25, .1], ['Casco', .5, .73, .32, .1]]
    ] },
    { titles: ['Pintor da feira', 'Pintor de vitrines', 'Artista da corte', 'Mestre das Joias'], sets: [
      [['Lampião', .16, .32, .1, .16], ['Toldo', .55, .2, .3, .09], ['Colares', .65, .38, .2, .09], ['Balcão', .45, .7, .32, .13], ['Anéis', .48, .51, .2, .06]],
      [['Porta', .6, .71, .06, .12], ['Toldos', .5, .49, .4, .06], ['Janelas', .5, .3, .32, .11], ['Telhado', .5, .11, .37, .07], ['Vitrines', .3, .68, .14, .11, .73, .65, .07, .1]],
      [['Piso de mármore', .66, .8, .22, .11], ['Balcão de joias', .33, .68, .18, .13], ['Vitrines altas', .16, .54, .1, .15, .74, .53, .18, .14], ['Lustre', .5, .29, .1, .1], ['Teto dourado', .5, .13, .42, .1]],
      [['Tochas', .21, .43, .08, .1, .79, .43, .08, .1], ['Arcos', .5, .19, .42, .13], ['Baús', .2, .63, .13, .11, .82, .62, .13, .11], ['Montes de ouro', .35, .81, .15, .1, .68, .81, .15, .1], ['Coroa real', .5, .52, .14, .18]]
    ] },
    { titles: ['Pintor de letreiros', 'Pintor da avenida', 'Artista VIP', 'Mestre da Noite'], sets: [
      [['Jardim', .9, .88, .13, .12], ['Banco da praça', .92, .55, .1, .14], ['Varal de luzes', .62, .28, .2, .16], ['Sobrado', .18, .32, .22, .3], ['Carrinho', .52, .67, .28, .17]],
      [['Canteiro', .9, .9, .14, .1], ['Letreiros', .76, .26, .12, .18], ['Palmeiras', .37, .36, .09, .2, .93, .42, .08, .22], ['Cinema', .16, .4, .15, .26], ['Carrão', .5, .69, .32, .15]],
      [['Refletores', .75, .23, .24, .19], ['Tapete vermelho', .3, .9, .36, .1, .3, .53, .1, .05], ['Toldo', .28, .31, .18, .1], ['Hotel', .2, .12, .28, .12], ['Limusine', .58, .63, .36, .13]],
      [['Refletores', .1, .16, .12, .12, .9, .16, .12, .12], ['Terminal', .22, .35, .24, .08], ['Escada', .5, .73, .15, .1], ['Turbinas', .76, .42, .12, .15], ['Jatinho', .42, .55, .3, .1]]
    ] },
    { titles: ['Pintor de moedas', 'Pintor da agência', 'Artista do Banco', 'Mestre do Banco'], sets: [
      [['Tapete', .29, .83, .12, .07, .72, .83, .12, .07], ['Cercado', .15, .68, .12, .11, .85, .66, .12, .11, .52, .84, .12, .11], ['Mesa', .5, .61, .3, .09], ['Moedas', .3, .47, .09, .08, .68, .47, .09, .08], ['Porquinho', .5, .34, .17, .16]],
      [['Moedas', .2, .63, .09, .11, .72, .72, .1, .09, .56, .78, .08, .06], ['Balcão', .44, .53, .1, .11], ['Janelas', .74, .5, .1, .15], ['Fachada', .38, .32, .2, .07], ['Telhado', .55, .22, .3, .06]],
      [['Escadaria', .4, .8, .16, .1], ['Barras de ouro', .2, .66, .12, .1, .64, .78, .12, .09], ['Colunas', .45, .55, .16, .15], ['Frontão', .43, .3, .15, .07], ['Telhado', .64, .2, .25, .08]],
      [['Tesouro', .3, .73, .2, .08, .7, .76, .18, .08], ['Palácio', .5, .54, .36, .1], ['Telhados', .3, .33, .13, .06, .74, .37, .13, .06], ['Cúpula', .54, .25, .11, .07], ['Cifrão', .54, .1, .07, .08]]
    ] }
  ];
  const PRICE = { base: 40, step: 1.115, stage: 0.5 };   // cada parte custa 11,5% a mais que a anterior; cada estágio, 50% da Cidade a mais

  let save, persist, meta;
  function bind(s, p, m) { save = s; persist = p; meta = m; save.fort = save.fort || []; }
  const count = (st) => save.fort[st] || 0;
  const open = (st) => save.all || !st || (save.done[st - 1] || 0) >= Levels.PER;
  const price = (st, i) => Math.round(PRICE.base * (1 + st * PRICE.stage) * PRICE.step ** i / 10) * 10;
  const next = (st) => { const n = count(st); if (n >= LEVELS) return null; const lv = Math.floor(n / PIECES); return { st, n, lv, k: n % PIECES, name: STAGES[st].sets[lv][n % PIECES][0], price: price(st, n) }; };
  const built = (st) => Math.floor(count(st) / PIECES);                     // quadros prontos no estágio, de 0 a 4
  const title = (st) => (built(st) ? STAGES[st].titles[built(st) - 1] : '');
  const total = (st, n) => Array.from({ length: n }, (_, i) => price(st, i)).reduce((a, b) => a + b, 0);
  const worth = () => STAGES.reduce((s, _, st) => s + total(st, count(st)), 0);   // valor da coleção: tudo que já foi gasto em tinta
  const owned = () => STAGES.reduce((s, _, st) => s + built(st), 0), ALL = STAGES.length * SETS;
  // Próxima parte a sugerir: a do estágio em que o jogador está; pronto esse, a do primeiro aberto.
  const goal = () => [save.stage, ...STAGES.keys()].filter(open).map(next).find(Boolean) || null;
  const canBuy = () => { const g = goal(); return !!g && meta.m.coins >= g.price; };
  function buy(st) {
    const q = next(st); if (!q || !open(st) || !meta.spend(q.price)) return null;
    save.fort[st] = q.n + 1; meta.log('quadros'); const set = q.k === PIECES - 1, all = q.n + 1 === LEVELS;
    if (all) Mesa.gift(st); persist(); return { ...q, set, all };
  }
  function fill(st, n) { save.fort[st] = Math.min(LEVELS, n); if (count(st) === LEVELS) Mesa.gift(st); persist(); }   // atalho da aba Teste
  function reset() { save.fort = []; persist(); }

  // ---------- Desenho ----------
  // O que falta é tela escura, sem nenhuma pista da arte; o que foi comprado aparece com a pintura original, em pinceladas.
  const near = (e, x, y) => { let d = 9; for (let i = 1; i < e.length; i += 4) d = Math.min(d, Math.hypot((x - e[i]) / e[i + 2], (y - e[i + 1]) / e[i + 3])); return d; };
  const canvas = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const soft = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
  const fields = {}; let cloth = null;
  // Tela crua: escura, com a trama do tecido. É a mesma para todos os quadros.
  function blank() {
    if (cloth) return cloth; const c = canvas(SIZE), g = c.getContext('2d'), r = g.createRadialGradient(SIZE / 2, SIZE * 0.42, 20, SIZE / 2, SIZE / 2, SIZE * 0.75); r.addColorStop(0, '#33204c'); r.addColorStop(1, '#150923'); g.fillStyle = r; g.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < SIZE; i += 4) { g.fillStyle = i % 8 ? 'rgba(255, 240, 210, .028)' : 'rgba(0, 0, 0, .13)'; g.fillRect(i, 0, 2, SIZE); g.fillRect(0, i, SIZE, 2); } return (cloth = c);
  }
  // Borda de pincel: riscos na diagonal que comem ou avançam um pouco além da forma.
  const bristle = (x, y) => { const a = x * 0.8 + y * 0.6, b = y * 0.8 - x * 0.6; return Math.sin(b * 74 + Math.sin(a * 5) * 1.6) * 0.1 + Math.sin(b * 171 + a * 9) * 0.06; };
  const field = (st, lv) => fields[`${st}:${lv}`] || (fields[`${st}:${lv}`] = STAGES[st].sets[lv].map((e) => { const f = new Float32Array(MASK * MASK); for (let i = 0; i < f.length; i++) { const x = (i % MASK) / MASK, y = Math.floor(i / MASK) / MASK; f[i] = near(e, x, y) + bristle(x, y); } return f; }));
  // n partes prontas; t (0 a 1) é quanto da última já foi pintado, do centro dela para fora. next: marca com um brilho onde entra a próxima.
  function paint(c, st, lv, n, t = 1, next = false) {
    const im = Sprites.get(`scene-${st}-${lv}`); if (n && !im) return false; if (c.width !== SIZE) c.width = c.height = SIZE;
    const g = c.getContext('2d'); g.globalCompositeOperation = 'source-over'; if (n >= PIECES && t >= 1) { g.drawImage(im, 0, 0, SIZE, SIZE); return true; }
    g.drawImage(blank(), 0, 0);
    if (n) {
      const F = field(st, lv), m = canvas(MASK), z = m.getContext('2d'), q = z.createImageData(MASK, MASK), shown = (i, k) => { let a = 9, b = 9; for (let j = 0; j < PIECES; j++) if (j < k) a = Math.min(a, F[j][i]); else b = Math.min(b, F[j][i]); return k ? soft((Math.min(b, 1.75) - a) * 5 + 0.5) : 0; };
      for (let i = 0; i < MASK * MASK; i++) { const now = n >= PIECES ? 1 : shown(i, n), was = t < 1 ? shown(i, n - 1) : now; q.data[i * 4 + 3] = 255 * (was + (now - was) * (t < 1 ? soft(t * 7 - F[n - 1][i] + 0.5) : 1)); }
      z.putImageData(q, 0, 0); const o = canvas(SIZE), w = o.getContext('2d'); w.imageSmoothingQuality = 'high'; w.drawImage(m, 0, 0, SIZE, SIZE); w.globalCompositeOperation = 'source-in'; w.drawImage(im, 0, 0, SIZE, SIZE); g.drawImage(o, 0, 0);
    }
    if (next && n < PIECES) { const e = STAGES[st].sets[lv][n]; g.save(); g.setLineDash([4, 13]); g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = 'rgba(255, 226, 130, .85)'; for (let i = 1; i < e.length; i += 4) { g.beginPath(); g.ellipse(e[i] * SIZE, e[i + 1] * SIZE, e[i + 2] * SIZE * 0.8, e[i + 3] * SIZE * 0.8, 0, 0, 7); g.stroke(); } g.restore(); }
    return true;
  }
  const spot = (st, lv, k) => { const e = STAGES[st].sets[lv][k]; return [e[1], e[2]]; };

  return { STAGES, SETS, PIECES, LEVELS, bind, count, open, price, next, built, title, total, worth, owned, ALL, goal, canBuy, buy, fill, reset, paint, spot };
})();
