window.BottleSort = window.BottleSort || {};

window.BottleSort.Daily = (function () {
  const DAILY_KEY = "bottle_sort_daily_v1";

  function getDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getYesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return getDateKey(d);
  }

  function getFormattedDate(date = new Date()) {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  // Deterministic PRNG (Mulberry32) seeded from date string
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seededShuffle(arr, seedStr) {
    const rand = mulberry32(hashSeed(seedStr));
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getDailyCount(date = new Date()) {
    const rand = mulberry32(hashSeed(`count-${getDateKey(date)}`));
    return 6 + Math.floor(rand() * 3); // 6, 7, or 8 bottles
  }

  function getDailyOrder(ids) {
    return seededShuffle(ids, `secret-${getDateKey()}`);
  }

  function getDailyTray(ids, secretOrder) {
    let attempt = 0;
    let tray = seededShuffle(ids, `tray-${getDateKey()}-${attempt}`);
    while (tray.every((v, i) => v === secretOrder[i])) {
      attempt++;
      tray = seededShuffle(ids, `tray-${getDateKey()}-${attempt}`);
    }
    return tray;
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(DAILY_KEY);
      return raw ? JSON.parse(raw) : { streak: 0, bestStreak: 0, lastDate: null, completed: {} };
    } catch {
      return { streak: 0, bestStreak: 0, lastDate: null, completed: {} };
    }
  }

  function saveData(data) {
    try {
      localStorage.setItem(DAILY_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getStats() {
    const data = loadData();
    const today = getDateKey();
    const yesterday = getYesterdayKey();
    const activeStreak =
      data.lastDate === today || data.lastDate === yesterday ? data.streak : 0;

    return {
      streak: activeStreak,
      bestStreak: data.bestStreak || 0,
      completedToday: Boolean(data.completed[today]),
      todayResult: data.completed[today] || null
    };
  }

  function recordWin(moves, seconds, stars) {
    const data = loadData();
    const today = getDateKey();
    const yesterday = getYesterdayKey();

    if (data.completed[today]) {
      return {
        streak: data.streak,
        bestStreak: data.bestStreak,
        alreadyDone: true
      };
    }

    data.streak = data.lastDate === yesterday ? data.streak + 1 : 1;
    data.bestStreak = Math.max(data.bestStreak || 0, data.streak);
    data.lastDate = today;
    data.completed[today] = { moves, seconds, stars };
    saveData(data);

    return {
      streak: data.streak,
      bestStreak: data.bestStreak,
      alreadyDone: false
    };
  }

  return {
    getDateKey,
    getFormattedDate,
    getDailyCount,
    getDailyOrder,
    getDailyTray,
    getStats,
    recordWin
  };
})();