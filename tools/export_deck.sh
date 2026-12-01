#!/usr/bin/env bash
# Build a deck, run the copy check and, if it passes, copy the file to <deck folder>/out/export/.
#
#   bash tools/export_deck.sh [deck-folder]       (default: sample/ in the repo root)
#
# The Python check runs in .venv in the repo root, which is created from tools/requirements.txt when missing.
# The build does not embed fonts: to ship them with the file, open it in PowerPoint, turn on font embedding
# and save.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DECK="${1:-$ROOT/sample}"
DECK="${DECK%/}"
PY="$ROOT/.venv/bin/python"

echo "1/3 Build"
[[ -d "$ROOT/tools/node_modules" ]] || npm ci --silent --prefix "$ROOT/tools"
BUILT="$(node "$ROOT/tools/build_deck.js" "$DECK" | tail -n 1)"
echo "$BUILT"

echo "2/3 Copy check"
if [[ ! -x "$PY" ]]; then
	echo "Creating Python venv at $ROOT/.venv"
	python3 -m venv "$ROOT/.venv"
fi
if ! "$PY" -c "import pptx" 2>/dev/null; then
	"$PY" -m pip install -q -r "$ROOT/tools/requirements.txt"
fi
"$PY" "$ROOT/tools/check_copy.py" "$BUILT" --terms "$DECK/banned_terms.txt"

echo "3/3 Export"
mkdir -p "$DECK/out/export"
FINAL="$DECK/out/export/$(basename "$BUILT")"
cp "$BUILT" "$FINAL"
echo "$FINAL ($(du -h "$FINAL" | cut -f1 | tr -d ' '))"
