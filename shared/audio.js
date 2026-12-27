// Procedural Magical Web Audio & Haptics Engine (Zero external assets, 100% offline)
window.MagicAudio = (() => {
  let ctx = null;
  let muted = localStorage.getItem('magic_arcade_muted') === '1';

  const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration = 0.14, type = 'sine', vol = 0.16, delay = 0, freqEnd = null) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function haptic(pattern = 15) {
    if (muted) return;
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  }

  return {
    unlock() {
      ensureCtx();
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      localStorage.setItem('magic_arcade_muted', muted ? '1' : '0');
      if (!muted) {
        ensureCtx();
        this.tap();
      }
      return muted;
    },
    haptic,
    tap() {
      tone(620, 0.07, 'triangle', 0.12, 0, 780);
      haptic(10);
    },
    place() {
      tone(523.25, 0.11, 'sine', 0.15, 0, 659.25);
      tone(1046.5, 0.12, 'triangle', 0.08, 0.04);
      haptic(18);
    },
    tick() {
      tone(340, 0.06, 'triangle', 0.09, 0, 290);
    },
    pegHit(combo = 0) {
      const idx = Math.min(SCALE.length - 1, Math.max(0, combo));
      const f = SCALE[idx];
      tone(f, 0.18, 'sine', 0.18, 0);
      tone(f * 2, 0.12, 'triangle', 0.07, 0.015);
      haptic(14);
    },
    burst() {
      tone(440, 0.16, 'triangle', 0.15, 0, 740);
      tone(660, 0.18, 'sine', 0.12, 0.04, 990);
      haptic([20, 30, 25]);
    },
    seal(size = 3) {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      const count = Math.min(notes.length, Math.max(4, size + 1));
      for (let i = 0; i < count; i++) {
        tone(notes[i], 0.32, 'triangle', 0.15, i * 0.055);
        tone(notes[i] * 1.5, 0.22, 'sine', 0.06, i * 0.055 + 0.02);
      }
      haptic([25, 25, 45]);
    },
    jackpot() {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      fanfare.forEach((f, i) => {
        tone(f, 0.42, 'triangle', 0.17, i * 0.06);
        tone(f * 2, 0.2, 'sine', 0.06, i * 0.06 + 0.03);
      });
      // Golden coin shower chimes
      for (let i = 0; i < 5; i++) {
        tone(1760 + i * 160, 0.14, 'sine', 0.09, 0.36 + i * 0.07, 2200 + i * 160);
      }
      haptic([30, 35, 30, 35, 70]);
    },
    coin() {
      tone(1318.5, 0.09, 'sine', 0.12, 0, 1760);
      haptic(12);
    },
    upgrade() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.25, 'sine', 0.14, i * 0.07);
      });
      haptic([18, 25, 30]);
    },
    hurt() {
      tone(240, 0.22, 'sawtooth', 0.11, 0, 110);
      tone(180, 0.24, 'triangle', 0.12, 0.04, 90);
      haptic([45, 30, 45]);
    },
    gameover() {
      [440, 392, 349.23, 293.66].forEach((f, i) => {
        tone(f, 0.28, 'triangle', 0.13, i * 0.11);
      });
      haptic([60, 40, 80]);
    }
  };
})();
