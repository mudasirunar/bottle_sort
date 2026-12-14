window.BottleSort = window.BottleSort || {};

window.BottleSort.Campaign = (function () {
  const CAMPAIGN_KEY = "bottle_sort_campaign_v1";
  const STARTING_HINTS = 3;

  function defaultData() {
    return {
      currentLevel: 1,
      highestLevel: 1,
      bestScore: 0,
      lastScore: 0,
      totalStars: 0,
      vaultsCleared: 0,
      hints: STARTING_HINTS,
      vaultOrders: {}
    };
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(CAMPAIGN_KEY);
      if (!raw) return defaultData();
      const parsed = JSON.parse(raw);
      return {
        ...defaultData(),
        ...parsed,
        hints: typeof parsed.hints === "number" ? Math.max(0, parsed.hints) : STARTING_HINTS,
        vaultOrders: parsed.vaultOrders && typeof parsed.vaultOrders === "object" ? parsed.vaultOrders : {}
      };
    } catch {
      return defaultData();
    }
  }

  function saveData(data) {
    try {
      localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getLevelSpec(rawLevel) {
    const level = Math.max(1, Math.floor(Number(rawLevel) || 1));
    const isVault = level % 10 === 0;

    let tier;
    let tierLabel;
    let mascotName;
    let count;
    let moveLimit = null;

    if (level <= 30) {
      tier = "early";
      tierLabel = "Early Tier";
      mascotName = "Iron Crate";
      if (isVault) {
        count = 7;
        moveLimit = level === 10 ? 16 : level === 20 ? 15 : 14;
      } else if (level <= 3) {
        count = 4;
      } else if (level <= 6) {
        count = 5;
      } else if (level <= 9) {
        count = 6;
      } else if (level <= 14) {
        count = 5;
      } else {
        count = 6;
      }
    } else if (level <= 60) {
      tier = "mid";
      tierLabel = "Mid Tier";
      mascotName = "Crimson Vault";
      if (isVault) {
        count = 10;
        moveLimit = level === 40 ? 26 : level === 50 ? 24 : 22;
      } else if (level <= 33) {
        count = 7;
      } else if (level <= 36) {
        count = 8;
      } else if (level <= 39) {
        count = 9;
      } else if (level <= 44) {
        count = 8;
      } else {
        count = 9;
      }
    } else {
      tier = "late";
      tierLabel = "Master Tier";
      mascotName = "Phantom Vault";
      count = 10;
      if (isVault) {
        const vaultIndex = Math.floor((level - 70) / 10);
        moveLimit = Math.max(16, 21 - vaultIndex);
      }
    }

    const star3 = Math.max(2, Math.round(count * 1.75));
    const star2 = Math.max(4, Math.round(count * 2.6));

    return {
      key: `campaign_${level}`,
      level,
      tier,
      tierLabel,
      mascotName,
      isVault,
      count,
      moveLimit,
      star3,
      star2,
      label: isVault ? `Vault · Lv.${level}` : `Level ${level}`
    };
  }

  function getProgress() {
    const d = loadData();
    return {
      currentLevel: d.currentLevel,
      highestLevel: d.highestLevel,
      bestScore: d.bestScore || 0,
      lastScore: d.lastScore || 0,
      totalStars: d.totalStars,
      vaultsCleared: d.vaultsCleared,
      hints: d.hints
    };
  }

  function getHints() {
    return loadData().hints;
  }

  function consumeHint() {
    const d = loadData();
    if (d.hints <= 0) return false;
    d.hints -= 1;
    saveData(d);
    return true;
  }

  // Clean hook for Vault rewards and future Full-Launch store / rewarded ad grants
  function addHints(amount = 1) {
    const n = Math.max(0, Math.floor(Number(amount) || 0));
    if (n === 0) return loadData().hints;
    const d = loadData();
    d.hints += n;
    saveData(d);
    return d.hints;
  }

  function getSavedVaultOrder(level) {
    const d = loadData();
    const saved = d.vaultOrders[String(level)];
    return Array.isArray(saved) && saved.length > 0 ? [...saved] : null;
  }

  function saveVaultOrder(level, order) {
    const d = loadData();
    d.vaultOrders[String(level)] = [...order];
    saveData(d);
  }

  function clearVaultOrder(level) {
    const d = loadData();
    if (d.vaultOrders[String(level)]) {
      delete d.vaultOrders[String(level)];
      saveData(d);
    }
  }

  function calculatePoints(spec, moves, stars) {
    const base = spec.count * 100;
    const starMultiplier = stars === 3 ? 1.5 : stars === 2 ? 1.25 : 1.0;
    const baseWithStars = Math.round(base * starMultiplier);
    const movesUnderPar = Math.max(0, spec.star3 - moves);
    const efficiencyBonus = movesUnderPar * 25;
    const spareMoves =
      spec.isVault && spec.moveLimit ? Math.max(0, spec.moveLimit - moves) : 0;
    const vaultBonus = spec.isVault ? 500 + spareMoves * 50 : 0;
    const score = baseWithStars + efficiencyBonus + vaultBonus;
    return {
      score,
      pointsEarned: score,
      base,
      starMultiplier,
      efficiencyBonus,
      movesUnderPar,
      vaultBonus,
      spareMoves
    };
  }

  function recordLevelWin(spec, moves, stars) {
    const d = loadData();
    const breakdown = calculatePoints(spec, moves, stars);

    const prevBest = d.bestScore || 0;
    const isNewHighScore = breakdown.score > prevBest;
    if (isNewHighScore) {
      d.bestScore = breakdown.score;
    }
    d.lastScore = breakdown.score;
    d.totalStars += stars;

    const hintEarned = spec.isVault ? 1 : 0;
    if (spec.isVault) {
      d.vaultsCleared += 1;
      d.hints += hintEarned;
      delete d.vaultOrders[String(spec.level)];
    }

    if (spec.level >= d.currentLevel) {
      d.currentLevel = spec.level + 1;
    }
    d.highestLevel = Math.max(d.highestLevel, d.currentLevel);
    saveData(d);

    return {
      ...breakdown,
      hintEarned,
      bestScore: d.bestScore,
      isNewHighScore,
      totalStars: d.totalStars,
      hintsLeft: d.hints,
      nextLevel: d.currentLevel
    };
  }

  return {
    STARTING_HINTS,
    getLevelSpec,
    getProgress,
    getHints,
    consumeHint,
    addHints,
    getSavedVaultOrder,
    saveVaultOrder,
    clearVaultOrder,
    calculatePoints,
    recordLevelWin
  };
})();
