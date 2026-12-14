# Changelog

All notable changes to **Bottle Sort** are documented here, aligned with Git release tags.

- **Repository:** https://github.com/mudasirunar/bottle_sort
- **Live URL:** https://mudasirunar.github.io/bottle_sort/

---

## [0.5.3] — 2026-12-15 (`tag: v0.5.3`)

### Added
- **Richer Swap Feedback ("Juice") (`js/effects.js`, `js/sound.js`, `css/animations.css`, `js/ui.js`):**
  - Added golden/emerald 4-point star sparkles (`launchWarmerSparkles`) around the Correct counter and a warm crate lift/glow (`0.85s`) on `+Warmer!` swaps.
  - Added a readable horizontal crate wiggle (`0.68s`) with a brief red rim tint on `-Colder` swaps.
  - Added progress-scaled rising pitch in `Sound.playFeedback()` as `correctCount` approaches `N/N` (with a celebratory third harmonic on `+2` jumps or 1 move away from solving), plus a soft descending two-note thud on `-Colder`.

---

## [0.5.2] — 2026-12-15 (`tag: v0.5.2`)

### Added
- **10-Second Guided First Round (`index.html`, `js/ui.js`, `js/storage.js`, `css/board.css`, `css/animations.css`):** Added a compact, non-blocking 3-step onboarding coach pill for brand-new players that guides initial placement / Auto-Place (`1/3`), explains the `Correct` counter (`2/3`), and highlights Warmer/Colder clues (`3/3`) with gentle spotlight pulses and automatic dismissal. Persisted via `localStorage` and automatically skipped for returning players with existing scores.

---

## [0.5.1] — 2026-12-15 (`tag: v0.5.1`)

### Added
- **Pointer-Event Drag-and-Drop (`js/drag.js`):** Smooth drag-and-drop alongside tap-to-swap across desktop and mobile/touch devices, with full gesture isolation (`touch-action: none`, pointer capture, `overscroll-behavior: contain`) so dragging never triggers page scroll or pull-to-refresh.
- **Free Initial Placement (`js/game.js`, `js/ui.js`, `js/drag.js`):** During Phase 1 (`placing`), players can freely move already-placed bottles to empty slots, swap two placed bottles, replace an occupied slot from the tray, or drag a placed bottle back to the tray at `0` moves before the timer starts.
- **Drag Audio & Animations (`js/sound.js`, `css/animations.css`, `css/board.css`):** Added `playHoverTick()` and `playCancel()` SFX, velocity-based bottle tilt, upward touch lift (`-26px`) on mobile, cached drop-target rects for zero-latency 1:1 cursor tracking, simultaneous glide-swap on drop, and spring-back on invalid drops.

---

## [0.5.0] — 2026-12-15 (`tag: v0.5.0`)
- Expanded the 2.5D SVG bottle palette from 7 to **10 distinct bottles** (`js/bottles.js`): added **Berry Rose** (magenta + heart emblem), **Arctic Mint** (teal + cross emblem), and **Dark Espresso** (charcoal + gold diagonal stripes).
- Added **Custom Crate Mode (`3–10` bottles)** on Select Difficulty with `−`/`+` stepper, slider, auto-scaled hints (`1`–`3`) and star thresholds, per-count Best Scores & Auto-Save/Resume, and clean hash routes (`#/play/custom/10`).
- Implemented **Option 1 Slim 1-Row Responsive Scaling** for 8–10 bottles (`css/board.css`, `css/history.css`): preserves the iconic single horizontal row on mobile with a gentle portrait-only rotate tip, widens desktop/landscape play area to `720px`, keeps the placement tray in a single centered row, and supports keyboard key `0` for slot 10.
- Added a direct **Home** icon button alongside `<` Back in the game top bar (`index.html`, `js/ui.js`) while keeping auto-save/resume intact.
- Fixed **How to Play** to hide keyboard shortcuts on touch-only mobile/tablet devices while keeping the universal Auto-Save tip visible.
- Fixed the Home screen secondary button when a paused game exists to say **Choose Difficulty** and open `#/levels` without wiping the saved game, while preserving 1-click **Play Now** for new players.
- Added GitHub Actions CI (`.github/workflows/ci.yml`) and zero-dependency Node test suite (`tests/game.test.js`, 9 tests including cross-file version parity and CrazyGames ZIP validation).

