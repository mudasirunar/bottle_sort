# CrazyGames Publishing & Listing Kit — Bottle Sort

Everything you need to upload, test, and publish **Bottle Sort** on the [CrazyGames Developer Portal](https://developer.crazygames.com/).

---

## 1. How CrazyGames Launch Works (2-Stage Process)
1. **Stage 1 — Basic Launch (7–21 days):**
   - Upload your ZIP build + cover artwork + metadata.
   - CrazyGames runs a Basic QA check and tests your game with a limited audience to measure playtime, conversion, and retention.
   - **Monetization is disabled during Basic Launch** (`Config.CRAZYGAMES.ENABLE_ADS` is already set to `false` in `js/config.js` to comply with this rule).
   - Our CrazyGames SDK v3 integration (`js/crazygames.js`) is already wired for `loadingStart`/`loadingStop`, `gameplayStart`/`gameplayStop`, `happytime`, `muteAudio` sync, and device detection!
2. **Stage 2 — Full Launch (Global Release + Revenue Share):**
   - Once Basic Launch metrics hit benchmarks, CrazyGames invites you to Full Launch.
   - Flip `Config.CRAZYGAMES.ENABLE_ADS` from `false` to `true` in `js/config.js`, rebuild the ZIP, test ads in the CrazyGames QA Tool, and submit for Full Launch.

---

## 2. Build the Upload ZIP
Run the packaging script from the repo root:
```bash
bash scripts/build-crazygames.sh
```
This creates `dist/bottle-sort-crazygames-v0.5.2.zip` containing only `index.html`, `assets/`, `css/`, and `js/` (total size **< 100 KB** — well under CrazyGames' 20 MB mobile homepage limit and 1,500 file limit).

---

## 3. Portal Listing Copy (Ready to Copy-Paste)

### Basic Info
- **Game Title:** `Bottle Sort`
- **Suggested URL Slug:** `bottle-sort`
- **Primary Category:** `Puzzle`
- **Secondary Categories / Genres:** `Logic`, `Casual`, `Brain`, `Matching`
- **Tags:** `puzzle`, `logic`, `brain`, `sorting`, `casual`, `daily`, `mastermind`, `relaxing`, `1-player`, `mobile`
- **Age Rating:** `PEGI 12` / Everyone (clean, family-friendly puzzle, zero violence or sensitive content)
- **Supported Devices:** Desktop, Mobile, Tablet
- **Supported Orientations:** Portrait & Landscape (responsive 16:9 desktop iframe + mobile portrait)
- **Languages:** English

### Short Description
> Crack the hidden bottle order inside the mystery crate! Swap bottles, read instant match clues, and solve Classic or Daily puzzles in the fewest moves.

### Full Description
> **Bottle Sort** brings the viral hidden-box bottle-sorting challenge straight to your browser!
>
> A secret lineup of colorful bottles is sealed inside the mystery crate. Place your matching bottles on top, swap any two positions, and instantly see **how many bottles are in the exact right spot**—without being told which ones. Use logic, track every attempt in your Move History, and unlock the crate in as few moves as possible!
>
> ### How to Play
> 1. **Place your bottles:** Click or tap bottles from the tray into the slots above the crate, or hit **⚡ Auto-Place** to jump straight into the action.
> 2. **Read the clue:** Once all slots are filled, the timer starts and the **Correct** counter reveals how many bottles match the hidden order underneath.
> 3. **Swap & deduce:** Click any two bottles to swap them. After every swap, the board auto-checks and tells you if you're getting **Warmer** or **Colder**.
> 4. **Use Hints wisely:** Stuck on a tough round? Click the **💡 Hint** button to lock one bottle into its exact correct slot (`+2 moves`).
> 5. **Flip the crate:** Match every bottle to flip open the 2.5D Mystery Crate and claim up to 3 stars!
>
> ### Features
> - **4 Difficulty Levels:** Easy (4 bottles), Medium (5), Hard (6), and Extreme (7) with fresh random puzzles every round.
> - **Daily Challenge:** One shared 6-bottle puzzle every day—the exact same secret order for every player worldwide—complete with daily streak tracking.
> - **Move History Panel:** Review every previous lineup with highlighted swapped bottles and warmer/colder indicators.
> - **3 Full-Game Themes:** Switch live in Settings between **Wood Tabletop**, **Cardboard Studio**, and **Neon Arcade**.
> - **Auto-Save & Resume:** Pick up right where you left off anytime.

### Controls (for Portal Controls Section)
- **Mouse / Touch:** Click or tap bottles and slots to place and swap.
- **Number Keys `1`–`7`:** Select, place, or swap bottle slots directly.
- **`A`:** Auto-Place remaining bottles.
- **`H`:** Use Hint (lock 1 correct bottle).
- **`R`:** Restart current round.
- **`Esc`:** Deselect bottle or close open popup.

### Release Notes (`v0.5.2`)
- Initial CrazyGames release with 4 Classic difficulty levels, Daily Challenge mode, Move History, Hint/Lock-In power-up, 3 visual themes, full keyboard + mouse + touch controls, and CrazyGames SDK v3 integration.

---

## 4. Required Artwork & Preview Video Specs

### Cover Images (Mandatory — All 3 Sizes)
| Variant | Exact Dimensions | Aspect Ratio | Format |
| :--- | :---: | :---: | :---: |
| **Landscape** | `1920 × 1080 px` | `16:9` | PNG or JPG |
| **Portrait** | `800 × 1200 px` | `2:3` | PNG or JPG |
| **Square** | `800 × 800 px` | `1:1` | PNG or JPG |

**Strict CrazyGames Cover Rules:**
- **Title ONLY:** Include the text `BOTTLE SORT` in a bold, clean stylized font.
- **No extra text:** Do NOT add `"New"`, `"Play"`, `"Play Now"`, `"Free"`, or taglines.
- **No borders or frames:** Full-bleed edge-to-edge artwork.
- **No store badges or icons:** No App Store, Google Play, or social logos.
- **High contrast & crisp:** Must look great even as a small grid thumbnail.

**Suggested Art Direction Prompt (for generating your 3 covers):**
> Vibrant 2.5D stylized illustration of 5 glossy colorful glass bottles (crimson red, cobalt blue, emerald green, golden amber, royal purple) standing neatly on top of a warm wooden mystery crate with a glowing golden "?" emblem, soft studio lighting, playful casual puzzle game aesthetic, bold clean "BOTTLE SORT" title centered above, full-bleed background, no borders, no UI buttons, no extra text.

### Preview Videos (Mandatory — Both Orientations)
| Variant | Resolution | Ratio | Length | Max Size |
| :--- | :---: | :---: | :---: | :---: |
| **Landscape Video** | `1920 × 1080` (1080p) | `16:9` | `15–20 sec` | `50 MB` |
| **Portrait Video** | `1080 × 1620` (2:3) | `2:3` | `15–20 sec` | `50 MB` |

**Video Rules:**
- **No sound** (CrazyGames mutes/strips hover preview audio).
- **No black bars**, **no default OS mouse cursor**, **no `"Play Now"` text**, **no logo intro fade**.
- **Recommended 18-second shot list:**
  1. `0–4s`: Hit **⚡ Auto-Place** (bottles fly smoothly into slots).
  2. `4–12s`: Make 2–3 snappy swaps showing the **Correct** counter jump `+2 Warmer!` and Move History updating.
  3. `12–18s`: Final winning swap → 3D Mystery Crate flips open → confetti burst!

---

## 5. Pre-Submission QA Checklist
Before clicking **Submit** on the CrazyGames Developer Portal:
- [ ] Run `bash scripts/build-crazygames.sh` and upload `dist/bottle-sort-crazygames-v0.5.2.zip` to the **CrazyGames QA Tool / Preview**.
- [ ] Verify `index.html` loads cleanly with zero console errors in Chrome, Edge, and Safari.
- [ ] Test desktop iframe sizes (`907×510`, `821×462`, `1077×606`, `1280×720`) — confirm zero clipped bottles and zero forced scrollbars.
- [ ] Verify CrazyGames toolbar **Mute** button silences both SFX and Background Music immediately.
- [ ] Verify **Share Result** on CrazyGames copies clean scorecard text **without** any external GitHub Pages URL.
- [ ] Verify 1-click **Play Now** launches straight into gameplay.
- [ ] Verify SDK events fire in the CrazyGames QA Tool log: `loadingStart`, `loadingStop`, `gameplayStart`, `gameplayStop`, `happytime`.
- [ ] Verify no custom fullscreen button appears in-game.
- [ ] Upload all 3 cover images (`1920×1080`, `800×1200`, `800×800`) and both preview videos (`16:9` & `2:3`).

---

## 6. Full Launch Monetization Playbook (Post-Basic Launch)
Once CrazyGames approves your game for **Full Launch**:
1. Open `js/config.js` and set:
   ```js
   CRAZYGAMES: {
     ENABLE_ADS: true
   }
   ```
2. **Midgame Ad** is already wired on **Play Again** (`btn-play-again` in `js/ui.js`) via `CrazyGames.requestMidgameAd(proceed)` — it automatically pauses audio, calls `gameplayStop()`, and starts the next round cleanly when the ad finishes or errors.
3. **Optional Rewarded Ad Idea (v0.5.0):** When `state.hintsLeft === 0`, offer a `"Watch Ad for +1 Hint"` button wired to `CrazyGames.requestRewardedAd(() => grantExtraHint())`.
4. **CrazyGames Cloud Save (Optional v0.5.0):** Sync `localStorage` best scores & daily streak with `window.CrazyGames.SDK.data` for logged-in CrazyGames accounts.
