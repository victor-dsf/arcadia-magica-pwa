// Som e vibração do protótipo. Estende o MagicAudio (compartilhado com os outros jogos) sem alterá-lo.
// Cada recompensa tem uma família: batida, moeda, joia, carta. A nota sobe com a sequência e varia um pouco para não cansar.
window.Sfx = (() => {
  const base = window.MagicAudio;
  // Preferências de som deste aparelho. Zerar o progresso não mexe nelas.
  const KEY = 'pinball_diamantes_som', set = { music: true, mv: 0.5, fv: 0.8 };
  try { Object.assign(set, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) {}
  let ctx = null, out = null, song = null, songGain = null, noise = null, lastBuzz = 0, lastSmash = 0, lastTable = 0, coins = 0, lastCoin = 0;
  const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];   // pentatônica
  const note = (i, root = 523.25) => root * 2 ** (NOTES[Math.max(0, Math.min(NOTES.length - 1, Math.floor(i)))] / 12);
  const FAN = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
  const vary = (k) => 1 + (Math.random() - 0.5) * 2 * k;
  let master = null;
  const loud = (v) => v * v * 1.5;   // o ouvido percebe volume em curva
  function open() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); out = ctx.createWaveShaper(); out.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.4) * 0.8); master = ctx.createGain(); master.gain.value = loud(set.fv); out.connect(master); master.connect(ctx.destination);   // teto suave: não estoura quando tudo toca junto
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  const on = () => (base.isMuted() || !set.fv ? null : open());
  // Música de fundo: uma faixa em repetição. Só começa depois do primeiro toque, como os navegadores exigem.
  // O arquivo é lido inteiro uma vez: assim também toca sem internet.
  let loading = false;
  function play() {
    if (!set.music || document.hidden) { song?.pause(); return; }
    if (song) { if (song.paused && open()) song.play().catch(() => {}); return; }
    if (loading) return; loading = true;
    fetch('./musica.mp3').then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => {
      const c = open(); if (!c) return; song = new Audio(URL.createObjectURL(b.type ? b : new Blob([b], { type: 'audio/mpeg' }))); song.loop = true;
      songGain = c.createGain(); songGain.gain.value = 0.0001; c.createMediaElementSource(song).connect(songGain); songGain.connect(c.destination); level(1.2); play();
    }).catch(() => {}).finally(() => { loading = false; });
  }
  const level = (t = 0.05) => { if (songGain) songGain.gain.setTargetAtTime(set.mv * set.mv * 0.9, ctx.currentTime, t / 3); };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (_) {} };
  document.addEventListener('visibilitychange', play);
  for (const e of ['pointerup', 'keydown']) addEventListener(e, () => { if (!song || song.paused) play(); });
  function tone(f, dur, type, vol, delay = 0, end = 0) {
    const c = on(); if (!c) return; const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (end) o.frequency.exponentialRampToValueAtTime(end, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  function hiss(dur, freq, vol, delay = 0, end = 0) {
    const c = on(); if (!c) return; const t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); if (end) f.frequency.exponentialRampToValueAtTime(end, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur);
  }
  const buzz = (p) => { const n = performance.now(); if (n - lastBuzz < 60) return; lastBuzz = n; base.haptic(p); };
  return {
    ...base, isMuted: () => base.isMuted(), unlock() { on(); play(); }, haptic: buzz, set,
    toggleMute() { const off = base.toggleMute.call({ tap() {} }); if (!off) this.tap(); return off; },
    toggleMusic() { set.music = !set.music; keep(); play(); return set.music; },
    volume(k, v) { set[k] = Math.max(0, Math.min(1, v)); if (k === 'mv') level(); else if (master) master.gain.value = loud(set.fv); keep(); },
    playing: () => !!song && !song.paused,
    // Os sons herdados tocam por aqui para obedecer ao volume dos efeitos.
    tap() { tone(620, 0.07, 'triangle', 0.12, 0, 780); buzz(10); }, tick() { tone(340, 0.06, 'triangle', 0.09, 0, 290); },
    place() { tone(523.25, 0.11, 'sine', 0.15, 0, 659.25); tone(1046.5, 0.12, 'triangle', 0.08, 0.04); buzz(18); },
    burst() { tone(440, 0.16, 'triangle', 0.15, 0, 740); tone(660, 0.18, 'sine', 0.12, 0.04, 990); buzz([20, 30, 25]); },
    seal(n = 3) { FAN.slice(0, Math.max(4, n + 1)).forEach((f, i) => { tone(f, 0.32, 'triangle', 0.15, i * 0.055); tone(f * 1.5, 0.22, 'sine', 0.06, i * 0.055 + 0.02); }); buzz([25, 25, 45]); },
    jackpot() { FAN.forEach((f, i) => { tone(f, 0.42, 'triangle', 0.17, i * 0.06); tone(f * 2, 0.2, 'sine', 0.06, i * 0.06 + 0.03); }); for (let i = 0; i < 5; i++) tone(1760 + i * 160, 0.14, 'sine', 0.09, 0.36 + i * 0.07, 2200 + i * 160); buzz([30, 35, 30, 35, 70]); },
    upgrade() { FAN.slice(0, 4).forEach((f, i) => tone(f, 0.25, 'sine', 0.14, i * 0.07)); buzz([18, 25, 30]); },
    hurt() { tone(240, 0.22, 'sawtooth', 0.11, 0, 110); tone(180, 0.24, 'triangle', 0.12, 0.04, 90); buzz([45, 30, 45]); },
    gameover() { [440, 392, 349.23, 293.66].forEach((f, i) => tone(f, 0.28, 'triangle', 0.13, i * 0.11)); buzz([60, 40, 80]); },
    pegHit(n = 0) { tone(note(n) * vary(0.012), 0.16, 'sine', 0.12); tone(note(n) * 2, 0.09, 'triangle', 0.05, 0.01); tone(190 * vary(0.05), 0.06, 'sine', 0.08, 0, 90); buzz(10); },
    bump(n = 0) { hiss(0.05, 1900 * vary(0.05), 0.2); tone(260 * vary(0.05), 0.12, 'triangle', 0.22, 0, 120); tone(note(n) * vary(0.012), 0.14, 'sine', 0.12, 0.01); buzz(16); },
    coin() { const t = performance.now(); coins = t - lastCoin < 500 ? Math.min(10, coins + 1) : 0; lastCoin = t; const f = note(coins, 987.77) * vary(0.008); tone(f, 0.06, 'square', 0.045); tone(f * 1.335, 0.2, 'square', 0.04, 0.055); buzz(8); },
    gem(n = 0) { const f = note(n, 1174.66) * vary(0.01); tone(f, 0.28, 'sine', 0.12); tone(f * 2.76, 0.16, 'sine', 0.035, 0.008); buzz(12); },
    card() { hiss(0.18, 700, 0.18, 0, 3200); [0, 4, 7, 12].forEach((k, i) => tone(392 * 2 ** (k / 12), 0.3, 'triangle', 0.11, 0.1 + i * 0.05)); buzz([12, 40, 24]); },
    tension(n) { for (let i = 0; i < 3; i++) tone(220 * 2 ** ((n * 2 + i) / 12), 0.12, 'triangle', 0.1, i * 0.09); buzz(12); },
    // Peças da mesa: rebatedor, alvo, rampa, buraco, catraca, faixa, porta e pino.
    table(k) {
      const t = performance.now(); if (t - lastTable < 40) return; lastTable = t;
      if (k === 'bump') { tone(260 * vary(0.08), 0.09, 'square', 0.09, 0, 120); hiss(0.03, 1900, 0.16); buzz(12); }
      if (k === 'target') { tone(740, 0.07, 'triangle', 0.16, 0, 520); hiss(0.03, 2400, 0.14); buzz(12); }
      if (k === 'ramp') { tone(300, 0.5, 'triangle', 0.12, 0, 920); buzz(16); }
      if (k === 'hole') { tone(520, 0.35, 'sine', 0.2, 0, 130); buzz(20); }
      if (k === 'out') { tone(180, 0.18, 'sine', 0.2, 0, 640); buzz(14); }
      if (k === 'spin') tone(1180 * vary(0.03), 0.03, 'square', 0.035);
      if (k === 'lane') { tone(note(4), 0.14, 'triangle', 0.13); buzz(8); }
      if (k === 'gate') [0, 1, 2].forEach((i) => tone(note(i * 2), 0.16, 'triangle', 0.12, i * 0.08));
      if (k === 'door') tone(190, 0.08, 'square', 0.05, 0, 120);
      if (k === 'pin') tone(980 * vary(0.06), 0.04, 'triangle', 0.06);
    },
    // Cada material quebra com um som próprio. Batida que só racha soa mais curta e seca.
    smash(kind, broke, n = 1) {
      const t = performance.now(); if (t - lastSmash < 32) return; lastSmash = t; const k = Math.min(9, n - 1);
      if (kind === 'steel') { tone(1560 * vary(0.02), 0.16, 'triangle', 0.07); tone(2340, 0.1, 'sine', 0.04); buzz(8); return; }
      if (kind === 'key') { [0, 1, 2].forEach((i) => tone(note(i * 2 + 3, 784), 0.18, 'triangle', 0.1, i * 0.07)); buzz([10, 30, 18]); return; }
      if (kind === 'bomb') { hiss(0.28, 420, 0.5, 0, 90); tone(120, 0.3, 'sine', 0.35, 0, 42); buzz([24, 20, 40]); return; }
      if (kind === 'bolha') { tone(420 * vary(0.12) + k * 45, 0.07, 'sine', 0.2, 0, 1150 + k * 60); buzz(8); return; }
      if (kind === 'bloco') { hiss(0.04, 1500 * vary(0.1), 0.22); tone((230 + k * 22) * vary(0.05), 0.08, 'square', 0.06, 0, 130); tone(note(k), 0.1, 'triangle', 0.07, 0.015); buzz(12); return; }
      if (kind === 'pedra') { hiss(broke ? 0.13 : 0.05, broke ? 760 : 1700, broke ? 0.4 : 0.22, 0, broke ? 240 : 0); tone(150 * vary(0.08), 0.1, 'triangle', broke ? 0.24 : 0.1, 0, 70); if (broke) tone(note(k), 0.1, 'sine', 0.06, 0.02); buzz(broke ? 18 : 8); return; }
      if (kind === 'vidro') { hiss(broke ? 0.16 : 0.04, 5200, broke ? 0.2 : 0.12); for (let i = 0; i < (broke ? 3 : 1); i++) tone((1900 + Math.random() * 1500), 0.14, 'sine', 0.06, i * 0.03); buzz(broke ? 16 : 8); return; }
      hiss(broke ? 0.09 : 0.03, 2600, broke ? 0.26 : 0.14); tone((broke ? 620 : 880) * vary(0.04), 0.12, 'triangle', 0.13, 0, broke ? 300 : 0); if (broke) tone(1318, 0.16, 'square', 0.03, 0.05); buzz(broke ? 16 : 10);
    },
    // Canhão: estouro grave e assobio subindo. Estrela: acorde que cresce. Fuga: queda curta.
    cannon() { hiss(0.3, 300, 0.6, 0, 80); tone(150, 0.32, 'sine', 0.42, 0, 38); tone(420, 0.45, 'triangle', 0.1, 0.05, 1500); buzz([30, 20, 45]); },
    star(n) { [0, 4, 7, 12, 16].slice(0, n + 2).forEach((k, i) => tone(523 * 2 ** ((k + n * 2) / 12), 0.3, 'triangle', 0.13, i * 0.07)); buzz([14, 30, 24]); },
    comboUp(m = 2) { const root = 523.25 * 2 ** ((Math.min(5, m) - 2) * 2 / 12); [0, 4, 7, 12].forEach((k, i) => tone(root * 2 ** (k / 12), 0.18, 'triangle', 0.11, i * 0.04)); buzz(14); },
    flipHit() { tone(210 * vary(0.06), 0.065, 'triangle', 0.15, 0, 95); tone(980 * vary(0.05), 0.045, 'sine', 0.055, 0.005); buzz(8); },
    bad() { [0, 1, 2].forEach((i) => tone(440 / (1 + i * 0.22), 0.2, 'triangle', 0.13, i * 0.13)); buzz(24); },
    boom() { hiss(0.5, 260, 0.6, 0, 60); tone(110, 0.5, 'sine', 0.45, 0, 32); for (let i = 0; i < 10; i++) tone(note(i % 11, 1046.5), 0.16, 'square', 0.035, 0.45 + i * 0.07); buzz([40, 30, 60, 30, 90]); },
    count(k) { tone(700 + k * 700, 0.035, 'square', 0.025); }
  };
})();
