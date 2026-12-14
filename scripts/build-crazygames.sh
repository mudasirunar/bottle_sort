#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

VERSION="$(grep -oE 'VERSION:\s*"[0-9]+\.[0-9]+\.[0-9]+"' js/config.js | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' || echo "0.4.0")"
OUT_DIR="$ROOT_DIR/dist"
OUT_ZIP="$OUT_DIR/bottle-sort-crazygames-v${VERSION}.zip"

mkdir -p "$OUT_DIR"
rm -f "$OUT_ZIP"

echo "Checking for disallowed absolute asset paths in index.html..."
if grep -E '(href|src)="/' index.html >/dev/null 2>&1; then
  echo "ERROR: Found root-relative (/) path in index.html. CrazyGames requires relative (./) paths." >&2
  exit 1
fi

echo "Packaging Bottle Sort v${VERSION} for CrazyGames..."
python3 - "$OUT_ZIP" <<'PY'
import os
import sys
import zipfile

out_zip = sys.argv[1]
include_paths = ["index.html", "assets", "css", "js"]
excluded_names = {".DS_Store"}
file_count = 0

with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for item in include_paths:
        if os.path.isfile(item):
            zf.write(item, item)
            file_count += 1
        elif os.path.isdir(item):
            for root, dirs, files in os.walk(item):
                dirs.sort()
                for fname in sorted(files):
                    if fname in excluded_names or fname.endswith(".map"):
                        continue
                    full_path = os.path.join(root, fname)
                    rel_path = os.path.relpath(full_path, ".")
                    zf.write(full_path, rel_path)
                    file_count += 1

size_bytes = os.path.getsize(out_zip)
size_kb = (size_bytes + 1023) // 1024
print(f"Build complete:")
print(f"  Archive:    {out_zip}")
print(f"  File count: {file_count} (CrazyGames limit: <= 1500)")
print(f"  Size:       {size_kb} KB (CrazyGames mobile homepage limit: <= 20 MB)")
PY
