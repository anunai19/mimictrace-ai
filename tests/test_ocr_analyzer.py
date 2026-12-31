from io import BytesIO
import unittest

from PIL import Image

from detection.evidence_fusion import fuse_evidence
from detection.ocr_analyzer import extract_ocr_signals


def _tiny_png_bytes():
    buf = BytesIO()
    Image.new("RGB", (64, 32), color=(255, 255, 255)).save(buf, format="PNG")
    return buf.getvalue()


class TestOcrAnalyzer(unittest.TestCase):
    def test_no_image_returns_not_run(self):
        res = extract_ocr_signals(None, submitted_url="https://example.com/")
        self.assertEqual(res["status"], "not_run")
        self.assertFalse(res["domain_mismatch"])
        self.assertFalse(res["brand_mismatch"])

    def test_detects_domain_mismatch_in_screenshot_text(self):
        res = extract_ocr_signals(
            _tiny_png_bytes(),
            submitted_url="https://www.amazon.in/",
            ocr_reader=lambda _img: "https://millergitterhub-01.com/?index=home VPNDealDesk",
        )
        self.assertEqual(res["status"], "observed")
        self.assertIn("millergitterhub-01.com", res["detected_domains"])
        self.assertTrue(res["domain_mismatch"])
        self.assertFalse(res["brand_mismatch"])

    def test_detects_brand_mismatch_in_screenshot_text(self):
        res = extract_ocr_signals(
            _tiny_png_bytes(),
            submitted_url="https://example.com/",
            ocr_reader=lambda _img: "Welcome to Flipkart Big Billion Days",
        )
        self.assertEqual(res["status"], "observed")
        self.assertTrue(any(b["brand"] == "Flipkart" for b in res["detected_brands"]))
        self.assertTrue(res["brand_mismatch"])

    def test_matching_domain_and_brand_do_not_flag_mismatch(self):
        res = extract_ocr_signals(
            _tiny_png_bytes(),
            submitted_url="https://www.flipkart.com/account",
            ocr_reader=lambda _img: "www.flipkart.com Flipkart Official Store",
        )
        self.assertEqual(res["status"], "observed")
        self.assertFalse(res["domain_mismatch"])
        self.assertFalse(res["brand_mismatch"])

    def test_missing_tesseract_binary_degrades_gracefully(self):
        class TesseractNotFoundError(RuntimeError):
            pass

        def _missing(_img):
            raise TesseractNotFoundError("tesseract not installed")

        res = extract_ocr_signals(
            _tiny_png_bytes(),
            submitted_url="https://example.com/",
            ocr_reader=_missing,
        )
        self.assertEqual(res["status"], "unavailable")
        self.assertEqual(res["availability"], "tesseract_binary_missing")
        self.assertFalse(res["domain_mismatch"])
        self.assertFalse(res["brand_mismatch"])

    def test_evidence_fusion_scores_ocr_domain_and_brand_mismatch(self):
        fused = fuse_evidence({
            "url": {"normalized_url": "https://www.amazon.in/", "hostname": "www.amazon.in", "features": {"uses_https": 1}},
            "prediction": {"status": "available", "label": "legitimate", "is_phishing": False},
            "visual": {
                "source": "visual.logo_crop",
                "status": "observed",
                "observation": {
                    "availability": "available",
                    "calibration_state": "uncalibrated",
                    "ocr": {
                        "status": "observed",
                        "domain_mismatch": True,
                        "brand_mismatch": True,
                    },
                },
                "uncertainty": [],
            },
        })
        signal_ids = {item["signal_id"] for item in fused["contributing_indicators"]}
        self.assertIn("visual_ocr_domain_mismatch", signal_ids)
        self.assertIn("visual_ocr_brand_mismatch", signal_ids)
        self.assertGreater(fused["risk_score"], 0)


if __name__ == "__main__":
    unittest.main()
