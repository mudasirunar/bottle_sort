window.BottleSort = window.BottleSort || {};

window.BottleSort.Config = (function () {
  const CUSTOM_RANGE = {
    MIN: 3,
    MAX: 10,
    DEFAULT: 8
  };

  const DIFFICULTIES = {
    easy: {
      key: "easy",
      label: "Easy",
      tag: "Warm-up",
      count: 4,
      maxHints: 1,
      star3: 4,
      star2: 7
    },
    medium: {
      key: "medium",
      label: "Medium",
      tag: "Classic",
      count: 5,
      maxHints: 1,
      star3: 6,
      star2: 10
    },
    hard: {
      key: "hard",
      label: "Hard",
      tag: "Tricky",
      count: 6,
      maxHints: 2,
      star3: 9,
      star2: 14
    },
    extreme: {
      key: "extreme",
      label: "Extreme",
      tag: "Master",
      count: 7,
      maxHints: 2,
      star3: 12,
      star2: 18
    }
  };

  function clampCustomCount(raw) {
    const num = Math.round(Number(raw));
    if (!Number.isFinite(num)) return CUSTOM_RANGE.DEFAULT;
    return Math.min(CUSTOM_RANGE.MAX, Math.max(CUSTOM_RANGE.MIN, num));
  }

  function createCustomDifficulty(count) {
    const n = clampCustomCount(count);
    return {
      key: `custom_${n}`,
      label: "Custom",
      tag: "Custom",
      count: n,
      isCustom: true,
      maxHints: n >= 8 ? 3 : n >= 6 ? 2 : 1,
      star3: Math.max(2, Math.round(n * 1.75)),
      star2: Math.max(4, Math.round(n * 2.6))
    };
  }

  function resolveDifficulty(key) {
    if (!key || typeof key !== "string") return null;
    if (DIFFICULTIES[key]) return DIFFICULTIES[key];
    const match = /^custom_(\d+)$/.exec(key);
    if (match) {
      const n = Number(match[1]);
      if (n >= CUSTOM_RANGE.MIN && n <= CUSTOM_RANGE.MAX) {
        return createCustomDifficulty(n);
      }
    }
    return null;
  }

  return {
    VERSION: "0.5.3",
    STORAGE_KEYS: {
      SETTINGS: "bottle_sort_settings_v1",
      SCORES: "bottle_sort_scores_v1",
      LAST_DIFFICULTY: "bottle_sort_last_diff_v1"
    },
    CRAZYGAMES: {
      // Keep false during Basic Launch (ads are disabled by CrazyGames in Basic Launch).
      // Flip to true after being invited to Full Launch.
      ENABLE_ADS: false
    },
    DEFAULT_SETTINGS: {
      sfx: true,
      music: false,
      haptics: true,
      theme: "wood"
    },
    CUSTOM_RANGE,
    DIFFICULTIES,
    clampCustomCount,
    createCustomDifficulty,
    resolveDifficulty
  };
})();