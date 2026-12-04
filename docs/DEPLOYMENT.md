# Development, Testing & Deployment Guide

## 1. Live Environment
- **Production URL:** https://mudasirunar.github.io/bottle_sort/
- **GitHub Repo:** https://github.com/mudasirunar/bottle_sort
- **Hosting:** GitHub Pages (`main` branch, `/ (root)` folder — zero build step).

## 2. Local Development on Mac
- **Quick Desktop Preview:**
  ```bash
  open index.html
  ```
- **Live Wi-Fi Testing on iPhone & Android (Same Wi-Fi, No Push Needed):**
  ```bash
  echo "Open on phone: http://$(ipconfig getifaddr en0):8000" && python3 -m http.server 8000 --bind 0.0.0.0
  ```
  Open the printed `http://192.168.x.x:8000` URL on any phone on the same Wi-Fi. Press `Ctrl + C` to stop.
  *(Note: `navigator.clipboard` for Share Result requires HTTPS on the live GitHub Pages URL; all gameplay, audio, themes, and haptics work over local Wi-Fi.)*

## 3. Cache-Busting & Release Workflow
GitHub Pages caches `.css` and `.js` files for ~10 minutes. Every `<link>` and `<script>` in `index.html` uses a `?v=X.Y.Z` query string so browsers immediately fetch fresh assets on every release.

To bump to a new version (replace `0.3.2` with your target version), tag, and deploy in one Mac command:
```bash
VER="0.3.2" && sed -i '' -E "s/\?v=[0-9]+\.[0-9]+\.[0-9]+/?v=$VER/g" index.html && sed -i '' -E "s/(brand-badge\">)v[0-9]+\.[0-9]+\.[0-9]+/\1v$VER/" index.html && sed -i '' -E "s/VERSION: \"[0-9]+\.[0-9]+\.[0-9]+\"/VERSION: \"$VER\"/" js/config.js && sed -i '' -E "s/(\*\*Version:\*\* \`)[0-9]+\.[0-9]+\.[0-9]+/\1$VER/" README.md && git add . && git commit -m "Release v$VER" && git tag "v$VER" && git push && git push --tags
```
GitHub Pages typically finishes deploying within 1–2 minutes after pushing.