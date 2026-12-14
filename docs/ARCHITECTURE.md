# Technical Architecture — Bottle Sort

## 1. Design Philosophy
- **Zero-dependency Vanilla Stack:** Pure HTML5, CSS3, and ES6+ JavaScript with no build step—runs identically via `open index.html`, `python3 -m http.server`, GitHub Pages, and CrazyGames iframes.
- **Small Single-Responsibility Modules:** Every file owns one clear concern and attaches to the shared `window.BottleSort` namespace so it works without CORS/bundler issues even on `file://`.
- **Relative Paths Everywhere:** All local stylesheets, scripts, and SVGs use relative `./` paths so the game works on root domains, GitHub Pages subpaths, and CrazyGames CDN paths.

## 2. Project File Structure (`v0.5.1`)
```text
bottle_sort/
├── index.html                   # App shell, CrazyGames SDK v3 tag, screens, modals
├── README.md                    # GitHub overview & quickstart
├── assets/
│   └── favicon.svg              # Vector browser tab icon
├── css/
│   ├── base.css                 # CSS variables, reset, typography, buttons, focus-visible, toast
│   ├── screens.css              # Home, Difficulty grid, Resume/Daily buttons, modals, iframe scaling
│   ├── board.css                # Top-pinned game HUD, slots, 2.5D crate, tray, Hint badge, iframe scaling
│   ├── animations.css           # Bottle float/drop, slot pulse, HUD pop, swap ghost, Miracle glow
│   ├── history.css              # 3-breakpoint responsive Move History strip
│   └── themes.css               # Wood, Cardboard (light), and Neon full-game themes
├── js/
│   ├── config.js                # Version, CrazyGames flags, difficulty rules, star thresholds, defaults
│   ├── crazygames.js            # CrazyGames SDK v3 safe adapter (lifecycle, mute sync, device, ads)
│   ├── storage.js               # localStorage wrapper for settings, best scores, lucky wins, last diff
│   ├── haptics.js               # Device/API detection (SDK-aware) & distinct vibration patterns
│   ├── bottles.js               # 10 custom 2.5D inline SVG bottle definitions
│   ├── sound.js                 # Web Audio API synthesized SFX + music loop + iOS/platform mute sync
│   ├── daily.js                 # Mulberry32 date-seeded daily puzzle generator & streak tracker
│   ├── session.js               # Auto-save/resume snapshots (Classic & Daily separated)
│   ├── router.js                # Hash URL router (#/, #/levels, #/play/:diff, #/daily)
│   ├── game.js                  # Core game state machine, shuffle, auto-place, swap, hint
│   ├── effects.js
│   ├── drag.js               # Swap glide, staggered flying auto-place, confetti, fireworks
│   ├── history.js               # Move History renderer & collapse toggle
│   └── ui.js                    # DOM controller binding Router, Game, CrazyGames, Sound, Keyboard
├── scripts/
│   └── build-crazygames.sh      # Zero-dependency ZIP packager & pre-upload validator
└── docs/
    ├── AGENTS.md                # AI agent & contributor handbook + Git rules
    ├── ARCHITECTURE.md          # This technical blueprint
    ├── CHANGELOG.md             # Full version history from v0.1.0
    ├── CRAZYGAMES_LISTING.md    # CrazyGames portal copy, cover/video specs & QA checklist
    ├── DEPLOYMENT.md            # Local Wi-Fi testing, GitHub Pages & CrazyGames release guide
    ├── PRD.md                   # Product requirements & game rules
    └── STORE_LISTING.md         # General App Store / Play Store listing copy
```

## 3. Script Load Order (`index.html`, `defer`)
Scripts MUST stay in dependency order:
`config.js` → `crazygames.js` → `storage.js` → `haptics.js` → `bottles.js` → `sound.js` → `daily.js` → `session.js` → `router.js` → `game.js` → `effects.js` → `history.js` → `ui.js`

*(The CrazyGames SDK script `https://sdk.crazygames.com/crazygames-sdk-v3.js` is loaded in `<head>` before game scripts and degrades gracefully if offline or outside CrazyGames.)*

