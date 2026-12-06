"""Build an asset-backed, locally calibrated visual reference catalog.

This helper only reads user-supplied images and writes the manifest/assets into
the project working copy. It does not fetch logos from the network. You are
responsible for confirming that every supplied asset is approved and
rights-cleared for your use case.

Example:

    python tools/build_visual_catalog.py \
      --brand Google --domain google.com --asset C:/approved/google.png \
      --brand PayPal --domain paypal.com --asset C:/approved/paypal.png \
      --calibration-method local_manual_calibration \
      --phash-max 8 --dhash-max 10 --combined-max 18 --min-margin 2
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from PIL import Image, ImageOps  # noqa: E402

from detection.visual_catalog import (  # noqa: E402
    DEFAULT_MANIFEST_PATH,
    MAX_CATALOG_ASSET_BYTES,
    compute_asset_hashes,
)

ALLOWED_EXTENSIONS = frozenset({".png", ".jpg", ".jpeg"})
SLUG_PATTERN = re.compile(r"[^a-z0-9]+")


def _slugify(value: str) -> str:
    return SLUG_PATTERN.sub("_", value.strip().lower()).strip("_")


def _sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest().lower()


def _aspect_ratio(path: Path) -> float:
    with Image.open(path) as image:
        oriented = ImageOps.exif_transpose(image)
        try:
            return round(oriented.width / oriented.height, 6)
        finally:
            if oriented is not image:
                oriented.close()


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--brand", action="append", required=True,
                        help="Brand display name. Repeat for additional brands/variants.")
    parser.add_argument("--domain", action="append", required=True,
                        help="Canonical brand domain matching --brand.")
    parser.add_argument("--asset", action="append", required=True,
                        help="Approved PNG/JPEG reference image matching --brand.")
    parser.add_argument("--output", default=str(DEFAULT_MANIFEST_PATH),
                        help="Manifest path (default: shipped reference_catalog/manifest.json).")
    parser.add_argument("--force", action="store_true",
                        help="Overwrite an existing manifest.")
    parser.add_argument("--description",
                        default="Locally generated asset-backed visual reference catalog.",
                        help="Human-readable catalog description embedded in the manifest.")
    parser.add_argument("--phash-max", type=int, default=8)
    parser.add_argument("--dhash-max", type=int, default=10)
    parser.add_argument("--combined-max", type=int, default=18)
    parser.add_argument("--min-margin", type=int, default=2)
    parser.add_argument("--calibration-method", default="local_manual_calibration")
    parser.add_argument("--notes", default="Locally supplied approved reference assets.")
    return parser


def _validate_thresholds(parser: argparse.ArgumentParser, args: argparse.Namespace) -> None:
    checks = (
        ("--phash-max", args.phash_max, 0, 64),
        ("--dhash-max", args.dhash_max, 0, 64),
        ("--combined-max", args.combined_max, 0, 128),
        ("--min-margin", args.min_margin, 0, 128),
    )
    for name, value, low, high in checks:
        if not low <= value <= high:
            parser.error(f"{name} must be between {low} and {high}.")


def main(argv=None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if not (len(args.brand) == len(args.domain) == len(args.asset)):
        parser.error("--brand, --domain, and --asset must be supplied the same number of times.")
    _validate_thresholds(parser, args)

    output = Path(args.output).resolve()
    if output.exists() and not args.force:
        parser.error(f"{output} already exists. Pass --force to replace it.")

    asset_root = output.parent / "assets"
    brands: dict[str, dict] = {}

    for brand_name, canonical_domain, asset_arg in zip(args.brand, args.domain, args.asset):
        brand_id = _slugify(brand_name)
        if not brand_id:
            parser.error(f"Brand name {brand_name!r} does not produce a valid brand id.")
        if not canonical_domain.strip():
            parser.error("Canonical domain must not be empty.")

        source = Path(asset_arg).resolve()
        if not source.is_file():
            parser.error(f"Asset not found: {source}")
        if source.suffix.lower() not in ALLOWED_EXTENSIONS:
            parser.error(f"Unsupported asset extension for {source}: use PNG or JPEG.")

        variant_index = len(brands.get(brand_id, {}).get("variants", [])) + 1
        variant_id = f"{brand_id}_{variant_index}"
        destination_dir = asset_root / brand_id
        destination = destination_dir / f"{variant_id}{source.suffix.lower()}"
        destination_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, destination)

        if destination.stat().st_size > MAX_CATALOG_ASSET_BYTES:
            parser.error(f"Asset exceeds {MAX_CATALOG_ASSET_BYTES} bytes: {source}")

        phash, dhash = compute_asset_hashes(destination)
        entry = brands.setdefault(brand_id, {
            "brand_name": brand_name.strip(),
            "canonical_domain": canonical_domain.strip().lower(),
            "variants": [],
        })
        entry["variants"].append({
            "variant_id": variant_id,
            "asset_path": destination.relative_to(output.parent).as_posix(),
            "sha256": _sha256_file(destination),
            "aspect_ratio": _aspect_ratio(destination),
            "precomputed_hashes": {
                "phash_64": phash,
                "dhash_64": dhash,
            },
        })

    manifest = {
        "catalog_version": "1.0.0-calibrated",
        "mode": "asset_backed",
        "calibration_status": "calibrated",
        "description": args.description,
        "calibration": {
            "phash_max_distance": args.phash_max,
            "dhash_max_distance": args.dhash_max,
            "combined_max_distance": args.combined_max,
            "min_margin": args.min_margin,
            "method": args.calibration_method,
            "notes": args.notes,
        },
        "brands": brands,
    }

    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(brands)} brand(s), "
          f"{sum(len(b['variants']) for b in brands.values())} variant(s) to {output}")
    print("Confirm asset rights and calibration suitability before production use.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
