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
    Campaign,
    Session,
    Router,
    Game,
    Effects,
    Mascot,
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
  const FLAME_ICON_SVG =
    '<svg class="win-hint-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c.7 3.2-1.2 5.2-2.6 6.8C7.8 10.6 7 12.2 7 14.3A5 5 0 0 0 12 19.5a5 5 0 0 0 5-5.2c0-2.5-1.3-4.7-2.6-6.2-.2 1.4-1 2.4-2 2.9.6-2.1.7-5-.4-9z"/></svg>';

  const HINT_BULB_SVG =
    '<svg class="win-hint-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6" fill="none"/><path d="M10 22h4" fill="none"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>';

  const BOTTLE_ICON_SVG =
    '<svg class="pill-bottle-icon" width="13" height="15" viewBox="0 0 18 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 2h4v3.5l2.5 3.2A3 3 0 0 1 14 10.6V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9.4a3 3 0 0 1 .5-1.9L7 5.5V2z" fill="currentColor" fill-opacity="0.22"/><path d="M6.5 2h5"/><line x1="4.5" y1="14" x2="13.5" y2="14" stroke-opacity="0.7"/></svg>';

  const BOLT_ICON_SVG =
    '<svg class="bolt-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>';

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
      state.phase !== "won" && state.phase !== "failed";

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

  function isWinModalLocked() {
    return $("modal-win").classList.contains("modal--open") && !viewingCompletedDaily;
  }

  function closeModal(id) {
    if (id === "modal-win") {
      viewingCompletedDaily = false;
      if (Effects && Effects.cancelHintReward) Effects.cancelHintReward();
    }
    $(id).classList.remove("modal--open");
    syncCrazyGamesGameplay();
  }

  function closeAllModals() {
    viewingCompletedDaily = false;
    if (Effects && Effects.cancelHintReward) {
      Effects.cancelHintReward();
    }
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
      text = `Drag or tap bottles into slots — or hit ${BOLT_ICON_SVG} Auto-Place!`;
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
      $("guide-step-text").innerHTML = text;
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
    // Primary Campaign button
    const progress = Campaign.getProgress();
    const spec = Campaign.getLevelSpec(progress.currentLevel);
    const savedCampaign = Session.load("campaign");
    const hasSavedCurrent = Boolean(savedCampaign && savedCampaign.campaignLevel === spec.level);

    if (hasSavedCurrent) {
      $("campaign-btn-title").textContent = spec.isVault
        ? `▶ Resume Vault · Lv.${spec.level}`
        : `▶ Resume · Level ${spec.level}`;
      $("campaign-btn-sub").textContent =
        savedCampaign.phase === "placing"
          ? `${spec.count} Bottles · ${savedCampaign.tray.length} left to place`
          : spec.isVault
            ? `${savedCampaign.moves}/${spec.moveLimit} moves · ${savedCampaign.correctCount}/${spec.count} correct`
            : `${savedCampaign.moves} moves · ${savedCampaign.correctCount}/${spec.count} correct`;
    } else {
      $("campaign-btn-title").textContent = spec.isVault
        ? `Vault Challenge · Lv.${spec.level}`
        : `Play · Level ${spec.level}`;
      $("campaign-btn-sub").textContent = spec.isVault
        ? `${spec.mascotName} · ${spec.count} Bottles · ${spec.moveLimit} Moves`
        : `${spec.tierLabel} · ${spec.count} Bottles`;
    }
    $("campaign-btn-pill").textContent = `★ ${progress.totalStars}`;

    // Daily Challenge button (6-8 bottles random per day)
    const stats = Daily.getStats();
    const savedDaily = Session.load("daily");
    const dailyCount = Daily.getDailyCount();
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
      $("daily-btn-sub").textContent = `${dailyCount} Bottles · New puzzle every day`;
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
    modalCard.classList.add("modal-card--daily");

    $("win-stars").textContent = isMiracle ? "✦ 🍀 ✦" : "★".repeat(stars) + "☆".repeat(3 - stars);
    $("win-title").textContent = isMiracle ? "Miracle Daily!" : "Daily Solved!";
    $("win-difficulty").textContent = `Daily Challenge · ${Daily.getFormattedDate()} · ${Daily.getDailyCount()} Bottles`;
    $("win-best-badge").innerHTML = `${FLAME_ICON_SVG}${stats.streak}-Day Streak`;
    $("win-best-badge").classList.add("best-badge--streak");
    $("win-best-badge").classList.remove("hidden");
    $("win-daily-note").textContent = "You've already played today's Daily Challenge. Come back tomorrow for a new one!";
    $("win-daily-note").classList.remove("hidden");
    $("win-moves").textContent = isMiracle ? "1st Try!" : moves;
    $("win-time").textContent = formatTime(seconds);
    $("btn-play-again").classList.add("hidden");
    $("btn-win-home").textContent = "OK";
    $("btn-win-home").className = "btn btn--primary";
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

  function updateMovesHud(state) {
    const el = $("hud-moves");
    if (!el || !state) return;
    if (state.isVault && state.moveLimit) {
      el.textContent = `${state.moves} / ${state.moveLimit}`;
      const left = state.moveLimit - state.moves;
      el.classList.toggle("hud-value--danger", left <= 3 && state.phase === "swapping");
    } else {
      el.textContent = state.moves;
      el.classList.remove("hud-value--danger");
    }
  }

  function mountGame(difficultyKey, options = {}) {
    // Support legacy boolean signature mountGame(diff, isDaily, forceFresh)
    const opts =
      typeof options === "boolean"
        ? { mode: options ? "daily" : "classic", isDaily: options, forceFresh: Boolean(arguments[2]) }
        : options;

    const mode = opts.mode || (opts.isDaily ? "daily" : "classic");
    const isDaily = mode === "daily";
    const isCampaign = mode === "campaign";
    const forceFresh = Boolean(opts.forceFresh);
    const skipIntro = Boolean(opts.skipIntro);

    if (Drag) Drag.cancel();
    selectedTrayId = null;
    selectedSlotIndex = null;
    isAnimating = false;
    viewingCompletedDaily = false;

    if (mode === "classic" && Config.resolveDifficulty(difficultyKey)) {
      Storage.saveLastDifficulty(difficultyKey);
    }

    const onTick = (sec) => {
      $("hud-timer").textContent = formatTime(sec);
    };

    const targetLevel = isCampaign ? (opts.level || Campaign.getProgress().currentLevel) : null;
    const saved = !forceFresh ? Session.load(mode) : null;
    const canRestore = Boolean(
      saved &&
        (isCampaign
          ? saved.campaignLevel === targetLevel
          : isDaily
            ? saved.isDaily
            : !saved.isDaily && saved.difficultyKey === difficultyKey)
    );

    const state = canRestore
      ? Game.restoreRound(saved, onTick)
      : Game.startRound(difficultyKey, onTick, { mode, isDaily, level: targetLevel });

    // Top bar nav: Campaign & Daily show Home icon only; Classic shows < Back + Home
    $("btn-game-home").classList.toggle("hidden", mode !== "classic");

    const pill = $("hud-difficulty");
    pill.classList.toggle("difficulty-pill--vault", Boolean(state.isVault));
    if (isCampaign) {
      if (state.isVault) {
        pill.innerHTML = `Vault · Lv.${state.campaignLevel}<span class="pill-sep">·</span><span class="pill-bottles" aria-label="${state.difficulty.count} bottles">${BOTTLE_ICON_SVG}${state.difficulty.count}</span>`;
      } else {
        pill.innerHTML = `Level ${state.campaignLevel}<span class="pill-sep">·</span><span class="pill-bottles" aria-label="${state.difficulty.count} bottles">${BOTTLE_ICON_SVG}${state.difficulty.count}</span>`;
      }
    } else if (isDaily) {
      pill.innerHTML = `Daily<span class="pill-sep">·</span><span class="pill-bottles" aria-label="${state.difficulty.count} bottles">${BOTTLE_ICON_SVG}${state.difficulty.count}</span>`;
    } else {
      pill.innerHTML = `${state.difficulty.label}<span class="pill-sep">·</span><span class="pill-bottles" aria-label="${state.difficulty.count} bottles">${BOTTLE_ICON_SVG}${state.difficulty.count}</span>`;
    }

    $("screen-game").classList.toggle("screen--vault", Boolean(state.isVault));
    updateMovesHud(state);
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

    if (Mascot) {
      if (state.isVault && state.campaignSpec) {
        const showIntro = !canRestore && !skipIntro;
        Mascot.mount(state.campaignSpec, showIntro);
        if (showIntro && Sound.playVaultIntro) Sound.playVaultIntro();
      } else {
        Mascot.hide();
      }
    }

    syncCrazyGamesGameplay();
  }

  function handleRoute(route) {
    if (Drag) Drag.cancel();
    closeModal("modal-win");
    closeModal("modal-fail");
    closeModal("modal-settings");
    closeModal("modal-howto");

    if (route.screen !== "game") {
      dismissGuide(false);
      if (Mascot) Mascot.hide();
      $("screen-game").classList.remove("screen--vault");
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
      if (route.mode === "daily" && Daily.getStats().completedToday) {
        Router.navigate({ screen: "home" }, true);
        openCompletedDailyModal();
        return;
      }
      mountGame(route.difficulty, {
        mode: route.mode || (route.isDaily ? "daily" : "classic"),
        isDaily: Boolean(route.isDaily)
      });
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
      $("stage-hint").innerHTML = selectedTrayId
        ? "Tap any slot on top of the box to place this bottle."
        : selectedSlotIndex !== null
          ? "Tap any slot to move or swap this bottle."
          : `Drag or tap bottles freely into any slot, or press ${BOLT_ICON_SVG} Auto-Place.`;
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
    updateMovesHud(state);
    renderBoard(state);

    if (result) {
      updateCorrectHud(result.correctCount, state.difficulty.count, result.delta);
      if (result.won) {
        triggerWin(result);
      } else if (result.failed) {
        triggerVaultFail(state);
      } else {
        Sound.playFeedback(result.delta, result.correctCount, state.difficulty.count);
        Haptics.feedback(result.delta);
        if (result.delta > 0) {
          Effects.launchWarmerSparkles($("hud-correct-box"), result.delta);
          Effects.animateCrateFeedback($("mystery-crate"), "warmer");
          if (state.isVault && Mascot) Mascot.reactWarmer();
        } else if (result.delta < 0) {
          Effects.animateCrateFeedback($("mystery-crate"), "colder");
          if (state.isVault && Mascot) Mascot.reactColder();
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
      updateMovesHud(state);
      renderBoard(state);

      if (result) {
        updateCorrectHud(result.correctCount, state.difficulty.count, result.delta);
        showToast(`Slot #${pair.targetIdx + 1} locked in! (+2 moves)`);
        if (result.won) {
          triggerWin(result);
        } else if (result.failed) {
          triggerVaultFail(state);
        } else if (state.isVault && Mascot && result.delta > 0) {
          Mascot.reactWarmer();
        }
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

  function triggerVaultFail(state) {
    if (CrazyGames) CrazyGames.gameplayStop();
    if (Mascot) Mascot.reactFail();
    if (Sound.playVaultFail) Sound.playVaultFail();
    Haptics.locked();

    $("fail-subtitle").textContent = `${state.campaignSpec ? state.campaignSpec.mascotName : "Vault Challenge"} · Level ${state.campaignLevel}`;
    $("fail-moves").textContent = `${state.moves} / ${state.moveLimit}`;
    $("fail-matched").textContent = `${state.correctCount} / ${state.difficulty.count}`;

    // Snappy beat for the evil laugh before showing Retry modal (mascot keeps laughing in background)
    setTimeout(() => {
      openModal("modal-fail");
    }, 650);
  }

  function triggerWin({ isNewBest, isFirstTryWin, luckyCount, dailyOutcome, campaignOutcome }) {
    const state = Game.getState();
    const crate = $("mystery-crate");
    const modalCard = $("modal-win").querySelector(".modal-card");

    if (CrazyGames) {
      CrazyGames.gameplayStop();
      CrazyGames.happytime();
    }

    crate.classList.add("mystery-crate--revealed");
    modalCard.classList.toggle("modal-card--miracle", isFirstTryWin);
    modalCard.classList.toggle("modal-card--daily", Boolean(state.isDaily));

    if (state.isVault && Mascot) {
      Mascot.reactWin();
      if (Sound.playVaultDefeat) Sound.playVaultDefeat();
    }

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
        $("win-title").textContent = state.isDaily
          ? "Miracle Daily!"
          : state.isVault
            ? "Vault Cracked!"
            : "Miracle 1st Try!";
      } else {
        $("win-stars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
        $("win-title").textContent = state.isDaily
          ? "Daily Complete!"
          : state.isVault
            ? "Vault Unlocked!"
            : state.mode === "campaign"
              ? `Level ${state.campaignLevel} Cleared!`
              : "Box Unlocked!";
      }

      $("win-best-badge").classList.remove("best-badge--streak");
      $("win-daily-note").classList.add("hidden");
      $("btn-play-again").classList.remove("hidden");
      $("btn-win-home").className = "btn btn--secondary";
      if (state.mode === "campaign" && campaignOutcome) {
        $("win-difficulty").textContent = state.isVault
          ? `${state.campaignSpec.mascotName} Defeated · ${state.difficulty.count} Bottles`
          : `${state.campaignSpec.tierLabel} · ${state.difficulty.count} Bottles`;
        if (campaignOutcome.hintEarned > 0) {
          $("win-best-badge").innerHTML = `${HINT_BULB_SVG}+${campaignOutcome.hintEarned} Hint Earned`;
          $("win-best-badge").classList.remove("hidden");
        } else {
          $("win-best-badge").textContent = "";
          $("win-best-badge").classList.add("hidden");
        }
        $("btn-play-again").textContent = `Level ${campaignOutcome.nextLevel}`;
        $("btn-win-home").textContent = "Home";
        $("btn-win-home").classList.remove("hidden");
      } else if (state.isDaily && dailyOutcome) {
        $("win-difficulty").textContent = `Daily Challenge · ${state.dailyDate} · ${state.difficulty.count} Bottles`;
        $("win-best-badge").innerHTML = `${FLAME_ICON_SVG}${dailyOutcome.streak}-Day Streak · Come back tomorrow`;
        $("win-best-badge").classList.add("best-badge--streak");
        $("win-best-badge").classList.remove("hidden");
        $("btn-play-again").textContent = "Play Campaign";
        $("btn-win-home").textContent = "Home";
        $("btn-win-home").classList.remove("hidden");
      } else if (isFirstTryWin) {
        $("win-difficulty").textContent = `${state.difficulty.label} · ${state.difficulty.count} Bottles`;
        $("win-best-badge").textContent = `Lucky 1st-Try #${luckyCount} (Saved Separately)`;
        $("win-best-badge").classList.remove("hidden");
        $("btn-play-again").textContent = "Play Again";
        $("btn-win-home").textContent = "Change Difficulty";
        $("btn-win-home").classList.remove("hidden");
      } else {
        $("win-difficulty").textContent = `${state.difficulty.label} · ${state.difficulty.count} Bottles`;
        $("win-best-badge").textContent = "New Best Score!";
        $("win-best-badge").classList.toggle("hidden", !isNewBest);
        $("btn-play-again").textContent = "Play Again";
        $("btn-win-home").textContent = "Change Difficulty";
        $("btn-win-home").classList.remove("hidden");
      }

      $("win-moves").textContent = isFirstTryWin ? "1st Try!" : state.moves;
      $("win-time").textContent = formatTime(state.seconds);
      openModal("modal-win");

      if (
        state.mode === "campaign" &&
        campaignOutcome &&
        campaignOutcome.hintEarned > 0 &&
        Effects &&
        Effects.animateHintReward
      ) {
        const preCount = Math.max(0, campaignOutcome.hintsLeft - campaignOutcome.hintEarned);
        const postCount = campaignOutcome.hintsLeft;
        setTimeout(() => {
          if (!$("modal-win").classList.contains("modal--open")) return;
          Effects.animateHintReward(
            $("win-best-badge"),
            $("btn-hint"),
            $("hint-count"),
            preCount,
            postCount,
            () => {
              if (Sound.playHintEarned) Sound.playHintEarned();
              Haptics.hint();
            }
          );
        }, 260);
      }
    }, isFirstTryWin ? 1550 : state.isVault ? 1450 : 1250);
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
        if (!$("modal-fail").classList.contains("modal--open") && !isWinModalLocked()) closeAllModals();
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
    // Primary Home button launches Campaign directly (auto-resumes if mid-level)
    $("btn-play").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      Sound.syncMusic();
      Router.navigate({ screen: "game", mode: "campaign", isDaily: false });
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
      Router.navigate({ screen: "game", mode: "daily", isDaily: true });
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
      if (state.mode === "campaign" && state.phase === "won") return;
      if (state.isDaily && Daily.getStats().completedToday) {
        showToast("Today's Daily Challenge is already completed!");
        return;
      }
      Session.clear(state.mode);
      mountGame(state.difficulty.key, {
        mode: state.mode,
        isDaily: state.isDaily,
        level: state.campaignLevel,
        forceFresh: true,
        skipIntro: true
      });
    });

    $("btn-play-again").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      const wasCompletedDaily = viewingCompletedDaily;
      const state = Game.getState();
      closeModal("modal-win");
      const proceed = () => {
        if (wasCompletedDaily || (state && state.isDaily)) {
          Router.navigate({ screen: "game", mode: "campaign", isDaily: false });
        } else if (state && state.mode === "campaign") {
          mountGame(null, { mode: "campaign", forceFresh: true });
        } else if (state) {
          Session.clear("classic");
          mountGame(state.difficulty.key, { mode: "classic", forceFresh: true });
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
      const wasCompletedDaily = viewingCompletedDaily;
      const state = Game.getState();
      const wasDaily = Boolean(state && state.isDaily);
      const wasCampaign = Boolean(state && state.mode === "campaign");
      closeModal("modal-win");
      if (wasCompletedDaily) return;
      Router.navigate({ screen: wasCampaign || wasDaily ? "home" : "difficulty" });
    });

    $("btn-retry-vault").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      closeModal("modal-fail");
      const state = Game.getState();
      mountGame(null, {
        mode: "campaign",
        level: state ? state.campaignLevel : Campaign.getProgress().currentLevel,
        forceFresh: true,
        skipIntro: true
      });
    });

    $("btn-fail-home").addEventListener("click", () => {
      Sound.playClick();
      Haptics.tap();
      closeModal("modal-fail");
      Router.navigate({ screen: "home" });
    });

    document.querySelectorAll(".modal").forEach((m) => {
      m.addEventListener("click", (e) => {
        if (e.target === m && m.id !== "modal-fail" && !(m.id === "modal-win" && isWinModalLocked())) closeModal(m.id);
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