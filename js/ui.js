window.BottleSort = window.BottleSort || {};

window.BottleSort.UI = (function () {
  const {
    Config,
    CrazyGames,
    Storage,
    Haptics,
    Bottles,
    Sound,
    Daily,
    Session,
    Router,
    Game,
    Effects,
    Drag,
    History
  } = window.BottleSort;

  const $ = (id) => document.getElementById(id);

  let selectedTrayId = null;
  let selectedSlotIndex = null;
  let isAnimating = false;
  let viewingCompletedDaily = false;
  let toastTimer = null;
  let customCount = Config.CUSTOM_RANGE.DEFAULT;
  let guideActive = false;
  let guideStepShown = 0;
  let guideDismissTimer = null;

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("toast--show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("toast--show"), 2200);
  }

  function applyTheme(theme) {
    const active = theme || "wood";
    document.body.dataset.theme = active;
    document.querySelectorAll(".theme-chip").forEach((chip) => {
      chip.classList.toggle("theme-chip--active", chip.dataset.themeChoice === active);
    });
  }

  function setActiveScreen(screenId) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("screen--active"));
    $(screenId).classList.add("screen--active");
  }

  function isGameScreenActive() {
    return $("screen-game").classList.contains("screen--active");
  }

  function hasOpenModal() {
    return Boolean(document.querySelector(".modal.modal--open"));
  }

  function syncCrazyGamesGameplay() {
    const state = Game.getState();
    const activelyPlaying =
      isGameScreenActive() &&
      !hasOpenModal() &&
      !document.hidden &&
      state &&
      state.phase !== "won";

    if (activelyPlaying) {
      Game.resumeTimer();
      if (CrazyGames) CrazyGames.gameplayStart();
    } else {
      Game.pauseTimer();
      if (CrazyGames) CrazyGames.gameplayStop();
    }
  }

  function openModal(id) {
    if (Drag) Drag.cancel();
    $(id).classList.add("modal--open");
    syncCrazyGamesGameplay();
  }

  function closeModal(id) {
    $(id).classList.remove("modal--open");
    syncCrazyGamesGameplay();
  }

  function closeAllModals() {
    document.querySelectorAll(".modal.modal--open").forEach((m) => m.classList.remove("modal--open"));
    syncCrazyGamesGameplay();
  }

  function dismissGuide(markSeen = true) {
    clearTimeout(guideDismissTimer);
    guideDismissTimer = null;
    guideActive = false;
    guideStepShown = 0;
    if (markSeen) Storage.markGuideSeen();
    const pill = $("first-round-guide");
    if (pill) pill.classList.add("hidden");
    const hint = $("stage-hint");
    if (hint) hint.classList.remove("hidden");
    const autoBtn = $("btn-auto-place");
    if (autoBtn) autoBtn.classList.remove("guide-pulse");
    const hudBox = $("hud-correct-box");
    if (hudBox) hudBox.classList.remove("guide-pulse");
  }

  function syncGuide(state) {
    const pill = $("first-round-guide");
    const hint = $("stage-hint");
    const autoBtn = $("btn-auto-place");
    const hudBox = $("hud-correct-box");
    if (!pill || !hint) return;

    if (!guideActive || !state || state.phase === "won") {
      dismissGuide(Boolean(state && state.phase === "won"));
      return;
    }

    let step = 0;
    let text = "";

    if (state.phase === "placing") {
      step = 1;
      text = "Drag or tap bottles into slots — or hit ⚡ Auto-Place!";
    } else if (state.phase === "swapping" && state.moves === 0) {
      step = 2;
      text = "That's how many match the box! Drag or tap two bottles to swap.";
    } else if (state.phase === "swapping" && state.moves === 1) {
      step = 3;
      text = "Watch Warmer / Colder clues — match all bottles to flip the crate!";
    } else {
      dismissGuide(true);
      return;
    }

    hint.classList.add("hidden");
    pill.classList.remove("hidden");

    if (step !== guideStepShown) {
      guideStepShown = step;
      $("guide-step-badge").textContent = `${step}/3`;
      $("guide-step-text").textContent = text;
      pill.style.animation = "none";
      void pill.offsetWidth;
      pill.style.animation = "";

      if (autoBtn) autoBtn.classList.toggle("guide-pulse", step === 1);
      if (hudBox) hudBox.classList.toggle("guide-pulse", step === 2);

      clearTimeout(guideDismissTimer);
      if (step === 3) {
        Storage.markGuideSeen();
        guideDismissTimer = setTimeout(() => dismissGuide(true), 4800);
      }
    }
  }

  function renderHomeShowcase() {
    $("home-bottle-showcase").innerHTML = Bottles.getSubset(5).map((b) => b.svg).join("");
  }

  function renderHomeStatus() {
    // Classic Resume button
    const savedClassic = Session.load(false);
    const resumeBtn = $("btn-resume");
    const playBtn = $("btn-play");

    const savedDiff = savedClassic ? Config.resolveDifficulty(savedClassic.difficultyKey) : null;
    if (savedClassic && savedDiff) {
      resumeBtn.classList.remove("hidden");
      $("resume-btn-title").textContent = `▶ Resume ${savedDiff.label} (${savedDiff.count} Bottles)`;
      $("resume-btn-sub").textContent =
        savedClassic.phase === "placing"
          ? `Placing bottles · ${savedClassic.tray.length} left`
          : `${savedClassic.moves} moves · ${savedClassic.correctCount}/${savedDiff.count} correct`;
      $("resume-btn-pill").textContent = formatTime(savedClassic.seconds || 0);
      playBtn.textContent = "Choose Difficulty";
    } else {
      resumeBtn.classList.add("hidden");
      const lastDiff = Config.resolveDifficulty(Storage.getLastDifficulty()) || Config.DIFFICULTIES.medium;
      playBtn.textContent = `Play Now · ${lastDiff.label} (${lastDiff.count})`;
    }

    // Daily Challenge button
    const stats = Daily.getStats();
    const savedDaily = Session.load(true);
    const btn = $("btn-daily");
    btn.classList.toggle("btn--daily-done", stats.completedToday);
    $("daily-streak-pill").textContent = `🔥 ${stats.streak}`;

    if (stats.completedToday && stats.todayResult) {
      const isMiracle = stats.todayResult.moves === 0;
      $("daily-btn-title").textContent = isMiracle ? "🔒 Daily · Miracle 1st-Try!" : "🔒 Daily Completed";
      $("daily-btn-sub").textContent = isMiracle
        ? "🍀 Flawless placement · Come back tomorrow!"
        : `Solved in ${stats.todayResult.moves} moves · Come back tomorrow!`;
    } else if (savedDaily) {
      $("daily-btn-title").textContent = `▶ Resume Daily · ${Daily.getFormattedDate()}`;
      $("daily-btn-sub").textContent =
        savedDaily.phase === "placing"
          ? `In progress · ${savedDaily.tray.length} bottles left to place`
          : `In progress · ${savedDaily.moves} moves (${formatTime(savedDaily.seconds || 0)})`;
    } else {
      $("daily-btn-title").textContent = `Daily Challenge · ${Daily.getFormattedDate()}`;
      $("daily-btn-sub").textContent = "6 Bottles · Same puzzle for everyone";
    }
  }

  function openCompletedDailyModal() {
    const stats = Daily.getStats();
    if (!stats.todayResult) return;

    viewingCompletedDaily = true;
    const { moves, seconds, stars } = stats.todayResult;
    const isMiracle = moves === 0;
    const modalCard = $("modal-win").querySelector(".modal-card");
    modalCard.classList.toggle("modal-card--miracle", isMiracle);

    $("win-stars").textContent = isMiracle ? "✦ 🍀 ✦" : "★".repeat(stars) + "☆".repeat(3 - stars);
    $("win-title").textContent = isMiracle ? "Miracle Daily!" : "Daily Locked";
    $("win-difficulty").textContent = `Daily Challenge · ${Daily.getFormattedDate()}`;
    $("win-best-badge").textContent = `🔥 Daily Streak: ${stats.streak} day${stats.streak === 1 ? "" : "s"} · New puzzle tomorrow`;
    $("win-best-badge").classList.remove("hidden");
    $("win-moves").textContent = isMiracle ? "1st Try!" : moves;
    $("win-time").textContent = formatTime(seconds);
    $("btn-play-again").textContent = "Play Classic Mode";
    $("btn-win-home").classList.add("hidden");
    openModal("modal-win");
  }

  function renderDifficultyGrid() {
    const grid = $("difficulty-grid");
    const savedClassic = Session.load(false);
    grid.innerHTML = "";

    Object.values(Config.DIFFICULTIES).forEach((diff) => {
      const best = Storage.getBestScore(diff.key);
      const lucky = Storage.getLuckyWins(diff.key);
      const hasSaved = savedClassic && savedClassic.difficultyKey === diff.key;

      const card = document.createElement("button");
      card.type = "button";
      card.className = `diff-card ${hasSaved ? "diff-card--active" : ""}`;
      card.innerHTML = `
        <span class="diff-card__tag">${diff.tag}</span>
        <span class="diff-card__title">${diff.label}</span>
        <span class="diff-card__meta">${diff.count} Bottles</span>
        <span class="diff-card__best">${best ? `Best: ${best.moves} ${best.moves === 1 ? "move" : "moves"}` : "No record yet"}</span>
        ${hasSaved ? `<span class="diff-card__resume">▶ Resume</span>` : ""}
        ${lucky > 0 ? `<span class="diff-card__lucky">🍀 1st-Try Luck: ${lucky}</span>` : ""}
      `;
      card.addEventListener("click", () => {
        Sound.playClick();
        Haptics.tap();
        Sound.syncMusic();
        Router.navigate({ screen: "game", difficulty: diff.key, isDaily: false });
      });
      grid.appendChild(card);
    });

    if (savedClassic && /^custom_(\d+)$/.test(savedClassic.difficultyKey)) {
      customCount = Config.clampCustomCount(savedClassic.difficultyKey.slice(7));
    }
    renderCustomPicker();
  }

  function renderCustomPicker() {
    const diff = Config.createCustomDifficulty(customCount);
    const savedClassic = Session.load(false);
    const best = Storage.getBestScore(diff.key);
    const lucky = Storage.getLuckyWins(diff.key);
    const hasSaved = Boolean(savedClassic && savedClassic.difficultyKey === diff.key);

    $("custom-count-val").textContent = diff.count;
    $("custom-count-meta").textContent = `Bottles · ${diff.maxHints} ${diff.maxHints === 1 ? "Hint" : "Hints"}`;
    $("custom-count-slider").value = diff.count;
    $("btn-custom-dec").disabled = diff.count <= Config.CUSTOM_RANGE.MIN;
    $("btn-custom-inc").disabled = diff.count >= Config.CUSTOM_RANGE.MAX;
    $("custom-resume-pill").classList.toggle("hidden", !hasSaved);
    $("custom-diff-card").classList.toggle("diff-card--active", hasSaved);

    const bestParts = [
      best ? `Best: ${best.moves} ${best.moves === 1 ? "move" : "moves"}` : "No record yet"
    ];
    if (lucky > 0) bestParts.push(`🍀 ${lucky}`);
    $("custom-best-text").textContent = bestParts.join(" · ");
    $("btn-play-custom").textContent = hasSaved ? `Resume ${diff.count} Bottles` : `Play ${diff.count} Bottles`;
  }

  function updateHintButton(state) {
    const btn = $("btn-hint");
    $("hint-count").textContent = state ? state.hintsLeft : 0;
    btn.disabled = !state || state.phase !== "swapping" || state.hintsLeft <= 0 || isAnimating;
  }

  function mountGame(difficultyKey, isDaily = false, forceFresh = false) {
    if (Drag) Drag.cancel();
    selectedTrayId = null;
    selectedSlotIndex = null;
    isAnimating = false;
    viewingCompletedDaily = false;

    if (!isDaily && Config.resolveDifficulty(difficultyKey)) {
      Storage.saveLastDifficulty(difficultyKey);
    }

    const onTick = (sec) => {
      $("hud-timer").textContent = formatTime(sec);
    };

    const saved = !forceFresh ? Session.load(isDaily) : null;
    const canRestore =
      saved &&
      (isDaily ? saved.isDaily : !saved.isDaily && saved.difficultyKey === difficultyKey);

    const state = canRestore
      ? Game.restoreRound(saved, onTick)
      : Game.startRound(difficultyKey, onTick, { isDaily });

    $("hud-difficulty").textContent = state.isDaily
      ? `Daily · ${state.dailyDate}`
      : `${state.difficulty.label} · ${state.difficulty.count}`;
    $("hud-moves").textContent = state.moves;
    $("hud-timer").textContent = formatTime(state.seconds);
    $("mystery-crate").classList.remove("mystery-crate--revealed", "mystery-crate--miracle");

    if (state.phase === "placing") {
      $("hud-correct").textContent = "—";
      $("hud-delta").textContent = "Place all bottles";
      $("hud-delta").className = "hud-delta";
    } else {
      $("hud-correct").textContent = `${state.correctCount} / ${state.difficulty.count}`;
      $("hud-delta").textContent = canRestore ? "Resumed!" : "Timer started!";
      $("hud-delta").className = "hud-delta hud-delta--same";
    }

    History.reset();
    const count = state.difficulty.count;
    document.documentElement.style.setProperty("--bottle-count", count);
    document.documentElement.dataset.bottleDensity = count >= 9 ? "ultra" : count >= 8 ? "dense" : "normal";
    $("rotate-tip").classList.toggle("hidden", count < 8);
    clearTimeout(guideDismissTimer);
    guideStepShown = 0;
    guideActive = !Storage.hasSeenGuide() && state.phase !== "won";
    renderSecretSlots(state);
    renderBoard(state);
    setActiveScreen("screen-game");
    syncCrazyGamesGameplay();
  }

  function handleRoute(route) {
    if (Drag) Drag.cancel();
    closeModal("modal-win");
    closeModal("modal-settings");
    closeModal("modal-howto");

    if (route.screen !== "game") {
      dismissGuide(false);
      Game.saveNow();
      Game.stopTimer();
      document.documentElement.dataset.bottleDensity = "normal";
    }

    if (route.screen === "home") {
      renderHomeStatus();
      setActiveScreen("screen-home");
      syncCrazyGamesGameplay();
      return;
    }

    if (route.screen === "difficulty") {
      renderDifficultyGrid();
      setActiveScreen("screen-difficulty");
      syncCrazyGamesGameplay();
      return;
    }

    if (route.screen === "game") {
      if (route.isDaily && Daily.getStats().completedToday) {
        Router.navigate({ screen: "home" }, true);
        openCompletedDailyModal();
        return;
      }
      mountGame(route.difficulty, route.isDaily, false);
    }
  }

  function renderSecretSlots(state) {
    $("secret-slots").innerHTML = state.secretOrder
      .map(
        (id, i) => `
          <div class="slot">
            <span class="slot__num">${i + 1}</span>
            <div class="bottle-item">${Bottles.getById(id).svg}</div>
          </div>`
      )
      .join("");
  }

  function renderBoard(state, justPlacedIndices = []) {
    const slotsEl = $("user-slots");
    slotsEl.innerHTML = "";

    state.slots.forEach((bottleId, idx) => {
      const slot = document.createElement("div");
      const isLocked = state.lockedSlots.includes(idx);
      slot.className = "slot";
      slot.dataset.index = idx;

      if (bottleId) {
        slot.classList.add("slot--filled");
        if (isLocked) slot.classList.add("slot--locked");
        if (state.phase !== "won" && !isLocked) slot.classList.add("slot--draggable");
        if (state.phase === "won") slot.classList.add("slot--matched");
        if (selectedSlotIndex === idx) slot.classList.add("slot--selected");

        const bottleDiv = document.createElement("div");
        bottleDiv.className = "bottle-item";
        if (selectedSlotIndex === idx) bottleDiv.classList.add("bottle-item--selected");
        if (justPlacedIndices.includes(idx)) bottleDiv.classList.add("bottle-item--just-placed");
        bottleDiv.innerHTML = Bottles.getById(bottleId).svg;
        slot.appendChild(bottleDiv);
      } else if (selectedTrayId || (state.phase === "placing" && selectedSlotIndex !== null)) {
        slot.classList.add("slot--target");
      }

      const num = document.createElement("span");
      num.className = "slot__num";
      num.textContent = idx + 1;
      slot.appendChild(num);

      if (isLocked) {
        const lock = document.createElement("span");
        lock.className = "slot__lock";
        lock.textContent = "🔒";
        slot.appendChild(lock);
      }

      slot.addEventListener("click", () => handleSlotTap(idx));
      if (Drag && state.phase !== "won" && bottleId && !isLocked) {
        Drag.attachDraggable(slot, { sourceType: "slot", slotIndex: idx, bottleId });
      }
      slotsEl.appendChild(slot);
    });

    const trayWrap = $("bottle-tray-wrap");
    const trayEl = $("bottle-tray");
    if (state.phase === "placing") {
      trayWrap.classList.remove("tray-wrap--hidden");
      trayEl.innerHTML = "";
      state.tray.forEach((bottleId) => {
        const wrap = document.createElement("div");
        wrap.className = "tray-slot";
        wrap.dataset.bottleId = bottleId;
        if (selectedTrayId === bottleId) wrap.classList.add("tray-slot--selected");

        const item = document.createElement("div");
        item.className = "bottle-item";
        if (selectedTrayId === bottleId) item.classList.add("bottle-item--selected");
        item.innerHTML = Bottles.getById(bottleId).svg;
        wrap.appendChild(item);

        wrap.addEventListener("click", () => handleTrayTap(bottleId));
        if (Drag) {
          Drag.attachDraggable(wrap, { sourceType: "tray", bottleId });
        }
        trayEl.appendChild(wrap);
      });
      $("stage-hint").textContent = selectedTrayId
        ? "Tap any slot on top of the box to place this bottle."
        : selectedSlotIndex !== null
          ? "Tap any slot to move or swap this bottle."
          : "Drag or tap bottles freely into any slot, or press ⚡ Auto-Place.";
    } else {
      trayWrap.classList.add("tray-wrap--hidden");
      $("stage-hint").textContent =
        state.phase === "won"
          ? state.isFirstTryWin
            ? "UNBELIEVABLE! Sorted on the very first try!"
            : "All bottles matched! Mystery crate unlocked!"
          : selectedSlotIndex !== null
            ? "Tap another unlocked bottle to swap positions."
            : "Drag or tap any two bottles to swap — auto-checks every move.";
    }

    updateHintButton(state);
    History.render(state);
    syncGuide(state);
  }

  function handleTrayTap(bottleId) {
    if (isAnimating || (Drag && Drag.shouldIgnoreClick())) return;
    selectedSlotIndex = null;
    selectedTrayId = selectedTrayId === bottleId ? null : bottleId;
    if (selectedTrayId) {
      Sound.playPickup();
      Haptics.pickup();
    } else {
      Sound.playClick();
      Haptics.tap();
    }
    renderBoard(Game.getState());
  }

  function handleAutoPlace() {
    if (isAnimating || (Drag && Drag.isActive())) return;
    const state = Game.getState();
    if (!state || state.phase !== "placing") return;

    selectedTrayId = null;

    const trayMap = {};
    $("bottle-tray").querySelectorAll(".tray-slot").forEach((wrap) => {
      const bottleEl = wrap.querySelector(".bottle-item");
      if (bottleEl) {
        trayMap[wrap.dataset.bottleId] = {
          el: bottleEl,
          rect: bottleEl.getBoundingClientRect()
        };
      }
    });

    const slotRects = {};
    $("user-slots").querySelectorAll(".slot").forEach((slotEl) => {
      slotRects[Number(slotEl.dataset.index)] = slotEl.getBoundingClientRect();
    });

    const result = Game.autoPlaceRemaining();
    if (!result) return;

    const flights = result.placedIndices
      .map((slotIdx) => {
        const bottleId = state.slots[slotIdx];
        const source = trayMap[bottleId];
        const toRect = slotRects[slotIdx];
        if (!source || !toRect) return null;
        return { sourceEl: source.el, fromRect: source.rect, toRect };
      })
      .filter(Boolean);

    isAnimating = true;
    Sound.playAutoPlace(flights.length);
    Haptics.autoPlace();

    Effects.animateAutoPlace(flights, () => {
      isAnimating = false;
      renderBoard(state);
      updateCorrectHud(result.correctCount, state.difficulty.count, null);
      if (result.won) triggerWin(result);
    });
  }

  function commitPlaceBottle(bottleId, slotIndex) {
    const state = Game.getState();
    if (!state || state.phase !== "placing") return;
    const result = Game.placeBottle(bottleId, slotIndex);
    if (!result) return;
    selectedTrayId = null;
    selectedSlotIndex = null;
    Sound.playPlace();
    Haptics.place();
    renderBoard(state, [slotIndex]);

    if (result.allPlaced) {
      updateCorrectHud(result.correctCount, state.difficulty.count, null);
      if (result.won) triggerWin(result);
    }
  }

  function commitMovePlaced(fromIdx, toIdx, swapped) {
    const state = Game.getState();
    if (!state || state.phase !== "placing") return;
    const result = Game.movePlacedBottle(fromIdx, toIdx);
    if (!result) return;
    selectedSlotIndex = null;
    selectedTrayId = null;
    if (!swapped) {
      Sound.playPlace();
      Haptics.place();
    }
    renderBoard(state, swapped ? [] : [toIdx]);
  }

  function commitUnplace(slotIndex) {
    const state = Game.getState();
    if (!state || state.phase !== "placing") return;
    const result = Game.unplaceBottle(slotIndex);
    if (!result) return;
    selectedSlotIndex = null;
    selectedTrayId = null;
    Sound.playCancel();
    Haptics.tap();
    renderBoard(state);
  }

  function commitSwap(fromIdx, toIdx) {
    const state = Game.getState();
    if (!state || state.phase !== "swapping") return;
    const result = Game.swapSlots(fromIdx, toIdx);
    isAnimating = false;
    $("hud-moves").textContent = state.moves;
    renderBoard(state);

    if (result) {
      updateCorrectHud(result.correctCount, state.difficulty.count, result.delta);
      if (result.won) {
        triggerWin(result);
      } else {
        Sound.playFeedback(result.delta, result.correctCount, state.difficulty.count);
        Haptics.feedback(result.delta);
        if (result.delta > 0) {
          Effects.launchWarmerSparkles($("hud-correct-box"), result.delta);
          Effects.animateCrateFeedback($("mystery-crate"), "warmer");
        } else if (result.delta < 0) {
          Effects.animateCrateFeedback($("mystery-crate"), "colder");
        }
      }
    }
  }

  function handleSlotTap(slotIndex) {
    if (isAnimating || (Drag && Drag.shouldIgnoreClick())) return;
    const state = Game.getState();
    if (!state || state.phase === "won") return;

    if (state.phase === "placing") {
      if (selectedTrayId) {
        commitPlaceBottle(selectedTrayId, slotIndex);
        return;
      }

      if (selectedSlotIndex === null) {
        if (state.slots[slotIndex] === null) return;
        selectedSlotIndex = slotIndex;
        Sound.playPickup();
        Haptics.pickup();
        renderBoard(state);
        return;
      }

      if (selectedSlotIndex === slotIndex) {
        selectedSlotIndex = null;
        Sound.playClick();
        Haptics.tap();
        renderBoard(state);
        return;
      }

      const fromIdx = selectedSlotIndex;
      const toIdx = slotIndex;
      selectedSlotIndex = null;

      if (state.slots[toIdx] === null) {
        commitMovePlaced(fromIdx, toIdx, false);
      } else {
        isAnimating = true;
        const slotEls = $("user-slots").children;
        Sound.playSwap();
        Haptics.swap();
        Effects.animateSwap(slotEls[fromIdx], slotEls[toIdx], () => {
          isAnimating = false;
          commitMovePlaced(fromIdx, toIdx, true);
        });
      }
      return;
    }

    if (state.lockedSlots.includes(slotIndex)) {
      Haptics.locked();
      showToast("That bottle is already locked in place!");
      return;
    }

    if (selectedSlotIndex === null) {
      selectedSlotIndex = slotIndex;
      Sound.playPickup();
      Haptics.pickup();
      renderBoard(state);
      return;
    }

    if (selectedSlotIndex === slotIndex) {
      selectedSlotIndex = null;
      Sound.playClick();
      Haptics.tap();
      renderBoard(state);
      return;
    }

    const fromIdx = selectedSlotIndex;
    const toIdx = slotIndex;
    selectedSlotIndex = null;
    isAnimating = true;
    updateHintButton(state);

    const slotEls = $("user-slots").children;
    Sound.playSwap();
    Haptics.swap();

    Effects.animateSwap(slotEls[fromIdx], slotEls[toIdx], () => {
      commitSwap(fromIdx, toIdx);
    });
  }

  function handleHint() {
    if (isAnimating || (Drag && Drag.isActive())) return;
    const state = Game.getState();
    const pair = Game.getHintPair();
    if (!state || !pair) return;

    selectedSlotIndex = null;
    isAnimating = true;
    updateHintButton(state);

    const slotEls = $("user-slots").children;
    Sound.playHint();
    Haptics.hint();

    Effects.animateSwap(slotEls[pair.sourceIdx], slotEls[pair.targetIdx], () => {
      const result = Game.applyHint(pair.targetIdx, pair.sourceIdx);
      isAnimating = false;
      $("hud-moves").textContent = state.moves;
      renderBoard(state);

      if (result) {
        updateCorrectHud(result.correctCount, state.difficulty.count, result.delta);
        showToast(`Slot #${pair.targetIdx + 1} locked in! (+2 moves)`);
        if (result.won) triggerWin(result);
      }
    });
  }

  function updateCorrectHud(correct, total, delta) {
    $("hud-correct").textContent = `${correct} / ${total}`;
    const deltaEl = $("hud-delta");

    if (delta === null) {
      deltaEl.textContent = correct === total ? "1ST TRY!" : "Timer started!";
      deltaEl.className = correct === total ? "hud-delta hud-delta--up" : "hud-delta hud-delta--same";
    } else if (delta > 0) {
      deltaEl.textContent = `+${delta} Warmer!`;
      deltaEl.className = "hud-delta hud-delta--up";
    } else if (delta < 0) {
      deltaEl.textContent = `${delta} Colder`;
      deltaEl.className = "hud-delta hud-delta--down";
    } else {
      deltaEl.textContent = "Same count";
      deltaEl.className = "hud-delta hud-delta--same";
    }

    Effects.pulseHud($("hud-correct-box"));
  }

  function triggerWin({ isNewBest, isFirstTryWin, luckyCount, dailyOutcome }) {
    const state = Game.getState();
    const crate = $("mystery-crate");
    const modalCard = $("modal-win").querySelector(".modal-card");

    if (CrazyGames) {
      CrazyGames.gameplayStop();
      CrazyGames.happytime();
    }

    crate.classList.add("mystery-crate--revealed");
    modalCard.classList.toggle("modal-card--miracle", isFirstTryWin);

    if (isFirstTryWin) {
      crate.classList.add("mystery-crate--miracle");
      Sound.playMiracleWin();
      Haptics.miracle();
      Effects.launchMiracleCelebration();
    } else {
      Sound.playWin();
      Haptics.win();
      Effects.launchConfetti();
    }

    setTimeout(() => {
      const stars = Game.getStars();
      if (isFirstTryWin) {
        $("win-stars").textContent = "✦ 🍀 ✦";
        $("win-title").textContent = state.isDaily ? "Miracle Daily!" : "Miracle 1st Try!";
      } else {
        $("win-stars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
        $("win-title").textContent = state.isDaily ? "Daily Complete!" : "Box Unlocked!";
      }

      if (state.isDaily && dailyOutcome) {
        $("win-difficulty").textContent = `Daily Challenge · ${state.dailyDate}`;
        $("win-best-badge").textContent = `🔥 Daily Streak: ${dailyOutcome.streak} day${dailyOutcome.streak === 1 ? "" : "s"}`;
        $("win-best-badge").classList.remove("hidden");
        $("btn-play-again").textContent = "Play Classic Mode";
      } else if (isFirstTryWin) {
        $("win-difficulty").textContent = `${state.difficulty.label} · ${state.difficulty.count} Bottles`;
        $("win-best-badge").textContent = `Lucky 1st-Try #${luckyCount} (Saved Separately)`;
        $("win-best-badge").classList.remove("hidden");
        $("btn-play-again").textContent = "Play Again";
      } else {
        $("win-difficulty").textContent = `${state.difficulty.label} · ${state.difficulty.count} Bottles`;
        $("win-best-badge").textContent = "New Best Score!";
        $("win-best-badge").classList.toggle("hidden", !isNewBest);
        $("btn-play-again").textContent = "Play Again";
      }

      $("win-moves").textContent = isFirstTryWin ? "1st Try!" : state.moves;
      $("win-time").textContent = formatTime(state.seconds);
      $("btn-win-home").classList.toggle("hidden", state.isDaily);
      openModal("modal-win");
    }, isFirstTryWin ? 1550 : 1250);
  }

  function copyShareText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast("Result copied to clipboard!"))
        .catch(() => fallbackCopyText(text));
    } else {
      fallbackCopyText(text);
    }
  }

  function fallbackCopyText(text) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("Result copied to clipboard!");
    } catch {
      showToast("Ready to share!");
    }
  }

  function syncSettingsUI() {
    const s = Storage.getSettings();
    $("toggle-sfx").checked = s.sfx;
    $("toggle-music").checked = s.music;
    $("toggle-haptics").checked = s.haptics;
    $("setting-haptics-row").classList.toggle("hidden", !Haptics.shouldShowSetting());
    const cgDevice = CrazyGames && CrazyGames.getDeviceType ? CrazyGames.getDeviceType() : null;
    const isMobileOrTablet =
      cgDevice === "mobile" ||
      cgDevice === "tablet" ||
      (!cgDevice && window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches);
    const kbItem = $("howto-keyboard-item");
    if (kbItem) kbItem.classList.toggle("hidden", isMobileOrTablet);
    applyTheme(s.theme);
  }

  function handleKeyDown(e) {
    // Prevent Space / Arrow keys from scrolling embedded portal iframes
    if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
      }
    }

    if (e.key === "Escape") {
      if (Drag && Drag.isActive()) {
        Drag.cancel();
        return;
      }
      if (hasOpenModal()) {
        closeAllModals();
        return;
      }
      if (selectedTrayId !== null || selectedSlotIndex !== null) {
        selectedTrayId = null;
        selectedSlotIndex = null;
        const state = Game.getState();
        if (state) renderBoard(state);
      }
      return;
    }

    if (!isGameScreenActive() || hasOpenModal() || isAnimating || (Drag && Drag.isActive())) return;

    const state = Game.getState();
    if (!state || state.phase === "won") return;

    const key = e.key.toLowerCase();

    if (key === "a" && state.phase === "placing") {
      handleAutoPlace();
      return;
    }

    if (key === "h" && state.phase === "swapping") {
      handleHint();
      return;
    }

    if (key === "r") {
      $("btn-game-restart").click();
      return;
    }

    const num = e.key === "0" ? 10 : Number(e.key);
    if (Number.isInteger(num) && num >= 1 && num <= state.difficulty.count) {
      const slotIdx = num - 1;
      if (state.phase === "placing") {
        // Auto-select first remaining bottle in tray if none selected yet
        if (!selectedTrayId && state.tray.length > 0) {
          selectedTrayId = state.tray[0];
        }
        handleSlotTap(slotIdx);
      } else {
        handleSlotTap(slotIdx);
      }
    }
  }

  function bindEvents() {
    $("btn-resume").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      Sound.syncMusic();
      const saved = Session.load(false);
      if (saved) Router.navigate({ screen: "game", difficulty: saved.difficultyKey, isDaily: false });
    });

    // 1-click into gameplay for new players; opens Select Difficulty when Resume is already shown
    $("btn-play").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      const savedClassic = Session.load(false);
      if (savedClassic) {
        Router.navigate({ screen: "difficulty" });
        return;
      }
      Sound.syncMusic();
      const targetDiff = Storage.getLastDifficulty();
      Router.navigate({ screen: "game", difficulty: targetDiff, isDaily: false });
    });

    $("btn-levels").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      Router.navigate({ screen: "difficulty" });
    });

    $("btn-daily").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      const stats = Daily.getStats();
      if (stats.completedToday) {
        openCompletedDailyModal();
        return;
      }
      Sound.syncMusic();
      Router.navigate({ screen: "game", difficulty: "hard", isDaily: true });
    });

    $("btn-hint").addEventListener("click", handleHint);
    $("btn-auto-place").addEventListener("click", handleAutoPlace);
    $("btn-guide-dismiss").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      dismissGuide(true);
    });

    $("btn-diff-back").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      Router.navigate({ screen: "home" });
    });

    $("btn-custom-dec").addEventListener("click", () => {
      customCount = Config.clampCustomCount(customCount - 1);
      Sound.playClick();
      Haptics.tap();
      renderCustomPicker();
    });

    $("btn-custom-inc").addEventListener("click", () => {
      customCount = Config.clampCustomCount(customCount + 1);
      Sound.playClick();
      Haptics.tap();
      renderCustomPicker();
    });

    $("custom-count-slider").addEventListener("input", (e) => {
      customCount = Config.clampCustomCount(e.target.value);
      renderCustomPicker();
    });

    $("btn-play-custom").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      Sound.syncMusic();
      Router.navigate({ screen: "game", difficulty: `custom_${customCount}`, isDaily: false });
    });

    $("btn-how-to").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      openModal("modal-howto");
    });
    $("btn-close-howto").addEventListener("click", () => closeModal("modal-howto"));

    $("btn-settings").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      syncSettingsUI();
      openModal("modal-settings");
    });
    $("btn-close-settings").addEventListener("click", () => closeModal("modal-settings"));

    document.querySelectorAll(".theme-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const s = Storage.getSettings();
        const theme = chip.dataset.themeChoice;
        Storage.saveSettings({ ...s, theme });
        applyTheme(theme);
        Sound.playClick();
        Haptics.tap();
      });
    });

    ["toggle-sfx", "toggle-music", "toggle-haptics"].forEach((id) => {
      $(id).addEventListener("change", () => {
        const s = Storage.getSettings();
        const updated = {
          ...s,
          sfx: $("toggle-sfx").checked,
          music: $("toggle-music").checked,
          haptics: $("toggle-haptics").checked
        };
        Storage.saveSettings(updated);
        Sound.syncMusic();
        syncSettingsUI();
        Sound.playClick();
        if (id === "toggle-haptics" && updated.haptics) Haptics.pickup();
      });
    });

    $("btn-game-settings").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      syncSettingsUI();
      openModal("modal-settings");
    });

    $("btn-reset-scores").addEventListener("click", () => {
      Storage.clearScores();
      renderDifficultyGrid();
      Haptics.tap();
      showToast("Best scores cleared");
    });

    $("btn-game-home").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      const state = Game.getState();
      Game.saveNow();
      Game.stopTimer();
      Router.navigate(state && state.isDaily ? { screen: "home" } : { screen: "difficulty" });
    });

    $("btn-game-home-direct").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      Game.saveNow();
      Game.stopTimer();
      Router.navigate({ screen: "home" });
    });

    $("btn-game-restart").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      const state = Game.getState();
      if (!state) return;
      if (state.isDaily && Daily.getStats().completedToday) {
        showToast("Today's Daily Challenge is already completed!");
        return;
      }
      Session.clear(state.isDaily);
      mountGame(state.difficulty.key, state.isDaily, true);
    });

    $("btn-play-again").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      closeModal("modal-win");
      const state = Game.getState();
      const proceed = () => {
        if (viewingCompletedDaily || (state && state.isDaily)) {
          viewingCompletedDaily = false;
          Router.navigate({ screen: "difficulty" });
        } else if (state) {
          Session.clear(false);
          mountGame(state.difficulty.key, false, true);
        }
      };

      if (CrazyGames) {
        CrazyGames.requestMidgameAd(proceed);
      } else {
        proceed();
      }
    });

    $("btn-win-home").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      viewingCompletedDaily = false;
      closeModal("modal-win");
      Router.navigate({ screen: "difficulty" });
    });

    $("btn-share-result").addEventListener("click", () => {
      Haptics.tap();
      // CrazyGames policy: never include external playable-web URLs when running on CrazyGames
      const onPortal = CrazyGames && CrazyGames.isOnPortal();
      const urlSuffix = onPortal ? "" : "\nhttps://mudasirunar.github.io/bottle_sort/";
      const dailyUrlSuffix = onPortal ? "" : "\nhttps://mudasirunar.github.io/bottle_sort/#/daily";
      let text;

      if (viewingCompletedDaily) {
        const stats = Daily.getStats();
        const r = stats.todayResult;
        const stars = "★".repeat(r.stars) + "☆".repeat(3 - r.stars);
        text = r.moves === 0
          ? `🍀 MIRACLE 1ST TRY on Bottle Sort Daily (${Daily.getFormattedDate()})!\n🔥 Streak: ${stats.streak} day${stats.streak === 1 ? "" : "s"}${dailyUrlSuffix}`
          : `🍾 Bottle Sort Daily (${Daily.getFormattedDate()})\nSolved in ${r.moves} moves (${formatTime(r.seconds)}) · ${stars}\n🔥 Streak: ${stats.streak} day${stats.streak === 1 ? "" : "s"}${dailyUrlSuffix}`;
      } else {
        const state = Game.getState();
        if (!state) return;
        const stars = "★".repeat(Game.getStars()) + "☆".repeat(3 - Game.getStars());
        if (state.isDaily) {
          const { streak } = Daily.getStats();
          text = state.isFirstTryWin
            ? `🍀 MIRACLE 1ST TRY on Bottle Sort Daily (${state.dailyDate})!\n🔥 Streak: ${streak} day${streak === 1 ? "" : "s"}${dailyUrlSuffix}`
            : `🍾 Bottle Sort Daily (${state.dailyDate})\nSolved in ${state.moves} moves (${formatTime(state.seconds)}) · ${stars}\n🔥 Streak: ${streak} day${streak === 1 ? "" : "s"}${dailyUrlSuffix}`;
        } else if (state.isFirstTryWin) {
          text = `🍀 MIRACLE 1ST TRY in Bottle Sort (${state.difficulty.label} - ${state.difficulty.count} bottles)! Zero swaps!${urlSuffix}`;
        } else {
          text = `🍾 Bottle Sort (${state.difficulty.label} - ${state.difficulty.count} bottles)\nSolved in ${state.moves} moves (${formatTime(state.seconds)}) · ${stars}${urlSuffix}`;
        }
      }

      copyShareText(text);
    });

    document.querySelectorAll(".modal").forEach((m) => {
      m.addEventListener("click", (e) => {
        if (e.target === m) closeModal(m.id);
      });
    });

    document.addEventListener("keydown", handleKeyDown);

    // Save exact timer & board if user switches apps or closes tab
    window.addEventListener("pagehide", () => {
      Game.saveNow();
      if (CrazyGames) CrazyGames.gameplayStop();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) Game.saveNow();
      syncCrazyGamesGameplay();
    });
  }

  function init() {
    renderHomeShowcase();
    syncSettingsUI();
    History.init();
    if (Drag) {
      Drag.init({
        canDrag: () => !isAnimating && !hasOpenModal() && isGameScreenActive(),
        getState: () => Game.getState(),
        onDragStart: () => {
          selectedTrayId = null;
          selectedSlotIndex = null;
          document
            .querySelectorAll(".slot--selected, .slot--target, .tray-slot--selected, .bottle-item--selected")
            .forEach((el) => {
              el.classList.remove("slot--selected", "slot--target", "tray-slot--selected", "bottle-item--selected");
            });
        },
        onDropPlace: (bottleId, slotIndex) => commitPlaceBottle(bottleId, slotIndex),
        onDropMovePlaced: (fromIdx, toIdx, swapped) => commitMovePlaced(fromIdx, toIdx, swapped),
        onDropUnplace: (slotIndex) => commitUnplace(slotIndex),
        onDropSwap: (fromIdx, toIdx) => commitSwap(fromIdx, toIdx),
        onDropLocked: () => showToast("That bottle is already locked in place!")
      });
    }
    bindEvents();
    Router.init(handleRoute);

    if (CrazyGames) {
      CrazyGames.init({
        onMuteChange: (muted) => Sound.setExternalMute(muted)
      }).then(() => {
        syncSettingsUI();
        syncCrazyGamesGameplay();
      });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
  return { mountGame };
})();