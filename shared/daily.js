// Offline Deterministic Daily Seed & Local Storage Helper
window.MagicDaily = (() => {
  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seedStr) {
    let a = hashString(String(seedStr));
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getBest(gameId) {
    return parseInt(localStorage.getItem(`best_${gameId}`) || '0', 10);
  }

  function saveBest(gameId, score) {
    const prev = getBest(gameId);
    const val = Math.floor(score);
    if (val > prev) {
      localStorage.setItem(`best_${gameId}`, String(val));
      return true;
    }
    return false;
  }

  function getDailyScore(gameId) {
    const key = `daily_${gameId}_${getTodayKey()}`;
    return parseInt(localStorage.getItem(key) || '0', 10);
  }

  function saveDailyScore(gameId, score) {
    const today = getTodayKey();
    const key = `daily_${gameId}_${today}`;
    const prev = getDailyScore(gameId);
    const val = Math.floor(score);
    if (val > prev) {
      localStorage.setItem(key, String(val));
    }
    // Update streak
    const lastDay = localStorage.getItem(`streak_last_${gameId}`);
    let streak = parseInt(localStorage.getItem(`streak_val_${gameId}`) || '0', 10);
    if (lastDay !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
      streak = lastDay === yKey ? streak + 1 : 1;
      localStorage.setItem(`streak_last_${gameId}`, today);
      localStorage.setItem(`streak_val_${gameId}`, String(streak));
    }
    return val > prev;
  }

  function getStreak(gameId) {
    return parseInt(localStorage.getItem(`streak_val_${gameId}`) || '0', 10);
  }

  async function shareResult(text) {
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return 'shared';
      }
    } catch (_) {}
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch (_) {
      return 'failed';
    }
  }

  return {
    getTodayKey,
    createRng,
    getBest,
    saveBest,
    getDailyScore,
    saveDailyScore,
    getStreak,
    shareResult
  };
})();
