// Progresso fora da mesa: moedas, desafio, sequência, missões, evento e cofrinho.
// Só regras, sem tela. Tudo é local e gratuito: nenhuma fase depende de moeda, e não existe prêmio sorteado (caixa de recompensa).
window.Meta = (save, persist) => {
  const RULES = {
    start: 200,                         // moedas iniciais
    win: (phase, boss) => (boss ? 160 : 60 + phase * 4),
    lose: 15,                           // consolo por jackpot numa derrota
    // O Difícil abre, fase por fase, depois do Normal: uma bola só, prêmio triplo e carta foil.
    levels: [{ name: 'Normal', balls: 3, x: 1 }, { name: 'Difícil', balls: 1, x: 3 }],
    streakCoins: 0.1, streakMax: 3,     // +10% de moedas por vitória seguida, até +30%
    streakFill: [0, 0.2, 0.35, 0.5],    // quanto o primeiro jackpot já começa cheio
    streakGift: [3, 5, 7],              // vitórias seguidas que dão o bônus de moedas (depois, a cada 5)
    bonus: 120,                         // bônus fixo: sequência, as três missões do dia e o reforço
    extraBall: 120, guard: (n) => 40 + n * 40,   // preço da bola extra e de só guardar a sequência (sobe com ela)
    pigCap: 1000, pigMin: 300, pigRate: 0.35, pigPrice: 'R$ 4,90',
    eventDays: 3
  };
  const EVENTS = [
    { name: 'Febre do Jackpot', how: 'Cada jackpot vale 3 pontos. O Mega Jackpot, 5.', pts: (r) => (r.act - r.mega) * 3 + r.mega * 5, skin: 7 },
    { name: 'Caçada às Cartas', how: 'Fase vencida vale 3 pontos. Carta ganha, mais 6.', pts: (r) => (r.won ? 3 : 0) + (r.caught ? 6 : 0), skin: 8 },
    { name: 'Quebra-tudo', how: 'Cada 5 peças quebradas valem 1 ponto, até 12 por fase.', pts: (r) => Math.min(12, Math.floor(r.uses / 5)), skin: 9 }
  ];
  const MARKS = [{ at: 15, coins: 80 }, { at: 45, coins: 120 }, { at: 90, coins: 200 }, { at: 160, coins: 260 }, { at: 260, skin: true, coins: 400 }];
  // Três por dia: uma fácil, uma média e uma difícil.
  const MISSIONS = [
    [{ t: 'Vença 2 fases', n: 2, f: (r) => +r.won }, { t: 'Faça 4 jackpots', n: 4, f: (r) => r.act }, { t: 'Quebre 80 peças', n: 80, f: (r) => r.uses }],
    [{ t: 'Ganhe 2 cartas', n: 2, f: (r) => +r.caught }, { t: 'Chegue ao combo x4', n: 4, f: (r) => r.mult, max: true }, { t: 'Pegue 30 diamantes', n: 30, f: (r) => r.gems }],
    [{ t: 'Vença 3 fases seguidas', n: 3, f: (r) => r.streak, max: true }, { t: 'Faça 3 Mega Jackpots', n: 3, f: (r) => r.mega }, { t: 'Vença uma fase no Difícil', n: 1, f: (r) => +(r.won && r.x > 1) }]
  ];
  const PAY = [40, 60, 90];
  // Bolas: só aparência. `ev` vem de um evento; `st`, de completar os quadros de um estágio.
  const SKINS = [
    { name: 'Prata', price: 0, main: '#ffffff', shade: '#aebcd8', trail: '#ffffff' }, { name: 'Rubi', price: 400, main: '#ff6f8e', shade: '#c2143f', trail: '#ff8fa8' },
    { name: 'Esmeralda', price: 900, main: '#5cf0a0', shade: '#0c8f43', trail: '#7dffb0' }, { name: 'Safira', price: 1800, main: '#6ad4ff', shade: '#1466c8', trail: '#8fe0ff' },
    { name: 'Bola 8', price: 3000, main: '#3a2a55', shade: '#120620', trail: '#d9c8ff', kind: 'eight', rim: '#ffffff' }, { name: 'Diamante', price: 4500, main: '#ffffff', shade: '#ffffff', trail: '#bfeaff', kind: 'diamond', rim: '#f7bb2c' },
    { name: 'Arco-íris', price: 7000, main: '#ffffff', shade: '#ffffff', trail: '#ffffff', kind: 'rainbow' },
    { name: 'Moeda antiga', ev: 0, main: '#e8b07a', shade: '#8a4a1a', trail: '#e8b07a', kind: 'ring' }, { name: 'Tigre branco', ev: 1, main: '#ffffff', shade: '#e4dcf0', trail: '#ffffff', kind: 'tiger' },
    { name: 'Holofote', ev: 2, main: '#fff6c8', shade: '#8a4ad8', trail: '#ffe98a', rim: '#f7bb2c', kind: 'ring' },
    { name: 'Magnata', st: 4, main: '#ffd84a', shade: '#b8660a', trail: '#ffe98a', kind: 'cash' }
  ];

  const m = save.m = { coins: RULES.start, streak: 0, best: 0, pig: 0, day: -1, prog: [0, 0, 0], paid: [0, 0, 0], ev: { id: -1, pts: 0, got: 0 }, skins: [0], skin: 0, rec: {}, relief: -1, shift: 0, log: {}, ...(save.m || {}) };
  if (m.vaults) m.coins += m.vaults * RULES.bonus; delete m.vaults;   // cofres guardados de versões antigas viram moedas
  const log = (k) => { m.log[k] = (m.log[k] || 0) + 1; };
  // Dia no relógio do aparelho; `shift` é o avanço do painel de teste.
  const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) + m.shift;
  function refresh() {
    const d = today(), id = Math.floor(d / RULES.eventDays);
    if (m.day !== d) { m.day = d; m.prog = [0, 0, 0]; m.paid = [0, 0, 0]; }
    if (m.ev.id !== id) m.ev = { id, pts: 0, got: 0 };
  }
  const missions = () => { refresh(); return MISSIONS.map((L, i) => ({ ...L[(m.day * 7 + i * 5 + Math.floor(m.day / 3)) % L.length], i, at: m.prog[i], done: !!m.paid[i], pay: PAY[i] })); };
  const event = () => { refresh(); const e = EVENTS[m.ev.id % EVENTS.length]; return { ...e, pts: m.ev.pts, got: m.ev.got, marks: MARKS, next: MARKS[m.ev.got], left: RULES.eventDays - (m.day % RULES.eventDays) }; };
  const spend = (n) => { if (m.coins < n) return false; m.coins -= n; persist(); return true; };
  const giftAt = (n) => RULES.streakGift.includes(n) || (n > 7 && n % 5 === 0);
  const nextGift = () => { let n = m.streak + 1; while (!giftAt(n)) n++; return n; };

  // Fecha uma fase e alimenta todas as barras de uma vez. r: won, caught, boss, phase, key, act, mega, mult, uses, score, x, guard, extra (moedas dos jackpots e dos baldes).
  function finish(r) {
    refresh();
    const out = { from: m.coins, notes: [], bars: [] }, give = (n) => { m.coins += n; };
    // Sequência
    const was = m.streak;
    if (r.won) { m.streak++; m.best = Math.max(m.best, m.streak); if (giftAt(m.streak)) { give(RULES.bonus); out.notes.push(`${m.streak} vitórias seguidas: +${RULES.bonus} moedas`); } } else if (!r.guard) m.streak = 0;
    out.streak = { was, now: m.streak, kept: !r.won && r.guard };
    // Moedas
    const bonus = r.won ? Math.min(RULES.streakMax, was) * RULES.streakCoins : 0, base = r.won ? RULES.win(r.phase, r.boss) + r.extra : r.act * RULES.lose;
    out.base = base; out.bonus = bonus; out.x = r.won ? r.x : 1; out.coins = Math.round(base * (1 + bonus) * out.x); m.coins += out.coins;
    const pig = m.pig; m.pig = Math.min(RULES.pigCap, m.pig + Math.round(out.coins * RULES.pigRate)); out.pig = m.pig - pig; if (m.pig === RULES.pigCap && pig < m.pig) out.notes.push('O cofrinho encheu');
    // Missões
    r.streak = m.streak; const before = missions();
    before.forEach((q) => {
      if (q.done) return;
      const v = q.f(r); m.prog[q.i] = Math.min(q.n, q.max ? Math.max(q.at, v) : q.at + v);
      if (m.prog[q.i] >= q.n) { m.paid[q.i] = 1; give(q.pay); out.notes.push(`Missão cumprida: +${q.pay} moedas`); }
      if (m.prog[q.i] > q.at) out.bars.push({ name: q.t, a: q.at / q.n, b: m.prog[q.i] / q.n, txt: m.paid[q.i] ? 'Feito' : q.n > 999 ? `${Math.floor(m.prog[q.i] / 1000)}/${q.n / 1000} mil` : `${m.prog[q.i]}/${q.n}` });
    });
    if (before.some((q) => !q.done) && m.paid.every(Boolean)) { give(RULES.bonus); out.notes.push(`Três missões do dia: +${RULES.bonus} moedas`); }
    // Evento
    const e = EVENTS[m.ev.id % EVENTS.length], add = e.pts(r) * r.x, ptsWas = m.ev.pts, floor = m.ev.got ? MARKS[m.ev.got - 1].at : 0, goal = MARKS[m.ev.got];
    m.ev.pts += add;
    while (m.ev.got < MARKS.length && m.ev.pts >= MARKS[m.ev.got].at) {
      const k = MARKS[m.ev.got++];
      if (k.skin && !m.skins.includes(e.skin)) { m.skins.push(e.skin); out.notes.push(`${e.name}: bola ${SKINS[e.skin].name} liberada`); }
      else { give(k.coins); out.notes.push(`${e.name}: +${k.coins} moedas`); }
    }
    if (add && goal) out.bars.unshift({ name: e.name, a: (ptsWas - floor) / (goal.at - floor), b: Math.min(1, (m.ev.pts - floor) / (goal.at - floor)), txt: `${m.ev.pts}/${goal.at}` });
    // Alívio: quem perde e fica sem saldo para a bola extra recebe o bônus, uma vez por dia.
    if (!r.won && m.coins < RULES.extraBall && m.relief !== m.day) { m.relief = m.day; give(RULES.bonus); out.notes.push(`Reforço do dia: +${RULES.bonus} moedas`); }
    // Recorde
    out.record = r.score > (m.rec[r.key] || 0) && !!m.rec[r.key]; m.rec[r.key] = Math.max(m.rec[r.key] || 0, r.score);
    out.to = m.coins; persist(); return out;
  }

  function breakPig() { const n = m.pig; m.pig = 0; m.coins += n; log('cofrinho'); persist(); return n; }

  return { m, RULES, SKINS, EVENTS, refresh, today, missions, event, spend, nextGift, finish, breakPig, log, persist };
};
