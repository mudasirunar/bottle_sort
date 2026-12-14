# Bottle Sort — CrazyGames Full-Launch Monetization Plan

> **Basic Launch Status:** All ad UI and ad requests are **disabled** (`Config.CRAZYGAMES.ENABLE_ADS = false`). Zero "Watch Ad" buttons or ad icons are shown to players or CrazyGames QA during Basic Launch.

Once Bottle Sort graduates from **Basic Launch** to **Full Launch** on CrazyGames, flip `Config.CRAZYGAMES.ENABLE_ADS = true` in `js/config.js` and wire the three pre-architected hooks below.

---

## 1. In-Game Hint Refill (`hints === 0`)
- **Behavior:** When a player has `0` hints left during the swapping phase (especially in Campaign's shared Hint Bank), `#btn-hint` stays enabled with a small `AD` badge instead of disabling.
- **Reward Cap:** Strictly **`+1` hint only** per watched rewarded ad (never stacked above +1 per ad).
- **Wiring Steps (`js/ui.js`):**
  1. In `updateHintButton(state)`: when `Config.CRAZYGAMES.ENABLE_ADS && state.hintsLeft === 0 && state.phase === "swapping"`, add class `.hint-btn--ad` and allow clicks.
  2. In `handleHint()`: if `state.hintsLeft === 0`, pause timer & audio (`Game.pauseTimer()`, `Sound.setExternalMute(true)`), call `CrazyGames.requestRewardedAd(onReward, onError)`.
  3. On `onReward`: call `Campaign.addHints(1)` (or `state.hintsLeft = 1` in Classic/Daily), sync `state.hintsLeft`, call `updateHintButton(state)`, resume audio/timer, and toast `"+1 Hint earned!"`.

---

## 2. Vault Challenge Fail Modal (`Out of Moves!` → Extra Moves)
- **Behavior:** On `#modal-fail`, display a **"Watch Ad · +3 Extra Moves"** button alongside **Retry Vault** and **Home** (limited to once per Vault attempt so balance stays tight).
- **Wiring Steps (`index.html`, `js/ui.js`, `js/game.js`):**
  1. Unhide `#btn-vault-ad-continue` inside `#modal-fail` only when `Config.CRAZYGAMES.ENABLE_ADS && !usedAdContinueThisAttempt`.
  2. On click: call `CrazyGames.requestRewardedAd(onReward, onError)`.
  3. On `onReward`: call `Game.addExtraMoves(3)` (already implemented in `js/game.js`!), close `#modal-fail`, reset mascot mood from `evil-laugh` back to `idle`, update `#hud-moves`, and resume gameplay.

---

## 3. Future In-Game Hint Store / Shop
- **Behavior:** A lightweight Shop modal accessible from Home / Top Bar where players can acquire hints for their shared Campaign Hint Bank (`Campaign.addHints(n)`), either by spending accumulated Campaign points/coins or via capped daily rewarded ads.
- **Ready Hook:** `window.BottleSort.Campaign.addHints(amount)` in `js/campaign.js` is already atomic, persists to `localStorage`, and keeps the shared Hint Bank in sync across all Campaign levels.

---

## 4. Midgame Ads (Already Wired, Gated by Flag)
- `CrazyGames.requestMidgameAd(proceed)` is already wired in `#btn-play-again` (between rounds/levels) in `js/ui.js` and automatically respects CrazyGames' cooldowns once `Config.CRAZYGAMES.ENABLE_ADS = true`.
