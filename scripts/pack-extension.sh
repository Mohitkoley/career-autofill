#!/usr/bin/env bash
# Zip dist/ so Chrome can Load unpacked after unzip (manifest.json at archive root).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="$ROOT/dist"
OUT="${1:-$ROOT/fieldnote-extension.zip}"

cd "$ROOT"

if [[ ! -f "$DIST/manifest.json" ]]; then
  echo "Missing $DIST/manifest.json — run npm run build first." >&2
  exit 1
fi

rm -f "$OUT"
# Zip contents of dist, not the dist folder itself.
(cd "$DIST" && zip -r -q "$OUT" .)

echo "Wrote $OUT ($(wc -c < "$OUT" | tr -d ' ') bytes)"
unzip -l "$OUT" | head -20
