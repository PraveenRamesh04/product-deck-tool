"""Record font advance widths in tools/font_metrics.json, which the build uses to size chips and centre text.

    python3 tools/font_metrics.py [fonts-folder]     (default: fonts/ in the repo root)

Reads every .ttf in the folder (you supply the fonts; they are not part of the repo). Each width is stored as
a fraction of the font size, under the font's full name. Entries for fonts that are not in the folder are
kept. Needs fonttools.
"""

import json
import sys
from pathlib import Path

from fontTools.ttLib import TTFont

TOOLS = Path(__file__).resolve().parent
CHARS = [chr(c) for c in range(32, 127)] + list("·→—–’“”₹×…")


def widths(ttf: Path) -> tuple[str, dict[str, float]]:
    font = TTFont(ttf)
    upm = font["head"].unitsPerEm
    cmap, hmtx = font.getBestCmap(), font["hmtx"]
    name = font["name"].getDebugName(4)  # full name, e.g. "Inter Medium"
    return name, {
        ch: round(hmtx[cmap[ord(ch)]][0] / upm, 4) for ch in CHARS if ord(ch) in cmap
    }


def main() -> None:
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else TOOLS.parent / "fonts"
    fonts = sorted(folder.glob("*.ttf"))
    if not fonts:
        raise SystemExit(f"No .ttf files in {folder}; font_metrics.json is unchanged.")
    target = TOOLS / "font_metrics.json"
    table = json.loads(target.read_text(encoding="utf-8")) if target.is_file() else {}
    updated = dict(widths(ttf) for ttf in fonts)
    table.update(updated)
    target.write_text(json.dumps(table, ensure_ascii=False, indent=0), encoding="utf-8")
    print(", ".join(updated))


if __name__ == "__main__":
    main()
