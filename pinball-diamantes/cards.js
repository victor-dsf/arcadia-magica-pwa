// Cartas: a coleção do que o jogador já venceu. São só aparência. Arte vetorial montada por peças (sem imagens externas).
// A Cidade já usa o formato novo, um naipe de 14 cartas (DECK); os outros estágios ainda têm 6 bichos cada (LIST).
window.Cards = (() => {
  const RARITY = [
    { id: 'c', name: 'Comum', weight: 50 }, { id: 'u', name: 'Incomum', weight: 30 },
    { id: 'r', name: 'Rara', weight: 15 }, { id: 'l', name: 'Lendária', weight: 5 }
  ];
  const THEMES = [
    { name: 'Cidade', full: 'Selva de Pedra', color: '#159a52', dark: '#0b4a35', light: '#d6f8c0', power: 'Fôlego', about: 'Protege a bola por mais tempo.', sky: [['#8df07a', '#189a52', '#04402f'], ['#c2e862', '#2f9e42', '#0a4a2a']] },
    { name: 'Iate', full: 'Iate das Pérolas', color: '#1a78dc', dark: '#0d2f7a', light: '#c6ecff', power: 'Onda', about: 'Quebra tudo em volta.', sky: [['#7fe2ff', '#1b7ddc', '#0a2674'], ['#a2ccff', '#2f62da', '#161f7c']] },
    { name: 'Joias', full: 'Joalheria Rubi', color: '#d8233f', dark: '#6e0a22', light: '#ffdcae', power: 'Bola de fogo', about: 'A bola fica imparável.', sky: [['#ff9a62', '#dc2743', '#5c0828'], ['#ffb066', '#cf2450', '#560a38']] },
    { name: 'Noite', full: 'Noite VIP', color: '#7a34d0', dark: '#24106e', light: '#e6d8ff', power: 'Raio', about: 'Raios soltam diamantes.', sky: [['#d6a2ff', '#7a35d2', '#2a0d6c'], ['#f2a0e2', '#8c2dc2', '#300b66']] },
    { name: 'Banco', full: 'Banco Real', color: '#0f8a90', dark: '#06323f', light: '#d2f7ec', power: 'Chuva de ouro', about: 'Aumenta o jackpot na hora.', sky: [['#a4f2e2', '#118f94', '#062c42'], ['#c8f2b8', '#148a7c', '#08263e']] }
  ];
  // nome, título, raridade, [pelo, contorno, claro, juba], orelhas, rosto, marca, lados, olhos, enfeite, frase
  const LIST = [
    ['Miquinho', '', 0, ['#a8683a', '#4a2410', '#ffe0b8'], 'monkey', 'muzzle', '', '', 'big', 'coin', 'Troca bananas por moedas. E volta com as duas.'],
    ['Sapo Níquel', '', 0, ['#6fd04a', '#1f6b2e', '#e2ffc0'], 'frog', 'wide', '', '', 'frog', 'bow', 'Coaxa toda vez que cai uma moeda.'],
    ['Oncinha', '', 1, ['#ffc24a', '#7a3a0a', '#fff3d6'], 'round', 'muzzle', 'leopard', '', 'two', 'chain', 'Cada pinta vale um quilate.'],
    ['Tucano Topázio', '', 1, ['#3a3350', '#14101f', '#ffffff'], 'none', 'toucan', 'owl', '', 'two', 'chain', 'O bico abre qualquer fechadura.'],
    ['Leão de Ouro', 'Dono da Savana', 2, ['#ffc64a', '#8a3a00', '#fff0c4', '#e0701a'], 'mane', 'muzzle', '', '', 'sly', 'chain', 'Penteia a juba com um lingote.'],
    ['Tigrão', 'Rei da Sorte', 3, ['#ff9a2e', '#6e2200', '#fff4dc'], 'round', 'muzzle', 'tiger', '', 'sly', 'crown', 'A sorte não vem até ele. Ela pede licença.'],
    ['Peixe Pérola', '', 0, ['#8fe0ff', '#1762a8', '#f0fcff'], 'fin', 'wide', '', 'fins', 'big', '', 'Guarda uma pérola na bochecha.'],
    ['Foca Safira', '', 0, ['#8fa6cc', '#2c4270', '#eaf3ff'], 'none', 'muzzle', '', 'fins', 'big', 'coin', 'Equilibra joias no nariz por esporte.'],
    ['Polvo Penhor', '', 1, ['#ff8fc8', '#8a2460', '#ffe2f2'], 'none', 'wide', 'freckles', 'tent', 'two', 'monocle', 'Oito braços, oito relógios de ouro.'],
    ['Caranguejo Coral', '', 1, ['#ff6a4a', '#8a1a14', '#ffd9c4'], 'antenna', 'wide', 'freckles', 'claws', 'two', 'chain', 'Belisca antes de avaliar a joia.'],
    ['Tubarão Banqueiro', 'Juros do Mar', 2, ['#7f9bc4', '#23375e', '#f4f8ff'], 'fin', 'teeth', '', 'fins', 'sly', 'hat', 'Empresta uma moeda e cobra o oceano.'],
    ['Baleia Real', 'Tesouro do Fundo', 3, ['#2f62d8', '#0b1f66', '#d4f0ff'], 'none', 'wide', 'freckles', 'fins', 'sleepy', 'crown', 'Os navios afundados são dela agora.'],
    ['Panda Rubi', '', 0, ['#ffffff', '#33222f', '#ffffff'], 'bear', 'muzzle', 'panda', '', 'two', 'bow', 'Come bambu, sonha com rubi.'],
    ['Coelho Lunar', '', 0, ['#fff1f4', '#9a3a52', '#ffc4d2'], 'bunny', 'muzzle', '', '', 'big', 'coin', 'Pulou tão alto que trouxe a lua no bolso.'],
    ['Gato da Sorte', '', 1, ['#fffaf0', '#a03a2a', '#ffd9b8'], 'cat', 'muzzle', 'calico', 'paw', 'happy', 'coin', 'Acena para a fortuna. Ela acena de volta.'],
    ['Boi Bonança', '', 1, ['#c4553a', '#5a160f', '#ffdcb8'], 'ox', 'snout', '', '', 'two', 'chain', 'Ara a terra e colhe barras.'],
    ['Carpa Escarlate', 'Subiu a Cachoeira', 2, ['#ff5a3c', '#7e0f1a', '#fff0dc'], 'fin', 'wide', 'calico', 'fins', 'sly', 'chain', 'Nadou contra a corrente até virar lenda.'],
    ['Dragão Rubi', 'Chama da Fortuna', 3, ['#e8283a', '#5a0616', '#ffd98a'], 'dragon', 'teeth', 'freckles', 'bat', 'sly', 'crown', 'Dorme em ouro porque acha macio.'],
    ['Morceguito', '', 0, ['#8a6ad8', '#2f1a6e', '#e8dcff'], 'cat', 'fang', '', 'bat', 'big', '', 'Só sai quando os letreiros acendem.'],
    ['Gato Treze', '', 0, ['#3a3050', '#120a24', '#ff9be8'], 'cat', 'muzzle', '', '', 'two', 'bow', 'Dá azar só para quem duvida.'],
    ['Guaxinim Galã', '', 1, ['#9aa0b8', '#33344e', '#f2f4ff'], 'round', 'muzzle', 'mask', '', 'sly', 'hat', 'Entrou na festa sem convite. Duas vezes.'],
    ['Raposa Diva', '', 1, ['#ff6ad0', '#7a1468', '#fff0fb'], 'cat', 'muzzle', '', '', 'two', 'shades', 'Brilha mais que a avenida inteira.'],
    ['Coruja Maestrina', 'Olhos da Noite', 2, ['#6a55c8', '#241460', '#efe6ff'], 'cat', 'beak', 'owl', 'feather', 'big', 'hat', 'Rege o salão em silêncio e nunca pisca.'],
    ['Lobo da Meia-Noite', 'Uivo de Diamante', 3, ['#5a6ae0', '#141a5e', '#e2f0ff'], 'cat', 'muzzle', 'blaze', '', 'sly', 'crown', 'Uivou para a lua e ela pagou.'],
    ['Rato Tostão', '', 0, ['#b8b4c8', '#4a4460', '#ffd4e0'], 'mouse', 'muzzle', '', '', 'big', 'coin', 'Junta de um em um desde sempre.'],
    ['Porquinho Cofre', '', 0, ['#ff9ab4', '#a03058', '#ffd0dc'], 'cat', 'snout', '', '', 'two', 'coin', 'Balança e faz tilintar.'],
    ['Buldogue Vigia', '', 1, ['#d8b48a', '#5e3a1a', '#fff4e2'], 'flop', 'muzzle', '', '', 'sleepy', 'chain', 'Dorme na porta. Ninguém passa.'],
    ['Coelho Cartola', '', 1, ['#ffffff', '#5a3a8a', '#ffc4e0'], 'bunny', 'muzzle', '', '', 'two', 'hat', 'Tira moedas da cartola, nunca pombos.'],
    ['Touro Milhão', 'Alta do Mercado', 2, ['#8a5a3a', '#35180a', '#ffe0b8'], 'ox', 'snout', 'blaze', '', 'sly', 'shades', 'Onde ele pisa, o preço sobe.'],
    ['Unicórnio Diamante', 'Joia Viva', 3, ['#ffffff', '#6a4ac0', '#d4f6ff', '#8ff0ff'], 'unicorn', 'snout', '', 'feather', 'big', 'crown', 'Cada passo deixa um quilate no chão.']
  ].map(([name, title, rarity, colors, ears, face, mark, side, eyes, acc, flavor], i) => ({ i, theme: Math.floor(i / 6), name, title, rarity, colors, ears, face, mark, side, eyes, acc, flavor }));

  const both = (s) => s + `<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
  const p = (d, extra = '') => `<path d="${d}" ${extra}/>`;
  const c = (x, y, r, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" ${extra}/>`;
  const e = (x, y, rx, ry, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${extra}/>`;

  // Busto do bicho em 100 x 100.
  function animal(k) {
    const [main, line, soft, extra] = k.colors, NO = 'stroke="none"', gold = 'fill="#ffd23f"', S = `fill="${soft}" ${NO}`, D = `fill="${line}" ${NO}`;
    const gem = (x, y, r, f = '#ff3d7f') => p(`M${x - r} ${y}L${x - r * 0.5} ${y - r * 0.7}H${x + r * 0.5}L${x + r} ${y}L${x} ${y + r}Z`, `fill="${f}" stroke-width="1.6"`);
    const EARS = {
      none: '', cat: both(p('M23 42L19 7L48 25Z') + p('M27 33L25 16L39 25Z', S)), round: both(c(25, 25, 12) + c(26, 26, 6, S)), bear: both(c(25, 25, 11, `fill="${line}"`)),
      mouse: both(c(18, 24, 17) + c(19, 25, 10, S)), monkey: both(c(16, 50, 12) + c(17, 50, 6.5, S)), flop: both(p('M30 26Q8 22 10 50Q12 62 22 56Z', `fill="${line}"`)),
      bunny: both(e(34, 14, 9, 22, 'transform="rotate(-10 34 14)"') + e(34, 15, 4.2, 14, `transform="rotate(-10 34 15)" ${S}`)),
      ox: both(p('M30 32Q4 34 6 8Q18 22 42 24Z', 'fill="#fff2d0"') + e(17, 44, 11, 6, 'transform="rotate(18 17 44)"')),
      fin: p('M34 28Q38 2 66 2Q56 14 64 30Z'), frog: both(c(31, 24, 14)),
      antenna: both(p('M40 26Q34 12 26 10', 'fill="none"') + c(24, 9, 4.5)),
      mane: `<g fill="${extra}">${Array.from({ length: 13 }, (_, i) => c(50 + Math.cos(i * 0.4833) * 33, 50 + Math.sin(i * 0.4833) * 33, 12)).join('')}</g>` + both(c(28, 27, 8)),
      dragon: both(p('M34 30Q22 20 26 2Q32 14 46 24Z', gold) + p('M22 46L4 34L10 50L2 58L22 60Z', gold)),
      unicorn: p('M43 26L50 -4L57 26Z', gold) + p('M46 16L55 12M44.5 22L56 18', 'fill="none" stroke-width="2"') + both(p('M26 36L20 14L40 26Z')) + `<g fill="${extra}">${c(24, 32, 9)}${c(17, 46, 9)}${c(18, 60, 8)}</g>`
    };
    const SIDE = {
      '': '', bat: both(p('M26 60Q6 24 -2 42Q3 52 -1 66Q9 62 12 74Q20 68 28 76Z', `fill="${line}"`)), feather: both(p('M26 60Q2 32 -2 48Q-4 58 5 61Q0 70 10 73Q9 82 28 80Z', `fill="${soft}"`)),
      fins: both(p('M24 72L2 62Q9 78 3 92L26 88Z')), claws: both(p('M16 84Q-4 78 2 58Q8 60 8 66Q12 58 18 60Q24 74 16 84Z')),
      paw: p('M82 92Q96 70 88 44Q80 36 73 44Q74 66 68 84Z') + c(80, 45, 9) + e(80, 47, 4, 3, S),
      tent: `<g fill="none" stroke-linecap="round">${[10, 27, 73, 90].map((x, i) => { const d = `M${50 + (x - 50) * 0.5} 76Q${x} 80 ${x} ${96 - (i % 3 ? 0 : 14)}`; return p(d, `stroke="${line}" stroke-width="13"`) + p(d, `stroke="${main}" stroke-width="7.5"`); }).join('')}</g>`
    };
    const MARK = {
      '': '', tiger: `<g fill="${line}" ${NO}>${p('M46 22H54L50 38Z')}${both(p('M34 25L41 23L42 35Z') + p('M20 46L32 49L20 53Z') + p('M21 58L32 60L23 65Z'))}</g>`,
      leopard: `<g fill="none" stroke="${line}" stroke-width="2.6">${both(c(38, 31, 3.4) + c(27, 40, 3) + c(25, 62, 3))}${c(50, 27, 3)}</g>`,
      freckles: `<g ${S} opacity=".85">${c(36, 30, 4)}${c(62, 29, 5)}${c(73, 42, 3)}${c(49, 26, 2.6)}</g>`,
      panda: both(e(37, 49, 11, 12.5, `transform="rotate(24 37 49)" ${D}`)), owl: both(c(37, 49, 14, S)),
      mask: p('M19 46Q50 34 81 46Q80 60 66 60Q56 58 50 52Q44 58 34 60Q20 60 19 46Z', D) + p('M46 24H54L52 42H48Z', S), blaze: p('M43 24Q50 20 57 24L54 58H46Z', S),
      calico: p('M52 22Q76 24 79 46Q64 46 58 36Q52 32 52 22Z', 'fill="#ff8a2a" stroke="none"') + p('M23 60Q30 58 34 70Q28 74 26 70Z', 'fill="#ff8a2a" stroke="none"')
    };
    const nose = p('M45.5 57.5H54.5L50 62.5Z', `fill="${line}" stroke-width="1.5"`);
    const FACE = {
      muzzle: `<g ${S}>${e(43, 66, 10.5, 8.5)}${e(57, 66, 10.5, 8.5)}</g>` + nose + p('M50 62V66M50 66Q45 72 40 68M50 66Q55 72 60 68', 'fill="none" stroke-width="2.4"') + both(p('M31 64L17 61M31 68L18 70', 'fill="none" stroke-width="1.8"')),
      snout: e(50, 65, 15, 11, `fill="${soft}"`) + both(e(45, 63, 2.4, 3.2, D)) + p('M44 71Q50 75 56 71', 'fill="none" stroke-width="2.2"'),
      wide: p('M34 64Q50 78 66 64', 'fill="none"') + both(e(26, 63, 5, 3.4, `fill="#ff6a90" opacity=".6" ${NO}`)), fang: p('M38 64Q50 74 62 64', 'fill="none"') + both(p('M42 66.5L44.5 73L47.5 68.5Z', 'fill="#fff" stroke-width="1.5"')),
      teeth: p('M32 62Q50 67 68 62Q66 79 50 79Q34 79 32 62Z', `fill="${line}"`) + p('M35 64L39.5 71L44 65.4L50 72L56 65.4L60.5 71L65 64Q50 67 35 64Z', `fill="#fff" ${NO}`),
      beak: p('M42 57H58L50 71Z', 'fill="#ffb02e"'), toucan: p('M42 58Q70 46 96 64Q92 76 82 75Q64 72 44 72Z', 'fill="#ff9a1f"') + p('M82 57Q94 60 96 64Q92 76 82 75Q86 66 82 57Z', D) + p('M46 65H80', 'fill="none" stroke-width="2"')
    };
    const eye = (x, y, r) => c(x, y, r, 'fill="#fff" stroke-width="2.5"') + c(x + 0.5, y + 0.8, r * 0.64, `fill="#1c0b2e" ${NO}`) + c(x - r * 0.2, y - r * 0.28, r * 0.28, `fill="#fff" ${NO}`);
    const lid = (x, y, r, a) => `<g transform="rotate(${a} ${x} ${y})">${p(`M${x - r - 1} ${y}A${r + 1} ${r + 1} 0 0 1 ${x + r + 1} ${y}Z`, `stroke-width="2.5" ${k.mark === 'panda' || k.mark === 'mask' ? `fill="${line}"` : ''}`)}</g>`;
    const EYES = {
      two: eye(37, 49, 7.5) + eye(63, 49, 7.5), big: eye(36, 49, 9.5) + eye(64, 49, 9.5), frog: eye(31, 23, 9.5) + eye(69, 23, 9.5),
      sleepy: eye(37, 50, 8) + eye(63, 50, 8) + lid(37, 50, 8, 0) + lid(63, 50, 8, 0), sly: eye(37, 49, 8) + eye(63, 49, 8) + lid(37, 47.5, 8, 16) + lid(63, 47.5, 8, -16),
      happy: both(p('M29 51Q37 41 45 51', 'fill="none" stroke-width="4"'))
    };
    const hatY = k.ears === 'frog' ? 6 : 0;
    const ACC = {
      '': '', coin: c(50, 90, 9, gold) + p('M50 85.5V94.5', 'fill="none" stroke-width="2.6"'), bow: p('M50 86L34 79V95Z M50 86L66 79V95Z', 'fill="#ff3d7f"') + c(50, 86.5, 4.5, 'fill="#ff3d7f"'),
      chain: p('M28 82Q50 100 72 82', `fill="none" stroke-width="8"`) + p('M28 82Q50 100 72 82', 'fill="none" stroke="#ffd23f" stroke-width="4.5" stroke-dasharray="5 2"') + gem(50, 93, 8, '#20d0ff'),
      hat: `<g transform="translate(0 ${hatY})">${p('M31 21L34 -3H66L69 21Z', 'fill="#2a1744"')}${p('M32 14H68L69 21H31Z', 'fill="#ff3d7f"')}${e(50, 22, 31, 5.5, 'fill="#2a1744"')}${gem(50, 16, 5, '#ffe27a')}</g>`,
      crown: p('M29 26L23 2L39 13L50 -4L61 13L77 2L71 26Q50 32 29 26Z', gold) + gem(50, 18, 6) + c(35.5, 20, 2.8, `fill="#20d0ff" ${NO}`) + c(64.5, 20, 2.8, `fill="#20d0ff" ${NO}`) + p('M28 82Q50 100 72 82', `fill="none" stroke-width="8"`) + p('M28 82Q50 100 72 82', 'fill="none" stroke="#ffd23f" stroke-width="4.5" stroke-dasharray="5 2"') + gem(50, 93, 8),
      shades: both(p('M24 43H48V50Q46 59 36 59Q26 59 24 50Z', 'fill="#1c0b2e"') + p('M29 47L35 47L31 54Z', 'fill="#6be0ff" stroke="none"')) + p('M46 45H54', 'fill="none"') + p('M28 82Q50 100 72 82', 'fill="none" stroke="#ffd23f" stroke-width="5"') + gem(50, 93, 7, '#2ed573'),
      monocle: c(63, 49, 12, 'fill="none" stroke="#ffd23f" stroke-width="3.5"') + p('M73 56Q80 70 74 84', 'fill="none" stroke="#ffd23f" stroke-width="2"') + p('M50 88L36 81V95Z M50 88L64 81V95Z', 'fill="#2a1744"')
    };
    return `<g fill="${main}" stroke="${line}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${SIDE[k.side]}${p('M20 101Q22 76 50 76Q78 76 80 101Z')}${EARS[k.ears]}${e(50, 51, 33, 29.5)}${MARK[k.mark]}${p('M27 40Q32 29 44 26', 'fill="none" stroke="#fff" stroke-width="3.5" opacity=".45"')}${FACE[k.face]}${EYES[k.eyes]}${ACC[k.acc]}</g>`;
  }
  // ---------- Naipe da Cidade: uma carta por fase. Vencer dá a carta; vencer no Difícil, a foil. A última é o Coringa ----------
  // [valor, nome, bicho: índice em LIST ou as peças dele, frase]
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
    ['J', 'Lobo-guará Fiscal', [['#e8803a', '#4a1a10', '#ffe9d0'], 'cat', 'muzzle', '', '', 'sly', 'hat'], 'Multa até a própria sombra.'],
    ['Q', 'Pantera Dama', [['#3b3357', '#140c26', '#ffc8ea'], 'cat', 'muzzle', '', '', 'sly', 'crown'], 'Passa e o semáforo abre sozinho.'],
    ['K', 'Leão de Ouro', 4, 'Penteia a juba com um lingote.'],
    ['★', 'Tigrão', 5, 'A sorte não vem até ele. Ela pede licença.']
  ].map(([rank, name, who, line], i) => ({ i, rank, name, line, joker: i === 13, who: Array.isArray(who) ? { colors: who[0], ears: who[1], face: who[2], mark: who[3], side: who[4], eyes: who[5], acc: who[6] } : LIST[who] }));
  const bust = (k) => `<svg viewBox="12 -5 96 95" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENE[0](THEMES[0].dark)}<g transform="translate(15 4) scale(.9)">${animal(k)}</g></svg>`;
  // Carta de baralho em HTML. Fechada, mostra só o valor e a fase que a entrega.
  function deckCard(i, got, foil) {
    const k = DECK[i], corner = `<b>${k.rank}</b><img class="suit" src="./assets/badge-city.png" alt="" />`;
    if (!got) return `<div class="pc shut"><div class="co">${corner}</div><img class="lk" src="./assets/icon-lock.png" alt="" /><small>Fase ${i + 1}</small></div>`;
    return `<div class="pc${foil ? ' holo' : ''}${k.joker ? ' joker' : ''}"><div class="co">${corner}</div><div class="pa">${bust(k.who)}</div><div class="pn${k.name.length > 14 ? ' long' : ''}">${k.name}</div><div class="pi"><img src="./assets/badge-city.png" alt="" /><q>${k.line}</q></div><div class="co end">${corner}</div>${foil ? '<div class="foil"></div><div class="spark"></div>' : ''}</div>`;
  }
  // ---------- Personagens: o rosto no centro da mesa. O Coelho é o primeiro; vencer a fase final de um estágio libera o Coringa dele ----------
  // hit e at entram nas frases da mesa. Trocar o personagem não muda nenhuma regra.
  const HEROES = [['Coelho', 'o Coelho', 'no Coelho'], ['Tigrão', 'o Tigrão', 'no Tigrão', 5], ['Baleia Real', 'a Baleia', 'na Baleia', 11], ['Dragão Rubi', 'o Dragão', 'no Dragão', 17], ['Lobo da Meia-Noite', 'o Lobo', 'no Lobo', 23], ['Unicórnio Diamante', 'o Unicórnio', 'no Unicórnio', 29]].map(([name, hit, at, who], i) => ({ i, name, hit, at, who, stage: i - 1 }));
  const portrait = (i) => {
    if (!i) return './assets/coelho.jpg'; const k = LIST[HEROES[i].who], t = THEMES[i - 1];
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 100 100"><defs><radialGradient id="b" cy=".4" r=".75"><stop stop-color="${t.sky[0][0]}"/><stop offset=".55" stop-color="${t.sky[0][1]}"/><stop offset="1" stop-color="${t.sky[0][2]}"/></radialGradient></defs><rect width="100" height="100" fill="url(#b)"/><g fill="#fff6c9" opacity=".22">${Array.from({ length: 10 }, (_, n) => `<path d="M50 50L44 -30H56Z" transform="rotate(${n * 36} 50 50)"/>`).join('')}</g><g transform="translate(10 16) scale(.8)">${animal(k)}</g></svg>`)}`;
  };
  const deckPic = (i) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="-4 -4 108 108">${animal(DECK[i].who)}</svg>`)}`;
  const sprite = (i) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="-4 -4 108 108">${animal(LIST[i])}</svg>`)}`;

  const bar = (x, y, w = 24) => p(`M${x} ${y}L${x + 4} ${y - 9}H${x + w - 4}L${x + w} ${y}Z`, 'fill="#ffd23f" stroke="#a35c00" stroke-width="1.5"');
  const coin = (x, y, r) => c(x, y, r, 'fill="#ffd23f" stroke="#a35c00" stroke-width="1.5"');
  const SCENE = [
    (d) => `<g fill="${d}" opacity=".5">${p('M-4 -4H40Q34 22 6 40Q-2 30 -4 20Z')}${p('M124 -4H82Q86 24 116 38Q122 30 124 20Z')}</g>${coin(10, 80, 8)}${coin(24, 86, 7)}${coin(110, 80, 8)}${coin(97, 87, 6)}`,
    (d) => `<g fill="#fff" opacity=".16">${p('M20 0H38L24 90H-10Z')}${p('M66 0H78L92 90H62Z')}</g>${e(60, 96, 80, 14, `fill="${d}" opacity=".7"`)}<g fill="#fff" stroke="#9fc4e8" stroke-width="1.2">${c(12, 78, 7)}${c(25, 84, 5)}${c(108, 77, 8)}${c(95, 85, 5)}${c(12, 22, 4)}${c(107, 28, 5)}</g>`,
    () => `<g fill="none" stroke="#ffd23f" stroke-width="2" opacity=".55">${[[0, 90], [120, 90], [60, 100]].flatMap(([x, y]) => [12, 22, 32].map((q) => c(x, y, q))).join('')}</g><g fill="#ffd23f" stroke="#a35c00" stroke-width="1.5">${[14, 106].map((x) => p(`M${x} 0V10`, 'fill="none"') + e(x, 19, 9, 9, 'fill="#ff4a3a"') + p(`M${x} 28V37`, 'fill="none" stroke="#ffd23f"')).join('')}</g>`,
    () => `<g fill="#1b0b57" opacity=".8">${[[0, 40, 16], [18, 54, 12], [90, 48, 13], [105, 34, 18]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="60"/>`).join('')}</g><g fill="#ffe27a">${[[4, 46], [10, 54], [4, 62], [22, 60], [94, 54], [109, 42], [116, 50], [109, 60], [98, 66]].map(([x, y]) => `<rect x="${x}" y="${y}" width="3.4" height="4.4"/>`).join('')}</g><g fill="#fff">${c(20, 14, 1.4)}${c(34, 26, 1)}${c(98, 12, 1.6)}${c(84, 24, 1)}</g>`,
    () => `<g fill="#fff" opacity=".22">${Array.from({ length: 9 }, (_, i) => p('M60 48L52 -60H68Z', `transform="rotate(${i * 40} 60 48)"`)).join('')}</g>${bar(-6, 90)}${bar(14, 90)}${bar(4, 81)}${bar(84, 90)}${bar(104, 90)}${bar(94, 81)}`
  ];
  function art(k) {
    const t = THEMES[k.theme], id = `g${k.i}`;
    const aura = k.rarity === 3 ? `<g fill="#fff6c9" opacity=".5">${Array.from({ length: 12 }, (_, i) => p('M60 46L56 -30H64Z', `transform="rotate(${i * 30 + 10} 60 46)"`)).join('')}</g>` : '';
    return `<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="${id}" cy=".45" r=".8"><stop stop-color="${t.sky[0][0]}"/><stop offset=".6" stop-color="${t.sky[0][1]}"/><stop offset="1" stop-color="${t.sky[0][2]}"/></radialGradient></defs><rect width="120" height="90" fill="url(#${id})"/>${SCENE[k.theme](t.dark)}${aura}<g transform="translate(18 10) scale(.82)">${animal(k)}</g></svg>`;
  }
  // Carta em HTML. O tamanho vem da largura do elemento (unidades cqw no CSS).
  // foil: versão especial, só no Difícil. Moldura arco-íris, reflexo que corre e brilhos.
  function face(i, level, foil) {
    const k = LIST[i], t = THEMES[k.theme];
    return `<div class="cf r${RARITY[k.rarity].id}${foil ? ' holo' : ''}" style="--c:${t.color};--d:${t.dark};--l:${t.light}"><div class="cn${k.name.length > 14 ? ' long' : ''}">${k.name}</div><div class="ca">${art(k)}</div>
<div class="ct">${t.full} <i>${foil ? 'Foil · ' : ''}${RARITY[k.rarity].name}</i></div><div class="cx"><q>${k.flavor}</q></div>
<div class="cb"><span>${String(i + 1).padStart(2, '0')}/${LIST.length}</span><span class="lv" aria-label="Nível ${level}">${[1, 2, 3].map((n) => `<i class="${n <= level ? 'on' : ''}"></i>`).join('')}</span></div>${foil ? '<div class="foil"></div><div class="spark"></div>' : ''}</div>`;
  }
  const back = (theme) => { const t = THEMES[theme]; return `<div class="cf bk" style="--c:${t.color};--d:${t.dark};--l:${t.light}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8L60 38L92 38L66 57L76 88L50 69L24 88L34 57L8 38L40 38Z" fill="${t.light}"/><circle cx="50" cy="54" r="13" fill="${t.dark}"/></svg></div>`; };
  // A mesma carta como imagem, para usar dentro da mesa (100 x 140). O nome é escrito pelo jogo.
  function table(i) {
    const k = LIST[i], t = THEMES[k.theme], F = [[t.color, t.dark], [t.color, t.dark], ['#f4f7ff', '#7085b0'], ['#fff3b0', '#c27800']][k.rarity];
    const wrap = (b) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420" viewBox="0 0 100 140"><defs><linearGradient id="f" x2="1" y2="1"><stop stop-color="${F[0]}"/><stop offset="1" stop-color="${F[1]}"/></linearGradient></defs><rect x="1.5" y="1.5" width="97" height="137" rx="9" fill="url(#f)" stroke="#24103a" stroke-width="3"/>${b}</svg>`)}`;
    const star = '<path d="M50 30L59 58L88 58L65 75L73 103L50 86L27 103L35 75L12 58L41 58Z"';
    return {
      front: wrap(`<rect x="7" y="7" width="86" height="18" rx="4" fill="${t.light}"/><svg x="7" y="29" width="86" height="82" viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice">${art(k).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg><rect x="7" y="29" width="86" height="82" rx="4" fill="none" stroke="#24103a" stroke-width="2"/><rect x="7" y="115" width="86" height="18" rx="4" fill="${t.light}"/>`),
      back: wrap(`<rect x="8" y="8" width="84" height="124" rx="6" fill="none" stroke="${t.light}" stroke-width="2"/>${star} fill="${t.light}"/><circle cx="50" cy="71" r="11" fill="${t.dark}"/>`)
    };
  }
  // Cópias viram nível: 1, 2 e 4 cópias.
  const levelOf = (n) => (n >= 4 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0);
  return { RARITY, THEMES, LIST, DECK, HEROES, deckCard, deckPic, portrait, sprite, table, face, back, levelOf };
})();
