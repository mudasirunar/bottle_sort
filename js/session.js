window.BottleSort = window.BottleSort || {};

window.BottleSort.Session = (function () {
  const { Daily } = window.BottleSort;
  const KEYS = {
    campaign: "bottle_sort_active_campaign_v1",
    classic: "bottle_sort_active_classic_v1",
    daily: "bottle_sort_active_daily_v1"
  };

  function resolveMode(modeOrIsDaily) {
    if (modeOrIsDaily === true || modeOrIsDaily === "daily") return "daily";
    if (modeOrIsDaily === "campaign") return "campaign";
    return "classic";
  }

  function keyFor(modeOrIsDaily) {
    return KEYS[resolveMode(modeOrIsDaily)];
  }

  function hasProgress(state) {
    if (!state) return false;
    const anyPlaced = Array.isArray(state.slots) && state.slots.some((s) => s !== null);
    return anyPlaced || state.moves > 0 || state.seconds > 0;
  }

  function save(state) {
    if (!state) return;
    const mode = state.mode || (state.isDaily ? "daily" : "classic");
    if (state.phase === "won" || state.phase === "failed") {
      clear(mode);
      return;
    }
    // Don't save untouched boards until at least 1 bottle is placed
    if (!hasProgress(state)) return;

    const snapshot = {
      mode,
      campaignLevel: state.campaignLevel || null,
      isVault: Boolean(state.isVault),
      moveLimit: state.moveLimit || null,
      difficultyKey: state.difficulty.key,
      isDaily: mode === "daily",
      dailyDate: state.dailyDate || null,
      dailyDateKey: mode === "daily" ? Daily.getDateKey() : null,
      secretOrder: state.secretOrder,
      slots: state.slots,
      lockedSlots: state.lockedSlots,
      hintsLeft: state.hintsLeft,
      hintsUsed: state.hintsUsed,
      tray: state.tray,
      phase: state.phase,
      moves: state.moves,
      correctCount: state.correctCount,
      prevCorrectCount: state.prevCorrectCount,
      seconds: state.seconds,
      history: state.history
    };
    try {
      localStorage.setItem(keyFor(mode), JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors
    }
  }

  function load(modeOrIsDaily = "classic") {
    const mode = resolveMode(modeOrIsDaily);
    try {
      const raw = localStorage.getItem(keyFor(mode));
      if (!raw) return null;
      const data = JSON.parse(raw);

      if (!hasProgress(data)) {
        clear(mode);
        return null;
      }

      // Expire stale Daily session if the date rolled over
      if (mode === "daily" && data.dailyDateKey !== Daily.getDateKey()) {
        clear("daily");
        return null;
      }
      return data;
    } catch {
      return null;
    }
  }

  function clear(modeOrIsDaily = "classic") {
    try {
      localStorage.removeItem(keyFor(modeOrIsDaily));
    } catch {
      // Ignore
    }
  }

  return { save, load, clear };
})();
