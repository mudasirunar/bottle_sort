window.BottleSort = window.BottleSort || {};

window.BottleSort.Game = (function () {
  const { Config, Bottles, Storage, Daily } = window.BottleSort;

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

  function startRound(difficultyKey, onTick, options = {}) {
    stopTimer();
    tickCallback = onTick || null;

    const isDaily = Boolean(options.isDaily);
    const diff = isDaily
      ? Config.DIFFICULTIES.hard
      : Config.DIFFICULTIES[difficultyKey] || Config.DIFFICULTIES.medium;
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
      tray,
      phase: "placing",
      moves: 0,
      correctCount: null,
      prevCorrectCount: null,
      seconds: 0,
      isFirstTryWin: false,
      history: []
    };

    return state;
  }

  function getStars() {
    if (!state) return 3;
    const { star3, star2 } = state.difficulty;
    if (state.moves <= star3) return 3;
    if (state.moves <= star2) return 2;
    return 1;
  }

  function placeBottle(bottleId, slotIndex) {
    if (!state || state.phase !== "placing") return null;
    if (state.slots[slotIndex] !== null) return null;

    const trayIdx = state.tray.indexOf(bottleId);
    if (trayIdx === -1) return null;

    state.tray.splice(trayIdx, 1);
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
        won = true;
        isFirstTryWin = true;
        if (state.isDaily) {
          dailyOutcome = Daily.recordWin(0, 0, 3);
        } else {
          luckyCount = Storage.recordLuckyWin(state.difficulty.key);
        }
      } else {
        state.phase = "swapping";
        startTimer();
      }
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

  function swapSlots(indexA, indexB) {
    if (!state || state.phase !== "swapping" || indexA === indexB) return null;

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

    let won = false;
    let isNewBest = false;
    let dailyOutcome = null;

    if (state.correctCount === state.difficulty.count) {
      state.phase = "won";
      stopTimer();
      won = true;
      if (state.isDaily) {
        dailyOutcome = Daily.recordWin(state.moves, state.seconds, getStars());
      } else {
        isNewBest = Storage.saveBestScore(state.difficulty.key, state.moves, state.seconds);
      }
    }

    return {
      correctCount: state.correctCount,
      delta,
      won,
      isNewBest,
      isFirstTryWin: false,
      luckyCount: 0,
      dailyOutcome
    };
  }

  function getState() {
    return state;
  }

  return { startRound, placeBottle, swapSlots, getStars, getState, stopTimer };
})();