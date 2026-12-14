const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");

function createBrowserSandbox() {
  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear()
  };

  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    Infinity,
    setInterval,
    clearInterval,
    setTimeout,
    clearTimeout,
    localStorage,
    window: null,
    navigator: {}
  };
  sandbox.window = sandbox;
  sandbox.window.location = { hash: "#/", replace: () => {} };
  sandbox.window.history = { replaceState: () => {} };
  sandbox.window.addEventListener = () => {};

  vm.createContext(sandbox);

  const loadOrder = [
    "js/config.js",
    "js/crazygames.js",
    "js/storage.js",
    "js/bottles.js",
    "js/daily.js",
    "js/campaign.js",
    "js/session.js",
    "js/router.js",
    "js/game.js"
  ];

  for (const rel of loadOrder) {
    const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    vm.runInContext(code, sandbox, { filename: rel });
  }

  return sandbox;
}

test("Version parity and relative-path compliance across index.html, config.js, and README.md", () => {
  const sandbox = createBrowserSandbox();
  const version = sandbox.BottleSort.Config.VERSION;
  assert.match(version, /^\d+\.\d+\.\d+$/);

  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");

  // No root-relative asset paths (CrazyGames requirement)
  assert.equal(/(href|src)="\//.test(html), false, "index.html must not contain root-relative (/) paths");

  // All ?v= query strings match Config.VERSION
  const versions = [...html.matchAll(/\?v=(\d+\.\d+\.\d+)/g)].map((m) => m[1]);
  assert.ok(versions.length >= 18, "Expected cache-busted CSS/JS tags in index.html");
  for (const v of versions) {
    assert.equal(v, version, `Mismatched ?v=${v} in index.html (expected ${version})`);
  }

  assert.ok(html.includes(`class="brand-badge">v${version}<`), "brand-badge version mismatch in index.html");
  assert.ok(readme.includes(`**Version:** \`${version}\``), "Version mismatch in README.md");

  const changelog = fs.readFileSync(path.join(ROOT, "docs/CHANGELOG.md"), "utf8");
  const prd = fs.readFileSync(path.join(ROOT, "docs/PRD.md"), "utf8");
  const arch = fs.readFileSync(path.join(ROOT, "docs/ARCHITECTURE.md"), "utf8");

  assert.ok(changelog.includes(`## [${version}]`), `Missing ## [${version}] entry in docs/CHANGELOG.md`);
  assert.ok(prd.includes(`**Current Version:** \`${version}\``), `Version mismatch in docs/PRD.md`);
  assert.ok(arch.includes(`Project File Structure (\`v${version}\`)`), `Version mismatch in docs/ARCHITECTURE.md`);
});

test("Bottles and difficulty definitions are valid and unique", () => {
  const { Config, Bottles } = createBrowserSandbox().BottleSort;
  for (const diff of Object.values(Config.DIFFICULTIES)) {
    const subset = Bottles.getSubset(diff.count);
    assert.equal(subset.length, diff.count);
    const ids = new Set(subset.map((b) => b.id));
    assert.equal(ids.size, diff.count);
  }
});

test("Daily Challenge PRNG is deterministic and tray never matches secret order", () => {
  const { Bottles, Daily } = createBrowserSandbox().BottleSort;
  const ids = Bottles.getSubset(6).map((b) => b.id);

  const orderA = Daily.getDailyOrder(ids);
  const orderB = Daily.getDailyOrder(ids);
  assert.deepEqual(orderA, orderB);
  assert.equal(orderA.length, 6);

  const tray = Daily.getDailyTray(ids, orderA);
  assert.equal(tray.length, 6);
  assert.notDeepEqual(tray, orderA);
});

test("Auto-Place preserves manual placements and enforces <= 25% match cap", () => {
  const { Game } = createBrowserSandbox().BottleSort;

  for (let trial = 0; trial < 25; trial++) {
    const state = Game.startRound("hard", null, { isDaily: false });
    const firstBottle = state.tray[0];
    Game.placeBottle(firstBottle, 0);

    const res = Game.autoPlaceRemaining();
    assert.ok(res);
    assert.equal(state.slots[0], firstBottle, "Manual placement at slot 0 must be preserved");
    assert.equal(state.tray.length, 0);

    // If manual slot 0 wasn't already exceeding 25%, cap should hold
    const maxAllowed = Math.floor(state.difficulty.count * 0.25);
    assert.ok(
      res.correctCount <= Math.max(maxAllowed, 1),
      `Expected <= ${Math.max(maxAllowed, 1)} matches, got ${res.correctCount}`
    );
    Game.stopTimer();
  }
});

test("Swap, Hint lock-in (+2 moves), locked slot protection, and Win transition", () => {
  const { Game, Session } = createBrowserSandbox().BottleSort;
  const state = Game.startRound("easy", null, { isDaily: false });

  // Place all bottles via autoPlaceRemaining
  const placed = Game.autoPlaceRemaining();
  assert.ok(placed);

  if (state.phase === "swapping") {
    const movesBefore = state.moves;
    const swapRes = Game.swapSlots(0, 1);
    assert.ok(swapRes);
    assert.equal(state.moves, movesBefore + 1);
  }

  // If still swapping, test Hint lock-in
  if (state.phase === "swapping") {
    const pair = Game.getHintPair();
    assert.ok(pair);
    const movesBeforeHint = state.moves;
    const hintRes = Game.applyHint(pair.targetIdx, pair.sourceIdx);
    assert.ok(hintRes);
    assert.equal(state.moves, movesBeforeHint + 2);
    assert.ok(state.lockedSlots.includes(pair.targetIdx));

    // Attempting to swap a locked slot must return null
    const otherIdx = (pair.targetIdx + 1) % state.difficulty.count;
    assert.equal(Game.swapSlots(pair.targetIdx, otherIdx), null);
  }

  // Solve remaining bottles to verify win transition
  while (state.phase === "swapping") {
    let swapped = false;
    for (let i = 0; i < state.secretOrder.length; i++) {
      if (state.slots[i] !== state.secretOrder[i]) {
        const j = state.slots.indexOf(state.secretOrder[i]);
        Game.swapSlots(i, j);
        swapped = true;
        break;
      }
    }
    if (!swapped) break;
  }

  assert.equal(state.phase, "won");
  assert.equal(Session.load(false), null, "Active session should be cleared upon winning");
  Game.stopTimer();
});

test("Timer pauseTimer and resumeTimer behave safely across phases", () => {
  const { Game } = createBrowserSandbox().BottleSort;
  const state = Game.startRound("medium", null, { isDaily: false });

  // Placing phase: resumeTimer should be a safe no-op
  Game.resumeTimer();
  Game.pauseTimer();
  assert.equal(state.seconds, 0);

  Game.autoPlaceRemaining();
  Game.pauseTimer();
  Game.resumeTimer();
  Game.stopTimer();
});

test("Router parses all valid routes and falls back to home", () => {
  const { Router } = createBrowserSandbox().BottleSort;
  const parse = (h) => ({ ...Router.parseHash(h) });
  assert.deepEqual(parse("#/"), { screen: "home" });
  assert.deepEqual(parse("#/classic"), { screen: "difficulty" });
  assert.deepEqual(parse("#/levels"), { screen: "difficulty" });
  assert.deepEqual(parse("#/campaign"), { screen: "game", mode: "campaign", isDaily: false });
  assert.deepEqual(parse("#/daily"), { screen: "game", mode: "daily", difficulty: "daily", isDaily: true });
  assert.deepEqual(parse("#/play/extreme"), { screen: "game", mode: "classic", difficulty: "extreme", isDaily: false });
  assert.deepEqual(parse("#/play/invalid"), { screen: "home" });
});

test("CrazyGames SDK adapter degrades gracefully when SDK is absent", async () => {
  const { CrazyGames } = createBrowserSandbox().BottleSort;
  const ok = await CrazyGames.init();
  assert.equal(ok, false);
  assert.equal(CrazyGames.isAvailable(), false);
  assert.equal(CrazyGames.isOnPortal(), false);
  assert.equal(CrazyGames.getDeviceType(), null);

  let called = false;
  CrazyGames.gameplayStart();
  CrazyGames.happytime();
  CrazyGames.gameplayStop();
  CrazyGames.requestMidgameAd(() => {
    called = true;
  });
  assert.equal(called, true);
});

test("10-bottle palette and Custom Mode (3-10 bottles) work end-to-end", () => {
  const { Config, Bottles, Router, Game } = createBrowserSandbox().BottleSort;

  assert.equal(Bottles.LIST.length, 10);
  const allIds = new Set(Bottles.LIST.map((b) => b.id));
  assert.equal(allIds.size, 10);

  // Router & Config resolution for Custom Mode
  assert.deepEqual({ ...Router.parseHash("#/play/custom/10") }, {
    screen: "game",
    mode: "classic",
    difficulty: "custom_10",
    isDaily: false
  });
  assert.deepEqual({ ...Router.parseHash("#/play/custom/99") }, { screen: "home" });

  const diff10 = Config.resolveDifficulty("custom_10");
  assert.equal(diff10.count, 10);
  assert.equal(diff10.maxHints, 3);
  assert.equal(Config.resolveDifficulty("custom_2"), null);
  assert.equal(Config.resolveDifficulty("custom_11"), null);

  // Full 10-bottle Custom round
  const state = Game.startRound("custom_10", null, { isDaily: false });
  assert.equal(state.secretOrder.length, 10);
  assert.equal(state.tray.length, 10);

  const placed = Game.autoPlaceRemaining();
  assert.ok(placed);
  assert.ok(placed.correctCount <= 2, `10-bottle Auto-Place should cap at <= 2 matches, got ${placed.correctCount}`);

  while (state.phase === "swapping") {
    let swapped = false;
    for (let i = 0; i < state.secretOrder.length; i++) {
      if (state.slots[i] !== state.secretOrder[i]) {
        const j = state.slots.indexOf(state.secretOrder[i]);
        Game.swapSlots(i, j);
        swapped = true;
        break;
      }
    }
    if (!swapped) break;
  }
  assert.equal(state.phase, "won");
  Game.stopTimer();
});

test("Phase 1 allows freely moving, swapping, replacing, and unplacing bottles at 0 moves", () => {
  const { BottleSort } = createBrowserSandbox();
  const { Game } = BottleSort;

  const state = Game.startRound("easy", null, { isDaily: false });
  const [b0, b1, b2] = [...state.tray];

  // Place first two bottles
  Game.placeBottle(b0, 0);
  Game.placeBottle(b1, 1);
  assert.equal(state.phase, "placing");
  assert.equal(state.moves, 0);

  // Move placed bottle to an empty slot
  const mv = Game.movePlacedBottle(0, 2);
  assert.equal(mv.moved, true);
  assert.equal(mv.swapped, false);
  assert.equal(state.slots[0], null);
  assert.equal(state.slots[2], b0);

  // Swap two placed bottles
  const sw = Game.movePlacedBottle(1, 2);
  assert.equal(sw.swapped, true);
  assert.equal(state.slots[1], b0);
  assert.equal(state.slots[2], b1);

  // Replace an occupied slot with a bottle from the tray
  Game.placeBottle(b2, 1);
  assert.equal(state.slots[1], b2);
  assert.ok(state.tray.includes(b0), "Displaced bottle returns to tray");

  // Unplace a bottle back to tray
  const un = Game.unplaceBottle(2);
  assert.equal(un.bottleId, b1);
  assert.equal(state.slots[2], null);
  assert.ok(state.tray.includes(b1));
  assert.equal(state.moves, 0);
  assert.equal(state.phase, "placing");
});

test("First-round guide flag defaults to unseen for new players and skips returning players", () => {
  const { Storage } = createBrowserSandbox().BottleSort;
  assert.equal(Storage.hasSeenGuide(), false);

  Storage.markGuideSeen();
  assert.equal(Storage.hasSeenGuide(), true);

  // Returning player with an existing best score should also skip the guide
  const fresh = createBrowserSandbox().BottleSort.Storage;
  assert.equal(fresh.hasSeenGuide(), false);
  fresh.saveBestScore("medium", 4, 20);
  assert.equal(fresh.hasSeenGuide(), true);
});

test("Campaign tier curve, Vault move limits, per-player Vault order lock, shared Hint Bank, and scoring", () => {
  const { Campaign, Game, Storage } = createBrowserSandbox().BottleSort;

  // Tier specs & Vault move limits
  const l1 = Campaign.getLevelSpec(1);
  assert.equal(l1.count, 4);
  assert.equal(l1.isVault, false);
  assert.equal(l1.tier, "early");

  const l10 = Campaign.getLevelSpec(10);
  assert.equal(l10.isVault, true);
  assert.equal(l10.count, 7);
  assert.equal(l10.moveLimit, 16);

  const l30 = Campaign.getLevelSpec(30);
  assert.equal(l30.count, 7);
  assert.equal(l30.moveLimit, 14);

  const l40 = Campaign.getLevelSpec(40);
  assert.equal(l40.tier, "mid");
  assert.equal(l40.count, 10);
  assert.equal(l40.moveLimit, 26);

  const l120 = Campaign.getLevelSpec(120);
  assert.equal(l120.tier, "late");
  assert.equal(l120.count, 10);
  assert.equal(l120.moveLimit, 16);

  const l200 = Campaign.getLevelSpec(200);
  assert.equal(l200.moveLimit, 16, "Move limit floor stays at 16 in deep Master Tier");

  // Shared Hint Bank starts at 3 and decreases across levels
  assert.equal(Campaign.getHints(), 3);
  const s1 = Game.startRound(null, null, { mode: "campaign", level: 1 });
  assert.equal(s1.hintsLeft, 3);
  Game.autoPlaceRemaining();
  if (s1.phase === "swapping") {
    const pair = Game.getHintPair();
    if (pair) Game.applyHint(pair.targetIdx, pair.sourceIdx);
    assert.equal(Campaign.getHints(), 2);
  }
  Game.stopTimer();

  // Vault Challenge locks secret order per player on retries, fails at moveLimit, and supports addExtraMoves
  const v1 = Game.startRound(null, null, { mode: "campaign", level: 10 });
  const firstOrder = [...v1.secretOrder];
  Game.stopTimer();

  const v2 = Game.startRound(null, null, { mode: "campaign", level: 10 });
  assert.deepEqual([...v2.secretOrder], firstOrder, "Vault retry must keep the same secret order for this player");
  Game.autoPlaceRemaining();

  // Force swaps until move limit triggers fail (keeping non-solved state)
  while (v2.phase === "swapping" && v2.moves < v2.moveLimit) {
    // Swap two indices that won't solve all 7 bottles accidentally
    Game.swapSlots(0, 1);
    if (v2.phase === "swapping" && v2.moves < v2.moveLimit) {
      Game.swapSlots(0, 1);
    }
  }
  assert.equal(v2.phase, "failed");
  assert.equal(Game.addExtraMoves(3), true);
  assert.equal(v2.phase, "swapping");
  assert.equal(v2.moveLimit, 19);
  Game.addExtraMoves(7);

  // Solve Vault 10 -> awards +1 hint, points, clears saved vault order, and advances level
  const hintsBeforeWin = Campaign.getHints();
  while (v2.phase === "swapping") {
    let swapped = false;
    for (let i = 0; i < v2.secretOrder.length; i++) {
      if (v2.slots[i] !== v2.secretOrder[i]) {
        const j = v2.slots.indexOf(v2.secretOrder[i]);
        Game.swapSlots(i, j);
        swapped = true;
        break;
      }
    }
    if (!swapped) break;
  }
  assert.equal(v2.phase, "won");
  assert.equal(Campaign.getHints(), hintsBeforeWin + 1);
  assert.equal(Campaign.getSavedVaultOrder(10), null);
  assert.ok(Campaign.getProgress().bestScore > 0);

  // Fair proportional per-level scoring: 1-star 7 bottles beats 3-star 4 bottles at par, and moves under par add bonus
  const s4AtPar = Campaign.calculatePoints(l1, l1.star3, 3);
  const s4Fast = Campaign.calculatePoints(l1, 3, 3);
  const s7Low = Campaign.calculatePoints({ count: 7, star3: 12, isVault: false, moveLimit: null }, 19, 1);
  assert.equal(s4AtPar.score, 600);
  assert.ok(s4Fast.score > s4AtPar.score, "Moves under 3-star par earn efficiency bonus");
  assert.ok(s7Low.score > s4AtPar.score, "Harder 7-bottle 1-star clear outscores 4-bottle 3-star at par");
  assert.equal(Storage.hasSeenGuide(), true, "Returning Campaign player skips first-round guide");
  Game.stopTimer();
});

test("Daily Challenge picks deterministic 6-8 bottle count per date", () => {
  const { Daily } = createBrowserSandbox().BottleSort;
  const counts = new Set();
  for (let day = 1; day <= 20; day++) {
    const d = new Date(2026, 11, day);
    const c1 = Daily.getDailyCount(d);
    const c2 = Daily.getDailyCount(d);
    assert.equal(c1, c2);
    assert.ok(c1 >= 6 && c1 <= 8, `Expected 6..8, got ${c1}`);
    counts.add(c1);
  }
  assert.ok(counts.size >= 2, "Daily bottle count should vary across dates");
});
