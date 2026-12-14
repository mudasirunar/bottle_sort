# AGENTS.md — AI Agent & Contributor Guide for Bottle Sort

Welcome! This document gives any AI coding agent or human contributor everything needed to work safely and effectively on **Bottle Sort**.

---

## 1. What Bottle Sort Is
**Bottle Sort** is a lightweight, zero-dependency HTML5 puzzle game inspired by the viral hidden-box bottle-sorting challenge.
- **Core Loop:** A secret row of 4–7 distinct bottles is hidden inside a sealed 2.5D Mystery Crate.
  1. **Phase 1 (Placement, Untimed):** Player places bottles from the tray into slots above the crate (manually or via **⚡ Auto-Place**).
  2. **Phase 2 (Swap & Deduce, Timed):** Timer starts once all slots are filled. Swapping any two unlocked bottles increments Moves and immediately auto-checks how many bottles are in the exact right position (`+N Warmer!`, `-N Colder`, `Same count`).
  3. **Hint / Lock-In:** Swaps one wrong bottle into its exact correct slot and locks it (`🔒`) for `+2 moves`.
  4. **Victory:** Reaching 100% flips the 2.5D crate (`rotateX(180deg)`) to reveal the secret row underneath. 0-swap wins trigger a special **Miracle 1st-Try** celebration tracked separately from normal Best Moves.
- **Modes:** 4 Classic difficulties (Easy 4, Medium 5, Hard 6, Extreme 7) + deterministic date-seeded **Daily Challenge** (6 bottles, same order worldwide, zero backend).
- **Distribution Targets:**
  - **GitHub Pages:** `https://mudasirunar.github.io/bottle_sort/`
  - **CrazyGames (HTML5 Web Portal):** Basic Launch → Full Launch with CrazyGames SDK v3.

---

## 2. Tech Stack & Non-Negotiable Invariants
- **Zero-Build Vanilla Stack:** Pure HTML5, CSS3, and ES6+ JavaScript. Must run cleanly via `open index.html`, `python3 -m http.server`, GitHub Pages, and inside a CrazyGames iframe—with **no bundler or npm install required**.
- **Global Namespace:** All modules attach to `window.BottleSort.<ModuleName>` via IIFEs so there are zero CORS/ES-module errors on `file://`.
- **Relative Paths Only:** Every local asset in `index.html`, CSS, and JS MUST use relative paths (`./css/...`, `./js/...`, `./assets/...`). Never use leading-slash root paths (`/css/...`) because CrazyGames hosts games under nested CDN paths.
- **Strict Script Load Order (`index.html`):**
  `config.js` → `crazygames.js` → `storage.js` → `haptics.js` → `bottles.js` → `sound.js` → `daily.js` → `session.js` → `router.js` → `game.js` → `effects.js` → `history.js` → `ui.js`
- **Auto-Place Fairness Cap:** `Game.autoPlaceRemaining()` must NEVER alter manually placed bottles and must cap initial matches at `<= Math.floor(count * 0.25)` when possible.
- **CrazyGames Portal Rules:**
  - Never add a custom in-game Fullscreen button (CrazyGames provides its own).
  - Never show external links to other playable web versions (including GitHub Pages) when `CrazyGames.isOnPortal()` is `true`.
  - Keep `Config.CRAZYGAMES.ENABLE_ADS = false` during **Basic Launch**; only enable ads after CrazyGames invites the game to **Full Launch**.
  - Always respect `CrazyGames.isMutedByPlatform()` in `Sound` and call `gameplayStart()` / `gameplayStop()` / `happytime()` at exact state transitions.
  - All screens must fit cleanly in CrazyGames' common 16:9 desktop iframes (`907×510`, `821×462`, `1077×606`, `1280×720`) without clipping or forced scrolling.

---

