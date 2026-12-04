# 🍾 Bottle Sort

A fast, mobile-first web puzzle game inspired by the viral hidden-box bottle-sorting challenge.

Arrange your bottles above the mystery crate to match the hidden order inside. After every swap, you're told **how many bottles are in the exact right spot**—use pure deduction to crack the full sequence in as few moves as possible!

- **Play Live:** https://mudasirunar.github.io/bottle_sort/
- **Version:** `0.3.1`

## Features
- **4 Classic Difficulty Levels:** Easy (4), Medium (5), Hard (6), and Extreme (7) with a fresh random arrangement every round.
- **Daily Challenge Mode:** One shared 6-bottle puzzle every day (same secret order worldwide, no backend required) with daily streak (`🔥`) tracking and Wordle-style sharing.
- **Two-Stage Gameplay + Flying Auto-Place:** Place bottles manually or press **⚡ Auto-Place** (fairness-capped at ≤ 25% initial matches) with simultaneous staggered flight animations.
- **Responsive Move History:** Tracks every arrangement with mini bottle thumbnails, swapped-slot highlights, and warmer/colder feedback—stacked on mobile, side-by-side on tablet, and floating right-gutter on desktop.
- **Hint / Lock-In Power-Up:** Reveals and locks 1 correct bottle (`🔒`) when stuck (+2 moves penalty).
- **3 Full-Game Themes:** Switch live between **Wood Tabletop**, **Cardboard Studio**, and **Neon Arcade**.
- **3D Crate Flip & Miracle 1st-Try Celebrations:** Mystery crate flips open on victory to reveal the matching row underneath, with special golden fireworks and separate tracking for 0-swap Miracle wins.
- **Hash URL Routing & Full Auto-Save / Resume:** Clean URLs (`#/`, `#/levels`, `#/play/hard`, `#/daily`) with browser Back/Forward support and automatic resume across refreshes.
- **Procedural Audio & Smart Haptics:** Zero-download Web Audio API SFX + toggleable background music, plus distinct vibration patterns on supported Android devices.

## Project Structure
```text
bottle_sort/
├── index.html
├── README.md
├── .gitignore
├── assets/
│   └── favicon.svg
├── css/
│   ├── base.css
│   ├── screens.css
│   ├── board.css
│   ├── animations.css
│   ├── history.css
│   └── themes.css
├── js/
│   ├── config.js
│   ├── storage.js
│   ├── haptics.js
│   ├── bottles.js
│   ├── sound.js
│   ├── daily.js
│   ├── session.js
│   ├── router.js
│   ├── game.js
│   ├── effects.js
│   ├── history.js
│   └── ui.js
└── docs/
    ├── CHANGELOG.md
    ├── PRD.md
    ├── ARCHITECTURE.md
    ├── DEPLOYMENT.md
    └── STORE_LISTING.md
```

## Documentation
- [Changelog](./docs/CHANGELOG.md) — Full version history from `v0.1.0` to `v0.3.1`
- [Product Requirements (PRD)](./docs/PRD.md) — Rules, difficulty curves, and roadmap
- [Technical Architecture](./docs/ARCHITECTURE.md) — Modules, `localStorage` schema, and scaling plan
- [Deployment & Local Testing](./docs/DEPLOYMENT.md) — Mac Wi-Fi testing and GitHub Pages release workflow
- [Store Listing](./docs/STORE_LISTING.md) — App Store / Play Store copy and privacy disclosure

## Run Locally
Clone the repo and open `index.html`, or test live on your phones over the same Wi-Fi:

```bash
git clone [https://github.com/mudasirunar/bottle_sort.git](https://github.com/mudasirunar/bottle_sort.git)
cd bottle_sort

# Desktop preview
open index.html

# Live Wi-Fi preview on iPhone & Android
echo "Open on phone: http://$(ipconfig getifaddr en0):8000" && python3 -m http.server 8000 --bind 0.0.0.0
```

## Roadmap
- `v0.1.0` — Core gameplay, 4 difficulties, 2.5D SVG bottles, Web Audio SFX/music, local high scores.
- `v0.2.0` — Move History, Daily Challenge, Hint/Lock-In, Flying Auto-Place, 3 full-game themes, dedicated haptics.
- `v0.3.0` — Hash URL routing, browser Back/Forward, smart auto-save/resume, SVG icon & mobile layout polish.
- `v0.4.0` — PWA support (offline play + Add to Home Screen) and optional drag-and-drop controls.