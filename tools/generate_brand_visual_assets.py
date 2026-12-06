"""Generate original visual assets for the MimicTrace AI brand.

These assets are generated from simple geometric shapes. They are intended for
the project owner's own brand catalog; they do not copy or represent any
third-party trademark.
"""

from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUTPUT_DIR = (
    PROJECT_ROOT / "detection" / "reference_catalog" / "brand_source_assets"
)

BACKGROUND = (20, 19, 28)
VIOLET = (142, 68, 255)
LIGHT_VIOLET = (212, 187, 255)
CYAN = (211, 251, 255)


def _draw_mark(draw: ImageDraw.ImageDraw, size: int, accent) -> None:
    inset = max(8, size // 10)
    draw.rounded_rectangle(
        (inset, inset, size - inset, size - inset),
        radius=size // 6,
        fill=BACKGROUND,
        outline=VIOLET,
        width=max(3, size // 48),
    )

    inner = size // 2
    bar_w = max(8, size // 18)
    top = inner - size // 7
    bottom = inner + size // 7
    draw.polygon(
        [
            (inner - size // 5, top),
            (inner - size // 5 + bar_w, top),
            (inner - bar_w // 2, bottom),
            (inner - bar_w - bar_w // 2, bottom),
        ],
        fill=LIGHT_VIOLET,
    )
    draw.polygon(
        [
            (inner + size // 5, top),
            (inner + size // 5 - bar_w, top),
            (inner + bar_w // 2, bottom),
            (inner + bar_w + bar_w // 2, bottom),
        ],
        fill=LIGHT_VIOLET,
    )
    draw.polygon(
        [
            (inner - size // 5 + bar_w, top),
            (inner + size // 5 - bar_w, top),
            (inner + bar_w // 2, bottom - bar_w),
            (inner - bar_w - bar_w // 2, bottom - bar_w),
        ],
        fill=VIOLET,
    )

    dot_r = max(4, size // 24)
    dot_x = size - inset - dot_r * 2
    dot_y = inset + dot_r
    draw.ellipse(
        (dot_x - dot_r, dot_y - dot_r, dot_x + dot_r, dot_y + dot_r),
        fill=accent,
    )


def _make_mark(size: int, accent, path: Path) -> None:
    image = Image.new("RGB", (size, size), BACKGROUND)
    draw = ImageDraw.Draw(image)
    _draw_mark(draw, size, accent)
    image.save(path, format="PNG")
    image.close()


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", default=str(DEFAULT_OUTPUT_DIR))
    parser.add_argument("--domain", default="mimictrace.ai")
    args = parser.parse_args(argv)

    output_dir = Path(args.output_dir).resolve()
    output_dir.mkdir(parents=True, exist_ok=True)

    assets = (
        ("MimicTrace AI", args.domain, "mark_dark", lambda p: _make_mark(256, CYAN, p)),
        ("MimicTrace AI", args.domain, "mark_violet", lambda p: _make_mark(256, VIOLET, p)),
        ("MimicTrace AI", args.domain, "mark_compact", lambda p: _make_mark(224, CYAN, p)),
    )

    for brand_name, domain, slug, writer in assets:
        target = output_dir / f"{slug}.png"
        writer(target)
        print(f"{brand_name}|{domain}|{target}")

    print("Generated original MimicTrace AI brand assets.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
