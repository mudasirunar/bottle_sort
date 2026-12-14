# 🍾 Bottle Sort

A fast, responsive HTML5 puzzle game inspired by the viral hidden-box bottle-sorting challenge—built for **CrazyGames**, mobile browsers, and desktop web with zero external dependencies.

Arrange your bottles above the mystery crate to match the hidden order inside. After every swap, you're told **how many bottles are in the exact right spot**—use pure deduction to crack the full sequence in as few moves as possible!

- **Play Live:** https://mudasirunar.github.io/bottle_sort/
- **Version:** `0.5.3`

## Features
- **1-Click Quick Play + 4 Difficulty Levels:** Jump straight into gameplay from Home or pick Easy (4), Medium (5), Hard (6), or Extreme (7) with fresh random puzzles every round.
- **Daily Challenge Mode:** One shared 6-bottle puzzle every day (same secret order worldwide, no backend required) with daily streak (`🔥`) tracking and Wordle-style sharing.
- **Two-Stage Gameplay + Flying Auto-Place:** Place bottles manually or press **⚡ Auto-Place** (`A`) (fairness-capped at ≤ 25% initial matches) with simultaneous staggered flight animations.
- **Responsive Move History:** Tracks every arrangement with mini bottle thumbnails, swapped-slot highlights, and warmer/colder feedback—stacked on mobile, side-by-side on tablet, and floating right-gutter on desktop.
- **Hint / Lock-In Power-Up:** Reveals and locks 1 correct bottle (`🔒`) when stuck (`+2 moves` penalty).
- **3 Full-Game Themes:** Switch live between **Wood Tabletop**, **Cardboard Studio**, and **Neon Arcade**.
- **CrazyGames SDK v3 Ready:** Integrated lifecycle events (`loadingStart/Stop`, `gameplayStart/Stop`, `happytime`), live platform audio mute sync, smart device detection, compact 16:9 desktop iframe scaling, and full keyboard controls (`1`–`7`, `A`, `H`, `R`, `Esc`).
- **3D Crate Flip & Miracle 1st-Try Celebrations:** Mystery crate flips open on victory to reveal the matching row underneath, with special golden fireworks and separate tracking for 0-swap Miracle wins.
- **Hash URL Routing & Full Auto-Save / Resume:** Clean URLs (`#/`, `#/levels`, `#/play/hard`, `#/daily`) with browser Back/Forward support and automatic resume across refreshes.

## Documentation
- [AI Agent & Contributor Guide](./docs/AGENTS.md) — Game overview, invariants, module map, and Git rules
- [CrazyGames Listing & Publishing Kit](./docs/CRAZYGAMES_LISTING.md) — Copy-paste portal metadata, cover/video specs, and QA checklist
- [Technical Architecture](./docs/ARCHITECTURE.md) — Modules, SDK v3 lifecycle, `localStorage` schema, and scaling plan
- [Product Requirements (PRD)](./docs/PRD.md) — Rules, difficulty curves, and roadmap
- [Deployment & Local Testing](./docs/DEPLOYMENT.md) — Local preview, CrazyGames ZIP build, and GitHub Pages workflow
- [Store Listing](./docs/STORE_LISTING.md) — App Store / Play Store copy and privacy disclosure
- [Campaign & Vault System Guide](./docs/CAMPAIGN_SYSTEM.md) — Tier curve, Vault Challenges, Hint Bank, Scoring & Player Guide
- [Monetization Blueprint](./docs/MONETIZATION_PLAN.md) — Full-Launch CrazyGames ad & Hint Shop wiring
- [Changelog](./docs/CHANGELOG.md) — Full version history from `v0.1.0` to `v0.5.3`

## Run Locally & Build for CrazyGames
```bash
git clone https://github.com/mudasirunar/bottle_sort.git
cd bottle_sort

# Local preview (supports CrazyGames SDK local mode)
python3 -m http.server 8000 --bind 0.0.0.0

# Build clean ZIP archive for CrazyGames upload (outputs to dist/)
bash scripts/build-crazygames.sh
```