## [0.4.0] — 2026-12-15 (`tag: v0.4.0`)
- Added `js/crazygames.js` — safe **CrazyGames SDK v3** adapter (`init`, `loadingStart`/`loadingStop`, `gameplayStart`/`gameplayStop`, `happytime`, live platform `muteAudio` listener, `systemInfo` device detection, and Full-Launch ad hooks disabled by default for Basic Launch).
- Upgraded `js/sound.js` with external/platform mute synchronization, iOS `touchend`/`pointerdown` AudioContext resumption, and automatic background music pause/resume on `visibilitychange`.
- Upgraded `js/haptics.js` to prefer CrazyGames SDK device detection so touchscreen laptops do not trigger mobile vibration settings.
- Added `Game.pauseTimer()` / `Game.resumeTimer()` so the round timer automatically pauses whenever Settings or any modal opens (or when switching browser tabs) and resumes cleanly when returning to the board.
- Added 1-click **Play Now** CTA on Home (remembers last played Classic difficulty via `Storage.getLastDifficulty()`), plus a compact **Levels** button in the secondary row, meeting CrazyGames' 1-click-to-gameplay guideline.
- Added full desktop keyboard controls (`1`–`7` for slots, `A` Auto-Place, `H` Hint, `R` Restart, `Esc` cancel/close) with `focus-visible` outlines and iframe scroll-key prevention (`Space`/`ArrowUp`/`ArrowDown`).
- Added compact landscape viewport breakpoints (`max-height: 640px`, `620px`, `500px`) so the game fits cleanly above the fold inside CrazyGames' 16:9 desktop iframes (`907×510`, `821×462`, `1077×606`, `800×450`).
- Made **Share Result** portal-compliant (omits external GitHub Pages URL when running on CrazyGames, with reliable clipboard fallback).
- Fixed a duplicate `<div class="topbar-right">` wrapper in `index.html`.
- Fixed Cardboard theme 3D crate flip glitch on iOS Safari where mirrored front-face text (`HIDDEN ORDER` / `?`) bled through after winning, and harmonized revealed secret slot styling inside the Cardboard crate.
- Added `scripts/build-crazygames.sh` to package and validate a clean CrazyGames upload ZIP in `dist/`.
- Added `docs/AGENTS.md` and `docs/CRAZYGAMES_LISTING.md` and updated all project documentation.

## [0.3.1] — 2026-12-04 (`tag: v0.3.1`)
- Replaced top-bar sound button with a **Settings (`⚙️`)** icon button (ordered left-to-right: Hint → Reset → Settings) so players can switch themes and audio mid-round.
- Upgraded Back (`<` iOS-style chevron), Reset, Settings, Hint lightbulb (with mobile notification-style count badge), and all 3 Theme Picker icons (Wood, Cardboard, Neon) to custom inline SVGs.
- Pinned top bars (header + subtitle on Difficulty; top bar + Moves/Correct/Time bento HUD + hint line on Game) to the top of the viewport while centering the play board below.
- Fixed green border + green fill specificity on hint-locked and winning slots across Wood, Cardboard, and Neon themes.
- Fixed edge-to-edge theme background on `<html>` (eliminating white overscroll strips while preserving mobile pull-to-refresh).
- Locked background page scroll globally whenever any modal is open.
- Cleaned up Daily Locked and Daily Win modals by hiding the redundant "Change Difficulty" button; aligned Classic "Change Difficulty" to route to `#/levels`.
- Updated Neon active theme chip to a two-tone cyan border with cyan-to-violet gradient glow.

## [0.3.0] — 2026-12-04 (`tag: v0.3.0`)
- Added `js/router.js` with clean hash routes (`#/`, `#/levels`, `#/play/easy`, `#/play/medium`, `#/play/hard`, `#/play/extreme`, `#/daily`) supporting browser Back/Forward and zero-404 refreshes on GitHub Pages.
- Added `js/session.js` to continuously auto-save and restore in-progress Classic and Daily games separately (board slots, tray, locked hints, remaining hints, moves, timer, correct count, and full Move History).
- Added **▶ Resume** button on Home and equal-height top-right **▶ Resume** corner pills on Difficulty cards.
- Smart save guard: boards are not saved until at least 1 bottle is placed manually or via Auto-Place.

