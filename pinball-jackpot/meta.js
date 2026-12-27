// Progresso fora da mesa: moedas, risco, sequência, missões, evento e cofrinho.
// Só regras, sem tela. Tudo é local e gratuito: nenhuma fase depende de moeda, e moeda não compra prêmio sorteado.
window.Meta = (save, persist) => {
  const RULES = {
    start: 200,                         // moedas iniciais
    win: (phase, boss) => (boss ? 160 : 60 + phase * 10),
    lose: 15,                           // consolo por cofre aberto numa derrota
    bets: [{ x: 1, cost: 0 }, { x: 2, cost: 110 }, { x: 5, cost: 420 }],
    streakCoins: 0.1, streakMax: 3,     // +10% de moedas por vitória seguida, até +30%
    streakFill: [0, 0.12, 0.24, 0.35],  // quanto o primeiro cofre já começa cheio
    streakGift: [3, 5, 7],              // vitórias seguidas que dão Cofre Secreto (depois, a cada 5)
    extraBall: 120, guard: (n) => 40 + n * 40,   // preço da bola extra e de só guardar a sequência (sobe com ela)
    pigCap: 1000, pigMin: 300, pigRate: 0.35, pigPrice: 'R$ 4,90',
    vault: [{ id: 'bronze', name: 'Bronze', coins: 40 }, { id: 'prata', name: 'Prata', coins: 100 }, { id: 'ouro', name: 'Ouro', coins: 250 }],
    eventDays: 3
  };
  const EVENTS = [
    { name: 'Febre do Cofre', how: 'Cada cofre aberto vale 3 pontos. Com Mega Jackpot, 5.', pts: (r) => (r.act - r.mega) * 3 + r.mega * 5, skin: 7 },
    { name: 'Caçada às Cartas', how: 'Fase vencida vale 3 pontos. Carta ganha, mais 6.', pts: (r) => (r.won ? 3 : 0) + (r.caught ? 6 : 0), skin: 8 },
    { name: 'Mãos Rápidas', how: 'Cada uso da ação vale 1 ponto, até 12 por fase.', pts: (r) => Math.min(12, r.uses), skin: 9 }
  ];
  const MARKS = [{ at: 15, coins: 80 }, { at: 45, vault: 1 }, { at: 90, coins: 200 }, { at: 160, vault: 1 }, { at: 260, skin: true, coins: 400 }];
  // Três por dia: uma fácil, uma média e uma difícil.
  const MISSIONS = [
    [{ t: 'Vença 2 fases', n: 2, f: (r) => +r.won }, { t: 'Abra 4 cofres', n: 4, f: (r) => r.act }, { t: 'Use a ação 20 vezes', n: 20, f: (r) => r.uses }],
    [{ t: 'Ganhe 2 cartas', n: 2, f: (r) => +r.caught }, { t: 'Chegue ao combo x4', n: 4, f: (r) => r.mult, max: true }, { t: 'Some 150 mil pontos', n: 150000, f: (r) => r.score }],
    [{ t: 'Vença 3 fases seguidas', n: 3, f: (r) => r.streak, max: true }, { t: 'Faça 3 Mega Jackpots', n: 3, f: (r) => r.mega }, { t: 'Vença uma fase com risco', n: 1, f: (r) => +(r.won && r.bet > 1) }]
  ];
  const PAY = [40, 60, 90];
  // Bolas: só aparência. As três últimas vêm dos eventos.
  const SKINS = [
    { name: 'Prata', price: 0, main: '#ffffff', shade: '#aebcd8', trail: '#ffffff' }, { name: 'Rubi', price: 400, main: '#ff6f8e', shade: '#c2143f', trail: '#ff8fa8' },
    { name: 'Esmeralda', price: 900, main: '#5cf0a0', shade: '#0c8f43', trail: '#7dffb0' }, { name: 'Safira', price: 1800, main: '#6ad4ff', shade: '#1466c8', trail: '#8fe0ff' },
    { name: 'Bola 8', price: 3000, main: '#3a2a55', shade: '#120620', trail: '#d9c8ff', kind: 'eight', rim: '#ffffff' }, { name: 'Ficha', price: 4500, main: '#ffffff', shade: '#ffffff', trail: '#ff8fa8', kind: 'chip' },
    { name: 'Arco-íris', price: 7000, main: '#ffffff', shade: '#ffffff', trail: '#ffffff', kind: 'rainbow' },
    { name: 'Moeda antiga', ev: 0, main: '#e8b07a', shade: '#8a4a1a', trail: '#e8b07a', kind: 'ring' }, { name: 'Tigre branco', ev: 1, main: '#ffffff', shade: '#e4dcf0', trail: '#ffffff', kind: 'tiger' },
    { name: 'Néon', ev: 2, main: '#20e0ff', shade: '#ff3dc8', trail: '#20e0ff', rim: '#ff3dc8', kind: 'ring' }
  ];

  const m = save.m = { coins: RULES.start, bet: 1, streak: 0, best: 0, vaults: 0, pig: 0, day: -1, prog: [0, 0, 0], paid: [0, 0, 0], ev: { id: -1, pts: 0, got: 0 }, skins: [0], skin: 0, rec: {}, relief: -1, shift: 0, log: {}, ...(save.m || {}) };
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
  const betOf = (x) => RULES.bets.find((b) => b.x === x);
  // O risco é cobrado ao começar. Sem saldo, a fase começa em x1, que é sempre grátis.
  function stake() { if (m.coins < betOf(m.bet).cost) m.bet = 1; m.coins -= betOf(m.bet).cost; log(`risco${m.bet}`); persist(); return m.bet; }
  const refund = (x) => { m.coins += betOf(x).cost; persist(); };
  const spend = (n) => { if (m.coins < n) return false; m.coins -= n; persist(); return true; };
  const giftAt = (n) => RULES.streakGift.includes(n) || (n > 7 && n % 5 === 0);
  const nextGift = () => { let n = m.streak + 1; while (!giftAt(n)) n++; return n; };

  // Fecha uma fase e alimenta todas as barras de uma vez. r: won, caught, boss, phase, key, act, mega, mult, uses, score, bet, guard.
  function finish(r) {
    refresh();
    const out = { from: m.coins, notes: [], bars: [], vaults: 0 }, give = (q) => { if (q.coins) m.coins += q.coins; if (q.vault) { m.vaults += q.vault; out.vaults += q.vault; } };
    // Sequência
    const was = m.streak;
    if (r.won) { m.streak++; m.best = Math.max(m.best, m.streak); if (giftAt(m.streak)) { give({ vault: 1 }); out.notes.push(`${m.streak} vitórias seguidas: Cofre Secreto`); } } else if (!r.guard) m.streak = 0;
    out.streak = { was, now: m.streak, kept: !r.won && r.guard };
    // Moedas
    const bonus = r.won ? Math.min(RULES.streakMax, was) * RULES.streakCoins : 0, base = r.won ? RULES.win(r.phase, r.boss) + r.mega * 10 : r.act * RULES.lose;
    out.base = base; out.bonus = bonus; out.bet = r.won ? r.bet : 1; out.coins = Math.round(base * (1 + bonus) * out.bet); m.coins += out.coins;
    const pig = m.pig; m.pig = Math.min(RULES.pigCap, m.pig + Math.round(out.coins * RULES.pigRate)); out.pig = m.pig - pig; if (m.pig === RULES.pigCap && pig < m.pig) out.notes.push('O cofrinho encheu');
    // Missões
    r.streak = m.streak; const before = missions();
    before.forEach((q) => {
      if (q.done) return;
      const v = q.f(r); m.prog[q.i] = Math.min(q.n, q.max ? Math.max(q.at, v) : q.at + v);
      if (m.prog[q.i] >= q.n) { m.paid[q.i] = 1; give({ coins: q.pay }); out.notes.push(`Missão cumprida: +${q.pay} moedas`); }
      if (m.prog[q.i] > q.at) out.bars.push({ name: q.t, a: q.at / q.n, b: m.prog[q.i] / q.n, txt: m.paid[q.i] ? 'Feito' : q.n > 999 ? `${Math.floor(m.prog[q.i] / 1000)}/${q.n / 1000} mil` : `${m.prog[q.i]}/${q.n}` });
    });
    if (before.some((q) => !q.done) && m.paid.every(Boolean)) { give({ vault: 1 }); out.notes.push('Três missões do dia: Cofre Secreto'); }
    // Evento
    const e = EVENTS[m.ev.id % EVENTS.length], add = e.pts(r) * r.bet, ptsWas = m.ev.pts, floor = m.ev.got ? MARKS[m.ev.got - 1].at : 0, goal = MARKS[m.ev.got];
    m.ev.pts += add;
    while (m.ev.got < MARKS.length && m.ev.pts >= MARKS[m.ev.got].at) {
      const k = MARKS[m.ev.got++];
      if (k.skin && !m.skins.includes(e.skin)) { m.skins.push(e.skin); out.notes.push(`${e.name}: bola ${SKINS[e.skin].name} liberada`); }
      else { give(k); out.notes.push(`${e.name}: ${k.vault ? 'Cofre Secreto' : `+${k.coins} moedas`}`); }
    }
    if (add && goal) out.bars.unshift({ name: e.name, a: (ptsWas - floor) / (goal.at - floor), b: Math.min(1, (m.ev.pts - floor) / (goal.at - floor)), txt: `${m.ev.pts}/${goal.at}` });
    // Alívio: quem perde e fica sem saldo para arriscar recebe um cofre, uma vez por dia.
    if (!r.won && m.coins < RULES.bets[1].cost && m.relief !== m.day) { m.relief = m.day; give({ vault: 1 }); out.notes.push('Reforço do dia: Cofre Secreto'); }
    // Recorde
    out.record = r.score > (m.rec[r.key] || 0) && !!m.rec[r.key]; m.rec[r.key] = Math.max(m.rec[r.key] || 0, r.score);
    out.to = m.coins; persist(); return out;
  }

  // Cofre Secreto: nove portas com três símbolos de cada, embaralhadas antes do primeiro toque.
  // O primeiro trio decide, então os três prêmios têm a mesma chance e a quase-vitória é real.
  function dealVault() { if (!m.vaults) return null; m.vaults--; persist(); const d = [0, 0, 0, 1, 1, 1, 2, 2, 2]; for (let i = 8; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; }
  function payVault(k) { m.coins += RULES.vault[k].coins; log(`cofre_${RULES.vault[k].id}`); persist(); return RULES.vault[k]; }
  function breakPig() { const n = m.pig; m.pig = 0; m.coins += n; log('cofrinho'); persist(); return n; }
  function buySkin(i) { if (m.skins.includes(i)) { m.skin = i; persist(); return true; } const q = SKINS[i]; if (q.ev != null || !spend(q.price)) return false; m.skins.push(i); m.skin = i; log('bolas'); persist(); return true; }

  return { m, RULES, SKINS, EVENTS, refresh, today, missions, event, stake, refund, spend, nextGift, finish, dealVault, payVault, breakPig, buySkin, log };
};
