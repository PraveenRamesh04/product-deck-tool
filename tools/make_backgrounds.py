"""Draw the two backgrounds that need effects PowerPoint can't make itself, as 1920x1080 PNGs.

    python3 tools/make_backgrounds.py [deck-folder]     (default: sample/ in the repo root)

Colours come from the "palette" in <deck folder>/theme.json. The files go to <deck folder>/backgrounds/:
- bg-night-cone.png: dark ground with a cone of light from the top, a lit arc near the bottom, a slight
  vignette and fine grain.
- bg-day-glass-glow.png: light ground with a soft glow around the glass frame of layout L5.

The build uses a flat colour for any background that is missing. Needs numpy and Pillow.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

W, H = 1920, 1080
PX_PER_IN = W / 13.333

# x, y, width and height in inches of the frame on layout L5; change it together with deck/layouts.js.
GLASS_FRAME_IN = (0.833, 3.4, 6.6, 3.267)

rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:H, 0:W].astype(float)

Colour = np.ndarray


def load_palette(deck: Path) -> dict[str, Colour]:
    theme = json.loads((deck / "theme.json").read_text(encoding="utf-8"))
    palette = {}
    for key in ("dk1", "lt1", "accent2", "accent4"):
        value = str(theme.get("palette", {}).get(key, "")).removeprefix("#")
        if len(value) != 6:
            raise SystemExit(
                f"theme.json: palette.{key} must be a six-digit hex colour"
            )
        palette[key] = np.array([int(value[i : i + 2], 16) for i in (0, 2, 4)], float)
    return palette


def over(base: np.ndarray, colour: Colour, alpha: np.ndarray) -> np.ndarray:
    """Blend one colour into the image, as strongly as alpha says at each pixel."""
    a = np.clip(alpha, 0, 1)[..., None]
    return base * (1 - a) + colour * a


def finish(img: np.ndarray, grain: float) -> Image.Image:
    img = img + rng.normal(0, grain, img.shape[:2])[..., None]
    return Image.fromarray(np.clip(np.round(img), 0, 255).astype(np.uint8), "RGB")


def night_cone(ground: Colour, light: Colour) -> Image.Image:
    img = np.broadcast_to(ground, (H, W, 3)).copy()

    # Cone from a point above the slide: soft across its angle, weaker with distance.
    ax, ay = W / 2, -180
    theta = np.arctan2(xx - ax, yy - ay)
    dist = np.hypot(xx - ax, yy - ay)
    across = np.exp(-((theta / 0.36) ** 2))
    along = np.clip(1 - (dist - 180) / 1050, 0, 1) ** 1.6
    img = over(img, light, 0.22 * across * along)

    # Glow where the light comes in.
    bloom = np.exp(-(((xx - W / 2) / 560) ** 2 + ((yy + 40) / 300) ** 2))
    img = over(img, light, 0.10 * bloom)

    # A horizon: only the crown of a huge circle is on the slide, near its foot.
    r = 2800
    cx, cy = W / 2, H - 150 + r
    d = np.hypot(xx - cx, yy - cy) - r  # negative inside the circle
    fade = np.exp(-(((xx - W / 2) / 760) ** 2))
    img = over(img, ground * 0.7, (d < 0) * 0.55)
    img = over(img, light, 0.25 * np.exp(-((d / 22) ** 2)) * fade)  # glow
    img = over(img, light, 0.9 * np.clip(1 - np.abs(d) / 1.5, 0, 1) * fade)  # fine line

    # Vignette, 6% at the corners.
    v = np.hypot((xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2)) / np.sqrt(2)
    img *= (1 - 0.06 * v**2)[..., None]
    return finish(img, 1.2)


def day_glass_glow(ground: Colour, light: Colour, deep: Colour) -> Image.Image:
    img = np.broadcast_to(ground, (H, W, 3)).copy()
    x, y, w, h = (v * PX_PER_IN for v in GLASS_FRAME_IN)
    cx, cy = x + w / 2, y + h / 2

    # Broad glow behind the frame, with a hint of the deeper accent at the lower right.
    bloom = np.exp(-(((xx - cx) / (w * 0.62)) ** 2 + ((yy - cy) / (h * 0.75)) ** 2))
    img = over(img, light, 0.18 * bloom)
    low = np.exp(
        -(
            ((xx - (cx + w * 0.3)) / (w * 0.35)) ** 2
            + ((yy - (y + h)) / (h * 0.45)) ** 2
        )
    )
    img = over(img, deep, 0.07 * low)

    # Tight halo that follows the frame's rounded outline (a signed distance field).
    rad = 20
    qx = np.abs(xx - cx) - (w / 2 - rad)
    qy = np.abs(yy - cy) - (h / 2 - rad)
    outside = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0))
    edge = outside + np.minimum(np.maximum(qx, qy), 0) - rad
    halo = np.exp(-((np.maximum(edge, 0) / 34) ** 2)) * (edge > -2)
    img = over(img, light, 0.22 * halo)
    return finish(img, 0.8)


def main() -> None:
    parser = argparse.ArgumentParser(description="Draw a deck's backgrounds.")
    default = Path(__file__).resolve().parent.parent / "sample"
    parser.add_argument("deck", nargs="?", type=Path, default=default)
    deck = parser.parse_args().deck.resolve()
    if not (deck / "theme.json").is_file():
        parser.error(f"no theme.json in {deck}")
    c = load_palette(deck)
    out = deck / "backgrounds"
    images = {
        "bg-night-cone.png": night_cone(c["dk1"], c["accent2"]),
        "bg-day-glass-glow.png": day_glass_glow(c["lt1"], c["accent2"], c["accent4"]),
    }
    if not out.resolve().is_relative_to(deck):
        parser.error(f"{out} points outside the deck folder")
    out.mkdir(exist_ok=True)
    for name, image in images.items():
        target = out / name
        if target.is_symlink():
            parser.error(f"{target} is a link; remove it first")
        image.save(target, optimize=True)
        print(f"{target} {target.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
