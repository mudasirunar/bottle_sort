# Technical Architecture — Bottle Sort

## 1. Design Philosophy
- **Zero-dependency Vanilla Stack:** Pure HTML5, CSS3, and ES6+ JavaScript with no build step—runs identically via `open index.html`, `python3 -m http.server`, and GitHub Pages.
- **Small Single-Responsibility Modules:** Every file owns one clear concern and attaches to the shared `window.BottleSort` namespace so it works without CORS/bundler issues even on `file://`.

## 2. Project File Structure (`v0.3.1`)
```text
bottle_sort/
├── index.html              # App shell, screens, modals, cache-busted asset links
├── README.md               # GitHub overview & quickstart
├── assets/
│   └── favicon.svg         # Vector browser tab icon
├── css/
│   ├── base.css            # CSS variables, reset, typography, buttons, toast
│   ├── screens.css         # Home, Difficulty grid, Resume/Daily buttons, modals, scroll lock
│   ├── board.css           # Top-pinned game HUD, slots, 2.5D crate, tray, Hint badge
│   ├── animations.css      # Bottle float/drop, slot pulse, HUD pop, swap ghost, Miracle glow
│   ├── history.css         # 3-breakpoint responsive Move History strip
│   └── themes.css          # Wood, Cardboard (light), and Neon full-game themes
├── js/
│   ├── config.js           # Version, difficulty rules, star thresholds, default settings
│   ├── storage.js          # localStorage wrapper for settings, best scores, & lucky wins
│   ├── haptics.js          # Device/API detection & distinct vibration patterns
│   ├── bottles.js          # 7 custom 2.5D inline SVG bottle definitions
│   ├── sound.js            # Web Audio API synthesized SFX + procedural music loop
│   ├── daily.js            # Mulberry32 date-seeded daily puzzle generator & streak tracker
│   ├── session.js          # Auto-save/resume snapshots (Classic & Daily separated)
│   ├── router.js           # Hash URL router (#/, #/levels, #/play/:diff, #/daily)
│   ├── game.js             # Core game state machine, shuffle, auto-place, swap, hint
│   ├── effects.js          # Swap glide, staggered flying auto-place, confetti, fireworks
│   ├── history.js          # Move History renderer & collapse toggle
│   └── ui.js               # DOM controller binding Router, Game, Sound, Haptics, Effects
└── docs/
    ├── CHANGELOG.md        # Full version history from v0.1.0
    ├── PRD.md              # Product requirements & game rules
    ├── ARCHITECTURE.md     # This technical blueprint
    ├── DEPLOYMENT.md       # Local Wi-Fi testing & GitHub Pages release guide
    └── STORE_LISTING.md    # Publishing copy & privacy disclosures
```

## 3. Script Load Order (`index.html`, `defer`)
Scripts MUST stay in dependency order:
`config.js` → `storage.js` → `haptics.js` → `bottles.js` → `sound.js` → `daily.js` → `session.js` → `router.js` → `game.js` → `effects.js` → `history.js` → `ui.js`

## 4. Key Subsystems Explained
- **Routing (`js/router.js`):** Hash-based (`window.location.hash` + `hashchange`) to guarantee zero 404s on GitHub Pages refreshes and native mobile Back/Forward support.
- **Auto-Save (`js/session.js`):** Guarded by `hasProgress(state)` (saves only once ≥ 1 bottle is placed, or `moves > 0` / `seconds > 0`). Triggered on every action, timer tick, `pagehide`, and `visibilitychange`.
- **Daily Seeded RNG (`js/daily.js`):** FNV-1a hash of `secret-YYYY-MM-DD` / `tray-YYYY-MM-DD-N` fed into Mulberry32 PRNG. Guarantees identical daily puzzles globally with zero backend.
- **Auto-Place ≤ 25% Cap (`js/game.js`):** Collects only `null` slots, runs up to 60 Fisher-Yates shuffles of `state.tray`, and accepts the first shuffle where total board matches `<= Math.floor(count * 0.25)` (falling back to the minimum-match candidate if manual placements already exceeded 25%).
- **Audio (`js/sound.js`):** Lazily initializes/resumes `AudioContext` on first user gesture (Safari/iOS requirement) and synthesizes all SFX and ambient music with oscillators + exponential gain envelopes.
- **Haptics (`js/haptics.js`):** `shouldShowSetting()` checks `typeof navigator.vibrate === "function" && isTouchDevice()`. Hides the UI toggle on Desktop Chrome (dummy API) and iOS WebKit (no Vibration API).
- **Responsive Move History (`css/history.css`):**
  - `< 900px`: Stacked below board.
  - `900px–1279px`: Side-by-side CSS Grid using `:has(#history-panel:not(.hidden))`.
  - `>= 1280px`: Board stays dead-center (`560px`), History floats in right gutter (`left: calc(50% + 300px)`).
- **Modal Scroll Lock & Edge-to-Edge Themes:** Uses `html:has(.modal--open)` for global scroll lock and `html:has(body[data-theme="..."])` for edge-to-edge overscroll background color.

## 5. `localStorage` Schema
| Key | Owner | Shape |
| :--- | :--- | :--- |
| `bottle_sort_settings_v1` | `storage.js` | `{ sfx: bool, music: bool, haptics: bool, theme: "wood"\|"cardboard"\|"neon" }` |
| `bottle_sort_scores_v1` | `storage.js` | `{ [diffKey]: { moves: number, seconds: number } }` |
| `bottle_sort_lucky_wins_v1` | `storage.js` | `{ [diffKey]: number }` |
| `bottle_sort_daily_v1` | `daily.js` | `{ streak, bestStreak, lastDate, completed: { [YYYY-MM-DD]: { moves, seconds, stars } } }` |
| `bottle_sort_active_classic_v1` | `session.js` | Active Classic round snapshot |
| `bottle_sort_active_daily_v1` | `session.js` | Active Daily round snapshot (auto-expires at midnight) |

## 6. Future Scaling Plan (Breaking Up `index.html`)
Right now `index.html` holds all 3 screens and 3 modals in one file for instant zero-build loading. When Bottle Sort grows (e.g., Achievements, Profile, Shop, Multiplayer):
1. **Split screens into separate HTML partials or JS view renderers** (`views/home.js`, `views/levels.js`, `views/game.js`, `views/modals.js`) mounted dynamically by `router.js` into `<div id="app-root">`.
2. **Adopt Vite (optional)** once ES Modules (`import`/`export`), TypeScript, or Capacitor native plugins (iOS Taptic Engine, App Store builds) are needed—while keeping all core modules (`game.js`, `daily.js`, `bottles.js`, `sound.js`) reusable as-is.