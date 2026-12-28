// Mecânicas: o motor de todas e as fases de teste (L), uma ideia por fase, fora do mapa. As aprovadas são usadas nas fases do mapa (CITY, em levels.js).
// Cada fase de teste é uma linha de L e não mexe em moedas nem cartas. Regra da casa: o Coelho está em todas, sempre com pontos e jackpot.
// O motor (game.js) só chama este arquivo quando S.x existe.
window.Mecs = (() => {
  const Y = (y) => 10 + (y - 10) * 1.18;   // mesma escala das mesas de levels.js. Toda mesa tem o Coelho (v): ele é a mecânica raiz
  // ---------- Mesas ----------
  const CAMARA = [[[110, 14], [110, 160], [180, 192]], [[290, 14], [290, 160], [220, 192]]];
  Object.assign(Levels.TABLES, {
    x_resgate: { name: 'Zoológico', v: [200, 300], g: [[24, 60, '##/##/##/##/##'], [172, 46, '##/##/##/##/##'], [320, 60, '##/##/##/##/##']], B: [[126, 150], [274, 150]], p: [[126, 270], [274, 270]], S: 2 },
    x_lama: { name: 'Pântano', v: [200, 190], g: [], B: [[112, 130], [288, 130], [200, 300]], S: 3 },
    x_entrega: { name: 'Correio', v: [200, 270], g: [], R: [[112, 374], [86, 280], [82, 160], [126, 74], [216, 46], [300, 76], [332, 170], [334, 290], [318, 386]], p: [[140, 330], [260, 330]], z: [[126, 92, 150, 200]], S: 2 },
    x_ordem: { name: 'Sinfonia', v: [200, 190], g: [], c: [[200, 90]], p: [[60, 320], [340, 320], [200, 330]], S: 3 },
    x_chefe: { name: 'Arena', v: [92, 290], g: [], B: [[338, 230]], p: [[320, 310]], z: [[60, 40, 280, 200]], S: 3 },
    x_defesa: { name: 'Muralha', v: [200, 230], g: [], p: [[80, 330], [320, 330]], S: 2 },
    x_portal: { name: 'Portais', v: [200, 320], g: [[144, 62, '####/####']], w: CAMARA, B: [[60, 120], [340, 120]], S: 2 },
    x_cor: { name: 'Tinturaria', v: [200, 310], g: [[30, 60, '###/###'], [158, 60, '###/###'], [286, 60, '###/###']], p: [[136, 130], [264, 130]] },
    x_ima: { name: 'Ímãs', v: [200, 190], g: [[22, 50, '###/###'], [294, 50, '###/###'], [172, 50, '##/##']], w: [[[118, 40], [118, 118]], [[282, 40], [282, 118]]], S: 3 },
    x_troca: { name: 'Comutador', v: [200, 310], g: [[26, 76, '####/####'], [262, 76, '####/####']], w: [[[146, 30], [146, 140]], [[254, 30], [254, 140]]], p: [[90, 280], [310, 280]] },
    x_dupla: { name: 'Cofre duplo', v: [200, 320], g: [[144, 56, '####/####']], w: [[[120, 14], [120, 136]], [[280, 14], [280, 136]]], S: 3 },
    x_canto: { name: 'Flipper do alto', v: [230, 300], g: [[34, 72, '####/####']], w: [[[10, 158], [120, 170]], [[390, 150], [366, 178]]], F: [[364, 188, -1, 50]], B: [[250, 70]], p: [[90, 270]], S: 2 },
    x_quatro: { name: 'Quatro mãos', v: [200, 190], g: [[46, 60, '###/###'], [158, 46, '###/###'], [270, 60, '###/###']], w: [[[10, 212], [28, 232]], [[390, 212], [372, 232]]], F: [[30, 242, 1, 50], [370, 242, -1, 50]], p: [[200, 310]] },
    x_toca: { name: 'Toca', v: [200, 170], g: [], p: [[200, 90], [130, 250], [270, 250]], B: [[60, 300], [340, 300]], S: 2 },
    x_gol: { name: 'Estádio', v: [200, 116], g: [], w: [[[98, 14], [98, 56]], [[302, 14], [302, 56]]], B: [[56, 180], [344, 180]], p: [[110, 300], [290, 300]], S: 3 },
    x_boliche: { name: 'Boliche', v: [200, 310], g: [], w: [[[90, 40], [90, 150]], [[310, 40], [310, 150]]], S: 2 },
    x_fuga: { name: 'Fuga', v: [200, 310], g: [], B: [[56, 280], [344, 280]], p: [[110, 230], [290, 230]], S: 3 },
    x_multi: { name: 'Toca cheia', v: [200, 230], g: [[30, 60, '###/###/###'], [286, 60, '###/###/###'], [158, 46, '###/###']], S: 3 },
    x_vento: { name: 'Ventania', v: [200, 300], g: [[14, 60, '##/##/##/##'], [330, 60, '##/##/##/##'], [172, 46, '##/##']], p: [[120, 130], [280, 130], [200, 170], [120, 230], [280, 230]], S: 2 },
    x_forja: { name: 'Forja', v: [200, 290], g: [[60, 56, '####/####/####'], [228, 56, '####/####/####']], p: [[90, 270], [310, 270]], S: 3 },
    x_terreo: { name: 'Térreo', v: [88, 270], g: [[20, 110, '##/###/###'], [296, 110, '.##/###/###']], p: [[312, 270]], S: 2 },
    x_segundo: { name: '2º andar', v: [200, 170], g: [[34, 60, '###/###/###'], [282, 60, '###/###/###']], B: [[110, 270], [290, 270]], S: 3 },
    x_cadeado: { name: 'Térreo', v: [312, 270], g: [[20, 110, '###/###'], [296, 110, '###/###']], B: [[88, 260]], S: 2 },
    x_chaveiro: { name: '2º andar', v: [200, 150], g: [], p: [[90, 120], [310, 120], [100, 260], [300, 260]], S: 3 },
    x_torre1: { name: 'Portaria', v: [110, 220], g: [], B: [[310, 190]], p: [[70, 320], [330, 300]], S: 2 },
    x_torre2: { name: 'Escritório', v: [290, 220], g: [[20, 110, '###/###']], B: [[90, 240]], o: [[200, 110, 60]], S: 3 },
    x_torre3: { name: 'Cobertura', v: [200, 120], g: [], B: [[96, 190], [304, 190]], c: [[120, 290], [280, 290]], S: 2 },
    x_subsolo: { name: 'Subsolo', v: [88, 250], g: [[20, 110, '###/###'], [296, 110, '###/###']], B: [[312, 250]], S: 3 },
    x_sala1: { name: 'Sala 1', v: [130, 180], g: [[24, 60, '###/###/###']], B: [[300, 110]], p: [[250, 300]], S: 2 },
    x_sala2: { name: 'Sala 2', v: [270, 180], g: [[292, 60, '###/###/###']], B: [[100, 110]], p: [[150, 300]], S: 2 },
    x_vagao1: { name: 'Vagão 1', v: [120, 250], g: [[60, 60, '####/####']], B: [[300, 100]], S: 2 },
    x_vagao2: { name: 'Vagão 2', v: [200, 130], g: [[34, 60, '###/###'], [282, 60, '###/###']], p: [[120, 290], [230, 300]], S: 3 },
    x_vagao3: { name: 'Locomotiva', v: [200, 270], g: [[116, 56, '######/######/######']], B: [[80, 200], [320, 200]], S: 2 },
    x_casa1: { name: 'Cozinha', v: [110, 160], g: [], B: [[290, 120]], p: [[110, 310], [230, 300]], S: 2 },
    x_casa2: { name: 'Sala', v: [290, 160], g: [], B: [[110, 120]], p: [[290, 310], [170, 300]], S: 3 },
    x_casa3: { name: 'Quarto', v: [110, 120], g: [], B: [[250, 100], [90, 270]], S: 3 },
    x_casa4: { name: 'Sótão', v: [290, 120], g: [], B: [[150, 100], [310, 270]], S: 2 },
    x_loja: { name: 'Térreo', v: [200, 180], g: [[34, 60, '###/###/###'], [282, 60, '###/###/###']], p: [[110, 290], [290, 290]], S: 2 },
  });

  // ---------- As fases ----------
  // t: mesas (andares, de baixo para cima). st: cores. loose: segundos até o último diamante se soltar (0 nunca; 'alvo' acende um alvo).
  const L = [
    { g: 'Objetivos', id: 'resgate', name: 'Resgate', t: ['bloco/x_resgate h0'], st: 0, how: 'Quebre os blocos de baixo para os bichos descerem até a saída.', obj: 'pets' },
    { g: 'Objetivos', id: 'tiros', name: 'Tiros contados', t: ['bloco/quarteirao #b3 #y3'], st: 0, how: 'Cada batida de flipper gasta um tiro. Pegue tudo antes que acabem. Perder a bola custa 2.', shots: 36, loose: 0 },
    { g: 'Objetivos', id: 'gosma', name: 'Contaminação', t: ['bloco/x_lama h0'], st: 1, how: 'A gosma cresce sem parar. Limpe tudo antes que ela tome a mesa.', obj: 'slime' },
    { g: 'Objetivos', id: 'entrega', name: 'Entrega', t: ['bloco/x_entrega h0'], st: 4, how: 'Complete a rampa para pegar a chave e leve até o cofre. Se a bola cair, a chave se perde.', obj: 'key' },
    { g: 'Objetivos', id: 'ordem', name: 'Sequência', t: ['bloco/x_ordem h0'], st: 3, how: 'Acerte as cores na ordem mostrada no alto. São duas sequências.', obj: 'order' },
    { g: 'Objetivos', id: 'chefe', name: 'Chefe', t: ['bloco/x_chefe h0'], st: 2, how: 'Só o ponto brilhante machuca, e ele muda de lugar. De tempos em tempos, o chefe ergue um muro.', obj: 'boss' },
    { g: 'Objetivos', id: 'defesa', name: 'Defesa', t: ['bloco/x_defesa h0'], st: 4, how: 'Não deixe os cofrinhos passarem da linha vermelha.', obj: 'raid' },
    { g: 'Objetivos', id: 'fujao', name: 'Coelho fujão', t: ['bloco/x_toca h0'], st: 0, how: 'Acerte o Coelho 6 vezes. A cada batida ele pula para outro lugar, e não espera muito.', obj: 'runner' },
    { g: 'Objetivos', id: 'gol', name: 'Gol', t: ['bloco/x_gol h0'], st: 4, how: 'Faça 3 gols no alto da mesa. O Coelho é o goleiro e fica mais rápido.', obj: 'goal' },
    { g: 'Objetivos', id: 'boliche', name: 'Boliche', t: ['bloco/x_boliche h0'], st: 3, how: 'Derrube os 10 pinos, duas vezes. Um pino caindo leva os vizinhos.', obj: 'pins' },
    { g: 'Objetivos', id: 'ladrao', name: 'Pega-ladrão', t: ['bloco/x_fuga h0'], st: 2, how: 'O ladrão foge com 4 diamantes e acelera a cada batida. Acertar o Coelho trava o carro por 3 segundos.', obj: 'thief' },
    { g: 'Peças novas', id: 'portal', name: 'Portais', t: ['bloco/x_portal #p4'], st: 3, how: 'A sala é fechada. Entre por um dos portais dos lados.', set: 'portal', loose: 0 },
    { g: 'Peças novas', id: 'cor', name: 'Bola colorida', t: ['bloco/x_cor h0'], st: 0, how: 'Passe por uma argola para pintar a bola. Ela só quebra blocos da mesma cor.', tint: [0, 2, 3], each: 1, set: 'cor', loose: 0 },
    { g: 'Peças novas', id: 'ima', name: 'Ímã', t: ['bloco/x_ima #g4'], st: 2, how: 'O ímã segura a bola. Toque quando a seta apontar para o alvo.', set: 'ima', loose: 15 },
    { g: 'Peças novas', id: 'troca', name: 'Interruptor', t: ['bloco/x_troca #b2 #p2'], st: 4, how: 'O botão do centro abre um lado e fecha o outro. Quem está dentro sempre sai.', set: 'troca', loose: 0 },
    { g: 'Peças novas', id: 'bola2', name: 'Bola dupla', t: ['bloco/x_dupla #y3'], st: 4, how: 'Duas bolas em jogo e pontos em dobro. Cada bola que cai custa uma vida e volta em 3 segundos. Sem vidas, ela não volta. Acenda as duas placas, uma de cada vez, para abrir o cofre.', set: 'dupla', two: true, loose: 0 },
    { g: 'Peças novas', id: 'multi', name: 'Multibola do Coelho', t: ['bloco/x_multi #g3 #p2'], st: 1, how: 'A cada 3 batidas no Coelho, ele solta mais uma bola, até 3. Os pontos multiplicam pelo número de bolas.', multi: true, loose: 0 },
    { g: 'Peças novas', id: 'vento', name: 'Vento', t: ['bloco/x_vento #b3 #y2'], st: 1, how: 'Cada toque também sopra a bola no ar: esquerda empurra para a esquerda, direita para a direita.', wind: true, loose: 0 },
    { g: 'Peças novas', id: 'fogo', name: 'Bola de fogo', t: ['pedra/x_forja #p3 #y3'], st: 2, how: 'As pedras só quebram com fogo. Acerte o Coelho para acender a bola por 6 segundos e atravesse tudo.', fire: 6, loose: 0 },
    { g: 'Combinações', id: 'corportal', name: 'Cor e portal', t: ['bloco/x_portal h0'], st: 1, how: 'Pinte a bola antes de entrar no portal.', set: 'portal corportal', tint: [0, 3], loose: 0 },
    { g: 'Combinações', id: 'imatiros', name: 'Ímã e tiros contados', t: ['bloco/x_ima #b2 #y2'], st: 2, how: 'Poucos tiros. Soltar do ímã não gasta nenhum.', set: 'ima', shots: 18, loose: 0 },
    { g: 'Combinações', id: 'ventogol', name: 'Gol com vento', t: ['bloco/x_gol h0'], st: 1, how: 'Desvie do goleiro no ar: cada toque sopra a bola para o lado tocado.', obj: 'goal', wind: true },
    { g: 'Flippers extras', id: 'canto', name: 'Flipper no alto', t: ['bloco/x_canto #b2'], st: 0, how: 'Há um flipper pequeno no alto, à direita. Os blocos só se alcançam de lá.', loose: 0 },
    { g: 'Flippers extras', id: 'quatro', name: 'Quatro flippers', t: ['bloco/x_quatro #b3 #p3'], st: 3, how: 'Dois flippers nas laterais mexem junto com os de baixo.', loose: 15 },
    { g: 'Andares', id: 'andares2', name: 'Dois andares', t: ['bloco/x_terreo #b2', 'bloco/x_segundo #y3'], st: 0, sts: [0, 3], how: 'Acerte a abertura no teto: a bola sobe para outra tela, com outros flippers. Se ela cair lá em cima, volta para o térreo.', loose: 0 },
    { g: 'Andares', id: 'chave', name: 'Chave no 2º andar', t: ['bloco/x_cadeado #g4', 'bloco/x_chaveiro h0'], st: 4, sts: [4, 1], how: 'Os blocos do térreo estão trancados. Suba pelo teto e acerte o Coelho lá em cima: cada batida destranca um lado.', loose: 0 },
    { g: 'Andares', id: 'torre3', name: 'Torre do Coelho', t: ['bloco/x_torre1 h0', 'bloco/x_torre2 h0', 'bloco/x_torre3 h0'], st: 4, sts: [4, 2, 3], how: 'Três andares. Acerte o Coelho do andar para abrir o teto e suba. Na cobertura, acerte 3 vezes.', gate: true, obj: 'top' },
    { g: 'Andares', id: 'subsolo', name: 'Subsolo', t: ['bloco/x_subsolo #p1', 'bloco/x_loja #b3'], st: 0, sts: [2, 0], from: 1, how: 'Caiu? A bola vai para o subsolo, sua última chance. Volte pelo teto. Um diamante só existe lá embaixo.', loose: 0 },
    { g: 'Salas ao lado', id: 'lado', name: 'Sala ao lado', t: ['bloco/x_sala1 #b3', 'bloco/x_sala2 #p3'], st: 0, sts: [0, 3], map: [[0, 0], [1, 0]], how: 'Há uma passagem na parede. A bola que entra sai na sala do lado com a mesma velocidade. Limpe as duas.', loose: 0 },
    { g: 'Salas ao lado', id: 'trem', name: 'Trem do Coelho', t: ['bloco/x_vagao1 #g2', 'bloco/x_vagao2 #y2', 'bloco/x_vagao3 #p3'], st: 4, sts: [4, 1, 2], map: [[0, 0], [1, 0], [2, 0]], gate: 'limpo', oneway: true, how: 'Três vagões. Pegue os diamantes para abrir a porta do próximo. Se perder a bola, continua do vagão em que estava.', loose: 0 },
    { g: 'Salas ao lado', id: 'casa', name: 'Casa do Coelho', t: ['bloco/x_casa1 h0', 'bloco/x_casa2 h0', 'bloco/x_casa3 h0', 'bloco/x_casa4 h0'], st: 0, sts: [0, 2, 3, 1], map: [[0, 0], [1, 0], [0, 1], [1, 1]], obj: 'rooms', how: 'Quatro cômodos: passe pelas paredes e pelo teto. Acerte o Coelho em cada um. O mapa no alto mostra onde você está.' },
    { g: 'Diamante solto', id: 'solto', name: 'Normal, 15 segundos', t: ["bloco/avenida' #g4"], st: 0, how: 'Como nas fases do mapa, mas o último diamante demora 15 segundos para se soltar.', loose: 15 },
    { g: 'Diamante solto', id: 'alvo', name: 'Difícil, alvo aceso', t: ['pedra/garimpo #y3'], st: 2, how: 'Uma bola só. Após 15 segundos sem diamante, um alvo acende na lateral. Só ele solta o próximo.', loose: 'alvo', balls: 1 }
  ];
  const find = (id) => L.find((q) => q.id === id);
  const plan = (q) => { const [a, ...floors] = tables(q); return [{ ...a, floors, x: q }]; }, tables = (q) => q.t.map((c, i) => { const p = Levels.parse(c, 'bloco'); return { ...p, st: (q.sts || [])[i] ?? q.st, seed: 7000 + L.indexOf(q) * 10 + i, deep: 0.35 }; });

  // O que a fase pede, em ícones: diamantes de todos os andares e o objetivo da mecânica.
  const AIM = { pets: [() => Cards.sprite(6), 'bicho', 'bichos'], goal: [() => './assets/x-goal.png', 'gol', 'gols'], boss: [() => './assets/x-boss.png', 'golpe no chefe', 'golpes no chefe'] };
  const needs = (r) => { const L = [r, ...(r.floors || [])].flatMap((z) => z.need), a = r.x && AIM[r.x.obj]; return `<span class="needs">${a ? `<span aria-label="${r.x.n} ${a[r.x.n > 1 ? 2 : 1]}"><img class="gem" src="${a[0]()}" alt="" /><b>${r.x.n}</b></span>` : ''}${L.map((q) => `<span aria-label="${Gems.say(q.c, q.n)}">${Gems.svg(q.c)}<b>${q.n}</b></span>`).join('')}</span>`; };
  // Quanto falta, em palavras: "1 bicho e 2 diamantes".
  const left = (S) => { const g = S.goals.reduce((a, q) => a + q.n - q.got, 0), n = S.x && S.x.need ? S.x.need - S.x.got : 0, a = S.x && AIM[S.x.q.obj]; return [n && `${n} ${a ? a[n > 1 ? 2 : 1] : n > 1 ? 'objetivos' : 'objetivo'}`, g && `${g} diamante${g > 1 ? 's' : ''}`].filter(Boolean).join(' e '); };

  // ---------- Motor ----------
  // G: o que as peças usam (API de game.js). H: o que só estas fases precisam do núcleo.
  function run(G, H) {
    const { TAU, VAULT } = G, INK = '#24073d', C = Gems.COLORS, GROW = 3.8, FULL = 44, HATCH = 92;   // HATCH: meia largura da abertura no teto
    const pic = (n) => `<img class="gem" src="./assets/${n}" alt="" aria-hidden="true" />`, chip = (icon, txt) => `<span class="need">${icon}<b>${txt}</b></span>`;
    const rabbit = '<img class="gem round-pic" src="./assets/coelho.jpg" alt="" />';
    const pets = {}; const petPic = (i) => { if (!pets[i]) { pets[i] = new Image(); pets[i].src = Cards.sprite(i); } return pets[i]; }; [6, 12, 18].forEach(petPic);   // já na abertura: o bicho nunca aparece em branco
    const near = (px, py, [ax, ay, bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return [ax + dx * t, ay + dy * t]; };
    function wall(b, s, rest = 0.45) {
      const [qx, qy] = near(b.x, b.y, s), dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy), R = G.size(b) + 9; if (d >= R || !d) return false;
      const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = qx + nx * R; b.y = qy + ny * R; if (vn < 0) { b.vx -= (1 + rest) * vn * nx; b.vy -= (1 + rest) * vn * ny; } return true;
    }
    // Mapa das telas: cada uma tem [coluna, andar]. Sem mapa, são andares empilhados.
    const SIDE = [150, 290], spot = (x, i) => (x.q.map ? x.q.map[i] : [0, i]);   // SIDE: altura da passagem na parede
    const next = (x, dx, dy, i = x.floor) => { const [c, r] = spot(x, i); return x.floors.findIndex((_, k) => { const [a, b] = spot(x, k); return a === c + dx && b === r + dy; }); };
    const upper = (x) => next(x, 0, 1) >= 0, below = (S) => next(S.x, 0, -1) >= 0, door = (x, d) => next(x, d, 0) >= 0 && !(x.q.oneway && d < 0);
    const shut = (x) => x.q.gate && !x.open[x.floor];   // passagem desta tela ainda fechada
    // Alçapão: abre no andar de cima quando só falta coisa no de baixo, para ninguém depender de errar.
    const wanted = (S, i) => S.x.floors[i].blocks.some((p) => !p.out && S.goals.some((q) => q.c === p.gem && q.got < q.n)), sealed = (p) => p.lock && !p.out;
    const trap = (S) => { const x = S.x; if (x.seen) { const k = next(x, 0, -1); return k >= 0 && x.seen[x.floor] && !x.seen[k] ? { x: 200, y: 372 } : null; } return !x.q.map && x.floor > 0 && x.q.obj !== 'top' && !wanted(S, x.floor) && wanted(S, x.floor - 1) && (x.q.id !== 'chave' || x.floors[0].blocks.some((p) => !sealed(p) && !p.out && p.gem >= 0)) ? { x: 200, y: 372 } : null; };
    const q0 = (x) => x.q.gate === 'limpo';   // a passagem abre quando a tela não tem mais diamante pedido
    const nameOf = (x, i) => x.floors[i].p.name;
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
      dupla: () => [thing('bar', 0, 0, { s: line(120, 136, 280, 136), door: true }), thing('plate', 60, 190), thing('plate', 340, 190)]
    };

    // ---------- Montagem ----------
    function setup(S) {
      const q = S.x.q, x = S.x; Object.assign(x, { floor: 0, floors: [], things: [], gate: 0, t: 0, need: 0, got: 0, why: '', shots: q.shots || 0, lives: 3, lit: null, snap: null, slide: 0, open: {}, back: 0.5, pend: 1, was: 0, enterT: 0, owed: 0, owedT: 0, boost: 1, hops: q.hops || 0, gust: null, puff: 0 });
      for (const k of (q.set || '').split(' ').filter(Boolean)) x.things.push(...SETS[k]().map((o) => ({ ...o, f: q.on || 0 })));   // on: andar em que as peças ficam
      const n = x.plan.length; x.been = {};
      for (let i = n - 1; i >= 0; i--) { const p = x.plan[i]; H.M.init(S, p); x.floors[i] = { p, blocks: S.blocks, tab: H.TAB.make(p) }; }
      S.goals = x.plan.flatMap((p) => p.need).map((z) => ({ ...z, got: 0 })); enter(S, q.from || 0);
      const B = S.blocks; if (q.fire) for (const p of B) p.cold = true; if (q.id === 'chave') for (const p of x.floors[0].blocks) p.lock = true;
      if (q.tint) {   // cada grupo (ou cada metade de um grupo só) com a sua cor, e dois diamantes dela
        const one = new Set(B.map((p) => p.n)).size === 1, max = Math.max(...B.map((p) => p.c));
        for (const p of B) p.tint = q.tint[one ? Math.floor((p.c % 20) / ((max % 20) + 1) * q.tint.length) : p.n];
        S.goals = q.tint.map((c) => ({ src: '#', c, n: q.each || 2, got: 0 })); for (const c of q.tint) B.filter((p) => p.tint === c).forEach((p, i) => { p.gem = (q.each ? [3, 4] : [1, 3, 5]).includes(i) || (one && i < 3) ? c : -1; });
      }
      if (OBJ[q.obj]) OBJ[q.obj].setup(S, x);
      if (q.balls) S.ballsLeft = q.balls - 1;
      if (S.lab) S.marks = [3000, 8000, 16000];
    }
    function enter(S, i) {
      const x = S.x, F = x.floors[i]; x.floor = i; x.been[i] = true; S.blocks = F.blocks; S.tab = F.tab; S.v = F.p.v; [VAULT.x, VAULT.y] = F.p.v; S.later = []; S.theme = F.p.st; S.tone = x.q.tones ? x.q.tones[i] : S.theme;
      for (const f of F.tab.flips) { f.on = false; f.a = 0.46; }
    }
    // Troca de andar: a tela inteira desliza e a bola continua viva na tela nova, com outros flippers.
    function climb(S, b, dir) {
      const x = S.x; x.snap = H.snapshot(); x.slide = 1; x.dx = 0; x.dy = dir; enter(S, next(x, 0, dir)); H.scenery(S.theme); H.calm(); x.enterT = 1;
      b.trail = []; b.mag = b.rail = b.hole = null; b.at = b.zone = null; b.loop = b.pen = b.still = 0;
      if (dir > 0) { b.x = 200; b.y = 640; b.vx = (Math.random() - 0.5) * 160; b.vy = -940; b.ghost = 0.25; G.sfx('ramp'); G.hit(300, 200, 560, true); } else { b.x = Math.max(60, Math.min(340, b.x)); b.y = 40; b.vx *= 0.4; b.vy = 80; G.sfx('hole'); }
      S.dry = 0; S.freeze = 0.62; G.word(`${dir > 0 ? 'Subiu' : 'Caiu'}: ${nameOf(x, x.floor)}`, 200, 470, 40, dir > 0 ? '#7dffb0' : '#ffb08a');
    }

    // Sala ao lado: a bola atravessa a parede e segue com a mesma altura e velocidade.
    function cross(S, b, d) {
      const x = S.x; x.snap = H.snapshot(); x.slide = 1; x.dx = d; x.dy = 0; enter(S, next(x, d, 0)); H.scenery(S.theme); H.calm(); x.enterT = 1.1;
      b.x = d > 0 ? 26 : 374; b.vx = d * Math.max(280, Math.abs(b.vx)); b.trail = []; b.mag = b.rail = b.hole = null; b.at = b.zone = null; b.loop = b.pen = b.still = 0; b.ghost = 0.12;
      G.sfx('ramp'); G.hit(200, d > 0 ? 60 : 340, b.y, true); S.dry = 0; S.freeze = 0.5; G.word(nameOf(x, x.floor), 200, 470, 40, '#7dffb0');
    }

    // ---------- Objetivos ----------
    const count = (S, x) => (S.lab ? `${x.got}/${x.need}` : x.need - x.got);   // nas fases, o painel mostra sempre quanto falta
    const tick = (S, x, X, y, pts = 500) => { if (S.over || S.endT || S.won) return; x.got++; S.dry = 0; G.hit(pts, X, y, true); G.ring(X, y, 70, '#ffe98a'); G.glow(X, y, 80, '#ffe98a'); G.sparks(X, y, '#ffe98a', 14, 280, true); G.gem(Math.min(10, x.got)); H.pop(); if (!H.missing()) { S.over = 0.7; S.slow = 0.7; S.loose = null; if (S.act < S.rounds - 1) S.open = false; else S.endJack = S.open; } else H.lastCall(); };   // o jackpot aberto ainda é pago antes do fim, como no mapa
    const OBJ = {
      pets: {
        setup(S, x) {
          x.need = x.q.n || 3; x.icon = `<img class="gem" src="${Cards.sprite(6)}" alt="" />`;
          (x.q.at || [[0], [1], [2]]).forEach(([n, c], k) => {
            const p = S.blocks.find((z) => z.n === n && z.r === 0 && (c == null || z.c % 20 === c)), i = [6, 12, 18][k % 3];
            if (p.gem >= 0) { const z = S.blocks.find((o) => o !== p && o.gem < 0 && o.kind === 'n' && o.r > 0); if (z) z.gem = p.gem; p.gem = -1; } Object.assign(p, { pet: i, kind: 'n', lock: false, hp: 1, max: 1 }); petPic(i);
          });
        },
        step(S, x, g) {
          // Ninguém fica preso num bicho: depois de alguns segundos parado, o mais perto de sair desce sozinho, um degrau por vez.
          const rest = S.blocks.filter((z) => !z.out && z.pet == null && S.blocks.some((p) => p.pet != null && !p.out && p.c === z.c && z.r > p.r)).length; if (rest < x.rest) { if (!x.helped) S.dry = 0; x.helped = false; } x.rest = rest;   // tirar um degrau também é progresso
          x.shy = (x.shy || 0) - g; if (S.dry > (S.lab ? 1e9 : H.missing() > 1 ? 12 : 6) && x.shy <= 0) { x.shy = 1.1; const L = S.blocks.filter((p) => p.pet != null && !p.out && H.M.under(S, p)).sort((a, b) => S.blocks.filter((z) => !z.out && z.c === a.c).length - S.blocks.filter((z) => !z.out && z.c === b.c).length); if (L[0]) { x.helped = true; H.M.hop(S, L[0]); } }
          for (const p of S.blocks) if (p.pet != null && !p.out && !p.fall && !S.blocks.some((z) => !z.out && z.c === p.c && z.r > p.r)) { p.out = true; x.fly = { pet: p.pet, x: p.x, y: p.y, t: 0 }; G.word('Salvo!', 200, 500, 40, '#7dffb0'); G.coinPop(p.x, p.y, 16); G.punch(2.6, 0.03); tick(S, x, p.x, p.y, 1000); }
        },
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
        hud: (S, x) => chip(pic('x-slime.png'), `${x.cells.size}/${FULL}`)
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
      boss: {
        setup(S, x) { x.need = x.q.n || 4; x.b = { x: 200, y: 160, r: 40, hit: 0, cd: 0, a: Math.PI / 2, to: Math.PI / 2, turn: 5, wall: 0, next: 9, t: 0 }; },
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
          if (off < 1 || x.q.any) { o.hit = 1; G.punch(3.5, 0.04); G.burst(b.x, b.y, '#ff5a7a', 20); G.fx('bomb'); G.word('Acertou!', 200, 500, 34, '#ffe98a'); tick(S, x, b.x, b.y, 600); this.spin(o); } else { G.fx('steel'); G.sparks(b.x, b.y, '#cfe4ff', 8, 220); G.hit(20, b.x, b.y, true); }
        },
        targets: (S, x) => (x.q.any ? [x.b] : [{ x: x.b.x + Math.cos(x.b.a) * 40, y: x.b.y + Math.sin(x.b.a) * 40 }]),   // any: qualquer batida vale (chefe da Cidade)
        hud: (S, x) => chip(pic('x-boss.png'), x.need - x.got)
      },
      raid: {
        setup(S, x) { x.need = 16; x.foes = []; x.made = 0; x.next = 0.4; x.line = 480; },
        step(S, x, g) {
          if ((x.next -= g) <= 0 && x.made < x.need + 6 && x.foes.length < 12) { x.next = Math.max(2, 3 - x.made * 0.05); x.made++; const big = x.made % 5 === 0; x.foes.push({ x: x.made % 2 ? 40 + Math.random() * 92 : 268 + Math.random() * 92, y: 34, hp: big ? 2 : 1, big, v: big ? 8 : 10 + x.made * 0.2, hit: 0, cd: 0, p: Math.random() * 6 }); }
          for (const o of x.foes) { o.y += o.v * g; o.hit = Math.max(0, o.hit - g * 4); o.cd = Math.max(0, o.cd - g); if (o.y > x.line) { o.gone = true; x.lives--; x.made--; G.word('Um passou!', 200, 420, 32, '#ff8f8f'); H.hurt(); if (x.lives <= 0) lose(S, 'Três cofrinhos passaram da linha.'); } }
          x.foes = x.foes.filter((o) => !o.gone);
        },
        ball(S, x, b) { for (const o of x.foes) { const r = o.big ? 20 : 15; if (o.gone || o.cd > 0 || Math.hypot(b.x - o.x, b.y - o.y) > r + 7.5) continue; o.cd = 0.25; o.hp--; o.hit = 1; if (o.hp > 0) { G.circle(b, { x: o.x, y: o.y, r }, 0.6, 200); G.fx('porco', false); G.hit(50, o.x, o.y, true); } else { o.gone = true; b.vx *= 0.92; b.vy *= 0.92; G.fx('porco', true, 2); G.coinPop(o.x, o.y, 10); tick(S, x, o.x, o.y, 150); } } },
        targets: (S, x) => x.foes,
        hud: (S, x) => chip(pic('block-piggy.png'), x.need - x.got) + chip(pic('x-heart.png'), Math.max(0, x.lives))
      },
      top: {
        setup(S, x) { x.need = 3; }, step() {},
        targets: (S, x) => (x.floor === 2 || shut(x) ? [VAULT] : []),
        hud: (S, x) => chip(rabbit, `${x.got}/${x.need}`)
      },
      rooms: {
        setup(S, x) { x.need = x.floors.length; x.seen = {}; }, step() {},
        vault(S, x) { if (x.seen[x.floor]) return; x.seen[x.floor] = true; G.word(x.got + 1 < x.need ? `${nameOf(x, x.floor)}: ok!` : 'Casa completa!', 200, 500, 38, '#ffe98a'); tick(S, x, VAULT.x, VAULT.y, 1000); },
        targets: (S, x) => (x.seen[x.floor] ? [] : [VAULT]),
        hud: (S, x) => chip(rabbit, `${x.got}/${x.need}`)
      },
      runner: {
        setup(S, x) { x.need = 6; x.wait = 9; x.spots2 = [[200, 170], [84, 150], [316, 150], [200, 300], [110, 90], [290, 90]].map(([a, b]) => [a, Y(b)]); x.at2 = 0; },
        step(S, x, g) { if (x.run) { const r = x.run; r.t = Math.min(1, r.t + g * 3); const e = r.t * r.t * (3 - 2 * r.t); VAULT.x = r.a[0] + (r.b[0] - r.a[0]) * e; VAULT.y = r.a[1] + (r.b[1] - r.a[1]) * e - Math.sin(e * Math.PI) * 26; if (r.t >= 1) x.run = null; } else if ((x.wait -= g) <= 0) this.hop(x); },
        hop(x) { x.wait = Math.max(5, 9 - x.got * 0.7); let n = x.at2; while (n === x.at2) n = Math.floor(Math.random() * x.spots2.length); x.at2 = n; x.run = { a: [VAULT.x, VAULT.y], b: x.spots2[n], t: 0 }; G.sfx('lane'); },
        vault(S, x) { if (x.run) return; tick(S, x, VAULT.x, VAULT.y, 600); G.word(['', 'Um!', 'Dois!', 'Três!', 'Quatro!', 'Cinco!', 'Seis!'][x.got], 200, 500, 40, '#ffe98a'); this.hop(x); },
        targets: () => [VAULT],
        hud: (S, x) => chip(rabbit, `${x.got}/${x.need}`)
      },
      goal: {
        setup(S, x) { x.need = x.q.n || 3; x.net = 0; x.cd2 = 0; x.walk = 0; },
        step(S, x, g) { x.net = Math.max(0, x.net - g * 1.6); x.cd2 -= g; x.dizzy = Math.max(0, (x.dizzy || 0) - g);
          // Bolada no goleiro o deixa tonto: ele corre para o canto e o gol fica aberto. Seis segundos sem gol fazem o mesmo.
          const edge = Math.abs(Math.sin(x.walk)) > 0.96; if (!(edge && (x.dizzy > 0 || (!S.lab && S.dry > 6)))) x.walk += g * (1.1 + x.got * 0.35) * (x.q.pace || 1) * (x.dizzy > 0 ? 5 : 1);
          VAULT.x = 200 + Math.sin(x.walk) * (S.lab ? 70 : 88); },
        vault(S, x, b) {
          if (!S.lab && !S.open && H.missing() === 1) { b.x = VAULT.x; b.y = VAULT.y - 48; b.vx = 0; b.vy = -760; b.ghost = 0.1; x.cd2 = 0; G.word('O Coelho chutou!', 200, 500, 34, '#7dffb0'); return; }   // o último gol: quem bate nele faz
          x.dizzy = 3; G.word('Tonto! Gol aberto!', 200, 500, 32, '#7dffb0');
        },
        ball(S, x, b) { if (b.y < 36 && Math.abs(b.x - 200) < 94 && b.vy < 0 && !b.up && x.cd2 <= 0) { x.cd2 = 1.2; x.net = 1; b.vy = 160; b.vx *= 0.3; G.coinPop(b.x, b.y, 18); G.punch(3.5, 0.05); G.fx('key'); G.word('GOL!', 200, 330, 70, '#ffe98a'); tick(S, x, b.x, b.y, 1000); } },
        targets: () => [{ x: VAULT.x > 200 ? 145 : 255, y: 30 }],
        hud: (S, x) => chip(pic('x-goal.png'), count(S, x))
      },
      pins: {
        setup(S, x) { x.need = 2; this.rack(x); },
        rack(x) { x.pins = []; x.first = 0; for (let k = 0; k < 4; k++) for (let i = 0; i <= k; i++) x.pins.push({ x: 200 + (i - k / 2) * 44, y: 86 + (3 - k) * 36, d: 0, t: 0 }); },
        fall(S, x, p, vx, vy) { if (p.d) return; const v = Math.hypot(vx, vy) || 1; p.d = 1; p.vx = vx / v; p.vy = vy / v; if (!x.first) x.first = x.t; S.dry = 0; G.hit(80, p.x, p.y, true); G.fx('bloco', true, 2); G.sparks(p.x, p.y, '#fff', 6, 220); },
        step(S, x, g) {
          for (const p of x.pins) if (p.d && p.t < 1) { p.t = Math.min(1, p.t + g * 3.2); if (p.t < 0.6) { p.x += p.vx * 150 * g; p.y += p.vy * 150 * g; for (const z of x.pins) if (!z.d && Math.hypot(z.x - p.x, z.y - p.y) < 24) this.fall(S, x, z, z.x - p.x, z.y - p.y); } }
          if (x.again > 0) { if ((x.again -= g) <= 0) this.rack(x); } else if (x.pins.every((p) => p.t >= 1)) { const strike = x.t - x.first < 3; G.word(strike ? 'STRIKE!' : 'Todos no chão!', 200, 330, strike ? 64 : 40, '#ffe98a'); if (strike) G.hit(1500, 200, 120, true); x.again = 1; tick(S, x, 200, 120, 1000); }
        },
        ball(S, x, b) { for (const p of x.pins) if (!p.d && Math.hypot(b.x - p.x, b.y - p.y) < 18.5) { this.fall(S, x, p, p.x - b.x + b.vx * 0.03, p.y - b.y + b.vy * 0.03); b.vx = b.vx * 0.9 + (b.x - p.x) * 5; b.vy = b.vy * 0.9 + (b.y - p.y) * 3; } },
        targets: (S, x) => x.pins.filter((p) => !p.d),
        hud: (S, x) => chip(pic('x-pin.png'), x.pins.filter((p) => !p.d).length) + `<b class="tot">${x.got}/${x.need}</b>`
      },
      thief: {
        setup(S, x) { x.need = 4; x.car = { x: 200, y: 110, t: 0, d: 1, stop: 0, hit: 0, cd: 0 }; },
        step(S, x, g) { const o = x.car; o.hit = Math.max(0, o.hit - g * 4); o.cd = Math.max(0, o.cd - g); if (o.stop > 0) { o.stop -= g; return; } o.t += g * o.d * (0.75 + x.got * 0.16); const X = 200 + Math.sin(o.t) * 138; o.face = X < o.x ? -1 : 1; o.x = X; o.y = 150 + Math.sin(o.t * 1.7) * 50; },
        ball(S, x, b) { const o = x.car; if (!G.rect(b, { x: o.x, y: o.y, w: 60, h: 34 }, 0.6, 300) || o.cd > 0) return; o.cd = 0.6; o.hit = 1; o.d *= -1; o.stop = 0; G.fx('steel'); G.burst(o.x, o.y, C[x.got % 4][0], 18); G.word('Largou um!', 200, 500, 34, '#7dffb0'); tick(S, x, o.x, o.y, 700); },
        vault(S, x) { if (x.car.stop <= 0) { G.word('Travou!', 200, 500, 34, '#a8f3ff'); G.ring(x.car.x, x.car.y, 60, '#a8f3ff'); } x.car.stop = 3; },
        targets: (S, x) => [x.car.stop > 0 || Math.abs(x.car.x - 200) < 90 ? x.car : VAULT],
        hud: (S, x) => chip(Gems.svg(3), x.need - x.got)
      }
    };
    const obj = (x) => OBJ[x.q.obj], cleared = (S, i) => (S.x.seen ? !!S.x.seen[i] : !wanted(S, i));

    // ---------- Fim ----------
    function win(S) { if (S.endT || S.won) return; S.won = true; S.endT = 1.6; H.win(); }
    function lose(S, why) { if (S.endT || S.won || S.over) return; S.x.why = why; S.endT = 1; H.over(); }
    // Bola dupla: cada queda custa uma vida, e a vida paga dá direito a uma bola de volta.
    function pay(S, k) { let n = 0; for (; k > 0 && S.ballsLeft > 0; k--) { S.ballsLeft--; S.x.pend++; n++; } H.hurt(); return n; }
    // Bola perdida. Devolve true quando a fase cuida disso do próprio jeito.
    function lost(S) {
      const x = S.x, home = x.q.map ? x.floor : x.q.from || 0; if (x.floor !== home) { enter(S, home); H.scenery(S.theme); }   // a próxima bola entra no andar de partida
      if (x.q.two) {
        const k = x.was; x.was = 0; if (S.saveT > 0) { x.pend = Math.min(2, x.pend + k) - 1; return false; }
        pay(S, k); if (x.pend > 0) { x.pend--; S.launchT = 0.9; S.combo = 0; S.mult = 1; return true; }
      }
      if (!x.q.shots) { if (!S.ballsLeft && !(S.saveT > 0)) x.why = 'As bolas acabaram.'; return false; }
      if (S.saveT > 0) return false; if (x.shots <= 0) { lose(S, 'Os tiros acabaram.'); return true; }
      x.shots = Math.max(0, x.shots - 2); S.launchT = 0.6; S.combo = 0; S.mult = 1; G.say('Bola perdida: 2 tiros a menos'); H.hurt(); return true;
    }
    // Toque num flipper. Devolve true se o toque foi usado aqui (soltar do ímã, ou sem tiros).
    function press(S, i) {
      const x = S.x, b = S.balls.find((z) => z.mag && z.mag.t < 2.4);
      if (b) { free(b); return true; }
      if (x.q.wind && x.puff <= 0) { const d = i ? 1 : -1; x.puff = 0.28; for (const z of S.balls) if (!z.chute && !z.up && !z.rail && !z.hole && z.y < 590) { z.vx = Math.max(-620, Math.min(620, z.vx + d * 210)); x.gust = { d, t: 1, y: z.y }; } }
      if (x.q.shots) { if (x.shots <= 0) return true; x.shots--; H.pop(); if (x.shots === 5) G.word('Só 5 tiros!', 200, 420, 34, '#ff8f8f'); if (!x.shots) G.say('Último tiro!'); }
      return false;
    }
    function free(b) { const a = b.mag.a, o = b.mag.o; b.vx = Math.cos(a) * 860; b.vy = Math.sin(a) * 860; b.mag = null; b.ghost = 0.05; o.cd = 1.5; o.hit = 1; b.at = b.zone = null; G.sfx('out'); G.ring(o.x, o.y, 44, '#ffe98a'); G.sparks(b.x, b.y, '#fff2a8', 10, 260); }

    // ---------- Passo ----------
    function step(S, g) {
      const x = S.x, q = x.q; x.t += g; if (S.endT || S.over) return;
      for (const o of x.things) { o.hit = Math.max(0, o.hit - g * 4); o.cd = Math.max(0, o.cd - g); }
      if (x.fly && (x.fly.t += g) > 1.1) x.fly = null;
      x.puff -= g; x.enterT -= g; if (x.gust && (x.gust.t -= g * 2.2) <= 0) x.gust = null;
      const n = S.balls.length;
      // Bola dupla: cada bola que cai desconta uma vida; a vida paga traz a bola de volta. Sem vidas, a outra segue sozinha.
      if (q.two) {
        if (n && n < x.was) {
          x.back = 3; if (S.saveT > 0) { x.pend = 1; G.say('Bola salva!'); }
          else if (pay(S, 1)) { G.say('Menos uma vida'); G.word('A bola volta em 3 s', 200, 500, 28, '#ffb08a'); } else G.say('Última bola!');
        }
        x.was = n; if (n === 1 && x.pend > 0 && (x.back -= g) <= 0) { x.pend = 0; x.was = 2; second(S); }
      }
      if (x.owed > 0 && n && (x.owedT -= g) <= 0) { x.owed--; x.owedT = 0.6; second(S); }   // bolas que estavam em jogo quando o jackpot começou
      if (q.two || q.multi) { x.boost = Math.max(1, Math.min(3, n)); }
      if (x.lit) { x.lit.t += g; } else if (q.loose === 'alvo' && S.dry > 15 && !S.loose) { x.lit = { x: Math.random() < 0.5 ? 16 : 384, y: 330, t: 0 }; G.say('Alvo aceso na lateral!'); G.ring(x.lit.x, x.lit.y, 70, '#7dffb0'); G.sfx('gate'); }
      obj(x)?.step?.(S, x, g);
    }
    function second(S) { const b = H.newBall(); S.balls.push(b); S.saveT = Math.max(S.saveT, 3); S.lastSide = S.lastSide ? 0 : 1; H.cannon(S.lastSide, b); }
    // Bola que passa do fundo num andar de cima cai no de baixo.
    function drain(S) { const x = S.x; if (below(S)) for (const b of S.balls) if (b.y > 730) { climb(S, b, -1); return; } }
    const vfx = (S, dt) => { const x = S.x; if (x.slide > 0 && (x.slide = Math.max(0, x.slide - dt / 0.6)) === 0) x.snap = null; };

    // ---------- Bola ----------
    function carry(S, b, dt) {
      if (b.mag) { const q = b.mag; q.t -= dt; q.w += dt; q.a = -Math.PI / 2 + Math.sin(q.w * 2.3) * 1.15; b.x = q.o.x; b.y = q.o.y; b.vx = b.vy = 0; b.trail = []; b.still = b.loop = b.pen = 0; if (q.t <= 0) free(b); return true; }
      return false;
    }
    // Devolve true quando a bola mudou de lugar e o resto da física deste passo não vale mais.
    function ball(S, b) {
      const x = S.x; if (S.endT || S.over) return false;
      for (const d of [-1, 1]) if (door(x, d) && !b.up && x.enterT <= 0 && b.vx * d > 60 && (d > 0 ? b.x > 376 : b.x < 24) && b.y > SIDE[0] && b.y < SIDE[1]) { if (!shut(x)) { cross(S, b, d); return true; } if (!(x.warn > x.t)) { x.warn = x.t + 1.5; G.sfx('door'); G.word('Pegue os diamantes daqui!', 200, 500, 26, '#ffe98a'); } }
      if (upper(x) && b.y < 34 && b.vy < -30 && !b.up && Math.abs(b.x - 200) < HATCH) { if (!shut(x)) { climb(S, b, 1); return true; } if (!(x.warn > x.t)) { x.warn = x.t + 1.5; G.sfx('door'); G.word('Acerte o Coelho para abrir!', 200, 500, 26, '#ffe98a'); } }
      for (const o of here(x)) {
        const d = Math.hypot(b.x - o.x, b.y - o.y);
        if (o.k === 'bar') { if ((o.door ? !o.open : x.gate === o.on) && !above(b, o.s) && wall(b, o.s) && o.cd <= 0) { o.cd = 0.3; o.hit = 1; G.sfx('door'); } }
        else if (o.k === 'portal') { if (d < 17 && o.cd <= 0) { const z = x.things.find((e) => e.id === o.to); o.cd = 0.9; o.hit = z.hit = 1; G.ring(o.x, o.y, 44, C[o.c][1]); b.x = z.x; b.y = z.y; [b.vx, b.vy] = z.v; b.vx += (Math.random() - 0.5) * 70; b.trail = []; b.at = b.zone = null; b.loop = b.pen = 0; G.ring(z.x, z.y, 44, C[o.c][1]); G.glow(z.x, z.y, 50, C[o.c][0]); G.sfx('out'); return true; } }
        else if (o.k === 'tint') { if (d < 24 && b.tint !== o.c) { b.tint = o.c; o.hit = 1; G.ring(o.x, o.y, 44, C[o.c][0]); G.burst(b.x, b.y, C[o.c][0], 12); G.gem(4 + o.c); } }
        else if (o.k === 'mag') { if (d < 23 && o.cd <= 0 && !b.up) { b.mag = { o, t: 2.6, w: Math.random() * 3, a: -Math.PI / 2 }; o.hit = 1; b.tint = b.tint; G.sfx('hole'); G.ring(o.x, o.y, 40, '#ff8fa8'); return true; } }
        else if (o.k === 'sw') { if (G.circle(b, { x: o.x, y: o.y, r: 19 }, 0.6, 280) && o.cd <= 0) { o.cd = 0.6; o.hit = 1; x.gate ^= 1; S.dry = 0; G.hit(80, o.x, o.y, true); G.sfx('gate'); G.ring(o.x, o.y, 54, '#ffe98a'); G.punch(1.8); } }
        else if (o.k === 'plate') {
          if (d < 24 && !o.t) { o.t = 1; o.hit = 1; S.dry = 0; G.sfx('lane'); G.ring(o.x, o.y, 44, '#7dffb0'); G.hit(100, o.x, o.y, true); const D = here(x).find((z) => z.door); if (!D.open && here(x).every((z) => z.k !== 'plate' || z.t)) { D.open = true; G.sfx('gate'); G.word('Cofre aberto!', 200, 500, 38, '#7dffb0'); G.punch(3); } else G.word('Falta uma placa!', 200, 500, 30, '#ffe98a'); }
        }
      }
      if (x.lit && !S.loose && G.rect(b, { x: x.lit.x, y: x.lit.y, w: 12, h: 54 }, 0.6, 200)) { G.fx('key'); G.ring(x.lit.x, x.lit.y, 80, '#7dffb0'); x.lit = null; S.dry = 0; H.setFree(); }
      if (q0(x) && shut(x) && !wanted(S, x.floor)) { x.open[x.floor] = true; G.word('Porta aberta!', 200, 500, 38, '#7dffb0'); G.sfx('gate'); G.punch(2.4); }
      const h = trap(S); if (h && !b.up && !b.ghost && Math.hypot(b.x - h.x, b.y - h.y) < 25) { G.ring(h.x, h.y, 70, '#ffb08a'); climb(S, b, -1); return true; }
      obj(x)?.ball?.call(obj(x), S, x, b); return false;
    }
    // O Coelho vale em todas as fases: além dos pontos e do jackpot, algumas dão a ele mais um papel.
    function vault(S, b) {
      const x = S.x, q = x.q; if (S.over || S.endT || x.cd > x.t) return; x.cd = x.t + 0.35;
      // Nada mais a pegar neste andar: o Coelho joga a bola para o andar onde está o que falta. Nas fases do mapa, bater nele sempre adianta alguma coisa.
      if (!S.lab && !S.open && !q.map && !q.obj && x.floors.length > 1 && !shut(x) && !wanted(S, x.floor)) {
        const d = upper(x) && x.floors.some((_, i) => i > x.floor && wanted(S, i)) ? 1 : below(S) && x.floors.some((_, i) => i < x.floor && wanted(S, i)) ? -1 : 0;
        if (d) { G.hit(100, VAULT.x, VAULT.y - 44); G.punch(2.4); climb(S, b, d); return true; }
      }
      if (q.multi && S.balls.length + x.owed < 3 && ++x.hops >= 3) { x.hops = 0; G.word('Mais uma bola!', 200, 500, 36, '#7dffb0'); second(S); }
      if (q.fire) { if (S.turboT <= 0) G.word('Bola de fogo!', 200, 500, 38, '#ffb02e'); S.turboT = Math.max(S.turboT, q.fire); S.dry = 0; }
      if (q.gate && !q0(x) && upper(x) && shut(x)) { x.open[x.floor] = true; S.dry = 0; G.word('Teto aberto!', 200, 500, 38, '#7dffb0'); G.ring(200, 24, 90, '#7dffb0'); G.sfx('gate'); }
      else if (q.obj === 'top' && !upper(x)) { G.word(['Um!', 'Dois!', 'Três!'][x.got] || '', 200, 500, 44, '#ffe98a'); tick(S, x, VAULT.x, VAULT.y, 1000); }
      if (q.id === 'chave' && x.floor === 1) { const L = x.floors[0].blocks.filter((p) => p.lock && !p.out); if (L.length) { for (const p of L) if (p.n === L[0].n) p.lock = false; S.dry = 0; G.fx('key'); G.punch(2.6); G.word('Destrancou um lado!', 200, 500, 34, '#ffe98a'); } }
      obj(x)?.vault?.(S, x, b);
    }
    // Para onde a ajuda de mira olha.
    function targets(S, base) {
      const x = S.x, q = x.q, tintOf = S.balls[0] && S.balls[0].tint, out = base.filter((p) => p.tint == null || p.tint === tintOf), L = here(x);
      if (x.q.tint) out.push(...L.filter((o) => o.k === 'tint' && o.c !== tintOf && S.goals.some((q) => q.c === o.c && q.got < q.n)));
      out.push(...L.filter((o) => (o.k === 'portal' && o.aim) || (o.k === 'sw' && !out.some((p) => G.sees(200, 400, p.x, p.y))) || (o.k === 'plate' && !o.t)));
      if (q.fire && S.turboT <= 0) return [VAULT];
      if (upper(x) && !shut(x) && !out.length) out.push({ x: 200, y: 26 });
      // Nada mais a fazer nesta sala: a ajuda aponta para as passagens que levam ao que falta.
      if (q.map && !shut(x) && !out.length) { const left = (i) => !cleared(S, i), [c, r] = spot(x, x.floor); for (let i = 0; i < x.floors.length; i++) if (left(i)) { const [a, k] = spot(x, i), d = Math.sign(a - c); if (d && door(x, d)) out.push({ x: d > 0 ? 386 : 14, y: 220 }); if (k > r && upper(x)) out.push({ x: 200, y: 26 }); } if (x.seen) for (let i = out.length - 1; i >= 0; i--) if (out[i] === VAULT) out.splice(i, 1); }
      const h = trap(S); if (h) return [h];
      if (q.id === 'chave' && x.floor === 1 && x.floors[0].blocks.some(sealed)) out.push(VAULT);
      if (x.lit) out.push(x.lit); if (obj(x)?.targets) out.push(...obj(x).targets(S, x)); return out;
    }

    // ---------- Desenho ----------
    const put = (g, n, x, y, w, h = w, k = 1) => Sprites.draw(g, n, x, y, w * k, h * k);
    const text = (g, t, x, y, s, c = '#fff') => { g.font = `700 ${s}px Fredoka, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = s * 0.34; g.strokeStyle = INK; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
    function bar(g, [a, b, c, d], on, hit) {
      if (!on) { g.globalAlpha = 0.35; g.setLineDash([4, 9]); g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = '#ffe98a'; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; return; }
      const n = Math.hypot(c - a, d - b); g.save(); g.translate((a + c) / 2, (b + d) / 2 + hit * 2); g.rotate(Math.atan2(d - b, c - a)); if (!Sprites.draw(g, 'table-door', 0, 0, n + 4, 22)) { g.fillStyle = '#7b8bb2'; g.fillRect(-n / 2, -6, n, 12); } g.restore();
    }
    // Abertura no teto: a passagem para a tela de cima.
    function hatch(S, g, time) {
      const x = S.x, off = shut(x), a = 200 - HATCH, w = HATCH * 2;
      g.fillStyle = INK; g.beginPath(); g.roundRect(a - 5, -2, w + 10, 32, 9); g.fill();
      if (off) { put(g, 'table-door', 200, 14, w + 2, 30); put(g, 'icon-lock', 200, 14, 30); return; }
      const gr = g.createLinearGradient(0, 0, 0, 150); gr.addColorStop(0, 'rgba(110, 255, 170, .55)'); gr.addColorStop(1, 'rgba(110, 255, 170, 0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(a, 26); g.lineTo(a + w, 26); g.lineTo(a + w + 26, 150); g.lineTo(a - 26, 150); g.fill();
      g.fillStyle = '#0f7a42'; g.beginPath(); g.roundRect(a, 1, w, 26, 6); g.fill();
      for (let i = 0; i < 3; i++) { const y = 118 - ((time * 46 + i * 30) % 90); g.globalAlpha = Math.min(1, (118 - y) / 25, (y - 28) / 20) * 0.9; if (g.globalAlpha <= 0) continue; g.lineCap = g.lineJoin = 'round'; for (const [lw, c] of [[11, INK], [6, '#b8ffd6']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(178, y + 12); g.lineTo(200, y); g.lineTo(222, y + 12); g.stroke(); } }
      g.globalAlpha = 1; text(g, 'SUBIR', 200, 21, 19, '#dcffe8');
    }
    // Passagem na parede para a sala do lado.
    function gate(S, g, time, d) {
      const x = S.x, off = shut(x), [a, b] = SIDE, h = b - a, m = (a + b) / 2; g.save(); if (d < 0) { g.translate(400, 0); g.scale(-1, 1); }   // desenhada para a direita e espelhada
      g.fillStyle = INK; g.beginPath(); g.roundRect(372, a - 5, 32, h + 10, 9); g.fill();
      if (off) { g.translate(387, m); g.rotate(Math.PI / 2); put(g, 'table-door', 0, 0, h + 2, 28); g.rotate(-Math.PI / 2); put(g, 'icon-lock', 0, 0, 30); g.restore(); return; }
      const gr = g.createLinearGradient(400, 0, 280, 0); gr.addColorStop(0, 'rgba(110, 255, 170, .6)'); gr.addColorStop(1, 'rgba(110, 255, 170, 0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(376, a); g.lineTo(376, b); g.lineTo(280, b + 18); g.lineTo(280, a - 18); g.fill();
      g.fillStyle = '#0f7a42'; g.beginPath(); g.roundRect(376, a, 25, h, 6); g.fill();
      for (let i = 0; i < 3; i++) { const X = 296 + ((time * 46 + i * 26) % 78); g.globalAlpha = Math.max(0, Math.min(1, (X - 296) / 22, (376 - X) / 18)) * 0.9; g.lineCap = g.lineJoin = 'round'; for (const [lw, c] of [[11, INK], [6, '#b8ffd6']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(X - 12, m - 22); g.lineTo(X, m); g.lineTo(X - 12, m + 22); g.stroke(); } }
      g.restore(); g.globalAlpha = 1;
    }
    // Chão: por baixo dos blocos.
    function under(S, g, time) {
      const x = S.x, q = x.q;
      if (upper(x)) hatch(S, g, time); for (const d of [-1, 1]) if (door(x, d)) gate(S, g, time, d);
      const h = trap(S); if (h) { const k = 1 + Math.sin(time * 6) * 0.06; g.globalAlpha = 0.35; G.disc(g, h.x, h.y, 42 * k, '#ffb02e'); g.globalAlpha = 1; put(g, 'table-vortex', h.x, h.y, 60, 60, k); for (const [lw, c] of [[11, INK], [6, '#ffe98a']]) { g.lineCap = g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(h.x - 14, h.y - 6); g.lineTo(h.x, h.y + 8); g.lineTo(h.x + 14, h.y - 6); g.stroke(); } text(g, 'DESCER', h.x, h.y + 48, 17, '#ffe98a'); }
      if (q.obj === 'goal') {
        g.fillStyle = 'rgba(6, 1, 18, .42)'; g.fillRect(98, 8, 204, 52); g.globalAlpha = 0.55 + x.net * 0.45; g.strokeStyle = '#fff'; g.lineWidth = 1.5 + x.net; g.beginPath(); const sag = x.net * 7 * Math.sin(time * 30);
        for (let i = 0; i <= 16; i++) { g.moveTo(100 + i * 12.5, 10); g.lineTo(100 + i * 12.5, 58); } for (let i = 0; i <= 4; i++) { g.moveTo(100, 11 + i * 12); g.quadraticCurveTo(200, 11 + i * 12 - sag, 300, 11 + i * 12); } g.stroke(); g.globalAlpha = 1;
      }
      if (q.obj === 'raid') { g.globalAlpha = 0.75; g.strokeStyle = '#ff4d5e'; g.lineWidth = 4; g.setLineDash([12, 9]); g.beginPath(); g.moveTo(14, x.line); g.lineTo(386, x.line); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      for (const o of here(x)) {
        const k = 1 + o.hit * 0.18;
        if (o.k === 'portal') { g.save(); g.translate(o.x, o.y); g.globalAlpha = 0.4; G.disc(g, 0, 0, 25, C[o.c][0]); g.globalAlpha = 1; if (o.aim) { g.rotate(time * 2.4); put(g, 'x-portal', 0, 0, 42, 42, k); } else { G.disc(g, 0, 0, 20, INK); g.strokeStyle = C[o.c][0]; g.lineWidth = 5; g.lineJoin = g.lineCap = 'round'; for (const d of [-7, 3]) { const m = d + (time * 9) % 5 - 2; g.beginPath(); g.moveTo(-8, m); g.lineTo(0, m + 7); g.lineTo(8, m); g.stroke(); } } g.restore();   // o do meio só devolve a bola: seta para baixo
          g.strokeStyle = C[o.c][0]; g.lineWidth = 3; g.beginPath(); g.arc(o.x, o.y, 21 * k, 0, TAU); g.stroke(); }
        if (o.k === 'out') { g.globalAlpha = 0.75; g.setLineDash([5, 6]); g.lineDashOffset = -time * 20; g.strokeStyle = C[o.c][0]; g.lineWidth = 3.5; g.beginPath(); g.arc(o.x, o.y, 15 * k, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
        if (o.k === 'tint') { for (const [w, c] of [[11, INK], [7, C[o.c][0]], [2.2, C[o.c][1]]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(o.x, o.y, 21 * k, 0, TAU); g.stroke(); } g.globalAlpha = 0.3 + o.hit * 0.4; G.disc(g, o.x, o.y, 17, C[o.c][0]); g.globalAlpha = 1; }
        if (o.k === 'mag') { if (o.cd <= 0) { g.globalAlpha = 0.22 + Math.sin(time * 5) * 0.08; G.disc(g, o.x, o.y, 32, '#ff5a7a'); } g.globalAlpha = o.cd > 0 ? 0.55 : 1; put(g, 'x-magnet', o.x, o.y, 46, 46, k); g.globalAlpha = 1; }
        if (o.k === 'sw') put(g, 'x-switch', o.x, o.y, 46, 46, k);
        if (o.k === 'plate') put(g, o.t > 0 ? 'x-plate-on' : 'x-plate', o.x, o.y, 46, 46, k);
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
      }
      if (x.cells) for (const z of x.cells.values()) put(g, 'x-slime', 32 + z.c * 28, 60 + z.r * 28 + Math.sin(time * 3 + z.c) * 1.4, 33, 33, 0.4 + z.t * 0.6);
      if (x.spots) { const [X, y] = x.spots[x.at], has = S.balls.some((b) => b.key), k = 1 + x.hit * 0.15 + (has ? Math.sin(time * 7) * 0.06 : 0); g.globalAlpha = has ? 0.45 : 0.2; G.disc(g, X, y, 38, '#ffe47a'); g.globalAlpha = 1; put(g, 'icon-safe', X, y, 56, 56, k); if (!has) { const o = S.tab.parts.find((z) => z.k === 'R'); put(g, 'power-key', o.x, o.y - 4 + Math.sin(time * 5) * 3, 34); } }
      if (x.orbs) for (const o of x.orbs) { const on = x.seq[x.pos] === o.c, k = 1 + o.hit * 0.16; if (on) { g.globalAlpha = 0.4 + Math.sin(time * 6) * 0.15; G.disc(g, o.x, o.y, 34, C[o.c][0]); g.globalAlpha = 1; } G.disc(g, o.x, o.y + 5, 26 * k, INK); G.disc(g, o.x, o.y, 25 * k, '#f2b22c'); G.disc(g, o.x, o.y, 20 * k, C[o.c][2]); G.gemAt(o.c, o.x, o.y, 1.15 * k); }
      if (x.b) {
        const o = x.b, k = 1 + o.hit * 0.12; for (const s of obj(x).walls(x)) bar(g, s, true, 0);
        G.disc(g, o.x, o.y + 9, o.r + 3, 'rgba(6,1,18,.45)'); put(g, 'x-boss', o.x, o.y, o.r * 2.24, o.r * 2.24, k); if (o.hit > 0.3) { g.globalAlpha = o.hit * 0.5; G.disc(g, o.x, o.y, o.r, '#fff'); g.globalAlpha = 1; }
        if (!q.any) for (const [w, c] of [[15, INK], [10, '#ff3d62'], [4, '#ffd0da']]) { g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(o.x, o.y, o.r + 4 + Math.sin(time * 8) * 1.5, o.a - 0.8, o.a + 0.8); g.stroke(); }
        const w = 120, X = o.x - w / 2, y = o.y - o.r - 22; g.fillStyle = INK; g.beginPath(); g.roundRect(X - 3, y - 3, w + 6, 14, 7); g.fill(); g.fillStyle = '#ff3d62'; g.beginPath(); g.roundRect(X, y, Math.max(8, w * (1 - x.got / x.need)), 8, 4); g.fill();
      }
      if (x.pins) for (const p of [...x.pins].sort((a, b) => a.y - b.y)) { if (p.t >= 1) continue; G.disc(g, p.x, p.y + 6, 12, 'rgba(6,1,18,.4)'); g.save(); g.translate(p.x, p.y - 4); g.globalAlpha = 1 - p.t ** 2; g.rotate((p.vx >= 0 ? 1 : -1) * p.t * 1.9); put(g, 'x-pin', 0, 0, 44); g.restore(); }
      if (x.car) { const o = x.car, k = 1 + o.hit * 0.15; G.disc(g, o.x, o.y + 10, 24, 'rgba(6,1,18,.4)'); g.save(); g.translate(o.x + (o.stop > 0 ? Math.sin(time * 40) * 1.5 : 0), o.y); g.scale(o.face || 1, 1); put(g, 'x-boss', 0, -20, 30, 30, k); put(g, 'mover-gold', 0, 0, 72, 35, k); g.restore(); for (let i = 0; i < x.need - x.got; i++) G.gemAt(3, o.x - 21 + i * 14, o.y - 2, 0.62); if (o.stop > 0) { g.lineWidth = 4; g.strokeStyle = '#a8f3ff'; g.beginPath(); g.arc(o.x, o.y, 42, -Math.PI / 2, -Math.PI / 2 + TAU * o.stop / 3); g.stroke(); } }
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
      const x = S.x, q = x.q;
      if (q.multi && !S.open) for (let i = 0; i < 3; i++) { const X = VAULT.x - 18 + i * 18; G.disc(g, X, VAULT.y - 52, 7.5, INK); G.disc(g, X, VAULT.y - 52, 5.5, i < x.hops ? '#7dffb0' : '#6a4a94'); }
      if (q.fire && S.turboT > 0) for (const b of S.balls) { g.lineWidth = 4; g.strokeStyle = '#ffb02e'; g.beginPath(); g.arc(b.x, b.y, 17, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, S.turboT / q.fire)); g.stroke(); }
      if (x.gust) { const u = x.gust; g.lineCap = 'round'; g.strokeStyle = '#e4f8ff'; for (let i = 0; i < 6; i++) { const y = u.y - 55 + i * 22, X = 200 + u.d * ((1 - u.t) * 260 - 150 + (i % 3) * 40); g.globalAlpha = u.t * 0.7; g.lineWidth = 3.5; g.beginPath(); g.moveTo(X - 34, y); g.quadraticCurveTo(X, y - 7, X + 34, y); g.stroke(); } g.globalAlpha = 1; }
      if (q.map && below(S)) text(g, `▼ ${nameOf(x, next(x, 0, -1))}`, 200, 712, 17, '#ffd0a8');
      if (x.floors.length > 1 && !q.map) {   // em que andar a bola está, e para onde ela cai
        for (let i = 0; i < x.floors.length; i++) { const y = 440 - i * 31, on = i === x.floor; G.disc(g, 374, y, 15, INK); G.disc(g, 374, y, 12.5, on ? '#ffe05a' : '#6a4a94'); g.font = '700 17px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillStyle = on ? INK : '#e6d8ff'; g.fillText(q.from ? ['S', 'T'][i] : i + 1, 374, y + 6); }
        if (x.floor > 0) text(g, `▼ ${nameOf(x, x.floor - 1)}`, 200, 712, 17, '#ffd0a8');
      }
    }
    // Mapa das salas no alto da tela: amarelo é onde a bola está, verde é sala resolvida.
    function plan2(S) {
      const x = S.x, M = x.q.map, w = Math.max(...M.map((m) => m[0])) + 1, h = Math.max(...M.map((m) => m[1])) + 1, k = h > 1 ? 14 : 20, l = 17;
      return `<svg class="rooms" viewBox="0 0 ${w * l + 2} ${h * k + 2}" width="${w * l + 2}" height="${h * k + 2}" role="img" aria-label="${nameOf(x, x.floor)}">${M.map(([c, r], i) => `<rect x="${c * l + 2}" y="${(h - 1 - r) * k + 2}" width="${l - 2}" height="${k - 2}" rx="3" fill="${i === x.floor ? '#ffc21a' : cleared(S, i) ? '#2fbf6b' : '#cdb8e6'}" stroke="#24073d" stroke-width="2"/>`).join('')}</svg>`;
    }
    function hud(S) {
      const x = S.x, o = obj(x), gems = () => S.goals.filter((z) => !q0(x) || S.blocks.some((p) => p.gem === z.c)).map((q) => `<span class="need${q.got >= q.n ? ' ok' : ''}">${Gems.svg(q.c)}<b>${q.got >= q.n ? '✓' : q.n - q.got}</b></span>`).join('');
      let h = o ? (o.hud ? o.hud(S, x) : chip(x.icon, count(S, x))) + gems() : gems(); if (x.q.shots) h += chip(pic('x-shot.png'), x.shots); if (x.boost > 1) h += `<b class="tot">pontos x${x.boost}</b>`; return h + (x.q.map ? plan2(S) : '');
    }
    // Laje entre as duas telas durante a troca de andar.
    function slab(S, g) {
      const { dx, dy } = S.x, y = dy > 0 ? 720 : 0; if (dx) { g.translate(dx > 0 ? -26 : 426, 330); g.rotate(-Math.PI / 2 * dx); g.translate(-200, 0); }
      g.fillStyle = INK; g.fillRect(-240, y - 27, 880, 54); g.fillStyle = '#f2b22c'; g.fillRect(-240, y - 23, 880, 5); g.fillRect(-240, y + 18, 880, 5); g.fillStyle = '#4a1690'; g.fillRect(-240, y - 18, 880, 36); text(g, nameOf(S.x, S.x.floor).toUpperCase(), 200, y + 9, 26, '#ffe98a'); }
    // Corpos dos objetivos, para o visor de colisão.
    const objects = (x) => [...(x.b ? [['c', x.b.x, x.b.y, x.b.r], ...OBJ.boss.walls(x).map((s) => ['l', ...s, 9])] : []), ...(x.orbs || []).map((o) => ['c', o.x, o.y, o.r]), ...(x.spots ? [['c', ...x.spots[x.at], 24]] : []), ...(x.car ? [['r', x.car.x, x.car.y, 60, 34]] : []), ...(x.pins || []).filter((p) => !p.d).map((p) => ['c', p.x, p.y, 11]), ...(x.foes || []).map((o) => ['c', o.x, o.y, o.big ? 20 : 15])];
    const shapes = (S) => here(S.x).flatMap((o) => (o.k === 'bar' ? ((o.door ? !o.open : S.x.gate === o.on) ? [['l', ...o.s, 9]] : []) : [['c', o.x, o.y, { sw: 19 }[o.k] || 3]])).concat(objects(S.x));
    // O último diamante só se solta sozinho depois de o jogador usar a mecânica: pegou o primeiro, e já esteve no andar do que falta.
    const canFree = (S) => { const x = S.x, q = S.goals.find((z) => z.got < z.n); if (!q) return false; if (S.lab) return true; if (x.q.id === 'chave' && !x.been[1]) return false; const i = x.plan.findIndex((p) => p.need.some((z) => z.c === q.c)); return !!x.been[i] && (x.plan.length > 1 || S.goals.some((z) => z.got)); };
    return { canFree, shapes, slab, below, setup, step, vfx, drain, carry, ball, vault, targets, press, lost, win, under, over, onBall, hud };
  }
  return { L, find, plan, needs, left, run };
})();