## 3. Repository Map
| Path | Responsibility |
| :--- | :--- |
| `index.html` | App shell, CrazyGames SDK v3 script tag, 3 screens, 3 modals, cache-busted assets |
| `assets/favicon.svg` | Vector browser icon |
| `css/base.css` | CSS tokens, reset, typography, buttons, toast, `focus-visible` |
| `css/screens.css` | Home, Difficulty grid, Resume/Daily buttons, modals, scroll lock, short-height iframe rules |
| `css/board.css` | Top-pinned game HUD, slots, 2.5D crate, tray, Hint badge, short-height iframe scaling |
| `css/animations.css` | Bottle float/drop, swap ghost glide, HUD pulse, Miracle glow |
| `css/history.css` | 3-breakpoint responsive Move History strip |
| `css/themes.css` | Wood Tabletop, Cardboard Studio (light), Neon Arcade themes |
| `js/config.js` | Version (`0.5.3`), difficulty curves, star thresholds, `CRAZYGAMES.ENABLE_ADS` flag |
| `js/crazygames.js` | Safe CrazyGames SDK v3 adapter (`init`, lifecycle, mute sync, device type, ad hooks) |
| `js/storage.js` | `localStorage` wrapper for settings, best scores, lucky wins, last difficulty |
| `js/haptics.js` | Smart vibration patterns (prefers CrazyGames `systemInfo.device.type` over raw touch checks) |
| `js/bottles.js` | 7 custom 2.5D inline SVG bottle definitions |
| `js/sound.js` | Web Audio API synthesized SFX & music loop + iOS resume + platform mute sync |
| `js/daily.js` | FNV-1a + Mulberry32 date-seeded daily puzzle & streak tracker |
| `js/session.js` | Auto-save/resume snapshots (Classic & Daily stored separately) |
| `js/router.js` | Hash URL router (`#/`, `#/levels`, `#/play/:diff`, `#/daily`) |
| `js/game.js` | Pure game state machine (shuffle, place, auto-place, swap, hint, timer) |
| `js/effects.js` | Swap glide, staggered flying auto-place, confetti, Miracle fireworks |
| `js/campaign.js` | Campaign tier curve, Vault Challenges, shared Hint Bank, per-player Vault order lock & Option A scoring |
| `js/mascot.js` | Tier-themed SVG Vault Mascot renderer & intro/reaction/defeat animations |
| `js/drag.js` | Pointer-Event drag-and-drop controller with touch/scroll isolation & zero-latency tracking |
| `js/history.js` | Collapsible Move History renderer |
| `js/ui.js` | DOM controller binding Router, Game, CrazyGames, Sound, Haptics, Effects, & keyboard shortcuts |
| `scripts/build-crazygames.sh` | Builds clean production ZIP in `dist/` for CrazyGames upload |
| `tests/game.test.js` | Zero-dependency Node unit & CrazyGames compliance test suite |
| `.github/workflows/ci.yml` | GitHub Actions CI (syntax, tests, CrazyGames ZIP validation & artifact) |
| `docs/` | `AGENTS.md`, `ARCHITECTURE.md`, `PRD.md`, `CRAZYGAMES_LISTING.md`, `DEPLOYMENT.md`, `STORE_LISTING.md`, `CHANGELOG.md` |

---

## 4. Git & Collaboration Workflow (MANDATORY)
1. **Branching:** Always create a descriptive feature branch from `main` (e.g., `feat/...`, `fix/...`, `docs/...`). Never commit directly to `main`.
2. **Always Ask Before Pushing:** **NEVER run `git push` or open a PR without asking the user first** and receiving explicit confirmation.
3. **Cache-Busting on Releases:** Whenever bumping `Config.VERSION`, update `?v=X.Y.Z` on all CSS/JS tags in `index.html`, the `.brand-badge` text, `README.md`, and `docs/CHANGELOG.md`.
4. **Pull Requests:** After user approval to push, push the feature branch and open a PR targeting `main` for the user to review and merge.

---

## 5. Verification Commands
```bash
# 1. Syntax-check every JS file
for f in js/*.js; do node --check "$f"; done

# 2. Run unit & compliance tests (same suite as GitHub Actions CI)
node --test tests/game.test.js

# 3. Run local dev server
python3 -m http.server 8000 --bind 0.0.0.0

# 4. Build & verify CrazyGames upload ZIP (outputs to dist/)
bash scripts/build-crazygames.sh
```
