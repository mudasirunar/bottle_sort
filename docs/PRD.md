# Product Requirements Document (PRD) — Bottle Sort

## 1. Product Overview
**Bottle Sort** is a lightweight, responsive HTML5 puzzle game inspired by the viral "hidden box bottle-sorting" social media reels. A secret row of distinct bottles is hidden inside a closed mystery crate; the player places an identical set of bottles above the crate and swaps them until every bottle aligns with its hidden match underneath.

- **Current Version:** `0.5.3`
- **Live Site:** https://mudasirunar.github.io/bottle_sort/
- **Repository:** https://github.com/mudasirunar/bottle_sort
- **Platforms:** CrazyGames (Desktop 16:9 & Mobile), Mobile Safari/Chrome, Desktop Chrome/Edge/Safari/Firefox.

## 2. Core Gameplay Loop
1. **1-Click Quick Start:**
   - Tapping **Play Now** on the Home screen drops the player directly into Classic gameplay (resuming their last-played difficulty or Medium 5-bottle default) in 1 click—meeting CrazyGames' Full Launch 1-click-to-gameplay requirement. Players can switch difficulties anytime via **Levels**.
2. **Phase 1 — Placement (Untimed):**
   - Empty numbered slots sit above the closed Mystery Crate; shuffled bottles sit in a tray below.
   - Players tap/click a bottle (or press number keys `1`–`7`) to place it, OR press **⚡ Auto-Place** (`A`) to fill all remaining empty slots simultaneously.
   - **Auto-Place Fairness Rule:** Only fills empty slots (preserving manual placements) and randomly selects an arrangement capped at `<= 25%` correct (`Math.floor(count * 0.25)`).
3. **Phase 2 — Swap & Auto-Check Deduction (Timed):**
   - Timer starts the instant all slots are filled and the first **Correct Count** is shown.
   - Tapping any two unlocked bottles (or pressing their slot numbers `1`–`7`) animates a smooth swap, increments Moves by 1, and **auto-checks** the new Correct Count immediately (`+N Warmer!`, `-N Colder`, or `Same count`).
   - Every arrangement is logged in the collapsible **Move History** strip with mini bottle icons and highlighted swapped slots.
4. **Hint / Lock-In Power-Up:**
   - Available during Phase 2 (`H` shortcut): **1 hint** on Easy/Medium, **2 hints** on Hard/Extreme/Daily.
   - Costs **+2 moves**, animates one wrong bottle into its exact right slot, and permanently locks that slot (`🔒`) with green highlight.
5. **Victory & 3D Reveal:**
   - Reaching 100% match triggers `CrazyGames.happytime()` and flips the 2.5D Mystery Crate on its X-axis (`rotateX(180deg)`) so the secret bottles align 1-to-1 beneath the player's bottles.
   - **Normal Win:** Confetti burst + fanfare + 1–3 star rating + Best Score tracking.
   - **Miracle 1st-Try Win (0 swaps):** Multi-burst golden fireworks + extended arpeggio + golden aura + saved separately from normal Best Moves so standard high scores remain beatable.

## 3. Game Modes & Difficulty Levels
| Mode / Level | Bottles | Hints | 3-Star Moves | 2-Star Moves | Secret Generation |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Easy** | 4 | 1 | ≤ 4 | ≤ 7 | Random per round |
| **Medium** | 5 | 1 | ≤ 6 | ≤ 10 | Random per round |
| **Hard** | 6 | 2 | ≤ 9 | ≤ 14 | Random per round |
| **Extreme** | 7 | 2 | ≤ 12 | ≤ 18 | Random per round |
| **Daily Challenge** | 6 | 2 | ≤ 9 | ≤ 14 | Seeded by `YYYY-MM-DD` (same worldwide) |

- **Daily Lock:** Once completed, today's Daily Challenge locks until midnight and opens the saved scorecard + Share button (portal-safe on CrazyGames without external URLs).

## 4. Visual, Audio & Platform Polish
- **Themes:** 3 full-game themes (`Wood`, `Cardboard`, `Neon`) selectable live in Settings from Home or mid-game.
- **Audio:** 100% procedural Web Audio API SFX + toggleable ambient marimba loop, automatic iOS AudioContext resume, tab-hide pause, and CrazyGames toolbar mute sync.
- **Controls:** Full Mouse, Touch, and Desktop Keyboard support (`1`–`7`, `A`, `H`, `R`, `Esc`) with iframe scroll-key prevention.
- **Haptics:** Distinct vibration patterns on supported touch devices (Android), using CrazyGames SDK device detection when available to stay hidden on Desktop and iOS WebKit.
- **Persistence:** Full auto-save/resume for both Classic and Daily rounds across refreshes, app switches, and browser Back/Forward navigation.

## 5. Future Roadmap
- **v0.5.0 (CrazyGames Full Launch):** Enable midgame & rewarded Extra-Hint ads (`Config.CRAZYGAMES.ENABLE_ADS = true`), optional CrazyGames Cloud Save (`SDK.data`), and optional drag-and-drop bottle swapping.
- **v0.6.0:** PWA offline support (`manifest.json` + Service Worker) and expanded Extreme mode (up to 10 bottles).
- **v1.0.0:** Store-ready Capacitor wrapper (unlocking native iOS Taptic Engine haptics) + optional global daily leaderboard.