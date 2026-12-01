"""Render each slide of a deck to PNG with Keynote and arrange them on one contact sheet (macOS only).

    python3 tools/render_contact_sheet.py <deck.pptx> [sheet.png] [--slides-dir DIR]

The sheet defaults to contact-sheet.png next to the deck. Single slides are left in a new temporary folder,
or in a new folder under --slides-dir; no existing files are removed. Needs Keynote, Pillow, python-pptx and,
for a faithful look, the deck's fonts installed. Keynote only approximates PowerPoint, so check there too.
"""

import argparse
import re
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from pptx import Presentation

ROOT = Path(__file__).resolve().parent.parent

# Paths arrive as arguments, so nothing from them is ever read as AppleScript.
SCRIPT = """
on run argv
    set deckFile to POSIX file (item 1 of argv)
    set outFolder to POSIX file (item 2 of argv)
    tell application "Keynote"
        set d to open deckFile
        export d to outFolder as slide images with properties {image format:PNG, skipped slides:false}
        close d saving no
    end tell
end run
"""


def new_slides_dir(parent: Path | None) -> Path:
    if parent:
        parent.mkdir(parents=True, exist_ok=True)
    return Path(tempfile.mkdtemp(prefix="deck-slides-", dir=parent)).resolve()


def slide_number(png: Path) -> int:
    digits = re.findall(r"\d+", png.stem)
    return int(digits[-1]) if digits else 0


def export_slides(deck: Path, out_dir: Path) -> list[Path]:
    """Export into out_dir, which must be new and empty."""
    command = ["osascript", "-e", SCRIPT, str(deck), str(out_dir)]
    subprocess.run(command, check=True, timeout=300)
    pngs = sorted(out_dir.rglob("*.png"), key=slide_number)
    if not pngs:
        raise SystemExit(f"Keynote produced no PNG files in {out_dir}")
    return pngs


def label_font(size: int) -> ImageFont.ImageFont | ImageFont.FreeTypeFont:
    font_file = ROOT / "fonts" / "Inter-Medium.ttf"
    if font_file.is_file():
        return ImageFont.truetype(str(font_file), size)
    return ImageFont.load_default(size)


def contact_sheet(
    pngs: list[Path], labels: list[str], out: Path, cols: int = 3, thumb_w: int = 960
) -> None:
    thumb_h = thumb_w * 9 // 16
    pad, label_h = 48, 56
    rows = -(-len(pngs) // cols)
    size = (pad + cols * (thumb_w + pad), pad + rows * (thumb_h + label_h + pad))
    sheet = Image.new("RGB", size, "#E4E4E4")
    draw = ImageDraw.Draw(sheet)
    font = label_font(26)
    for i, png in enumerate(pngs):
        r, c = divmod(i, cols)
        x = pad + c * (thumb_w + pad)
        y = pad + r * (thumb_h + label_h + pad)
        img = (
            Image.open(png)
            .convert("RGB")
            .resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        )
        sheet.paste(img, (x, y))
        draw.rectangle([x - 1, y - 1, x + thumb_w, y + thumb_h], outline="#BBBBBB")
        draw.text((x, y + thumb_h + 14), labels[i], fill="#222222", font=font)
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out, format="PNG", optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Make a contact sheet of a deck.")
    parser.add_argument("deck", type=Path)
    parser.add_argument("out", nargs="?", type=Path)
    parser.add_argument("--slides-dir", type=Path)
    args = parser.parse_args()
    deck = args.deck.resolve()
    if not deck.is_file():
        parser.error(f"no such deck: {args.deck}")
    out = args.out or deck.parent / "contact-sheet.png"
    if out.suffix.lower() != ".png":
        parser.error("the contact sheet must be a .png file")
    labels = [
        f"S{i:02d} · {slide.slide_layout.name}"
        for i, slide in enumerate(Presentation(str(deck)).slides, 1)
    ]
    slides_dir = new_slides_dir(args.slides_dir)
    pngs = export_slides(deck, slides_dir)
    contact_sheet(pngs, labels, out)
    print(f"Contact sheet of {len(pngs)} slides: {out}\nSlide images: {slides_dir}")


if __name__ == "__main__":
    main()
