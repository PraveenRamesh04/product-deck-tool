"""Search a deck's slides, speaker notes and layouts for terms that must not appear.

    python3 tools/check_copy.py <deck.pptx> --terms <banned_terms.txt>

The terms file has one word or regular expression per line, matched without regard to case. Blank lines and
lines starting with "#" are ignored. Exit status: 0 clean, 1 a term was found, 2 bad arguments or terms file.
Needs python-pptx.
"""

import argparse
import re
import sys
from collections.abc import Iterable, Iterator
from pathlib import Path

from pptx import Presentation
from pptx.presentation import Presentation as Deck
from pptx.shapes.base import BaseShape


def load_terms(path: Path) -> list[re.Pattern[str]]:
    patterns = []
    for number, line in enumerate(path.read_text(encoding="utf-8-sig").splitlines(), 1):
        term = line.strip()
        if not term or term.startswith("#"):
            continue
        try:
            patterns.append(re.compile(term, re.IGNORECASE))
        except re.error as error:
            raise ValueError(
                f"{path}:{number}: invalid pattern {term!r}: {error}"
            ) from error
    return patterns


def shape_texts(shapes: Iterable[BaseShape]) -> Iterator[str]:
    for shape in shapes:
        if shape.has_text_frame:
            yield shape.text_frame.text
        elif getattr(shape, "has_table", False):
            for row in shape.table.rows:
                yield " | ".join(cell.text for cell in row.cells)


def texts(deck: Deck) -> Iterator[tuple[str, str]]:
    """Yield (place, text) for slide text, table rows, speaker notes and layout text."""
    for number, slide in enumerate(deck.slides, 1):
        for text in shape_texts(slide.shapes):
            yield f"S{number:02d} (slide)", text
        if slide.has_notes_slide and slide.notes_slide.notes_text_frame is not None:
            yield f"S{number:02d} (notes)", slide.notes_slide.notes_text_frame.text
    for layout in deck.slide_layouts:
        for text in shape_texts(layout.shapes):
            yield f"{layout.name} (layout)", text


def find_hits(deck: Deck, patterns: list[re.Pattern[str]]) -> list[str]:
    hits = []
    for place, text in texts(deck):
        for pattern in patterns:
            for match in pattern.finditer(text):
                context = text[max(0, match.start() - 30) : match.end() + 30]
                hits.append(f"{place}: {pattern.pattern}: …{context!r}…")
    return hits


def main() -> None:
    parser = argparse.ArgumentParser(description="Check a deck for banned terms.")
    parser.add_argument("deck", type=Path)
    parser.add_argument("--terms", type=Path, required=True)
    args = parser.parse_args()
    if not args.deck.is_file():
        parser.error(f"no such deck: {args.deck}")
    try:
        patterns = load_terms(args.terms)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    hits = find_hits(Presentation(str(args.deck)), patterns)
    if hits:
        print("\n".join(hits))
        sys.exit(1)
    print(
        f"Copy check passed: none of {len(patterns)} banned terms on slides, notes or layouts."
    )


if __name__ == "__main__":
    main()
