// Som e vibração do protótipo. Estende o MagicAudio (compartilhado com os outros jogos) sem alterá-lo.
// Cada recompensa tem uma família: batida, moeda, joia, carta. A nota sobe com a sequência e varia um pouco para não cansar.
window.Sfx = (() => {
  const base = window.MagicAudio;
  let ctx = null, out = null, noise = null, lastBuzz = 0, coins = 0, lastCoin = 0;
  const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];   // pentatônica
  const note = (i, root = 523.25) => root * 2 ** (NOTES[Math.max(0, Math.min(NOTES.length - 1, Math.floor(i)))] / 12);
  const vary = (k) => 1 + (Math.random() - 0.5) * 2 * k;
  function on() {
    if (base.isMuted()) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); out = ctx.createWaveShaper(); out.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.4) * 0.8); out.connect(ctx.destination);   // teto suave: não estoura quando tudo toca junto
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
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
    ...base, isMuted: () => base.isMuted(), toggleMute: () => base.toggleMute(), unlock() { base.unlock(); on(); }, haptic: buzz,
    pegHit(n = 0) { tone(note(n) * vary(0.012), 0.16, 'sine', 0.12); tone(note(n) * 2, 0.09, 'triangle', 0.05, 0.01); tone(190 * vary(0.05), 0.06, 'sine', 0.08, 0, 90); buzz(10); },
    bump(n = 0) { hiss(0.05, 1900 * vary(0.05), 0.2); tone(260 * vary(0.05), 0.12, 'triangle', 0.22, 0, 120); tone(note(n) * vary(0.012), 0.14, 'sine', 0.12, 0.01); buzz(16); },
    coin() { const t = performance.now(); coins = t - lastCoin < 500 ? Math.min(10, coins + 1) : 0; lastCoin = t; const f = note(coins, 987.77) * vary(0.008); tone(f, 0.06, 'square', 0.045); tone(f * 1.335, 0.2, 'square', 0.04, 0.055); buzz(8); },
    gem(n = 0) { const f = note(n, 1174.66) * vary(0.01); tone(f, 0.28, 'sine', 0.12); tone(f * 2.76, 0.16, 'sine', 0.035, 0.008); buzz(12); },
    card() { hiss(0.18, 700, 0.18, 0, 3200); [0, 4, 7, 12].forEach((k, i) => tone(392 * 2 ** (k / 12), 0.3, 'triangle', 0.11, 0.1 + i * 0.05)); buzz([12, 40, 24]); },
    tension(n) { for (let i = 0; i < 3; i++) tone(220 * 2 ** ((n * 2 + i) / 12), 0.12, 'triangle', 0.1, i * 0.09); buzz(12); },
    count(k) { tone(700 + k * 700, 0.035, 'square', 0.025); }
  };
})();
