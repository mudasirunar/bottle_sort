window.BottleSort = window.BottleSort || {};

window.BottleSort.Storage = (function () {
  const { STORAGE_KEYS, DEFAULT_SETTINGS, resolveDifficulty } = window.BottleSort.Config;
  const LUCKY_KEY = "bottle_sort_lucky_wins_v1";
  const GUIDE_KEY = "bottle_sort_guide_seen_v1";

  function getSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getScores() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SCORES);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function getBestScore(difficultyKey) {
    return getScores()[difficultyKey] || null;
  }

  function saveBestScore(difficultyKey, moves, seconds) {
    const scores = getScores();
    const current = scores[difficultyKey];
    const isNewBest =
      !current ||
      moves < current.moves ||
      (moves === current.moves && seconds < current.seconds);

    if (isNewBest) {
      scores[difficultyKey] = { moves, seconds };
      try {
        localStorage.setItem(STORAGE_KEYS.SCORES, JSON.stringify(scores));
      } catch {
        // Ignore storage quota errors
      }
    }
    return isNewBest;
  }

  function getLuckyMap() {
    try {
      const raw = localStorage.getItem(LUCKY_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function getLuckyWins(difficultyKey) {
    return getLuckyMap()[difficultyKey] || 0;
  }

  function recordLuckyWin(difficultyKey) {
    const map = getLuckyMap();
    map[difficultyKey] = (map[difficultyKey] || 0) + 1;
    try {
      localStorage.setItem(LUCKY_KEY, JSON.stringify(map));
    } catch {
      // Ignore
    }
    return map[difficultyKey];
  }

  function getLastDifficulty() {
    try {
      const key = localStorage.getItem(STORAGE_KEYS.LAST_DIFFICULTY);
      return key && resolveDifficulty(key) ? key : "medium";
    } catch {
      return "medium";
    }
  }

  function saveLastDifficulty(difficultyKey) {
    if (!resolveDifficulty(difficultyKey)) return;
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_DIFFICULTY, difficultyKey);
    } catch {
      // Ignore
    }
  }

  function hasSeenGuide() {
    try {
      if (localStorage.getItem(GUIDE_KEY) === "1") return true;
      const campaign = window.BottleSort.Campaign;
      if (campaign && campaign.getProgress().currentLevel > 1) {
        return true;
      }
      if (Object.keys(getScores()).length > 0 || Object.keys(getLuckyMap()).length > 0) {
        return true;
      }
      return false;
    } catch {
      return true;
    }
  }

  function markGuideSeen() {
    try {
      localStorage.setItem(GUIDE_KEY, "1");
    } catch {
      // Ignore
    }
  }

  function clearScores() {
    try {
      localStorage.removeItem(STORAGE_KEYS.SCORES);
      localStorage.removeItem(LUCKY_KEY);
    } catch {
      // Ignore
    }
  }

  return {
    getSettings,
    saveSettings,
    getBestScore,
    saveBestScore,
    getLuckyWins,
    recordLuckyWin,
    getLastDifficulty,
    saveLastDifficulty,
    hasSeenGuide,
    markGuideSeen,
    clearScores
  };
})();