window.BottleSort = window.BottleSort || {};

window.BottleSort.Game = (function () {
  const { Config, Bottles, Storage, Daily, Session } = window.BottleSort;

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
    if (state && state.phase !== "won") Session.save(state);
  }

  function startRound(difficultyKey, onTick, options = {}) {
    stopTimer();
    tickCallback = onTick || null;

    const isDaily = Boolean(options.isDaily);
    const diff = isDaily
      ? Config.DIFFICULTIES.hard
      : Config.resolveDifficulty(difficultyKey) || Config.DIFFICULTIES.medium;
    const ids = Bottles.getSubset(diff.count).map((b) => b.id);

    let secretOrder;
    let tray;

    if (isDaily) {
      secretOrder = Daily.getDailyOrder(ids);
      tray = Daily.getDailyTray(ids, secretOrder);
    } else {
      secretOrder = shuffle(ids);
      tray = shuffle(ids);
      while (arraysEqual(tray, secretOrder)) {
        tray = shuffle(ids);
      }
    }

    state = {
      difficulty: diff,
      isDaily,
      dailyDate: isDaily ? Daily.getFormattedDate() : null,
      secretOrder,
      slots: Array(diff.count).fill(null),
      lockedSlots: [],
      hintsLeft: diff.maxHints || 1,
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

    const diff = Config.resolveDifficulty(saved.difficultyKey) || Config.DIFFICULTIES.medium;
    state = {
      difficulty: diff,
      isDaily: Boolean(saved.isDaily),
      dailyDate: saved.dailyDate || (saved.isDaily ? Daily.getFormattedDate() : null),
      secretOrder: [...saved.secretOrder],
      slots: [...saved.slots],
      lockedSlots: [...(saved.lockedSlots || [])],
      hintsLeft: saved.hintsLeft ?? (diff.maxHints || 1),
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

  function finalizeIfWon() {
    if (state.correctCount !== state.difficulty.count) {
      Session.save(state);
      return { won: false, isNewBest: false, dailyOutcome: null };
    }
    state.phase = "won";
    stopTimer();
    Session.clear(state.isDaily);

    if (state.isDaily) {
      return {
        won: true,
        isNewBest: false,
        dailyOutcome: Daily.recordWin(state.moves, state.seconds, getStars())
      };
    }
    return {
      won: true,
      isNewBest: Storage.saveBestScore(state.difficulty.key, state.moves, state.seconds),
      dailyOutcome: null
    };
  }

  function placeBottle(bottleId, slotIndex) {
    if (!state || state.phase !== "placing") return null;
    if (slotIndex < 0 || slotIndex >= state.slots.length) return null;

    const trayIdx = state.tray.indexOf(bottleId);
    if (trayIdx === -1) return null;

    const displaced = state.slots[slotIndex];
    if (displaced !== null) {
      // Replace occupied slot and return the displaced bottle to the tray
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
        state.phase = "won";
        state.isFirstTryWin = true;
        Session.clear(state.isDaily);
        won = true;
        isFirstTryWin = true;
        if (state.isDaily) {
          dailyOutcome = Daily.recordWin(0, 0, 3);
        } else {
          luckyCount = Storage.recordLuckyWin(state.difficulty.key);
        }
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
      isNewBest: false,
      isFirstTryWin,
      luckyCount,
      dailyOutcome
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
      state.phase = "won";
      state.isFirstTryWin = true;
      Session.clear(state.isDaily);
      const dailyOutcome = state.isDaily ? Daily.recordWin(0, 0, 3) : null;
      const luckyCount = state.isDaily ? 0 : Storage.recordLuckyWin(state.difficulty.key);
      return {
        placedIndices: emptyIndices,
        correctCount: state.correctCount,
        won: true,
        isFirstTryWin: true,
        luckyCount,
        dailyOutcome
      };
    }

    state.phase = "swapping";
    Session.save(state);
    startTimer();

    return {
      placedIndices: emptyIndices,
      correctCount: state.correctCount,
      won: false,
      isFirstTryWin: false,
      luckyCount: 0,
      dailyOutcome: null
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

    const outcome = finalizeIfWon();
    return {
      correctCount: state.correctCount,
      delta,
      won: outcome.won,
      isNewBest: outcome.isNewBest,
      isFirstTryWin: false,
      luckyCount: 0,
      dailyOutcome: outcome.dailyOutcome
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

    [state.slots[targetIdx], state.slots[sourceIdx]] = [state.slots[sourceIdx], state.slots[targetIdx]];
    state.lockedSlots.push(targetIdx);
    state.hintsLeft--;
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

    const outcome = finalizeIfWon();
    return {
      targetIdx,
      sourceIdx,
      correctCount: state.correctCount,
      delta,
      won: outcome.won,
      isNewBest: outcome.isNewBest,
      isFirstTryWin: false,
      luckyCount: 0,
      dailyOutcome: outcome.dailyOutcome
    };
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
    getStars,
    getState,
    stopTimer,
    pauseTimer,
    resumeTimer
  };
})();