## 4. Key Subsystems Explained
- **CrazyGames SDK v3 Adapter (`js/crazygames.js`):**
  - Calls `await window.CrazyGames.SDK.init()` safely and checks `environment !== "disabled"` before every API call.
  - Emits `loadingStart()`/`loadingStop()` on startup, `gameplayStart()`/`gameplayStop()` across play/pause/modal/tab transitions, and `happytime()` on victory.
  - Subscribes to `game.addSettingsChangeListener` so CrazyGames' toolbar mute toggle silences both SFX and Background Music via `Sound.setExternalMute()`.
  - Exposes `getDeviceType()` (`systemInfo.device.type`) so `Haptics` accurately distinguishes touchscreen laptops from phones/tablets.
  - Provides `requestMidgameAd` / `requestRewardedAd` hooks gated by `Config.CRAZYGAMES.ENABLE_ADS` (`false` during Basic Launch, flip to `true` for Full Launch).
- **Routing (`js/router.js`):** Hash-based (`window.location.hash` + `hashchange`) to guarantee zero 404s on GitHub Pages refreshes and native mobile Back/Forward support.
- **1-Click Quick Play (`js/ui.js` + `js/storage.js`):** Home screen's primary `Play Now` CTA launches straight into the last-played Classic difficulty (defaulting to Medium) in 1 click, satisfying CrazyGames' Full Launch 1-click-to-gameplay requirement while keeping `Levels` accessible right below.
- **Keyboard Controls (`js/ui.js`):** Number keys `1`–`7` select/place/swap slots, `A` triggers Auto-Place, `H` triggers Hint, `R` restarts, `Esc` deselects or closes modals, and `Space`/`ArrowUp`/`ArrowDown` default scroll is prevented inside portal iframes.
- **Auto-Save (`js/session.js`):** Guarded by `hasProgress(state)` (saves only once ≥ 1 bottle is placed, or `moves > 0` / `seconds > 0`). Triggered on every action, timer tick, `pagehide`, and `visibilitychange`.
- **Daily Seeded RNG (`js/daily.js`):** FNV-1a hash of `secret-YYYY-MM-DD` / `tray-YYYY-MM-DD-N` fed into Mulberry32 PRNG. Guarantees identical daily puzzles globally with zero backend.
- **Auto-Place ≤ 25% Cap (`js/game.js`):** Collects only `null` slots, runs up to 60 Fisher-Yates shuffles of `state.tray`, and accepts the first shuffle where total board matches `<= Math.floor(count * 0.25)`.
- **Audio (`js/sound.js`):** Lazily initializes/resumes `AudioContext` on first user gesture and `touchend`/`pointerdown` (iOS interruption recovery), pauses background music when tab is hidden (`visibilitychange`), and obeys CrazyGames platform mute.
- **Responsive Viewport Scaling (`css/board.css`, `css/screens.css`, `css/history.css`):**
  - Compact height breakpoints (`max-height: 640px`, `max-height: 620px`, `max-height: 500px`) ensure the entire board fits above the fold inside CrazyGames' `907×510`, `821×462`, `1077×606`, and `800×450` iframes with zero scrollbars.
  - Move History adapts across `< 900px` (stacked), `900px–1279px` (side-by-side grid), and `>= 1280px` (floating right gutter).

## 5. `localStorage` Schema
| Key | Owner | Shape |
| :--- | :--- | :--- |
| `bottle_sort_settings_v1` | `storage.js` | `{ sfx: bool, music: bool, haptics: bool, theme: "wood"\|"cardboard"\|"neon" }` |
| `bottle_sort_scores_v1` | `storage.js` | `{ [diffKey]: { moves: number, seconds: number } }` |
| `bottle_sort_lucky_wins_v1` | `storage.js` | `{ [diffKey]: number }` |
| `bottle_sort_last_diff_v1` | `storage.js` | `"easy" \| "medium" \| "hard" \| "extreme"` |
| `bottle_sort_daily_v1` | `daily.js` | `{ streak, bestStreak, lastDate, completed: { [YYYY-MM-DD]: { moves, seconds, stars } } }` |
| `bottle_sort_active_classic_v1` | `session.js` | Active Classic round snapshot |
| `bottle_sort_active_daily_v1` | `session.js` | Active Daily round snapshot (auto-expires at midnight) |

## 6. Future Scaling Plan
1. **CrazyGames Full Launch Enhancements:** Enable `Config.CRAZYGAMES.ENABLE_ADS`, add rewarded Extra Hint ads, and sync progress to `CrazyGames.SDK.data` for logged-in accounts.
2. **Modular Views & Optional Build Step:** Split `index.html` screens into dynamic view renderers or adopt Vite/Capacitor only if native app store plugins or TypeScript become necessary.