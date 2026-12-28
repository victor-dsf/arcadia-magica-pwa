// As fases: 14 por estágio. Cada fase é uma mesa de pinball com arquitetura própria; os blocos são só uma parte dela. As da Cidade ficam em CITY e usam as mecânicas de mecanicas.js.
// Cada cor de diamante vem de um lugar da mesa: blocos, rampa, rebatedor, alvos, buraco, catraca ou faixas.
// Código de uma mesa: [material/]mesa['] pedidos peças-especiais. Mesas da mesma fase separadas por |   ' espelha a mesa.
//   pedidos: lugar + cor + quantidade. Lugar: # blocos, R rampa, B rebatedor, T alvos, H buraco, G catraca, L faixas. Cor: b azul, y amarelo, g verde, p rosa.
//   peças: i gelo (uma batida a mais), j gelo grosso (duas a mais), h reforçada, s aço, x dinamite, k trancada (com uma chave), r que volta, t raio (poder do estágio).
window.Levels = (() => {
  const PER = 14, CARDS = [1, 3, 6, 8, 11, 13], W = 400, TALL = 1.18;   // TALL: as mesas foram desenhadas para um campo mais baixo. CARDS: última fase (de 0 a 13) que dá cada carta, nos estágios com 6. A Cidade dá uma por fase (Cards.DECK) e usa card -1
  const GRID = { w: 28, h: 25 };
  // ---------- As mesas ----------
  // v: Coelho. g: blocos [x, y, desenho]. w: barreiras (linhas quebradas). I: ilha [x, y, raio].
  // R: rampa (caminho; entra pelo primeiro ponto). B: rebatedor [x, y]. T: alvos [x, y, quantos, passo x, passo y]. H: buraco [x, y, saída x, y, impulso x, y].
  // G: catraca [x, y, largura]. L: faixas [x, y, quantas]. D: porta que os alvos abrem. area: o que a porta fecha. F: flipper extra [x, y, lado, tamanho].
  // u: luzes de piso. S: parte de baixo (1 triângulos, 2 canaletas de retorno, 3 tambores).
  // W: correnteza [x, y, largura, altura, força x, força y, vaivém]. o: peça que atravessa. c: cata-vento. p: pinos. z: chão temático.
  // O corredor da direita (x > 356) fica livre para o lançamento. O centro (150 a 250, 410 a 490) também: é por onde a bola volta.
  const TABLES = {
    // Cidade
    avenida: { name: 'Avenida', v: [200, 250], g: [[116, 50, '.####./######/######']], w: [[[[352, 130], [352, 290]]], [[44, 130], [44, 290]]], B: [[104, 220], [296, 220]], G: [[27, 210, 30]], z: [[60, 150, 280, 180]], u: [[27, 150], [27, 270], [373, 150], [373, 270]], p: [[150, 340], [250, 340]], S: 2 },
    viaduto: { name: 'Viaduto', v: [208, 236], g: [[138, 104, '#####/##.##']], R: [[112, 374], [86, 280], [82, 160], [126, 74], [216, 46], [300, 76], [332, 170], [334, 290], [318, 386]], B: [[150, 320], [266, 320]], z: [[126, 92, 164, 180]], u: [[30, 340], [30, 270], [370, 340]], p: [[208, 372]] },
    obra: { name: 'Obra', v: [200, 236], g: [[16, 112, '##./###/###'], [270, 112, '.##/###/###']], w: [[[[352, 306], [300, 320]]], [[[10, 306], [68, 320]]], [[10, 192], [102, 216]], [[356, 192], [286, 212]]], T: [[172, 32, 3, 28, 0]], c: [[200, 126]], p: [[128, 306], [272, 306], [200, 330]], z: [[110, 60, 172, 220]], u: [[40, 290], [326, 290]], S: 3 },
    terminal: { name: 'Terminal', v: [200, 300], g: [[18, 206, '##/##/##'], [298, 206, '##/##/##']], L: [[200, 50, 3]], B: [[136, 190], [264, 190], [200, 216]], o: [[200, 118, 100]], w: [[[18, 290], [76, 304]], [[354, 290], [296, 304]]], z: [[90, 96, 220, 44]], u: [[27, 130], [27, 170], [373, 130], [373, 170]], p: [[116, 350], [284, 350]], S: 2 },
    tunel: { name: 'Túnel', v: [200, 96], g: [[24, 96, '###/###/##.'], [286, 96, '##/##/##/##']], w: [[[128, 120], [128, 290]], [[272, 120], [272, 290]]], H: [[68, 262, 330, 50, -190, 60], [312, 262, 70, 50, 190, 60]], G: [[200, 214, 130]], p: [[120, 350], [280, 350], [200, 330]], z: [[134, 120, 132, 180]], u: [[200, 160], [200, 270], [27, 340], [373, 340]] },
    quarteirao: { name: 'Quarteirão', v: [200, 140], g: [[56, 56, '###/###'], [260, 56, '###/###'], [56, 172, '###/###'], [260, 172, '###/###']], w: [[[56, 232], [140, 242]], [[344, 232], [260, 242]]], T: [[15, 296, 3, 0, 27]], G: [[200, 232, 104]], B: [[200, 312]], z: [[146, 40, 108, 220], [40, 114, 320, 50]], u: [[170, 64], [230, 64], [27, 140], [373, 140]], p: [[120, 350], [280, 350]], S: 3 },
    arranhaceu: { name: 'Arranha-céu', v: [112, 116], g: [[246, 66, '.#./###/###/###/###/###/###/###']], w: [[[10, 262], [76, 296]], [[242, 276], [334, 276]]], F: [[78, 300, 1, 50]], B: [[190, 200], [186, 96]], p: [[240, 330]], z: [[30, 50, 150, 200]], u: [[30, 90], [30, 160], [30, 230]], T: [[262, 336, 3, 28, 0]] },
    // Cidade com mecânicas
    c_avenida: { name: 'Avenida', v: [200, 250], g: [[88, 50, '.######./########/########']], B: [[104, 220], [296, 220]], z: [[60, 150, 280, 180]], S: 2 },
    c_toca: { name: 'Toca', v: [200, 230], g: [[30, 60, '###/###/###/###'], [286, 60, '###/###/###/###'], [130, 46, '#####/#####/#####']], S: 2 },
    c_bum: { name: 'Demolição', v: [200, 300], g: [[60, 40, '##########/##########/##########/##########/###....###']], B: [[70, 250], [330, 250]], S: 2 },
    c_quadra: { name: 'Frente fria', v: [200, 200], g: [[24, 50, '####/####/####'], [264, 50, '####/####/####'], [24, 180, '###/###/###'], [292, 180, '##/##/##']], B: [[200, 90]], S: 2 },
    c_cerca: { name: 'Fogueira', v: [200, 180], g: [[60, 36, '##########/##########/##......##/##......##/##......##/##......##']], B: [[70, 280], [330, 280]], S: 2 },
    c_terreo: { name: 'Térreo', v: [88, 270], g: [[20, 110, '##/###/###'], [296, 110, '.##/###/###']], p: [[312, 270]], S: 2 },
    c_segundo: { name: '2º andar', v: [200, 170], g: [[34, 60, '###/###/###'], [282, 60, '###/###/###']], B: [[110, 270], [290, 270]], S: 2 },
    c_cobertura: { name: 'Cobertura', v: [200, 290], g: [[60, 50, '##########/##########/###....###']], B: [[200, 176]], S: 2 },
    c_estadio: { name: 'Estádio', v: [200, 116], g: [], w: [[[98, 14], [98, 56]], [[302, 14], [302, 56]]], B: [[56, 180], [344, 180]], p: [[110, 300], [290, 300]], S: 2 },
    c_classico: { name: 'Clássico', v: [200, 116], g: [], w: [[[98, 14], [98, 56]], [[302, 14], [302, 56]]], B: [[56, 120], [344, 120], [56, 230], [344, 230]], p: [[120, 330], [280, 330]], z: [[98, 150, 204, 60]], S: 2 },
    c_resgate: { name: 'Resgate', v: [200, 290], g: [[38, 50, '###/###/###/###/###'], [158, 40, '###/###/###/###/###'], [278, 50, '###/###/###/###/###']], B: [[126, 186], [274, 186]], S: 2 },
    c_portal: { name: 'Portais', v: [200, 320], g: [[144, 50, '####/####/####']], w: [[[110, 14], [110, 160], [180, 192]], [[290, 14], [290, 160], [220, 192]]], B: [[60, 120], [340, 120]], S: 2 },
    c_metro: { name: 'Metrô', v: [200, 320], g: [[144, 50, '####/####/####']], w: [[[110, 14], [110, 160], [180, 192]], [[290, 14], [290, 160], [220, 192]]], B: [[60, 120], [340, 120]], S: 2 },
    c_arena: { name: 'Arena', v: [92, 290], g: [], B: [[338, 230]], p: [[320, 310]], z: [[60, 40, 280, 200]], S: 2 },
    // Iate
    praia: { name: 'Praia', v: [200, 200], g: [[30, 70, '##/##/##'], [298, 70, '##/##/##'], [144, 284, '####']], B: [[124, 190], [276, 190], [200, 112]], W: [[10, 340, 380, 60, 260, 0, 1]], z: [[100, 60, 200, 190]], u: [[60, 180], [340, 180]], I: [[340, 300, 18], [60, 300, 18]], S: 3 },
    redemoinho: { name: 'Redemoinho', v: [200, 338], g: [[102, 62, '..###../.#...#./#.....#/#.....#/#.....#/.#...#./..###..']], H: [[200, 150, 64, 48, 200, 40]], pull: 1, B: [[66, 290], [334, 290]], z: [[122, 80, 156, 142]], u: [[62, 110], [338, 110], [62, 220], [338, 220]], p: [[126, 330], [274, 330]], S: 2 },
    canal: { name: 'Canal', v: [196, 62], g: [[22, 118, '###/###/##./###'], [262, 118, '###/###/.##/###']], w: [[[152, 116], [130, 180], [158, 250], [146, 318]], [[242, 116], [222, 180], [252, 250], [240, 318]]], W: [[140, 110, 108, 210, 0, -560, 0]], G: [[186, 190, 90]], z: [[136, 116, 116, 204]], u: [[190, 150], [188, 235], [194, 300]], B: [[330, 316], [66, 316]] },
    porto: { name: 'Porto', v: [196, 96], g: [[20, 70, '###/##.'], [20, 184, '###/###'], [266, 118, '###/###']], w: [[[10, 134], [112, 146]], [[10, 248], [112, 260]], [[356, 182], [254, 194]]], T: [[272, 268, 3, 28, 0]], o: [[200, 340, 112]], z: [[120, 50, 126, 260]], u: [[60, 290], [30, 330], [330, 230]], B: [[316, 64]] },
    tobogan: { name: 'Toboágua', v: [150, 290], g: [[150, 86, '####/####/.##.'], [26, 238, '##/##/##']], R: [[284, 384], [304, 300], [250, 224], [130, 202], [66, 140], [110, 66], [220, 44], [306, 72], [334, 150]], B: [[330, 236]], p: [[210, 350]], z: [[140, 76, 132, 96]], u: [[30, 330], [200, 262], [370, 330]], S: 3 },
    arquipelago: { name: 'Arquipélago', v: [200, 330], g: [[28, 50, '##/##'], [172, 40, '##/##'], [296, 178, '##/##'], [40, 210, '##/##'], [172, 146, '##/##']], I: [[112, 140, 30], [290, 116, 27], [200, 246, 28]], H: [[336, 300, 60, 160, 90, -60]], z: [[60, 60, 280, 210]], u: [[210, 118], [112, 196], [278, 246]], B: [[96, 316]], S: 2 },
    farol: { name: 'Farol', v: [200, 262], g: [[36, 120, '##./###/###/##.'], [270, 120, '.##/###/###/.##']], L: [[200, 48, 4]], c: [[200, 160]], B: [[92, 306], [308, 306]], z: [[136, 96, 128, 128]], u: [[60, 70], [340, 70], [150, 340], [250, 340]] },
    // Joias
    mina: { name: 'Mina', v: [200, 280], g: [[102, 146, '.#####./#######/.#####.']], R: [[296, 380], [328, 290], [322, 170], [262, 96], [160, 90], [88, 130], [62, 230], [74, 330], [104, 396]], p: [[126, 40], [200, 40], [274, 40], [200, 350]], z: [[96, 138, 208, 90]], u: [[30, 70], [370, 70], [140, 330], [260, 330]], S: 2 },
    vitrine: { name: 'Vitrine', v: [112, 258], g: [[116, 48, '######/######/######']], w: [[[92, 30], [92, 146], [124, 156]], [[308, 30], [308, 146], [276, 156]]], D: [[124, 156, 276, 156]], area: [92, 10, 308, 160], T: [[15, 190, 3, 0, 28], [346, 210, 3, 0, 28]], B: [[290, 246], [300, 330]], z: [[96, 14, 208, 142]], u: [[50, 80], [50, 140], [350, 80], [350, 140], [112, 320]] },
    oficina: { name: 'Oficina', v: [200, 236], g: [[144, 44, '####/####'], [22, 222, '###/###'], [272, 222, '###/###']], w: [[[22, 282], [106, 294]], [[356, 282], [272, 294]]], c: [[118, 158], [282, 158], [200, 330]], T: [[15, 100, 3, 0, 28]], z: [[80, 120, 240, 80]], u: [[116, 90], [290, 90], [60, 336], [340, 336]] },
    elevador: { name: 'Elevador', v: [180, 262], g: [[134, 74, '#######/#######/######.']], w: [[[126, 172], [334, 192]], [[84, 90], [84, 280]]], H: [[48, 330, 48, 110, 150, -230]], B: [[270, 276], [120, 340]], z: [[14, 60, 66, 300]], u: [[48, 170], [48, 220], [48, 270]], T: [[346, 232, 3, 0, 28]], S: 3 },
    salao: { name: 'Salão real', v: [200, 236], g: [[158, 112, '###/###'], [24, 210, '##/##/##'], [298, 210, '##/##/##']], w: [[[44, 116], [122, 180]], [[356, 116], [278, 180]], [[24, 294], [82, 306]], [[354, 294], [296, 306]]], L: [[200, 50, 3]], p: [[130, 330], [270, 330]], z: [[130, 90, 140, 200]], u: [[60, 70], [340, 70], [62, 170], [338, 170]], c: [[200, 350]], S: 2 },
    galerias: { name: 'Galerias', v: [312, 104], g: [[20, 76, '#######/#######'], [178, 196, '######/######']], w: [[[10, 142], [238, 162]], [[352, 254], [132, 278]]], H: [[52, 330, 250, 60, 60, 40]], B: [[74, 226]], z: [[14, 70, 220, 70], [140, 190, 212, 66]], u: [[60, 180], [116, 240], [312, 310]], p: [[180, 336], [250, 330]] },
    garimpo: { name: 'Garimpo', v: [200, 262], g: [[24, 164, '##./###/###'], [268, 150, '.##/###/###']], w: [[[24, 246], [110, 258]], [[356, 306], [324, 326]]], F: [[322, 330, -1, 48]], B: [[118, 106], [200, 74], [282, 106], [200, 160]], z: [[90, 50, 220, 150]], u: [[40, 70], [350, 70], [60, 310]], p: [[140, 336], [230, 350]], S: 3 },
    // Noite
    pista: { name: 'Pista de dança', v: [200, 156], g: [[24, 60, '##/##'], [300, 60, '##/##'], [24, 236, '##/##'], [300, 236, '##/##']], w: [[[24, 296], [82, 308]], [[356, 296], [298, 308]]], B: [[200, 82], [118, 156], [282, 156], [200, 234]], z: [[84, 48, 232, 220]], u: [[146, 100], [254, 100], [146, 212], [254, 212]], p: [[200, 320]], S: 3 },
    camarote: { name: 'Camarote', v: [318, 176], g: [[18, 60, '####/###.'], [146, 54, '####/####']], w: [[[136, 30], [136, 136]], [[264, 30], [264, 136]]], D: [[10, 142, 136, 136], [136, 136, 264, 136]], area: [10, 10, 264, 142], T: [[15, 214, 3, 0, 28]], B: [[110, 290], [214, 226], [300, 300]], z: [[14, 14, 118, 122], [140, 14, 120, 118]], u: [[312, 60], [312, 106], [160, 330]], S: 2 },
    palco: { name: 'Palco', v: [200, 104], g: [[64, 50, '##/##/##/##'], [284, 50, '##/##/##/##'], [144, 236, '####/####']], w: [[[136, 172], [172, 192]], [[264, 172], [228, 192]], [[46, 180], [46, 320]], [[144, 294], [200, 304], [256, 294]]], G: [[28, 244, 32]], B: [[96, 236], [312, 236]], z: [[128, 40, 144, 130]], u: [[28, 200], [28, 300], [160, 346], [240, 346]] },
    tapete: { name: 'Tapete vermelho', v: [146, 290], g: [[96, 128, '###/###/###'], [294, 90, '##/##/##/##']], R: [[258, 384], [266, 290], [250, 170], [200, 86], [112, 56], [48, 104], [40, 210], [58, 330], [96, 402]], p: [[330, 240], [320, 300]], z: [[90, 122, 96, 86]], u: [[146, 238], [190, 340], [320, 350]] },
    letreiro: { name: 'Letreiro', v: [200, 236], g: [[60, 84, '#.##.##.##'], [60, 142, '#.##.##.##']], T: [[86, 38, 3, 28, 0], [258, 38, 3, 28, 0], [15, 210, 3, 0, 28]], B: [[104, 288], [296, 288]], z: [[50, 74, 300, 104]], u: [[27, 330], [373, 200], [373, 330]], c: [[200, 330]], S: 2 },
    limusine: { name: 'Avenida VIP', v: [200, 216], g: [[50, 170, '###/###/.##'], [266, 170, '###/###/##.']], L: [[200, 48, 4]], o: [[200, 122, 104], [200, 320, 112]], z: [[40, 98, 316, 48], [40, 296, 316, 48]], u: [[120, 262], [280, 262], [27, 220], [373, 220]], S: 3 },
    terraco: { name: 'Terraço', v: [246, 206], g: [[24, 146, '###/###'], [196, 58, '#####/#####']], w: [[[10, 212], [84, 244]]], F: [[86, 248, 1, 50]], H: [[326, 316, 60, 70, 170, 20]], B: [[160, 330], [336, 210]], z: [[14, 50, 160, 156]], u: [[110, 80], [138, 116], [150, 160]], p: [[240, 330]] },
    // Banco
    agencia: { name: 'Agência', v: [200, 118], g: [[52, 88, '###/###'], [264, 88, '###/###']], w: [[[48, 146], [142, 160]], [[352, 146], [258, 160]]], T: [[15, 222, 3, 0, 28], [172, 200, 3, 28, 0]], B: [[122, 286], [278, 286]], z: [[40, 60, 320, 96]], u: [[100, 60], [300, 60], [200, 172]], o: [[200, 344, 96]], S: 2 },
    tubos: { name: 'Correio de tubos', v: [200, 216], g: [[130, 60, '#####/#####/.###.']], H: [[58, 220, 330, 54, -190, 60], [330, 262, 70, 54, 190, 60]], w: [[[30, 300], [100, 330]], [[348, 330], [290, 346]]], p: [[130, 290], [270, 290], [96, 150], [300, 170]], z: [[120, 50, 160, 90]], u: [[200, 296], [30, 120], [370, 120]], S: 3 },
    casaforte: { name: 'Casa-forte', v: [200, 116], g: [[116, 160, '######/######']], w: [[[106, 222], [106, 82], [200, 50], [294, 82], [294, 222]], [[106, 222], [152, 230]], [[294, 222], [248, 230]]], D: [[152, 230, 248, 230]], area: [106, 50, 294, 230], T: [[15, 250, 3, 0, 28], [340, 250, 3, 0, 28]], B: [[58, 170], [334, 170], [200, 310]], z: [[110, 84, 180, 140]], u: [[58, 100], [340, 100], [136, 340], [264, 340]] },
    esteira: { name: 'Esteiras', v: [200, 270], g: [[60, 66, '##########'], [60, 164, '####..####']], W: [[30, 96, 326, 40, 420, 0, 0], [30, 194, 326, 36, -420, 0, 0]], B: [[92, 288], [308, 288]], z: [], u: [[27, 60], [27, 250], [373, 250]], T: [[172, 342, 3, 28, 0]], S: 2 },
    gaveteiro: { name: 'Arquivo', v: [186, 92], g: [[20, 74, '###/###'], [266, 74, '###/###'], [20, 186, '###/###'], [266, 186, '###/###']], w: [[[10, 134], [112, 148]], [[354, 134], [258, 148]], [[10, 246], [112, 260]], [[354, 246], [258, 260]]], G: [[186, 196, 130]], p: [[186, 290]], z: [[118, 40, 136, 250]], u: [[186, 150], [186, 246]], B: [[318, 314], [62, 314]] },
    bolsa: { name: 'Bolsa', v: [200, 270], g: [[24, 196, '#../##./###'], [272, 196, '..#/.##/###']], L: [[200, 48, 3]], B: [[136, 138], [264, 138], [200, 184]], w: [[[24, 278], [108, 290]], [[356, 278], [272, 290]]], o: [[200, 352, 96]], z: [[90, 90, 220, 130]], u: [[60, 150], [340, 150]] },
    tesouro: { name: 'Tesouro', v: [200, 286], g: [[116, 92, '######/######']], R: [[102, 382], [70, 280], [66, 160], [116, 70], [206, 44], [296, 70], [332, 166], [334, 290], [316, 386]], c: [[200, 196]], B: [[128, 246], [272, 246]], z: [[108, 84, 184, 70]], u: [[30, 60], [370, 60], [200, 350]], S: 3 }
  };
  // ---------- Cidade: o primeiro estágio, montado com as mecânicas de mecanicas.js ----------
  // Regra de ritmo: uma ideia nova por fase (`novo`), a seguinte dá espaço para dominar, e só depois elas se combinam. Pico, alívio, novidade.
  // t: mesas da fase; com mais de uma, são andares (de baixo para cima). x: a mecânica (mesmos campos de Mecs.L). how: até 8 palavras, é tudo que o jogador lê.
  // loose: segundos sem diamante até o último se soltar (more: quanto a mais com vários faltando); só depois de o jogador usar a mecânica uma vez. fill: quanto o jackpot já começa cheio. hops: batidas já contadas para a primeira bola extra. ray: blocos que o raio do Coelho quebra a cada batida nele. safe: segundos em que a bola perdida volta de graça. A final é uma lista de duas mesas.
  const PETS = (at) => ({ obj: 'pets', n: at.length, at });   // at: [grupo de blocos, coluna] de cada bicho
  const CITY = [
    { name: 'Avenida', how: 'Quebre os blocos e pegue os diamantes.', t: ['c_avenida #b5'], fill: 0.6, loose: 9, more: 4, ray: 2, safe: 20 },
    { name: 'Toca cheia', novo: 1, how: 'Acerte o Coelho para soltar mais bolas.', t: ['c_toca #g11'], x: { multi: true, hops: 2, loose: 10 }, fill: 0.3, safe: 20 },
    { name: 'Demolição', novo: 1, how: 'A dinamite explode tudo em volta.', t: ['c_bum #g8 x5'], fill: 0.5, loose: 10, ray: 1, safe: 20 },
    { name: 'Frente fria', novo: 1, how: 'Bloco com gelo pede duas batidas.', t: ['c_quadra #y9 #g8 i26'], x: { multi: true, hops: 2, loose: 10 }, safe: 15 },
    { name: 'Fogueira', how: 'A bola em chamas derrete o gelo.', t: ['c_cerca #b8 #y7 x3 i22'], x: { multi: true, hops: 0, loose: 12 }, fill: 0.3, safe: 15 },
    { name: 'Segundo andar', novo: 1, how: 'Acerte a abertura no teto para subir.', t: ['c_terreo h0', 'c_segundo #y4 x3'], x: { loose: 12, tones: [0, 3] }, fill: 0.4, safe: 15 },
    { name: 'Cobertura', how: 'Suba e exploda a cobertura.', t: ['c_terreo #b1 x2', 'c_cobertura #g5 x5'], x: { loose: 9, tones: [0, 3] }, fill: 0.4, ray: 1, safe: 12 },
    { name: 'Gol', novo: 1, how: 'Faça 2 gols. O Coelho é o goleiro.', t: ['c_estadio h0'], x: { obj: 'goal', n: 2, pace: 0.6 }, fill: 0.5, safe: 20 },
    { name: 'Clássico', how: 'O Coelho defende e solta mais bolas.', t: ['c_classico h0'], x: { obj: 'goal', n: 3, pace: 0.6, multi: true, hops: 1 } },
    { name: 'Resgate', novo: 1, how: 'Acerte os bichos para eles descerem.', t: ['c_resgate x3 i6'], x: PETS([[0, 1], [1, 0], [1, 2], [2, 1]]), fill: 0.3, ray: 1, safe: 15 },
    { name: 'Arca', how: 'Mais bolas para salvar mais bichos.', t: ['c_toca #g9 x2 j8 i12'], x: { multi: true, hops: 1, loose: 14, ...PETS([[0, 0], [0, 2], [1, 0], [1, 2], [2, 1]]) }, fill: 0.2 },
    { name: 'Portais', novo: 1, how: 'Entre por um dos portais dos lados.', t: ['c_portal #p7'], x: { set: 'portal', loose: 16 }, fill: 0.3, safe: 12 },
    { name: 'Metrô', how: 'Portais, bichos e várias bolas.', t: ['c_metro #y6 j3 i4'], x: { set: 'portal', multi: true, loose: 16, ...PETS([[0, 0], [0, 1], [0, 3]]) } },
    [
      { name: 'Última barreira', how: 'Exploda tudo para chegar ao chefe.', t: ['c_bum #b7 x4 j4 i10'], x: { multi: true, loose: 14 } },
      { name: 'O chefe', novo: 1, how: 'Acerte o chefe até ele cair.', t: ['c_arena h0'], x: { obj: 'boss', n: 14, any: true, multi: true } }
    ]
  ];
  // ---------- Os estágios: material próprio; o Banco mistura todos ----------
  const STAGES = [
    { mat: 'bloco', ph: CITY },
    { mat: 'bolha', ph: ['praia #b5', 'redemoinho Hb1 #y4', 'canal Gg2 #b3 s3', 'porto #p4', 'tobogan Rb2 #g3', 'farol Lp1 #b4 k3', 'arquipelago #y4 k3 t1', 'porto\' Tb1 #g4 k3 s3', 'tobogan\' Rp2 By2 #g2 r6', 'redemoinho\' Hy2 Bg2 #p3 s4', 'canal\' Gp2 #b3 k2', 'praia By3 #g4 r8 t1', 'arquipelago\' Hb2 #p4 k3 s3', 'canal Gb2 #y3|farol Lb1 #g3 By2 r6 t1'] },
    { mat: 'pedra', ph: ['mina #b3', 'garimpo Bp2 #y2', 'vitrine #g3', 'mina\' Rb2 #p2', 'elevador Hg2 #y2 x2', 'salao Lb1 #p3 h4', 'galerias #y3 x2 t1', 'vitrine\' Tp1 #b3 k2', 'oficina\' Tg1 #y3 h4 x2', 'elevador\' Hp2 #b2 By2', 'galerias\' Hb2 #p2 By2 h4', 'salao\' Lg2 #y3 r4 x2 t1', 'oficina #p3 Tb1 h6', 'garimpo\' Bb2 #g2|vitrine Ty2 #b2 k2 t1'] },
    { mat: 'vidro', ph: ['pista Bb2 #y2', 'tapete Rp2 #b2', 'palco Gy2 #g2', 'letreiro Tb1 #p2', 'limusine Ly1 #b3', 'camarote #p4 h4', 'terraco Hg2 #b2 k2 t1', 'palco\' Gp2 Bb2 #y2', 'letreiro\' Tg2 #p3 r4', 'pista\' Bp3 #b2 #g2', 'camarote\' Ty1 #b3 Bg2 k2', 'limusine\' Lb1 #g3 h4', 'tapete\' Ry3 #p2 k2', 'palco Gg2 #p2|pista By2 #b2 #g1 x2 t1'] },
    { mat: 'porco', ph: ['agencia #y4', 'tubos Hb2 #p2', 'esteira #g4', 'gaveteiro Gy2 #b2', 'casaforte #y3 Bp2', 'bolha/esteira\' By2 #b4', 'agencia\' Tg1 #p2 k2 t1', 'bolsa\' Lp1 #b3', 'bloco/gaveteiro\' Gb3 #y3 h6', 'tesouro Rg2 #p2', 'pedra/esteira #g4 Bb2 x2', 'vidro/bolsa Ly2 #p2 h4 t1', 'tesouro\' Rb2 By2 #g3 x3 h4', 'vidro/tubos\' Hb2 #p2|pedra/casaforte\' Tp1 #b2 By2 t1'] }
  ];
  const COLOR = { b: 0, y: 1, g: 2, p: 3 };

  // Mesa pronta para o jogo: espelhada se preciso, com barreiras em segmentos e peças em uma lista só.
  function layout(id, m) {
    const Q = TABLES[id], X = (x) => (m ? W - x : x), D = m ? -1 : 1, Y = (y) => 10 + (y - 10) * TALL, parts = [], segs = [];
    for (const L of Q.w || []) for (let i = 1; i < L.length; i++) segs.push([X(L[i - 1][0]), Y(L[i - 1][1]), X(L[i][0]), Y(L[i][1])]);
    for (const s of [0, 1]) {   // parte de baixo: triângulos, canaletas de retorno ou tambores
      const at = (x, y) => [s ? W - x : x, y], lane = [at(46, 478), at(46, 550), at(108, 594)];
      if ((Q.S || 1) === 1) parts.push({ k: 'S', p: [at(52, 500), at(52, 556), at(102, 592)], side: s });
      if (Q.S === 2) { segs.push([...lane[0], ...lane[1]], [...lane[1], ...lane[2]]); const [x, y] = at(84, 516); parts.push({ k: 'M', x, y, r: 12 }); }
      if (Q.S === 3) for (const [a, b, r] of [[46, 490, 11], [92, 542, 15]]) { const [x, y] = at(a, b); parts.push({ k: 'M', x, y, r }); }
    }
    // Trilhos laterais: nas mesas da Cidade (c_), a canaleta de cada lado joga a bola de volta para o alto pelo tubo do gabinete.
    const lift = id.startsWith('c_'); if (lift) for (const s of [0, 1]) parts.push({ k: 'E', x: s ? W - 24 : 24, y: 508, w: 28, h: 84, i: s });
    if (Q.u || (Q.S === 2 && !lift)) parts.push({ k: 'U', x: 200, y: 200, list: [...(Q.u || []).map(([x, y]) => [X(x), Y(y)]), ...(Q.S === 2 && !lift ? [[27, 520], [373, 520]] : [])].map(([x, y]) => ({ x, y, on: false })) });
    for (const [x, y] of Q.B || []) parts.push({ k: 'B', x: X(x), y: Y(y), r: 20.5 });
    for (const [x, y, r] of Q.I || []) parts.push({ k: 'I', x: X(x), y: Y(y), r });
    for (const [x, y, n, dx, dy] of Q.T || []) parts.push({ k: 'T', x: X(x + dx * (n - 1) / 2), y: Y(y) + dy * (n - 1) / 2, w: dx ? 23 : 9, h: dx ? 9 : 23, list: Array.from({ length: n }, (_, i) => ({ x: X(x + dx * i), y: Y(y) + dy * i, down: false, hit: 0 })) });
    for (const [x, y, x2, y2, vx, vy] of Q.H || []) parts.push({ k: 'H', x: X(x), y: Y(y), r: 13, out: [X(x2), Y(y2)], v: [vx * D, vy], pull: !!Q.pull });
    for (const [x, y, w] of Q.G || []) parts.push({ k: 'G', x: X(x), y: Y(y), w });
    for (const [x, y, n] of Q.L || []) { for (let i = 0; i <= n; i++) segs.push([X(x) + (i - n / 2) * 37, Y(y) - 15, X(x) + (i - n / 2) * 37, Y(y) + 17]); parts.push({ k: 'L', x: X(x), y: Y(y) + 6, list: Array.from({ length: n }, (_, i) => ({ x: X(x) + (i - (n - 1) / 2) * 37, y: Y(y), on: false })) }); }
    for (const [x, y, w, h, ax, ay, osc] of Q.W || []) parts.push({ k: 'W', x: m ? W - x - w : x, y: Y(y), w, h: h * TALL, ax: ax * D, ay, osc });
    for (const [a, b, c, d] of Q.D || []) parts.push({ k: 'D', s: [X(a), Y(b), X(c), Y(d)], x: X((a + c) / 2), y: Y((b + d) / 2), open: false });
    for (const [x, y, dir, len] of Q.F || []) parts.push({ k: 'F', x: X(x), y: Y(y), dir: dir * D, len });
    if (Q.R) parts.push({ k: 'R', x: X(Q.R[0][0]), y: Y(Q.R[0][1]), ctl: Q.R.map(([x, y]) => [X(x), Y(y)]) });
    for (const k of ['o', 'c', 'p']) for (const [x, y, amp] of Q[k] || []) parts.push({ k, x: X(x), y: Y(y), amp: (amp || 0) * D });
    return { id, name: Q.name, v: [X(Q.v[0]), Y(Q.v[1])], side: m ? 0 : 1, segs, parts, area: Q.area && [Math.min(X(Q.area[0]), X(Q.area[2])), Y(Q.area[1]), Math.max(X(Q.area[0]), X(Q.area[2])), Y(Q.area[3])], zones: (Q.z || []).map(([x, y, w, h]) => [m ? W - x - w : x, Y(y), w, h * TALL]),
      g: Q.g.map(([x, y, s]) => { const R = s.split('/'), n = Math.max(...R.map((r) => r.length)); return [m ? W - x - n * GRID.w : x, Y(y), R.map((r) => (m ? [...r.padEnd(n, '.')].reverse().join('') : r))]; }) };
  }
  function parse(code, mat) {
    const [, m, id, mir, rest] = code.trim().match(/^(?:(\w+)\/)?(\w+)('?)\s+(.*)$/), sp = {}, need = [];
    for (const w of rest.split(' ')) { const q = w.match(/^([#RBTHGL])([bygp])(\d+)$/); if (q) need.push({ src: q[1], c: COLOR[q[2]], n: +q[3] }); else sp[w[0]] = +w.slice(1); }
    const tab = layout(id, !!mir); return { t: m || mat, tab, name: tab.name, v: tab.v, need, sp };
  }
  // Fase pronta. plan: as mesas, uma depois da outra. Mesa com mecânica leva x (a regra) e floors (os andares de cima).
  const phase = (st, ph) => {
    const e = STAGES[st].ph[ph], mat = STAGES[st].mat, deep = ph / (PER - 1), card = CARDS.findIndex((z) => z >= ph), list = Array.isArray(e) ? e : typeof e === 'string' ? e.split('|') : [e];
    const one = (c, i, k = 0) => ({ ...parse(c, mat), st, seed: st * 1000 + ph * 10 + i + 1 + k * 5, deep }), info = typeof e === 'string' ? null : list[0];
    return { plan: list.map((q, i) => (typeof q === 'string' ? one(q, i) : { ...one(q.t[0], i), title: q.name, how: q.how, floors: q.t.slice(1).map((c, k) => one(c, i, k + 1)), x: q.x && { name: q.name, how: q.how, ...q.x } })), card: st ? st * 6 + card : -1, boss: ph === PER - 1, how: info && info.how, novo: list.some((q) => q.novo), fill: (info && info.fill) || 0, loose: (info && info.loose) || 0, ray: (info && info.ray) || 0, safe: (info && info.safe) || 0, more: (info && info.more) || 0 };
  };
  const specs = (st, ph) => phase(st, ph).plan.flatMap((r) => [r, ...(r.floors || [])]);
  // Pontos para 1, 2 e 3 estrelas em cada fase. Fora da Cidade, a terceira libera a carta.
  const STAR3 = [
    [46, 86, 72, 240, 149, 62, 62, 36, 158, 66, 112, 70, 158, 244],
    [40, 41, 46, 34, 30, 47, 36, 33, 43, 47, 46, 57, 43, 90],
    [24, 33, 33, 30, 48, 33, 36, 36, 38, 47, 38, 41, 41, 54],
    [28, 29, 41, 36, 30, 36, 33, 50, 46, 40, 47, 33, 32, 55],
    [32, 28, 40, 59, 28, 33, 38, 40, 55, 33, 46, 39, 39, 40]
  ];   // em milhares, medidos com robôs: cerca de metade das vitórias chega à terceira
  const HARD = 0.8;   // no Difícil há uma bola só: as metas pedem um pouco menos
  const marks = (st, ph, hard) => [0.3, 0.62, 1].map((k) => Math.round(STAR3[st][ph] * (hard ? HARD : 1) * k * 2) * 500);
  // Laboratório: material escolhido, numa mesa qualquer do jogo.
  function any(mat) {
    const pick = (a) => a[Math.floor(Math.random() * a.length)], st = 1 + Math.floor(Math.random() * 4);
    return { ...parse(pick(pick(STAGES[st].ph.slice(3)).split('|')).replace(/^\w+\//, ''), mat), t: mat, st, seed: Math.floor(Math.random() * 1e6), deep: 0.5 };
  }

  // ---------- Monta os blocos de uma rodada. A semente é fixa: a fase é sempre a mesma ----------
  const noise = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  function build(q) {
    for (let k = 0; k < 40; k++) { const L = deal(q, noise(q.seed * 97 + k)); if (reach(L)) return L; }
    return deal({ ...q, sp: { ...q.sp, s: 0, k: 0 } }, noise(q.seed));
  }
  // Cada grupo tem as próprias colunas (de 20 em 20): peças de grupos diferentes nunca são vizinhas.
  function deal(q, R) {
    const L = [], [vx, vy] = q.v;
    q.tab.g.forEach(([x0, y0, rows], n) => rows.forEach((row, r) => [...row].forEach((ch, c) => {
      const x = x0 + (c + 0.5) * GRID.w, y = y0 + (r + 0.5) * GRID.h; if (ch === '.' || Math.hypot(Math.max(0, Math.abs(x - vx) - GRID.w / 2), Math.max(0, Math.abs(y - vy) - GRID.h / 2)) < 38) return;
      L.push({ c: c + n * 20, r, x, y, n, kind: 'n', gem: -1, arm: 0, lock: false, tone: (c + r) % 2 });
    })));
    // Profundidade: quantas peças há embaixo. Fases avançadas escondem mais os diamantes.
    const deep = new Map(L.map((p) => [p, L.filter((z) => z.c === p.c && z.r > p.r).length])), max = Math.max(1, ...deep.values());
    const take = (n, f, score) => L.filter(f).map((p) => [score(p) + R() * 0.9, p]).sort((a, b) => b[0] - a[0]).slice(0, n).map((z) => z[1]), plain = (p) => p.kind === 'n' && p.gem < 0;
    for (const { c, n, src } of q.need) if (src === '#') for (let i = 0; i < n + 1; i++) {   // um a mais de cada cor, espalhados pelos grupos
      const [p] = take(1, plain, (p) => (deep.get(p) / max) * (q.deep * 1.3 - 0.3) - L.filter((z) => z.gem >= 0 && Math.abs(z.c - p.c) + Math.abs(z.r - p.r) < 2).length * 0.7 - L.filter((z) => z.gem >= 0 && z.n === p.n).length / q.tab.g.length * 0.6); if (p) p.gem = c;
    }
    const sp = q.sp, near = (p) => L.filter((z) => z.gem >= 0 && Math.abs(z.c - p.c) < 2 && Math.abs(z.r - p.r) < 2).length;
    for (const p of take(sp.s || 0, (p) => plain(p) && !L.some((z) => z.gem >= 0 && z.c === p.c && z.r < p.r), () => 0)) p.kind = 'steel';
    for (const p of take(sp.x || 0, plain, (p) => near(p) * 0.3)) p.kind = 'bomb';
    for (const p of take(sp.t || 0, plain, (p) => deep.get(p) / max)) p.kind = 'star';
    for (const p of take(sp.r || 0, plain, (p) => near(p) * 0.2)) p.kind = 're';
    if (sp.k) { for (const p of take(sp.k, (p) => p.gem >= 0, () => 0)) p.lock = true; const [key] = take(1, plain, (p) => deep.get(p) / max * 0.6); if (key) key.kind = 'key'; else L.forEach((p) => { p.lock = false; }); }
    for (const [n, k] of [[sp.j, 2], [sp.i, 1]]) for (const p of take(n || 0, (p) => p.kind === 'n' && !p.lock && !p.ice, (p) => (p.gem >= 0 ? 1 : 0))) p.ice = k;   // gelo: primeiro nos diamantes
    for (const p of take(sp.h || 0, (p) => p.kind === 'n' && !p.lock && !p.ice, (p) => (p.gem >= 0 ? 0.35 : 0))) p.arm = 2;
    return L;
  }
  // A chave e todo diamante precisam ter caminho que não passe por aço nem por peça trancada.
  function reach(L) {
    const at = new Map(L.map((p) => [`${p.c},${p.r}`, p])), id = (p) => `${p.c},${p.r}`, go = (wall) => {
      const seen = new Set();
      for (const n of new Set(L.map((p) => p.n))) { const Q = [[n * 20 - 1, -1]]; while (Q.length) { const [c, r] = Q.pop(), k = `${c},${r}`, p = at.get(k); if (c < n * 20 - 1 || c > n * 20 + 12 || r < -1 || r > 12 || seen.has(k) || (p && wall(p))) continue; seen.add(k); Q.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]); } }
      return seen;
    }, open = go((p) => p.kind === 'steel'), shut = go((p) => p.kind === 'steel' || p.lock);
    return L.every((p) => (p.gem < 0 || open.has(id(p))) && (p.kind !== 'key' || shut.has(id(p))));
  }

  // ---------- Nomes e novidades ----------
  const PLACE = { '#': ['Blocos', 'Bolhas', 'Pedras', 'Vidros', 'Cofrinhos'], R: ['Viaduto', 'Toboágua', 'Trilho', 'Tapete', 'Rampa'], B: ['Rotatórias', 'Boias', 'Gemas', 'Globos', 'Moedões'], T: ['Alvos', 'Alvos', 'Alvos', 'Alvos', 'Alvos'], H: ['Túnel', 'Redemoinho', 'Elevador', 'Elevador', 'Tubos'], G: ['Catraca', 'Catraca', 'Catraca', 'Catraca', 'Catraca'], L: ['Faixas', 'Faixas', 'Faixas', 'Faixas', 'Faixas'] };
  const MATN = { bloco: 0, bolha: 1, pedra: 2, vidro: 3, porco: 4 }, place = (q, r) => PLACE[q.src][q.src === '#' ? MATN[r.t] : r.st];
  const OBN = { p: ['Cones de obra desviam', 'Boias desviam', 'Colunas desviam', 'Refletores desviam', 'Pilhas de moedas desviam'], o: ['Um ônibus atravessa a mesa.', 'Um barco atravessa a mesa.', 'Uma vitrine atravessa a mesa.', 'Limusines atravessam a mesa.', 'Uma barra de ouro atravessa a mesa.'] };
  const TELL = {
    R: 'Entre na rampa e complete a volta: cada volta dá um diamante.', B: 'Bata três vezes no rebatedor para soltar o diamante.', T: 'Derrube todos os alvos da fila para ganhar o diamante.', H: 'Acerte o buraco: ele leva a bola para outro ponto e dá um diamante.', G: 'Passe pela catraca com força: quanto mais ela gira, mais rápido sai o diamante.', L: 'Acenda todas as faixas do topo. Os flippers trocam as luzes de lugar.',
    D: 'Derrube os alvos para abrir a porta.', F: 'Há um flipper extra no alto. Ele mexe junto com o do mesmo lado.', W: 'A correnteza empurra a bola.', c: 'Cata-ventos giram e arremessam a bola.',
    h: 'Peça com moldura: só racha com mais batidas. Batida forte vale por duas.', s: 'Aço não quebra. Contorne.', x: 'Dinamite: acerte e ela leva tudo em volta.', k: 'Diamante com cadeado: quebre a chave primeiro.', r: 'Peça com seta: volta depois de alguns segundos.', t: 'Peça com raio: solta o poder do estágio.'
  };
  const facts = (r) => [`m${r.t}`, ...r.need.filter((q) => q.src !== '#').map((q) => q.src), ...['D', 'F', 'W', 'o', 'c'].filter((k) => r.tab.parts.some((p) => p.k === k)), ...Object.keys(r.sp)];
  function news(st, ph, mats) {
    const P = phase(st, ph), out = [], seen = new Set(); if (P.how) return P.how;
    for (let s = 0; s <= st; s++) for (let i = 0; i < (s < st ? PER : ph); i++) for (const r of specs(s, i)) for (const k of facts(r)) seen.add(k);
    for (const r of P.plan) for (const k of facts(r)) if (!seen.has(k)) { seen.add(k); out.push(k[0] === 'm' ? mats[r.t].hint : k === 'o' ? OBN.o[st] : TELL[k]); }
    if (P.boss) out.unshift('Fase final: duas mesas seguidas.');
    return out.slice(0, 2).join(' ');
  }
  return { PER, CARDS, parse, marks, STAGES, TABLES, GRID, TELL, phase, any, build, news, layout, place };
})();
