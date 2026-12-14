# Development, Testing & Deployment Guide

## 1. Live Environments
- **GitHub Pages URL:** https://mudasirunar.github.io/bottle_sort/
- **GitHub Repo:** https://github.com/mudasirunar/bottle_sort
- **CrazyGames Portal:** https://developer.crazygames.com/ (upload ZIP built via `scripts/build-crazygames.sh`)

## 2. Local Development & Testing
- **Quick Desktop Preview (macOS):**
  ```bash
  open index.html
  ```
- **Local Server (required to test CrazyGames SDK in `local` mode):**
  ```bash
  python3 -m http.server 8000 --bind 0.0.0.0
  ```
  Then open `http://localhost:8000` on desktop or `http://<your-mac-ip>:8000` on a phone on the same Wi-Fi.
- **Syntax Check All JS Modules:**
  ```bash
  for f in js/*.js; do node --check "$f"; done
  ```

## 3. Packaging & Uploading to CrazyGames
1. Build a clean production ZIP (excludes `.git`, `docs/`, `README.md`, `scripts/`):
   ```bash
   bash scripts/build-crazygames.sh
   ```
   Output: `dist/bottle-sort-crazygames-v0.5.3.zip` (< 100 KB, ~22 files).
2. Log in to the [CrazyGames Developer Portal](https://developer.crazygames.com/) → **Submit a game**.
3. Upload the ZIP into the **CrazyGames Preview / QA Tool** first to verify SDK events (`loadingStart`, `loadingStop`, `gameplayStart`, `gameplayStop`, `happytime`), mute sync, and 16:9 iframe layout (`907×510`, `821×462`).
4. Paste listing copy and upload your 3 cover images + 2 preview videos following [`docs/CRAZYGAMES_LISTING.md`](./CRAZYGAMES_LISTING.md).

## 4. Cache-Busting & GitHub Pages Release Workflow
GitHub Pages caches `.css` and `.js` files for ~10 minutes. Every `<link>` and `<script>` in `index.html` uses a `?v=X.Y.Z` query string so browsers immediately fetch fresh assets on every release.

To bump to a new version on macOS (replace `0.4.1` with your target version):
```bash
VER="0.4.1"
sed -i '' -E "s/\?v=[0-9]+\.[0-9]+\.[0-9]+/?v=$VER/g" index.html
sed -i '' -E "s/(brand-badge\">)v[0-9]+\.[0-9]+\.[0-9]+/\1v$VER/" index.html
sed -i '' -E "s/VERSION: \"[0-9]+\.[0-9]+\.[0-9]+\"/VERSION: \"$VER\"/" js/config.js
sed -i '' -E "s/(\*\*Version:\*\* \`)[0-9]+\.[0-9]+\.[0-9]+/\1$VER/" README.md
```
Commit on a feature branch, open a PR to `main`, and merge when ready. GitHub Pages typically deploys within 1–2 minutes after merging to `main`.