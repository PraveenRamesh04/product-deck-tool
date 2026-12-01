# product-deck-tool

Builds an editable PowerPoint product deck from a folder of text files, for people who want their slides in version control.

![Product decks, built from code](docs/banner.png)

## Features
- Write every slide's copy and speaker notes in `slides.js`, and the colours and product name in `theme.json`.
- 12 slides on 8 slide layouts, built with native PowerPoint text and shapes you can edit.
- Screenshots and recordings go into numbered slots. An empty slot shows as a dashed box, so a missing asset is easy to spot.
- A copy check fails the export if a banned word appears on a slide, in the notes or in a layout.
- A skill file (`skill/`) walks an AI coding assistant through planning a deck, with a ledger that records the source of every claim.

## Built with
JavaScript (Node) with pptxgenjs, sharp and qrcode · Python with python-pptx and Pillow

## Run it
Needs: Node 20.9 or later and Python 3.10 or later. Tested on macOS with Node 25.6 and Python 3.13.

```bash
git clone https://github.com/PraveenRamesh04/product-deck-tool.git
```

```bash
cd product-deck-tool
```

```bash
npm ci --prefix tools
```

```bash
bash tools/export_deck.sh sample
```

The deck is written to `sample/out/export/loafline-deck.pptx`. The first run creates `.venv` and installs the Python packages.

Run the tests:

```bash
node --test tools/deck.test.js
```

Optional, macOS with Keynote only: one image of all slides.

```bash
.venv/bin/python tools/render_contact_sheet.py sample/out/loafline-deck.pptx
```

For the intended look, install Inter, Instrument Sans and Josefin Sans from Google Fonts. The deck does not embed fonts.

## Make your own deck
1. Copy `sample/` to a new folder.
2. Edit `theme.json`, `slides.js` and `banned_terms.txt`.
3. Add pictures to `<folder>/assets/`, named after the slot: `A06b-orders.png`. For a video, add `A06a-entry.mp4` and a poster `A06a-entry.png`.
4. Run `bash tools/export_deck.sh <folder>`.

`slides.js` is code and runs on your machine. Only build deck folders you trust.

## How it works
- `tools/build_deck.js` defines the slide layouts, runs the deck's `slides.js`, then adjusts the saved file for theme colours, gradients, icons and video autoplay.
- `tools/check_copy.py` reads the built file back and searches it for the banned terms.
- `tools/make_backgrounds.py <folder>` (optional) draws background pictures in the theme's colours.

![All 12 slides of the sample deck](docs/contact-sheet.png)

The sample product, Loafline, is made up.

## Not finished yet
- Checked in Keynote only, not in PowerPoint.
- The fonts are fixed in `tools/deck/brand.js`; `theme.json` cannot change them.
- A custom logo is drawn square.
- `npm audit` reports a denial-of-service issue in `image-size`, a dependency of pptxgenjs. The installed pptxgenjs code does not import it.

## Credits
- Icons: [Material Symbols](https://github.com/marella/material-symbols) by Google, Apache License 2.0. They are embedded in built decks.
- Libraries are installed from npm and PyPI under their own licences.
- Fonts (not included): Inter, Instrument Sans and Josefin Sans, SIL Open Font License.

## License
© 2026 Praveen Ramesh. All rights reserved.
