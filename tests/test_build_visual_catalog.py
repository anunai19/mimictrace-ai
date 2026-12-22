import tempfile
import unittest
from pathlib import Path

from PIL import Image

from detection.visual_catalog import load_catalog
from tools.build_visual_catalog import main


def _make_png(path: Path) -> None:
    image = Image.new("RGB", (48, 24), (32, 96, 160))
    image.save(path, format="PNG")
    image.close()


class TestBuildVisualCatalog(unittest.TestCase):

    def test_generated_asset_backed_catalog_loads_and_is_calibrated(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            asset = root / "approved_logo.png"
            output = root / "reference_catalog" / "manifest.json"
            _make_png(asset)

            exit_code = main([
                "--brand", "Example Brand",
                "--domain", "example.com",
                "--asset", str(asset),
                "--output", str(output),
                "--phash-max", "8",
                "--dhash-max", "10",
                "--combined-max", "18",
                "--min-margin", "2",
            ])

            self.assertEqual(exit_code, 0)
            catalog = load_catalog(output)
            self.assertTrue(catalog.is_available, catalog.failure_reason)
            self.assertEqual(catalog.mode, "asset_backed")
            self.assertEqual(catalog.calibration_status, "calibrated")
            self.assertIsNotNone(catalog.calibration)
            self.assertEqual(catalog.calibration.min_margin, 2)
            variant = catalog.get_brand("example_brand").variants[0]
            copied_asset = output.parent / variant.asset_path
            self.assertTrue(copied_asset.is_file())

    def test_refuses_to_overwrite_without_force(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            asset = root / "logo.png"
            output = root / "manifest.json"
            _make_png(asset)
            output.write_text("{}", encoding="utf-8")

            with self.assertRaises(SystemExit):
                main([
                    "--brand", "Example",
                    "--domain", "example.com",
                    "--asset", str(asset),
                    "--output", str(output),
                ])


if __name__ == "__main__":
    unittest.main()
