window.BottleSort = window.BottleSort || {};

window.BottleSort.Session = (function () {
  const { Daily } = window.BottleSort;
  const CLASSIC_KEY = "bottle_sort_active_classic_v1";
  const DAILY_KEY = "bottle_sort_active_daily_v1";

  function keyFor(isDaily) {
    return isDaily ? DAILY_KEY : CLASSIC_KEY;
  }

  function hasProgress(state) {
    if (!state) return false;
    const anyPlaced = Array.isArray(state.slots) && state.slots.some((s) => s !== null);
    return anyPlaced || state.moves > 0 || state.seconds > 0;
  }

  function save(state) {
    if (!state) return;
    if (state.phase === "won") {
      clear(Boolean(state.isDaily));
      return;
    }
    // Don't save untouched boards until at least 1 bottle is placed
    if (!hasProgress(state)) return;

    const snapshot = {
      difficultyKey: state.difficulty.key,
      isDaily: Boolean(state.isDaily),
      dailyDate: state.dailyDate || null,
      dailyDateKey: state.isDaily ? Daily.getDateKey() : null,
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
      localStorage.setItem(keyFor(snapshot.isDaily), JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors
    }
  }

  function load(isDaily = false) {
    try {
      const raw = localStorage.getItem(keyFor(isDaily));
      if (!raw) return null;
      const data = JSON.parse(raw);

      if (!hasProgress(data)) {
        clear(isDaily);
        return null;
      }

      // Expire stale Daily session if the date rolled over
      if (isDaily && data.dailyDateKey !== Daily.getDateKey()) {
        clear(true);
        return null;
      }
      return data;
    } catch {
      return null;
    }
  }

  function clear(isDaily = false) {
    try {
      localStorage.removeItem(keyFor(isDaily));
    } catch {
      // Ignore
    }
  }

  return { save, load, clear };
})();