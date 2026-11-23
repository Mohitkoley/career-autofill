#!/usr/bin/env bash
# Rebuild the fill engine and push it to the public host repo.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HOST_DIR="${FIELDNOTE_BOOKMARKLET_HOST_DIR:-${TMPDIR:-/tmp}/fieldnote-bookmarklet-publish}"
HOST_REPO_URL="${FIELDNOTE_BOOKMARKLET_HOST_URL:-https://github.com/Mohitkoley/fieldnote-bookmarklet.git}"

cd "$ROOT"
npm run build:bookmarklet

SRC="$ROOT/dist/bookmarklet/fieldnote-fill.js"
if [[ ! -f "$SRC" ]]; then
  echo "Missing $SRC — build failed." >&2
  exit 1
fi

rm -rf "$HOST_DIR"
git clone --depth 1 "$HOST_REPO_URL" "$HOST_DIR"
cp "$SRC" "$HOST_DIR/fieldnote-fill.js"

cd "$HOST_DIR"
if git diff --quiet -- fieldnote-fill.js; then
  echo "Host repo already has the same fieldnote-fill.js — nothing to publish."
  exit 0
fi

git add fieldnote-fill.js
git commit -m "$(cat <<'EOF'
Update Fieldnote bookmarklet fill engine.

EOF
)"
git push origin HEAD

echo "Published. CDN: https://cdn.jsdelivr.net/gh/Mohitkoley/fieldnote-bookmarklet@main/fieldnote-fill.js"
echo "If the CDN looks stale, append ?t=$(date +%s) once, or wait a minute for jsDelivr to refresh."
