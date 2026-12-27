// Coleção: 5 temas x 6 criaturas, com arte vetorial montada por peças (sem imagens externas).
window.Cards = (() => {
  const RARITY = [
    { id: 'c', name: 'Comum', weight: 50 }, { id: 'u', name: 'Incomum', weight: 30 },
    { id: 'r', name: 'Rara', weight: 15 }, { id: 'l', name: 'Lendária', weight: 5 }
  ];
  const THEMES = [
    { name: 'Floresta', color: '#1c9a52', dark: '#0b4a35', light: '#c9f5b8', power: 'Multibola', about: 'Solta bolas extras.', sky: [['#b6f06a', '#18a558', '#0b4a56'], ['#ffe27a', '#4fb84a', '#0b5a3c']] },
    { name: 'Abismo', color: '#1583e0', dark: '#0d2f7a', light: '#bfeaff', power: 'Maremoto', about: 'Uma onda acerta tudo em volta.', sky: [['#3ff0e0', '#1583e0', '#3b1aa8'], ['#7dd3ff', '#2f5be0', '#1a1270']] },
    { name: 'Vulcão', color: '#ee4b22', dark: '#7a1230', light: '#ffd9a8', power: 'Bola gigante', about: 'A bola cresce e atravessa tudo.', sky: [['#ffd23f', '#ff5a36', '#8a0f4c'], ['#ff8a6b', '#e0245e', '#5a0f4c']] },
    { name: 'Cosmos', color: '#7440e8', dark: '#24106e', light: '#e2d2ff', power: 'Raio', about: 'Raios caçam os alvos.', sky: [['#c49bff', '#6a35e0', '#1f0f6b'], ['#ff9be8', '#8a2be2', '#1b0b57']] },
    { name: 'Fortuna', color: '#d98a00', dark: '#6b2a00', light: '#fff0b0', power: 'Chuva de ouro', about: 'Carrega o cofre na hora.', sky: [['#ff5fa8', '#c026b8', '#5a129a'], ['#ffcf4a', '#e0245e', '#6a0f5c']] }
  ];
  // nome, título, raridade, [corpo, contorno, barriga], formato, topo, lados, olhos, boca, marca, frase
  const LIST = [
    ['Musguim', '', 0, ['#7ed957', '#1f6b2e', '#d8f8b8'], 'round', 'leaf', 'arms', 'big', 'smile', 'belly', 'Dorme em cima das moedas e acorda com sede.'],
    ['Folhito', '', 0, ['#b8e04a', '#4d7a12', '#f2ffc0'], 'drop', 'leaf', 'none', 'two', 'o', 'cheeks', 'Cai da árvore todo dia. De propósito.'],
    ['Cogulino', '', 1, ['#ffe9cf', '#8a3b2a', '#ffffff'], 'egg', 'shroom', 'arms', 'two', 'smile', 'cheeks', 'O chapéu cresce quando ele mente.'],
    ['Raposelva', '', 1, ['#ff9a3d', '#8a3a0a', '#fff1dc'], 'wide', 'cat', 'tail', 'sly', 'fang', 'belly', 'Rouba o caminho, nunca o viajante.'],
    ['Galhardo', 'Guarda do Bosque', 2, ['#b98253', '#4a2a14', '#f0d9b5'], 'egg', 'antlers', 'arms', 'sleepy', 'smile', 'star', 'Cada ponta do chifre é uma promessa cumprida.'],
    ['Silvarca', 'Coração da Mata', 3, ['#2fd18a', '#0a5a4a', '#e6ffd6'], 'round', 'antlers', 'feather', 'three', 'fang', 'star', 'Quando ela pisca, a floresta muda de lugar.'],
    ['Bolhudo', '', 0, ['#7fdcff', '#1762a8', '#e8fbff'], 'round', 'none', 'fins', 'big', 'o', 'cheeks', 'Se estourar, nasce outro no mesmo lugar.'],
    ['Algueto', '', 0, ['#45c9a5', '#0f5f5a', '#d2fff0'], 'ghost', 'leaf', 'none', 'sleepy', 'smile', 'spots', 'Dança até quando o mar está parado.'],
    ['Lanternix', '', 1, ['#4b6be8', '#172a7a', '#c6d4ff'], 'wide', 'lamp', 'fins', 'big', 'teeth', 'belly', 'Siga a luz. Ou melhor, não siga.'],
    ['Medulume', '', 1, ['#ff9ad8', '#8a2a78', '#ffe6f6'], 'dome', 'none', 'tent', 'two', 'smile', 'spots', 'Brilha mais forte perto de segredos.'],
    ['Tubarril', 'Quebra-Cascos', 2, ['#7f9bc4', '#23375e', '#f0f6ff'], 'egg', 'fin', 'fins', 'angry', 'teeth', 'belly', 'Mastiga âncoras para limpar os dentes.'],
    ['Abissauro', 'Rei do Fundo', 3, ['#2946c9', '#0b1452', '#8ff0ff'], 'round', 'crown', 'tent', 'three', 'teeth', 'spots', 'O mar é fundo porque ele pediu espaço.'],
    ['Fagulho', '', 0, ['#ffb52e', '#a03a00', '#fff2b0'], 'drop', 'flame', 'none', 'big', 'smile', 'cheeks', 'Espirra e acende a rua inteira.'],
    ['Carvolino', '', 0, ['#6a5a68', '#2a1a2c', '#ff9a3d'], 'box', 'none', 'arms', 'two', 'teeth', 'cracks', 'Parece frio. É só aparência.'],
    ['Salamagma', '', 1, ['#ff6a3d', '#86160f', '#ffe08a'], 'wide', 'flame', 'tail', 'sly', 'fang', 'spots', 'Deixa pegadas que viram lagos de lava.'],
    ['Lavagarto', '', 1, ['#e0364a', '#5e0a26', '#ffc37a'], 'egg', 'horns', 'tail', 'angry', 'teeth', 'belly', 'Toma banho no centro da cratera.'],
    ['Fornalhão', 'Forja Viva', 2, ['#8a4a3a', '#35100f', '#ffb52e'], 'box', 'horns', 'arms', 'angry', 'teeth', 'cracks', 'Todo sino da região saiu da barriga dele.'],
    ['Pirodraco', 'Fúria Eterna', 3, ['#ff3b2f', '#5a0616', '#ffd23f'], 'round', 'horns', 'bat', 'angry', 'teeth', 'cracks', 'O vulcão é só o lugar onde ele ronca.'],
    ['Poeirim', '', 0, ['#d9c8ff', '#5a3aa8', '#ffffff'], 'ghost', 'none', 'none', 'big', 'o', 'cheeks', 'Viajou mil anos e esqueceu o motivo.'],
    ['Luneco', '', 0, ['#f4efc8', '#7a6a3a', '#fffdf0'], 'round', 'bear', 'arms', 'sleepy', 'smile', 'spots', 'Só mostra o outro lado para amigos.'],
    ['Orbitino', '', 1, ['#ffae6b', '#8a3a4a', '#ffe8c8'], 'round', 'ring', 'none', 'two', 'smile', 'stripes', 'Se perder o anel, perde o rumo.'],
    ['Cometusa', '', 1, ['#6be0ff', '#1a4a9a', '#ffffff'], 'drop', 'crystal', 'tail', 'sly', 'smile', 'star', 'Volta a cada 76 partidas.'],
    ['Eclipsa', 'Sombra do Sol', 2, ['#4a2a9a', '#150a40', '#ffcf5a'], 'round', 'bunny', 'bat', 'sly', 'fang', 'star', 'Apagou o dia uma vez. Gostou.'],
    ['Nebulux', 'Olho do Infinito', 3, ['#b04aff', '#2a0a6a', '#8ff6ff'], 'dome', 'crystal', 'tent', 'one', 'smile', 'spots', 'Ele já viu esta jogada.'],
    ['Moedim', '', 0, ['#ffd23f', '#a35c00', '#fff6c9'], 'round', 'none', 'arms', 'big', 'smile', 'coin', 'Rola para longe de quem conta demais.'],
    ['Trevito', '', 0, ['#4fd06a', '#14602e', '#dcffd8'], 'egg', 'clover', 'arms', 'two', 'smile', 'cheeks', 'A quarta folha é timidez.'],
    ['Dadolino', '', 1, ['#ffffff', '#b0203a', '#ffd9e0'], 'box', 'none', 'arms', 'two', 'o', 'dice', 'Sempre cai em pé.'],
    ['Sortelino', '', 1, ['#fff1dc', '#a03a2a', '#ffcf5a'], 'egg', 'cat', 'arms', 'sleepy', 'smile', 'coin', 'Acena para a sorte. Às vezes ela responde.'],
    ['Coroado', 'Dono da Banca', 2, ['#e0306a', '#5e0a3a', '#ffe27a'], 'wide', 'crown', 'arms', 'sly', 'fang', 'coin', 'Nunca perdeu, porque nunca apostou.'],
    ['Jackpotus', 'Senhor do Cofre', 3, ['#ffb800', '#7a2a00', '#fff6c9'], 'round', 'crown', 'feather', 'three', 'teeth', 'star', 'O cofre abre para dentro dele.']
  ].map(([name, title, rarity, colors, body, top, side, eyes, mouth, mark, flavor], i) => ({ i, theme: Math.floor(i / 6), name, title, rarity, colors, body, top, side, eyes, mouth, mark, flavor }));

  const both = (s) => s + `<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
  const p = (d, extra = '') => `<path d="${d}" ${extra}/>`;
  const c = (x, y, r, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" ${extra}/>`;
  const e = (x, y, rx, ry, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${extra}/>`;

  // Criatura em 100 x 100.
  function monster(k) {
    const [main, line, soft] = k.colors, NO = 'stroke="none"', gold = 'fill="#ffd23f"';
    const BODY = {
      round: c(50, 56, 31), egg: e(50, 55, 26, 33), wide: e(50, 59, 36, 27),
      drop: p('M50 14Q58 32 74 46A31 31 0 1 1 26 46Q42 32 50 14Z'),
      box: '<rect x="21" y="28" width="58" height="56" rx="13"/>',
      ghost: p('M22 88V52A28 28 0 0 1 78 52V88L68 80L59 89L50 80L41 89L32 80Z'),
      dome: p('M14 62A36 38 0 0 1 86 62Q86 72 74 70Q62 76 50 70Q38 76 26 70Q14 72 14 62Z')
    };
    const TOP = {
      none: '', leaf: `<g fill="#5fc23a">${p('M50 30Q30 28 28 8Q50 8 50 30Z')}${p('M50 30Q52 12 72 12Q70 30 50 30Z')}</g>`,
      cat: both(p('M24 46L22 10L48 30Z') + p('M28 34L27 19L39 29Z', `fill="${soft}" ${NO}`)),
      bunny: both(e(35, 18, 9, 21, 'transform="rotate(-12 35 18)"') + e(35, 19, 4, 13, `transform="rotate(-12 35 19)" fill="${soft}" ${NO}`)),
      bear: both(c(26, 30, 11) + c(26, 30, 5, `fill="${soft}" ${NO}`)),
      horns: both(p('M28 40Q10 26 16 4Q26 20 44 28Z', `fill="${soft}"`)),
      antlers: both(`<g fill="none" stroke="${line}" stroke-width="7">${p('M38 32Q34 20 22 14')}${p('M33 21Q34 10 30 3')}${p('M24 15Q14 15 10 8')}</g><g fill="none" stroke="${soft}" stroke-width="2.5">${p('M38 32Q34 20 22 14')}${p('M33 21Q34 10 30 3')}</g>`),
      flame: p('M50 0Q68 16 64 36H36Q28 20 42 16Q42 6 50 0Z', 'fill="#ff7a1a"') + p('M51 14Q60 24 57 36H43Q40 26 51 14Z', `${gold} ${NO}`),
      lamp: p('M50 32Q46 6 70 10', 'fill="none" stroke-width="4"') + c(74, 13, 13, `fill="#fff6a8" opacity=".5" ${NO}`) + c(74, 13, 7, 'fill="#fff6a8"'),
      fin: p('M36 28Q40 4 66 2Q56 14 64 30Z'),
      crystal: '<g fill="#a8f3ff">' + p('M34 32L26 14L36 8L44 28Z') + p('M66 32L74 14L64 8L56 28Z') + p('M50 28L41 10L50 0L59 10Z') + '</g>',
      clover: '<g fill="#2fae4a">' + c(39, 15, 9) + c(61, 15, 9) + c(50, 7, 9) + p('M50 14V28', 'fill="none" stroke-width="5"') + '</g>', crown: '', shroom: '', ring: ''
    };
    const FRONT = {
      crown: p('M29 34L24 9L39 20L50 4L61 20L76 9L71 34Q50 40 29 34Z', gold) + c(50, 26, 4, `fill="#ff3d7f" ${NO}`) + c(36, 28, 2.6, `fill="#20e0ff" ${NO}`) + c(64, 28, 2.6, `fill="#20e0ff" ${NO}`),
      shroom: p('M10 42Q12 6 50 6Q88 6 90 42Q50 54 10 42Z', 'fill="#e8364f"') + `<g fill="#fff" ${NO}>${c(32, 26, 6)}${c(56, 17, 5)}${c(72, 32, 6)}${c(50, 37, 4)}</g>`,
      ring: '<g transform="rotate(-14 50 58)" fill="none">' + p('M17 52Q-6 62 14 70Q50 82 86 70Q106 62 83 52', `stroke="${line}" stroke-width="10"`) + p('M17 52Q-6 62 14 70Q50 82 86 70Q106 62 83 52', 'stroke="#ffe27a" stroke-width="4.5"') + '</g>'
    };
    const SIDE = {
      none: '', arms: both(e(17, 62, 7, 11, 'transform="rotate(24 17 62)"')),
      bat: both(p('M26 54Q8 18 0 34Q4 44 0 60Q10 56 12 68Q20 62 28 70Z', `fill="${line}"`)),
      feather: both(p('M28 50Q4 20 0 36Q-2 46 6 50Q0 58 9 61Q6 70 28 70Z', `fill="${soft}"`)),
      fins: both(p('M24 52L3 42Q9 58 4 74L26 68Z')),
      tail: p('M74 74Q102 78 92 46Q90 36 82 40Q88 58 72 60Z') + p('M92 46Q90 36 82 40Q84 46 86 50Z', `fill="${soft}" ${NO}`),
      tent: `<g fill="none" stroke-linecap="round">${[26, 42, 58, 74].map((x, i) => { const d = `M${x} 68Q${x + (i % 2 ? 8 : -8)} 80 ${x + (i % 2 ? -3 : 3)} 93`; return p(d, `stroke="${line}" stroke-width="11"`) + p(d, `stroke="${main}" stroke-width="6"`); }).join('')}</g>`
    };
    const eye = (x, y, r) => c(x, y, r, 'fill="#fff" stroke-width="2.5"') + c(x + 0.5, y + 1, r * 0.62, `fill="#1c0b2e" ${NO}`) + c(x - r * 0.2, y - r * 0.25, r * 0.26, `fill="#fff" ${NO}`);
    const lid = (x, y, r, a) => `<g transform="rotate(${a} ${x} ${y})">${p(`M${x - r - 1} ${y}A${r + 1} ${r + 1} 0 0 1 ${x + r + 1} ${y}Z`, 'stroke-width="2.5"')}</g>`;
    const EYES = {
      two: eye(38, 54, 7.5) + eye(62, 54, 7.5), big: eye(36, 54, 10.5) + eye(64, 54, 10.5), one: eye(50, 48, 15),
      three: eye(33, 56, 7.5) + eye(67, 56, 7.5) + eye(50, 48, 8.5),
      sleepy: eye(37, 55, 8.5) + eye(63, 55, 8.5) + lid(37, 55, 8.5, 0) + lid(63, 55, 8.5, 0),
      sly: eye(37, 54, 8.5) + eye(63, 54, 8.5) + lid(37, 53, 8.5, 14) + lid(63, 53, 8.5, -14),
      angry: eye(37, 54, 8.5) + eye(63, 54, 8.5) + lid(37, 52, 8.5, 26) + lid(63, 52, 8.5, -26)
    };
    const MOUTH = {
      smile: p('M42 68Q50 76 58 68', 'fill="none"'), o: e(50, 70, 4, 5, `fill="${line}"`),
      fang: p('M39 67Q50 78 61 67', 'fill="none"') + p('M43 70L46 77L49 72Z', 'fill="#fff" stroke-width="1.5"'),
      teeth: p('M36 66Q50 70 64 66Q62 81 50 81Q38 81 36 66Z', `fill="${line}"`) + p('M39 67.5L43 74L47 68.6L50 75L53 68.6L57 74L61 67.5Q50 70 39 67.5Z', `fill="#fff" ${NO}`)
    };
    const soften = `fill="${soft}" ${NO}`;
    const MARK = {
      belly: e(50, 74, 17, 11, soften), cheeks: both(e(25, 66, 5, 3.4, `fill="#ff7aa0" opacity=".75" ${NO}`)),
      spots: `<g ${soften} opacity=".8">${c(31, 38, 4)}${c(66, 36, 5)}${c(74, 66, 3.5)}${c(50, 32, 3)}</g>`,
      stripes: `<g fill="none" stroke="${soft}" stroke-width="4">${p('M27 40Q50 47 73 40')}${p('M33 80Q50 85 67 80')}</g>`,
      star: p('M50 30L52.6 36L59 36.5L54 41L55.6 47L50 43.6L44.4 47L46 41L41 36.5L47.4 36Z', soften),
      cracks: `<g fill="none" stroke="${soft}" stroke-width="3">${p('M28 40L36 42L34 34')}${p('M72 74L65 70L71 63')}${p('M58 32L63 38L70 36')}</g>`,
      coin: c(50, 38, 7, `${gold} stroke-width="2"`) + p('M50 34.5V41.5', 'fill="none" stroke-width="2.4"'),
      dice: `<g fill="#e0245e" ${NO}>${c(31, 37, 4)}${c(69, 37, 4)}${c(31, 77, 4)}${c(69, 77, 4)}</g>`
    };
    const feet = ['tent', 'none'].includes(k.side) && k.body !== 'round' ? '' : both(e(38, 87, 9, 5.5));
    return `<g fill="${main}" stroke="${line}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${SIDE[k.side]}${feet}${TOP[k.top]}${BODY[k.body]}${p('M31 44Q36 33 47 31', 'fill="none" stroke="#fff" stroke-width="3.5" opacity=".5"')}${MARK[k.mark]}${MOUTH[k.mouth]}${EYES[k.eyes]}${FRONT[k.top] || ''}</g>`;
  }
  const sprite = (i) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="-4 -4 108 108">${monster(LIST[i])}</svg>`)}`;

  const SCENE = [
    (d) => `<g fill="${d}" opacity=".45">${[8, 28, 92, 112].map((x, i) => p(`M${x} ${14 + i % 2 * 10}L${x + 16} 80H${x - 16}Z`)).join('')}</g>${e(60, 92, 80, 16, `fill="${d}" opacity=".7"`)}`,
    (d) => `<g fill="#fff" opacity=".16">${p('M20 0H38L24 90H-10Z')}${p('M66 0H78L92 90H62Z')}</g><g fill="none" stroke="#fff" opacity=".6">${c(14, 30, 5)}${c(104, 48, 7)}${c(98, 20, 3)}${c(20, 62, 3)}</g>${e(60, 94, 80, 14, `fill="${d}" opacity=".7"`)}`,
    (d) => p('M-6 90L26 26H44L74 90Z', `fill="${d}" opacity=".6"`) + p('M26 26H44L40 44L35 36L30 48Z', 'fill="#ffd23f"') + p('M60 90L96 40L130 90Z', `fill="${d}" opacity=".45"`) + e(60, 94, 80, 13, 'fill="#ffb52e"'),
    () => `<g fill="#fff">${[[12, 14, 1.6], [30, 40, 1], [102, 18, 2], [90, 60, 1.2], [16, 70, 1.8], [110, 74, 1], [66, 8, 1.2]].map((q) => c(...q)).join('')}</g>${c(100, 38, 12, 'fill="#ff9be8" opacity=".7"')}${e(100, 38, 20, 4, 'fill="none" stroke="#fff" stroke-width="1.6" transform="rotate(-18 100 38)" opacity=".8"')}`,
    () => `<g fill="#fff" opacity=".22">${Array.from({ length: 9 }, (_, i) => p('M60 48L52 -60H68Z', `transform="rotate(${i * 40} 60 48)"`)).join('')}</g><g fill="#ffd23f" stroke="#a35c00" stroke-width="1.5">${c(12, 80, 7)}${c(26, 85, 6)}${c(108, 80, 7)}${c(95, 86, 6)}${c(14, 22, 5)}${c(106, 20, 5)}</g>`
  ];
  function art(k) {
    const t = THEMES[k.theme], id = `g${k.i}`;
    const aura = k.rarity === 3 ? `<g fill="#fff6c9" opacity=".5">${Array.from({ length: 12 }, (_, i) => p('M60 46L56 -30H64Z', `transform="rotate(${i * 30 + 10} 60 46)"`)).join('')}</g>` : '';
    return `<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="${id}" cy=".45" r=".8"><stop stop-color="${t.sky[0][0]}"/><stop offset=".6" stop-color="${t.sky[0][1]}"/><stop offset="1" stop-color="${t.sky[0][2]}"/></radialGradient></defs><rect width="120" height="90" fill="url(#${id})"/>${SCENE[k.theme](t.dark)}${aura}<g transform="translate(21 9) scale(.78)">${monster(k)}</g></svg>`;
  }
  // Carta em HTML. O tamanho vem da largura do elemento (unidades cqw no CSS).
  function face(i, level) {
    const k = LIST[i], t = THEMES[k.theme];
    return `<div class="cf r${RARITY[k.rarity].id}" style="--c:${t.color};--d:${t.dark};--l:${t.light}"><div class="cn">${k.name}</div><div class="ca">${art(k)}</div>
<div class="ct">${t.name} <i>${RARITY[k.rarity].name}</i></div><div class="cx"><b>${t.power}</b> ${t.about}<q>${k.flavor}</q></div>
<div class="cb"><span>${String(i + 1).padStart(2, '0')}/${LIST.length}</span><span class="lv" aria-label="Nível ${level}">${[1, 2, 3].map((n) => `<i class="${n <= level ? 'on' : ''}"></i>`).join('')}</span></div>${k.rarity > 1 || level > 2 ? '<div class="foil"></div>' : ''}</div>`;
  }
  const back = (theme) => { const t = THEMES[theme]; return `<div class="cf bk" style="--c:${t.color};--d:${t.dark};--l:${t.light}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8L60 38L92 38L66 57L76 88L50 69L24 88L34 57L8 38L40 38Z" fill="${t.light}"/><circle cx="50" cy="54" r="13" fill="${t.dark}"/></svg></div>`; };
  // Cópias viram nível: 1, 2 e 4 cópias.
  const levelOf = (n) => (n >= 4 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0);
  function draw(theme, own, min = 0) {
    const pool = LIST.filter((k) => k.theme === theme && k.rarity >= min);
    const pick = () => { let r = Math.random() * pool.reduce((a, k) => a + RARITY[k.rarity].weight, 0); return pool.find((k) => (r -= RARITY[k.rarity].weight) <= 0) || pool[0]; };
    let k = pick(); if (levelOf(own[k.i] || 0) === 3 || (own[k.i] && Math.random() < 0.4)) k = pick();   // menos repetidas
    return k.i;
  }
  return { RARITY, THEMES, LIST, sprite, face, back, levelOf, draw };
})();
