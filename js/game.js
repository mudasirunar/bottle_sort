window.BottleSort = window.BottleSort || {};

window.BottleSort.Game = (function () {
  const { Config, Bottles, Storage, Daily, Campaign, Session } = window.BottleSort;

  let state = null;
  let timerId = null;
  let tickCallback = null;

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function arraysEqual(a, b) {
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }

  function countMatches(slots, secret) {
    let matches = 0;
    for (let i = 0; i < secret.length; i++) {
      if (slots[i] && slots[i] === secret[i]) matches++;
    }
    return matches;
  }

  function startTimer() {
    if (timerId) return;
    timerId = setInterval(() => {
      if (state && state.phase === "swapping") {
        state.seconds++;
        Session.save(state);
        if (tickCallback) tickCallback(state.seconds);
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function pauseTimer() {
    stopTimer();
    saveNow();
  }

  function resumeTimer() {
    if (state && state.phase === "swapping") {
      startTimer();
    }
  }

  function saveNow() {
    if (state && state.phase !== "won" && state.phase !== "failed") {
      Session.save(state);
    }
  }

  function resolveMode(options = {}) {
    if (options.mode) return options.mode;
    return options.isDaily ? "daily" : "classic";
  }

  function startRound(difficultyKey, onTick, options = {}) {
    stopTimer();
    tickCallback = onTick || null;

    const mode = resolveMode(options);
    const isDaily = mode === "daily";
    const isCampaign = mode === "campaign";

    let diff;
    let campaignSpec = null;

    if (isCampaign && Campaign) {
      const targetLevel = options.level || Campaign.getProgress().currentLevel;
      campaignSpec = Campaign.getLevelSpec(targetLevel);
      diff = campaignSpec;
    } else if (isDaily) {
      const dailyCount = Daily.getDailyCount ? Daily.getDailyCount() : 6;
      diff = {
        ...Config.createCustomDifficulty(dailyCount),
        key: "daily",
        label: "Daily"
      };
    } else {
      diff = Config.resolveDifficulty(difficultyKey) || Config.DIFFICULTIES.medium;
    }

    const ids = Bottles.getSubset(diff.count).map((b) => b.id);
    let secretOrder;
    let tray;

    if (isDaily) {
      secretOrder = Daily.getDailyOrder(ids);
      tray = Daily.getDailyTray(ids, secretOrder);
    } else if (isCampaign && campaignSpec && campaignSpec.isVault) {
      // Per-player deterministic Vault secret order: saved once per player until cleared
      const savedOrder = Campaign.getSavedVaultOrder(campaignSpec.level);
      if (savedOrder && savedOrder.length === ids.length && ids.every((id) => savedOrder.includes(id))) {
        secretOrder = savedOrder;
      } else {
        secretOrder = shuffle(ids);
        Campaign.saveVaultOrder(campaignSpec.level, secretOrder);
      }
      tray = shuffle(ids);
      while (arraysEqual(tray, secretOrder)) {
        tray = shuffle(ids);
      }
    } else {
      secretOrder = shuffle(ids);
      tray = shuffle(ids);
      while (arraysEqual(tray, secretOrder)) {
        tray = shuffle(ids);
      }
    }

    const hintsLeft =
      isCampaign && Campaign ? Campaign.getHints() : (diff.maxHints || 1);

    state = {
      mode,
      difficulty: diff,
      campaignSpec,
      campaignLevel: campaignSpec ? campaignSpec.level : null,
      isVault: Boolean(campaignSpec && campaignSpec.isVault),
      moveLimit: campaignSpec ? campaignSpec.moveLimit : null,
      isDaily,
      dailyDate: isDaily ? Daily.getFormattedDate() : null,
      secretOrder,
      slots: Array(diff.count).fill(null),
      lockedSlots: [],
      hintsLeft,
      hintsUsed: 0,
      tray,
      phase: "placing",
      moves: 0,
      correctCount: null,
      prevCorrectCount: null,
      seconds: 0,
      isFirstTryWin: false,
      history: []
    };

    Session.save(state);
    return state;
  }

  function restoreRound(saved, onTick) {
    stopTimer();
    tickCallback = onTick || null;

    const mode = saved.mode || (saved.isDaily ? "daily" : "classic");
    const isDaily = mode === "daily";
    const isCampaign = mode === "campaign";

    let diff;
    let campaignSpec = null;
    if (isCampaign && Campaign) {
      campaignSpec = Campaign.getLevelSpec(saved.campaignLevel || Campaign.getProgress().currentLevel);
      diff = campaignSpec;
    } else if (isDaily) {
      const count = Array.isArray(saved.secretOrder) ? saved.secretOrder.length : Daily.getDailyCount();
      diff = {
        ...Config.createCustomDifficulty(count),
        key: "daily",
        label: "Daily"
      };
    } else {
      diff = Config.resolveDifficulty(saved.difficultyKey) || Config.DIFFICULTIES.medium;
    }

    const hintsLeft =
      isCampaign && Campaign
        ? Campaign.getHints()
        : (saved.hintsLeft ?? (diff.maxHints || 1));

    state = {
      mode,
      difficulty: diff,
      campaignSpec,
      campaignLevel: campaignSpec ? campaignSpec.level : null,
      isVault: Boolean(campaignSpec && campaignSpec.isVault),
      moveLimit: saved.moveLimit || (campaignSpec ? campaignSpec.moveLimit : null),
      isDaily,
      dailyDate: saved.dailyDate || (isDaily ? Daily.getFormattedDate() : null),
      secretOrder: [...saved.secretOrder],
      slots: [...saved.slots],
      lockedSlots: [...(saved.lockedSlots || [])],
      hintsLeft,
      hintsUsed: saved.hintsUsed || 0,
      tray: [...(saved.tray || [])],
      phase: saved.phase || "placing",
      moves: saved.moves || 0,
      correctCount: saved.correctCount ?? null,
      prevCorrectCount: saved.prevCorrectCount ?? null,
      seconds: saved.seconds || 0,
      isFirstTryWin: false,
      history: Array.isArray(saved.history) ? [...saved.history] : []
    };

    if (state.phase === "swapping") startTimer();
    return state;
  }

  function getStars() {
    if (!state) return 3;
    const { star3, star2 } = state.difficulty;
    if (state.moves <= star3) return 3;
    if (state.moves <= star2) return 2;
    return 1;
  }

  function recordFirstTryWin() {
    state.phase = "won";
    state.isFirstTryWin = true;
    Session.clear(state.mode);

    if (state.mode === "campaign" && Campaign && state.campaignSpec) {
      return {
        dailyOutcome: null,
        luckyCount: 0,
        campaignOutcome: Campaign.recordLevelWin(state.campaignSpec, 0, 3)
      };
    }
    if (state.mode === "daily") {
      return {
        dailyOutcome: Daily.recordWin(0, 0, 3),
        luckyCount: 0,
        campaignOutcome: null
      };
    }
    return {
      dailyOutcome: null,
      luckyCount: Storage.recordLuckyWin(state.difficulty.key),
      campaignOutcome: null
    };
  }

  function finalizeAfterMove() {
    if (state.correctCount === state.difficulty.count) {
      state.phase = "won";
      stopTimer();
      Session.clear(state.mode);

      if (state.mode === "campaign" && Campaign && state.campaignSpec) {
        return {
          won: true,
          failed: false,
          isNewBest: false,
          dailyOutcome: null,
          campaignOutcome: Campaign.recordLevelWin(state.campaignSpec, state.moves, getStars())
        };
      }
      if (state.mode === "daily") {
        return {
          won: true,
          failed: false,
          isNewBest: false,
          dailyOutcome: Daily.recordWin(state.moves, state.seconds, getStars()),
          campaignOutcome: null
        };
      }
      return {
        won: true,
        failed: false,
        isNewBest: Storage.saveBestScore(state.difficulty.key, state.moves, state.seconds),
        dailyOutcome: null,
        campaignOutcome: null
      };
    }

    // Check Vault Challenge move limit failure
    if (state.isVault && state.moveLimit && state.moves >= state.moveLimit) {
      state.phase = "failed";
      stopTimer();
      Session.clear(state.mode);
      return {
        won: false,
        failed: true,
        isNewBest: false,
        dailyOutcome: null,
        campaignOutcome: null
      };
    }

    Session.save(state);
    return {
      won: false,
      failed: false,
      isNewBest: false,
      dailyOutcome: null,
      campaignOutcome: null
    };
  }

  function placeBottle(bottleId, slotIndex) {
    if (!state || state.phase !== "placing") return null;
    if (slotIndex < 0 || slotIndex >= state.slots.length) return null;

    const trayIdx = state.tray.indexOf(bottleId);
    if (trayIdx === -1) return null;

    const displaced = state.slots[slotIndex];
    if (displaced !== null) {
      state.tray.splice(trayIdx, 1, displaced);
    } else {
      state.tray.splice(trayIdx, 1);
    }
    state.slots[slotIndex] = bottleId;

    const allPlaced = state.tray.length === 0;
    let won = false;
    let isFirstTryWin = false;
    let luckyCount = 0;
    let dailyOutcome = null;
    let campaignOutcome = null;

    if (allPlaced) {
      state.correctCount = countMatches(state.slots, state.secretOrder);
      state.prevCorrectCount = state.correctCount;
      state.history.push({
        move: 0,
        order: [...state.slots],
        correct: state.correctCount,
        delta: null,
        swapped: []
      });

      if (state.correctCount === state.difficulty.count) {
        won = true;
        isFirstTryWin = true;
        const winData = recordFirstTryWin();
        luckyCount = winData.luckyCount;
        dailyOutcome = winData.dailyOutcome;
        campaignOutcome = winData.campaignOutcome;
      } else {
        state.phase = "swapping";
        Session.save(state);
        startTimer();
      }
    } else {
      Session.save(state);
    }

    return {
      allPlaced,
      correctCount: state.correctCount,
      won,
      failed: false,
      isNewBest: false,
      isFirstTryWin,
      luckyCount,
      dailyOutcome,
      campaignOutcome
    };
  }

  function movePlacedBottle(fromIdx, toIdx) {
    if (!state || state.phase !== "placing") return null;
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= state.slots.length ||
      toIdx >= state.slots.length
    ) {
      return null;
    }
    if (state.slots[fromIdx] === null) return null;

    const swapped = state.slots[toIdx] !== null;
    [state.slots[fromIdx], state.slots[toIdx]] = [state.slots[toIdx], state.slots[fromIdx]];
    Session.save(state);
    return { moved: true, swapped, fromIdx, toIdx };
  }

  function unplaceBottle(slotIndex) {
    if (!state || state.phase !== "placing") return null;
    if (slotIndex < 0 || slotIndex >= state.slots.length) return null;
    const bottleId = state.slots[slotIndex];
    if (bottleId === null) return null;

    state.slots[slotIndex] = null;
    state.tray.push(bottleId);
    Session.save(state);
    return { bottleId, slotIndex };
  }

  function autoPlaceRemaining() {
    if (!state || state.phase !== "placing" || state.tray.length === 0) return null;

    const emptyIndices = [];
    for (let i = 0; i < state.slots.length; i++) {
      if (state.slots[i] === null) emptyIndices.push(i);
    }

    const maxAllowed = Math.floor(state.difficulty.count * 0.25);
    let bestCandidate = null;
    let lowestMatches = Infinity;

    for (let attempt = 0; attempt < 60; attempt++) {
      const shuffled = shuffle(state.tray);
      const testSlots = [...state.slots];
      emptyIndices.forEach((slotIdx, i) => {
        testSlots[slotIdx] = shuffled[i];
      });

      const matches = countMatches(testSlots, state.secretOrder);
      if (matches < lowestMatches) {
        lowestMatches = matches;
        bestCandidate = testSlots;
      }
      if (matches <= maxAllowed) {
        bestCandidate = testSlots;
        break;
      }
    }

    state.slots = bestCandidate;
    state.tray = [];
    state.correctCount = countMatches(state.slots, state.secretOrder);
    state.prevCorrectCount = state.correctCount;
    state.history.push({
      move: 0,
      order: [...state.slots],
      correct: state.correctCount,
      delta: null,
      swapped: []
    });

    if (state.correctCount === state.difficulty.count) {
      const winData = recordFirstTryWin();
      return {
        placedIndices: emptyIndices,
        correctCount: state.correctCount,
        won: true,
        failed: false,
        isFirstTryWin: true,
        luckyCount: winData.luckyCount,
        dailyOutcome: winData.dailyOutcome,
        campaignOutcome: winData.campaignOutcome
      };
    }

    state.phase = "swapping";
    Session.save(state);
    startTimer();

    return {
      placedIndices: emptyIndices,
      correctCount: state.correctCount,
      won: false,
      failed: false,
      isFirstTryWin: false,
      luckyCount: 0,
      dailyOutcome: null,
      campaignOutcome: null
    };
  }

  function swapSlots(indexA, indexB) {
    if (!state || state.phase !== "swapping" || indexA === indexB) return null;
    if (state.lockedSlots.includes(indexA) || state.lockedSlots.includes(indexB)) return null;

    [state.slots[indexA], state.slots[indexB]] = [state.slots[indexB], state.slots[indexA]];
    state.moves++;
    state.prevCorrectCount = state.correctCount;
    state.correctCount = countMatches(state.slots, state.secretOrder);

    const delta = state.correctCount - state.prevCorrectCount;
    state.history.push({
      move: state.moves,
      order: [...state.slots],
      correct: state.correctCount,
      delta,
      swapped: [indexA, indexB]
    });

    const outcome = finalizeAfterMove();
    return {
      correctCount: state.correctCount,
      delta,
      won: outcome.won,
      failed: outcome.failed,
      isNewBest: outcome.isNewBest,
      isFirstTryWin: false,
      luckyCount: 0,
      dailyOutcome: outcome.dailyOutcome,
      campaignOutcome: outcome.campaignOutcome
    };
  }

  function getHintPair() {
    if (!state || state.phase !== "swapping" || state.hintsLeft <= 0) return null;
    const wrongUnlocked = [];
    for (let i = 0; i < state.secretOrder.length; i++) {
      if (!state.lockedSlots.includes(i) && state.slots[i] !== state.secretOrder[i]) {
        wrongUnlocked.push(i);
      }
    }
    if (wrongUnlocked.length === 0) return null;

    const targetIdx = wrongUnlocked[Math.floor(Math.random() * wrongUnlocked.length)];
    const neededBottle = state.secretOrder[targetIdx];
    const sourceIdx = state.slots.indexOf(neededBottle);
    return { targetIdx, sourceIdx };
  }

  function applyHint(targetIdx, sourceIdx) {
    if (!state || state.phase !== "swapping" || state.hintsLeft <= 0) return null;

    if (state.mode === "campaign" && Campaign) {
      if (!Campaign.consumeHint()) return null;
      state.hintsLeft = Campaign.getHints();
    } else {
      state.hintsLeft--;
    }

    [state.slots[targetIdx], state.slots[sourceIdx]] = [state.slots[sourceIdx], state.slots[targetIdx]];
    state.lockedSlots.push(targetIdx);
    state.hintsUsed++;
    state.moves += 2;

    state.prevCorrectCount = state.correctCount;
    state.correctCount = countMatches(state.slots, state.secretOrder);
    const delta = state.correctCount - state.prevCorrectCount;

    state.history.push({
      move: state.moves,
      order: [...state.slots],
      correct: state.correctCount,
      delta,
      swapped: [targetIdx, sourceIdx]
    });

    const outcome = finalizeAfterMove();
    return {
      targetIdx,
      sourceIdx,
      correctCount: state.correctCount,
      delta,
      won: outcome.won,
      failed: outcome.failed,
      isNewBest: outcome.isNewBest,
      isFirstTryWin: false,
      luckyCount: 0,
      dailyOutcome: outcome.dailyOutcome,
      campaignOutcome: outcome.campaignOutcome
    };
  }

  // Clean internal hook for future Full-Launch rewarded-ad extra moves on Vault fail
  function addExtraMoves(extra = 3) {
    if (!state || !state.isVault || !state.moveLimit) return false;
    const n = Math.max(1, Math.floor(Number(extra) || 0));
    state.moveLimit += n;
    if (state.phase === "failed") {
      state.phase = "swapping";
      Session.save(state);
      startTimer();
    }
    return true;
  }

  function getState() {
    return state;
  }

  return {
    startRound,
    restoreRound,
    saveNow,
    placeBottle,
    movePlacedBottle,
    unplaceBottle,
    autoPlaceRemaining,
    swapSlots,
    getHintPair,
    applyHint,
    addExtraMoves,
    getStars,
    getState,
    stopTimer,
    pauseTimer,
    resumeTimer
  };
})();