import io
import json
import unittest

from PIL import Image

from detection.visual_analyzer import analyze_logo_crop
from detection.visual_catalog import (
    DEFAULT_MANIFEST_PATH,
    get_catalog,
    reset_cached_catalog,
)

BRAND_NAME = "MimicTrace AI"
CALIBRATION_METHOD = "local_own_brand_calibration"


class TestBrandVisualCatalog(unittest.TestCase):

    def setUp(self):
        reset_cached_catalog()
        self.catalog = get_catalog()
        if (
            not self.catalog.is_available
            or self.catalog.calibration is None
            or self.catalog.calibration.method != CALIBRATION_METHOD
        ):
            self.skipTest("Default catalog is not the MimicTrace AI own-brand catalog.")
        self.manifest = json.loads(DEFAULT_MANIFEST_PATH.read_text(encoding="utf-8"))

    def tearDown(self):
        reset_cached_catalog()

    def test_catalog_contains_only_mimictrace_ai(self):
        self.assertEqual(self.catalog.configured_brands_count, 1)
        brand = next(iter(self.catalog.brands.values()))
        self.assertEqual(brand.brand_name, BRAND_NAME)
        expected_domain = next(iter(self.manifest["brands"].values()))["canonical_domain"]
        self.assertEqual(brand.canonical_domain, expected_domain)
        self.assertEqual(len(brand.variants), 3)

    def test_each_brand_asset_matches_mimictrace_ai(self):
        for brand in self.catalog.brands.values():
            for variant in brand.variants:
                asset = DEFAULT_MANIFEST_PATH.parent / variant.asset_path
                with self.subTest(variant=variant.variant_id):
                    self.assertTrue(asset.is_file())
                    record = analyze_logo_crop(
                        asset.read_bytes(),
                        filename=asset.name,
                        content_type="image/png",
                    )
                    self.assertEqual(record.status, "observed")
                    self.assertEqual(record.observation["candidate_brand"], BRAND_NAME)
                    self.assertEqual(
                        record.observation["match_result"]["status"],
                        "match",
                    )

    def test_unrelated_images_are_explicit_no_match(self):
        for name, colour in (("blank", (240, 240, 240)), ("red", (220, 30, 40))):
            output = io.BytesIO()
            image = Image.new("RGB", (256, 256), colour)
            image.save(output, format="PNG")
            image.close()

            with self.subTest(image=name):
                record = analyze_logo_crop(
                    output.getvalue(),
                    filename=f"{name}.png",
                    content_type="image/png",
                )
                self.assertEqual(record.status, "observed")
                self.assertEqual(
                    record.observation["match_result"]["status"],
                    "no_match",
                )
                self.assertIsNone(record.observation["candidate_brand"])


if __name__ == "__main__":
    unittest.main()