## [0.2.2] — 2026-12-04 (`tag: v0.2.2`)
- Refined `js/haptics.js` with smarter cross-device touch + `navigator.vibrate` detection (`pointer: coarse` / touch points) so Vibration appears only on supported touch devices (e.g., Android) and stays cleanly hidden on Desktop Chrome and iOS WebKit.

## [0.2.1] — 2026-12-04 (`tag: v0.2.1`)
- Extracted all vibration logic out of `js/sound.js` into a dedicated `js/haptics.js` module with distinct haptic patterns for tap, pickup, place, auto-place, swap, hint, locked-slot tap, warmer/colder feedback, win, and Miracle 1st-Try win.
- Hid the Vibration setting on desktop browsers.

## [0.2.0] — 2026-12-04 (`tag: v0.2.0`)
- Added `css/themes.css` and a live Theme Picker inside Settings persisted to `localStorage`.
- Built 3 complete full-game atmospheres: **Wood Tabletop** (dark walnut & amber), **Cardboard Studio** (bright viral-reel light theme), and **Neon Arcade** (midnight cyberpunk cyan/violet).
- Added `?v=X.Y.Z` cache-busting query strings to CSS/JS links in `index.html`.

## [0.1.5] — 2026-12-04 (`tag: v0.1.5`)
- Added **⚡ Auto-Place** inside the Phase 1 bottle tray to fill remaining empty slots without altering any bottles already placed manually.
- Enforced a fairness cap (`Math.floor(count * 0.25)` → randomly 0 or 1 correct) so Auto-Place never leaks "all wrong" info and cannot be exploited for lucky starts.
- Built simultaneous staggered flying animation (`Effects.animateAutoPlace`) with cascading glass-clink audio.

## [0.1.4] — 2026-12-04 (`tag: v0.1.4`)
- Added **💡 Hint** power-up (1 hint on Easy/Medium, 2 on Hard/Extreme/Daily) that swaps 1 wrong bottle into its exact correct slot and locks it (`🔒`) for a `+2 moves` penalty.
- Protected locked slots from accidental swaps.

## [0.1.3] — 2026-12-04 (`tag: v0.1.3`)
- Added `js/daily.js` using a deterministic date-seeded PRNG (Mulberry32) so every player worldwide gets the exact same 6-bottle puzzle each calendar day with zero backend.
- Added Daily Streak (`🔥`) tracking, post-completion daily lock (opens saved scorecard + share button), and Wordle-style shareable text with live game URL.

## [0.1.2] — 2026-12-04 (`tag: v0.1.2`)
- Added `css/history.css` and `js/history.js` displaying miniature bottle thumbnails, swapped-slot highlights, correct count, and warmer/colder delta for every move.
- Implemented 3 responsive layouts: stacked below board on Mobile (`< 900px`), shared side-by-side grid on Tablet (`900px–1279px`), and dead-center board with floating right-gutter panel on Desktop (`1280px+`).

## [0.1.1] — 2026-12-04 *(untagged commit `e47e4c0`)*
- Delayed timer start until all bottles are placed on the board (Phase 1 placement is untimed).
- Added separate tracking (`bottle_sort_lucky_wins_v1`) for 0-swap **Miracle 1st-Try** wins so normal Best Moves records remain beatable.
- Added golden multi-burst fireworks (`Effects.launchMiracleCelebration`), grand harp arpeggio (`Sound.playMiracleWin`), and Miracle aura styling.

## [0.1.0] — 2026-12-04 (`tag: v0.1.0`)
- Created modular vanilla HTML/CSS/JS architecture deployed on GitHub Pages.
- Built 7 custom 2.5D SVG bottles, 4 difficulty levels (Easy 4, Medium 5, Hard 6, Extreme 7), two-stage tap-to-place & auto-check swap loop, 3D flipping mystery crate reveal, confetti celebration, procedural Web Audio API SFX & music, and `localStorage` high scores.