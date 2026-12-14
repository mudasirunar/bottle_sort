# Bottle Sort — Campaign & Vault Challenge System Guide

This document covers both the **Technical Architecture** (for developers & maintainers) and the **Player Guide** (for onboarding & store listing copy) of Bottle Sort's **Campaign Mode**, **Vault Challenges**, **Shared Hint Bank**, **Scoring Formula**, and **Classic / Daily Modes**.

---

## Part 1: Player Guide

### Three Ways to Play
1. **Campaign (`#/campaign`)** — Your primary endless progression journey starting at **Level 1**. Every cleared level unlocks the next level, awards cumulative **Campaign Score** points and **Stars (`★`)**, and automatically saves your exact board, moves, history, and timer if you leave mid-level.
2. **Daily Challenge (`#/daily`)** — One shared puzzle per calendar day with **`6–8` bottles** chosen deterministically for that date. Build your daily streak (`🔥`) and come back tomorrow for a fresh crate!
3. **Classic Mode (`#/classic`)** — Play any preset (**Easy · 4**, **Medium · 5**, **Hard · 6**, **Expert · 7**) or dial in **Custom Crate (`3–10` bottles)** anytime. Classic tracks your per-difficulty **Best Moves** separately and displays `▶ Resume` badges right on the mode cards.

### Campaign Tiers & Vault Challenges
Every **10th level** (`10, 20, 30, 40...`) is a **Vault Challenge** guarded by a tier-themed animated Crate Mascot with a **Move Limit**:

| Tier | Levels | Normal Bottles | Vault Levels | Vault Bottles | Vault Move Limit | Mascot |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Early Tier** | `1 – 30` | `4 → 6` | `10, 20, 30` | `7` | `16 → 15 → 14` | **Iron Crate** |
| **Mid Tier** | `31 – 60` | `7 → 9` | `40, 50, 60` | `10` | `26 → 24 → 22` | **Crimson Vault** |
| **Master Tier** | `61+` *(Endless)* | `10` | `70, 80, 90...` | `10` | `21 → 20 → ... → 16` *(floor at Lv.120+)* | **Phantom Vault** |

- **Fair Vault Retries:** If you run out of moves on a Vault Challenge, the mascot stays locked to the **same secret bottle order** for you on retry so you can learn from your previous attempt and crack it!
- **Shared Hint Bank:** You begin Campaign Level 1 with **3 Hints** shared across your entire Campaign run. Clearing any Vault Challenge awards **`+1` Hint** to your bank. *(Classic and Daily keep their normal per-round hints.)*
- **Per-Level Campaign Score & High Score:** Every cleared level awards a fair per-level score so players can chase and beat their personal High Score (`bestScore`):
  - **Scaled Base:** `(bottles × 100) × starMultiplier` (`1★ = 1.0×`, `2★ = 1.25×`, `3★ = 1.5×`)
  - **Efficiency Bonus:** `+25` pts per move saved under `3★` par (`star3`)
  - **Vault Bonus:** `+500` pts + `+50` pts per spare move remaining

---

## Part 2: Technical Architecture

### Module Responsibilities
- **`js/campaign.js` (`window.BottleSort.Campaign`):**
  - Owns persistent Campaign state in `localStorage` under `bottle_sort_campaign_v1`:
    ```json
    {
      "currentLevel": 1,
      "highestLevel": 1,
      "bestScore": 0,
      "lastScore": 0,
      "totalStars": 0,
      "vaultsCleared": 0,
      "hints": 3,
      "vaultOrders": { "10": ["amber", "cobalt", "..."] }
    }
    ```
  - `getLevelSpec(level)` deterministically computes `{ level, tier, tierLabel, mascotName, isVault, count, moveLimit, star3, star2, label }`.
  - **Per-Player Vault Order Lock:** When a player starts a Vault Challenge (`level % 10 === 0`), `Game.startRound()` checks `Campaign.getSavedVaultOrder(level)`. If absent, it shuffles a fresh random order and persists it via `Campaign.saveVaultOrder(level, secretOrder)`. On Vault win, `Campaign.recordLevelWin()` deletes `vaultOrders[level]`. Normal levels are always fresh random shuffles.
  - **Hint Bank API:** `Campaign.getHints()`, `Campaign.consumeHint()`, and `Campaign.addHints(amount)` (used on Vault clear and exposed for future Full-Launch store / rewarded ad grants).
- **`js/mascot.js` (`window.BottleSort.Mascot`):**
  - Generates 3 zero-dependency tier-themed SVG mascots (`early`: *Iron Crate*, `mid`: *Crimson Vault*, `late`: *Phantom Vault*).
  - Displays the full-screen `#vault-intro-overlay` on fresh Vault start (tap-skippable), then docks the mascot onto `#hud-correct-box` via `#vault-mascot-dock`.
  - Expression state machine via CSS classes:
    - `.mascot--idle`: continuous bobbing (`mascotIdleBob`).
    - `.mascot--angry`: triggered for `950ms` on `+Warmer!`.
    - `.mascot--smug`: triggered for `950ms` on `-Colder`.
    - `.mascot--evil-laugh`: distinct continuous maniacal laugh on Vault Fail (`phase === "failed"`), remaining animated behind `#modal-fail`.
    - `.mascot--defeated`: shocked/disappointed expression + `mascotDefeatedFall` tumble straight down off-screen on Vault Win.
- **`js/game.js` (`window.BottleSort.Game`):**
  - Supports `mode: "campaign" | "classic" | "daily"`.
  - In `finalizeAfterMove()`: winning always takes precedence; otherwise if `state.isVault && state.moves >= state.moveLimit`, transitions `state.phase = "failed"`, stops the timer, clears the active mid-level session (keeping `vaultOrders[level]` intact), and returns `{ failed: true }`.
  - Exposes `Game.addExtraMoves(extra)` as a clean internal hook for future Full-Launch rewarded-ad continues.
- **`js/session.js` (`window.BottleSort.Session`):**
  - Maintains 3 isolated auto-save slots: `bottle_sort_active_campaign_v1`, `bottle_sort_active_classic_v1`, and `bottle_sort_active_daily_v1`.
- **`js/router.js` (`window.BottleSort.Router`):**
  - `#/` → Home
  - `#/campaign` → Active Campaign level (auto-resumes if saved)
  - `#/classic` *(legacy `#/levels` alias supported)* → Classic Mode picker (Easy/Medium/Hard/Expert + Custom 3–10)
  - `#/play/:difficulty` & `#/play/custom/:n` → Classic game board
  - `#/daily` → Daily Challenge (`6–8` bottles deterministic per date via `Daily.getDailyCount()`)
- **First-Round Onboarding (`js/storage.js`):**
  - `Storage.hasSeenGuide()` checks `bottle_sort_guide_seen_v1`, Campaign progress (`currentLevel > 1`), and Classic scores/lucky wins so the 10-second coach pill runs **once only** across the entire game regardless of which mode a new player tries first.
