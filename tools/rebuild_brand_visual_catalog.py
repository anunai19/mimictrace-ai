"""Regenerate the MimicTrace AI own-brand visual catalog end to end.

This wrapper generates original geometric mark assets and writes an
asset-backed, calibrated manifest for the project owner's own brand. It does
not fetch or copy any third-party logo.
"""

from __future__ import annotations

import argparse

from build_visual_catalog import main as build_catalog
from generate_brand_visual_assets import (
    DEFAULT_OUTPUT_DIR,
    main as generate_assets,
)

BRAND_NAME = "MimicTrace AI"
VARIANTS = ("mark_dark", "mark_violet", "mark_compact")


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--domain",
        default="mimictrace.ai",
        help="Canonical domain for MimicTrace AI. Confirm that you control it.",
    )
    args = parser.parse_args(argv)

    generate_assets([
        "--domain", args.domain,
        "--output-dir", str(DEFAULT_OUTPUT_DIR),
    ])

    build_args = []
    for variant in VARIANTS:
        build_args.extend([
            "--brand", BRAND_NAME,
            "--domain", args.domain,
            "--asset", str(DEFAULT_OUTPUT_DIR / f"{variant}.png"),
        ])

    build_args.extend([
        "--description",
        "MimicTrace AI own-brand visual reference catalog; original generated "
        "mark variants; not third-party brand detection.",
        "--calibration-method", "local_own_brand_calibration",
        "--notes",
        "Original generated MimicTrace AI mark variants; self-variant max "
        "combined distance 10, negative minimum combined distance 49; "
        "wordmark excluded because it is structurally distinct from the mark.",
        "--phash-max", "12",
        "--dhash-max", "6",
        "--combined-max", "14",
        "--min-margin", "1",
        "--force",
    ])
    return build_catalog(build_args)


if __name__ == "__main__":
    raise SystemExit(main())
