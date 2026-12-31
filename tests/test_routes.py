import io
import threading
import unittest
from unittest.mock import patch

from app import create_app
from detection.evidence import EvidenceRecord
from app.routes import _analyze_html_url, _read_logo_upload
from detection.html_fetcher import HTMLFetchResult
from detection.visual_analyzer import LogoImageLimitError, MAX_LOGO_IMAGE_BYTES
from detection.visual_catalog import CatalogInstance, CatalogState
from models.predict_model import ModelPredictionError, ModelUnavailableError
from werkzeug.datastructures import FileStorage, MultiDict

from PIL import Image


def _png_bytes(size=(16, 12)):
    image = Image.new("RGB", size, (20, 40, 60))
    output = io.BytesIO()
    image.save(output, format="PNG")
    image.close()
    return output.getvalue()


def _empty_visual_catalog():
    return CatalogInstance(
        state=CatalogState.UNAVAILABLE,
        failure_reason="empty_catalog",
        mode="hash_only",
        version="1.0.0-uncalibrated",
        calibration_status="uncalibrated",
        brands={},
    )


class TestAnalyzeRoute(unittest.TestCase):

    def setUp(self):
        self.client = create_app().test_client()

    def assert_bad_request(self, response):
        self.assertEqual(response.status_code, 400)
        body = response.get_json()
        self.assertFalse(body["success"])
        self.assertTrue(body["error"])

    def test_html_http_input_is_unavailable_without_parsing(self):
        with patch(
            "app.routes.fetch_html",
            return_value=HTMLFetchResult("unavailable", "https_required"),
        ), patch("app.routes.analyze_html_document") as html_analyzer:
            record = _analyze_html_url("http://example.com/")

        self.assertEqual(record.status, "unavailable")
        self.assertEqual(
            record.observation["availability"],
            "https_required",
        )
        self.assertTrue(any("HTTPS" in item for item in record.uncertainty))
        html_analyzer.assert_not_called()

    def test_unsupported_html_response_type_is_unavailable(self):
        with patch(
            "app.routes.fetch_html",
            return_value=HTMLFetchResult("error", "unsupported_content_type"),
        ), patch("app.routes.analyze_html_document") as html_analyzer:
            record = _analyze_html_url("https://example.com/")

        self.assertEqual(record.status, "unavailable")
        self.assertEqual(
            record.observation["availability"],
            "unsupported_content_type",
        )
        html_analyzer.assert_not_called()

    def test_valid_url_preserves_response_and_features(self):
        prediction = {
            "status": "available",
            "label": "phishing",
            "is_phishing": True,
            "disclaimer": "Estimate only."
        }
        with patch(
            "app.routes.predict_url_features",
            return_value=prediction
        ):
            response = self.client.post(
                "/api/analyze",
                json={"url": "https://example.com/login"}
            )

        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertEqual(
            set(body),
            {"success", "message", "analysis"}
        )
        self.assertTrue(body["success"])
        self.assertEqual(
            body["message"],
            "URL features extracted successfully."
        )
        self.assertEqual(
            body["analysis"]["normalized_url"],
            "https://example.com/login"
        )
        self.assertEqual(body["analysis"]["hostname"], "example.com")
        self.assertEqual(
            body["analysis"]["features"]["uses_https"],
            1
        )
        self.assertEqual(
            body["analysis"]["features"]["suspicious_keyword_count"],
            1
        )
        self.assertEqual(body["analysis"]["prediction"], prediction)

    def test_legitimate_prediction_is_distinguished(self):
        prediction = {
            "status": "available",
            "label": "legitimate",
            "is_phishing": False,
            "disclaimer": "Estimate only."
        }
        with patch(
            "app.routes.predict_url_features",
            return_value=prediction
        ):
            response = self.client.post(
                "/api/analyze",
                json={"url": "https://example.com"}
            )

        self.assertTrue(response.get_json()["success"])
        self.assertEqual(
            response.get_json()["analysis"]["prediction"]["label"],
            "legitimate"
        )

    def test_missing_model_keeps_features_and_marks_prediction_unavailable(self):
        with patch(
            "app.routes.predict_url_features",
            side_effect=ModelUnavailableError("missing artifact")
        ):
            response = self.client.post(
                "/api/analyze",
                json={"url": "https://example.com/login"}
            )

        body = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(body["success"])
        self.assertIn("features", body["analysis"])
        self.assertEqual(
            body["analysis"]["prediction"],
            {
                "status": "unavailable",
                "error": "The prediction model is unavailable."
            }
        )

    def test_prediction_error_keeps_features_and_marks_prediction_unavailable(self):
        with patch(
            "app.routes.predict_url_features",
            side_effect=ModelPredictionError("prediction failed")
        ):
            response = self.client.post(
                "/api/analyze",
                json={"url": "https://example.com/login"}
            )

        body = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(body["success"])
        self.assertIn("features", body["analysis"])
        self.assertEqual(
            body["analysis"]["prediction"]["status"],
            "unavailable"
        )

    def test_malformed_json_returns_bad_request(self):
        response = self.client.post(
            "/api/analyze",
            data='{"url":',
            content_type="application/json"
        )

        self.assert_bad_request(response)

    def test_non_json_request_returns_bad_request(self):
        response = self.client.post(
            "/api/analyze",
            data="url=https://example.com",
            content_type="text/plain"
        )

        self.assert_bad_request(response)

    def test_non_object_json_returns_bad_request(self):
        response = self.client.post(
            "/api/analyze",
            json=["https://example.com"]
        )

        self.assert_bad_request(response)

    def test_missing_url_returns_bad_request(self):
        response = self.client.post("/api/analyze", json={})

        self.assert_bad_request(response)

    def test_non_string_url_returns_bad_request(self):
        for value in (None, 42, ["https://example.com"]):
            with self.subTest(value=value):
                response = self.client.post(
                    "/api/analyze",
                    json={"url": value}
                )

                self.assert_bad_request(response)

    def test_empty_url_returns_bad_request(self):
        for value in ("", "   "):
            with self.subTest(value=value):
                response = self.client.post(
                    "/api/analyze",
                    json={"url": value}
                )

                self.assert_bad_request(response)

    def test_deeper_analysis_returns_structured_evidence(self):
        dns_records = {
            record_type: EvidenceRecord(
                source=f"dns.{record_type.lower()}",
                observation={"record_type": record_type},
                status="unavailable",
                uncertainty=["No live lookup in this test."],
            )
            for record_type in ("A", "AAAA", "MX", "NS", "TXT")
        }
        domain_record = EvidenceRecord(
            source="domain.whois",
            observation={"availability": "registration_data_unavailable"},
            status="unavailable",
            uncertainty=["Registration data may be unavailable."],
        )
        tls_record = EvidenceRecord(
            source="tls.certificate",
            observation={"availability": "timeout"},
            status="error",
            uncertainty=["TLS timed out."],
        )
        brand_record = EvidenceRecord(
            source="brand.impersonation",
            observation={"matches": []},
            status="observed",
            uncertainty=["Similarity does not prove impersonation."],
        )
        html_record = EvidenceRecord(
            source="html.static",
            observation={"availability": "available", "indicators": []},
            status="observed",
            uncertainty=["Static content only."],
        )
        with patch("app.routes.lookup_dns", return_value=dns_records) as dns_lookup, \
             patch(
                 "app.routes.fetch_html",
                 return_value=HTMLFetchResult(
                     "observed",
                     "available",
                     b"<html></html>",
                     "https://example.com/",
                     0,
                 ),
             ) as html_fetch, \
             patch(
                 "app.routes.analyze_html_document",
                 return_value=html_record,
             ) as html_analyzer, \
             patch(
                 "app.routes.lookup_domain_registration",
                 return_value=domain_record,
             ) as domain_lookup, \
             patch(
                 "app.routes.analyze_tls_certificate",
                 return_value=tls_record,
             ) as tls_analysis, \
             patch(
                 "app.routes.analyze_brand_impersonation",
                 return_value=brand_record,
             ) as brand_analysis:
            response = self.client.post(
                "/api/analyze/deeper",
                json={"url": "https://example.com"},
            )

        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertIn("success", body)
        self.assertIn("message", body)
        self.assertIn("evidence", body)
        # risk_assessment is an optional additional key added by Stage 7 evidence fusion
        self.assertTrue(body["success"])
        self.assertEqual(
            set(body["evidence"]),
            {
                "html",
                "dns",
                "domain",
                "tls",
                "brand",
                "visual",
                "relationships",
            },
        )
        self.assertEqual(set(body["evidence"]["dns"]), {"A", "AAAA", "MX", "NS", "TXT"})
        for record in (
            *body["evidence"]["dns"].values(),
            body["evidence"]["html"],
            body["evidence"]["domain"],
            body["evidence"]["tls"],
            body["evidence"]["brand"],
            body["evidence"]["visual"],
            body["evidence"]["relationships"],
        ):
            self.assertEqual(
                set(record),
                {"source", "observation", "status", "uncertainty"},
            )
        self.assertEqual(body["evidence"]["tls"]["status"], "error")
        self.assertEqual(body["evidence"]["visual"]["status"], "not_run")
        self.assertEqual(
            body["evidence"]["visual"]["observation"]["availability"],
            "no_image_uploaded",
        )
        self.assertEqual(
            body["evidence"]["relationships"]["source"],
            "relationship.graph",
        )
        self.assertEqual(
            body["evidence"]["relationships"]["status"],
            "unavailable",
        )
        dns_lookup.assert_called_once_with("https://example.com")
        domain_lookup.assert_called_once_with("https://example.com")
        tls_analysis.assert_called_once_with("https://example.com")
        brand_analysis.assert_called_once_with("https://example.com")
        html_fetch.assert_called_once_with("https://example.com")
        html_analyzer.assert_called_once_with(
            b"<html></html>",
            "https://example.com",
            final_url="https://example.com/",
            redirect_count=0,
        )

    def test_valid_multipart_request_preprocesses_one_logo_crop(self):
        dns_records = {
            record_type: EvidenceRecord(
                source=f"dns.{record_type.lower()}",
                observation={},
                status="unavailable",
                uncertainty=["Mocked DNS evidence."],
            )
            for record_type in ("A", "AAAA", "MX", "NS", "TXT")
        }
        with patch("app.routes.fetch_html", return_value=HTMLFetchResult(
            "unavailable",
            "https_required",
        )), patch("app.routes.lookup_dns", return_value=dns_records), patch(
            "app.routes.lookup_domain_registration",
            return_value=EvidenceRecord(
                "domain.whois", {}, "unavailable", ["Mocked WHOIS evidence."]
            ),
        ), patch(
            "app.routes.analyze_tls_certificate",
            return_value=EvidenceRecord(
                "tls.certificate", {}, "unavailable", ["Mocked TLS evidence."]
            ),
        ), patch(
            "app.routes.analyze_brand_impersonation",
            return_value=EvidenceRecord(
                "brand.impersonation", {"matches": []}, "observed",
                ["URL matching only."],
            ),
        ), patch(
            "app.routes.analyze_relationship_graph",
            return_value=EvidenceRecord(
                "relationship.graph", {}, "unavailable", ["Mocked graph."]
            ),
        ), patch(
            "detection.visual_analyzer.get_catalog",
            return_value=_empty_visual_catalog(),
        ):
            response = self.client.post(
                "/api/analyze/deeper",
                data={
                    "url": "https://example.com",
                    "logo_crop": (
                        io.BytesIO(_png_bytes()),
                        "logo.png",
                        "image/png",
                    ),
                },
            )

        self.assertEqual(response.status_code, 200)
        visual = response.get_json()["evidence"]["visual"]
        self.assertEqual(visual["source"], "visual.logo_crop")
        self.assertEqual(visual["status"], "unavailable")
        self.assertEqual(
            visual["observation"]["availability"],
            "empty_catalog",
        )
        self.assertNotIn("matches", visual["observation"])
        self.assertNotIn("similarity_score", str(visual))

    def test_invalid_multipart_image_returns_sanitized_bad_request_before_analysis(self):
        with patch("app.routes.fetch_html") as html_fetch, patch(
            "app.routes.lookup_dns"
        ) as dns_lookup, patch(
            "app.routes.lookup_domain_registration"
        ) as domain_lookup, patch(
            "app.routes.analyze_tls_certificate"
        ) as tls_analysis, patch(
            "app.routes.analyze_brand_impersonation"
        ) as brand_analysis:
            response = self.client.post(
                "/api/analyze/deeper",
                data={
                    "url": "https://example.com",
                    "logo_crop": (
                        io.BytesIO(b"not an image"),
                        "C:\\private\\secret.png",
                        "image/png",
                    ),
                },
            )

        self.assertEqual(response.status_code, 400)
        body = response.get_json()
        self.assertEqual(
            body["error"],
            "The upload must be a valid static PNG or JPEG logo crop.",
        )
        self.assertNotIn("secret", str(body))
        html_fetch.assert_not_called()
        dns_lookup.assert_not_called()
        domain_lookup.assert_not_called()
        tls_analysis.assert_not_called()
        brand_analysis.assert_not_called()

    def test_more_than_one_uploaded_image_is_rejected(self):
        response = self.client.post(
            "/api/analyze/deeper",
            data=MultiDict([
                ("url", "https://example.com"),
                ("logo_crop", (io.BytesIO(_png_bytes()), "one.png", "image/png")),
                ("logo_crop", (io.BytesIO(_png_bytes()), "two.png", "image/png")),
            ]),
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.get_json()["error"],
            "Upload exactly one logo crop.",
        )

    def test_oversized_request_returns_json_413(self):
        self.client.application.config["MAX_CONTENT_LENGTH"] = 128

        response = self.client.post(
            "/api/analyze/deeper",
            data={
                "url": "https://example.com",
                "logo_crop": (io.BytesIO(b"x" * 512), "logo.png", "image/png"),
            },
        )

        self.assertEqual(response.status_code, 413)
        self.assertEqual(
            response.get_json(),
            {
                "success": False,
                "error": "Request body exceeds the allowed size.",
            },
        )

    def test_image_over_compressed_limit_returns_413(self):
        with patch(
            "app.routes._read_logo_upload",
            side_effect=LogoImageLimitError(),
        ), patch("app.routes.fetch_html") as html_fetch:
            response = self.client.post(
                "/api/analyze/deeper",
                data={
                    "url": "https://example.com",
                    "logo_crop": (
                        io.BytesIO(_png_bytes()),
                        "large.png",
                        "image/png",
                    ),
                },
            )

        self.assertEqual(response.status_code, 413)
        self.assertEqual(
            response.get_json()["error"],
            "The uploaded logo crop exceeds the allowed size or dimensions.",
        )
        html_fetch.assert_not_called()

    def test_logo_upload_stream_is_closed_after_reading(self):
        stream = io.BytesIO(b"small upload")
        upload = FileStorage(
            stream=stream,
            filename="logo.png",
            content_type="image/png",
        )

        self.assertEqual(_read_logo_upload(upload), b"small upload")
        self.assertTrue(stream.closed)

    def test_oversized_logo_upload_stream_is_closed(self):
        stream = io.BytesIO(b"x" * (MAX_LOGO_IMAGE_BYTES + 1))
        upload = FileStorage(
            stream=stream,
            filename="logo.png",
            content_type="image/png",
        )

        with self.assertRaises(LogoImageLimitError):
            _read_logo_upload(upload)
        self.assertTrue(stream.closed)

    def test_unexpected_visual_error_does_not_expose_internal_details(self):
        dns_records = {
            record_type: EvidenceRecord(
                source=f"dns.{record_type.lower()}",
                observation={},
                status="unavailable",
                uncertainty=["Mocked DNS evidence."],
            )
            for record_type in ("A", "AAAA", "MX", "NS", "TXT")
        }
        with patch(
            "app.routes.analyze_logo_crop",
            side_effect=RuntimeError("C:\\private\\decoder\\traceback"),
        ), patch("app.routes.fetch_html", return_value=HTMLFetchResult(
            "unavailable",
            "https_required",
        )), patch("app.routes.lookup_dns", return_value=dns_records), patch(
            "app.routes.lookup_domain_registration",
            return_value=EvidenceRecord(
                "domain.whois", {}, "unavailable", ["Mocked WHOIS evidence."]
            ),
        ), patch(
            "app.routes.analyze_tls_certificate",
            return_value=EvidenceRecord(
                "tls.certificate", {}, "unavailable", ["Mocked TLS evidence."]
            ),
        ), patch(
            "app.routes.analyze_brand_impersonation",
            return_value=EvidenceRecord(
                "brand.impersonation", {"matches": []}, "observed",
                ["URL matching only."],
            ),
        ):
            response = self.client.post(
                "/api/analyze/deeper",
                data={
                    "url": "https://example.com",
                    "logo_crop": (
                        io.BytesIO(_png_bytes()),
                        "logo.png",
                        "image/png",
                    ),
                },
            )

        self.assertEqual(response.status_code, 200)
        visual = response.get_json()["evidence"]["visual"]
        self.assertEqual(visual["status"], "error")
        self.assertEqual(
            visual["observation"]["availability"],
            "processing_failed",
        )
        self.assertNotIn("private", str(response.get_json()))
        self.assertNotIn("traceback", str(response.get_json()))

    def test_deeper_analysis_sanitizes_module_failures_and_releases_slot(self):
        slots = threading.BoundedSemaphore(value=1)
        with patch("app.routes._DEEPER_ANALYSIS_SLOTS", slots), \
             patch(
                 "app.routes.lookup_dns",
                 side_effect=RuntimeError("sensitive resolver detail"),
             ), patch(
                 "app.routes.lookup_domain_registration",
                 side_effect=RuntimeError("sensitive WHOIS detail"),
             ), patch(
                 "app.routes.analyze_tls_certificate",
                 side_effect=RuntimeError("sensitive TLS detail"),
             ), patch(
                 "app.routes.analyze_brand_impersonation",
                 side_effect=RuntimeError("sensitive brand detail"),
             ), patch(
                 "app.routes.analyze_relationship_graph",
                 side_effect=RuntimeError("sensitive graph detail"),
             ), patch(
                 "app.routes.fetch_html",
                 side_effect=RuntimeError("sensitive HTML fetch detail"),
             ):
            response = self.client.post(
                "/api/analyze/deeper",
                json={"url": "https://example.com"},
            )

        body = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(all(
            record["status"] == "error"
            for record in body["evidence"]["dns"].values()
        ))
        self.assertEqual(body["evidence"]["domain"]["status"], "error")
        self.assertEqual(body["evidence"]["tls"]["status"], "error")
        self.assertEqual(body["evidence"]["brand"]["status"], "error")
        self.assertEqual(body["evidence"]["html"]["status"], "error")
        self.assertEqual(body["evidence"]["relationships"]["status"], "error")
        self.assertNotIn("sensitive", str(body))
        self.assertTrue(slots.acquire(blocking=False))
        slots.release()

    def test_deeper_analysis_returns_503_when_all_slots_are_busy(self):
        slots = threading.BoundedSemaphore(value=1)
        self.assertTrue(slots.acquire(blocking=False))
        with patch("app.routes._DEEPER_ANALYSIS_SLOTS", slots), \
             patch("app.routes.lookup_dns") as dns_lookup, \
             patch("app.routes.lookup_domain_registration") as domain_lookup, \
             patch("app.routes.analyze_tls_certificate") as tls_analysis, \
             patch("app.routes.analyze_brand_impersonation") as brand_analysis, \
             patch("app.routes.analyze_relationship_graph") as relationship_analysis, \
             patch("app.routes.fetch_html") as html_fetch:
            response = self.client.post(
                "/api/analyze/deeper",
                json={"url": "https://example.com"},
            )

        self.assertEqual(response.status_code, 503)
        self.assertEqual(
            response.get_json(),
            {
                "success": False,
                "error": "Deeper analysis is busy. Please try again shortly.",
            },
        )
        dns_lookup.assert_not_called()
        domain_lookup.assert_not_called()
        tls_analysis.assert_not_called()
        brand_analysis.assert_not_called()
        relationship_analysis.assert_not_called()
        html_fetch.assert_not_called()
        slots.release()

    def test_deeper_analysis_invalid_input_does_not_call_modules(self):
        with patch("app.routes.lookup_dns") as dns_lookup, \
             patch("app.routes.lookup_domain_registration") as domain_lookup, \
             patch("app.routes.analyze_tls_certificate") as tls_analysis, \
             patch("app.routes.analyze_brand_impersonation") as brand_analysis, \
             patch("app.routes.analyze_relationship_graph") as relationship_analysis, \
             patch("app.routes.fetch_html") as html_fetch:
            response = self.client.post(
                "/api/analyze/deeper",
                json={"url": "https://"},
            )

        self.assert_bad_request(response)
        dns_lookup.assert_not_called()
        domain_lookup.assert_not_called()
        tls_analysis.assert_not_called()
        brand_analysis.assert_not_called()
        relationship_analysis.assert_not_called()
        html_fetch.assert_not_called()


    def test_deeper_analysis_normalizes_schemeless_url(self):
        """Deeper analysis accepts a bare domain without scheme and normalizes it to https://."""
        dns_records = {
            t: EvidenceRecord(f"dns.{t.lower()}", {"record_type": t}, "unavailable", ["mock"])
            for t in ("A", "AAAA", "MX", "NS", "TXT")
        }
        with patch("app.routes.lookup_dns", return_value=dns_records), \
             patch("app.routes.fetch_html", return_value=HTMLFetchResult("unavailable", "https_required")), \
             patch("app.routes.lookup_domain_registration", return_value=EvidenceRecord("domain.whois", {"availability": "mock"}, "unavailable", [])), \
             patch("app.routes.analyze_tls_certificate", return_value=EvidenceRecord("tls.certificate", {"availability": "mock"}, "unavailable", [])), \
             patch("app.routes.analyze_brand_impersonation", return_value=EvidenceRecord("brand.impersonation", {"matches": []}, "observed", [])), \
             patch("app.routes.analyze_relationship_graph", return_value=EvidenceRecord("relationship.graph", {"nodes": [], "edges": []}, "observed", [])):
            response = self.client.post(
                "/api/analyze/deeper",
                json={"url": "example.com"},
            )

        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertTrue(body["success"])
        self.assertIn("risk_assessment", body)
        self.assertIn("verdict_reason", body["risk_assessment"])


class TestAnalyzeLiteRoute(unittest.TestCase):

    # Brand impersonation analysis is local and deterministic, so it is
    # deliberately not mocked here. It is required to make automatic browser
    # protection reachable through the lite endpoint.
    _NETWORK_TARGETS = (
        "app.routes.fetch_html",
        "app.routes.analyze_html_document",
        "app.routes.lookup_dns",
        "app.routes.lookup_domain_registration",
        "app.routes.analyze_tls_certificate",
        "app.routes.analyze_logo_crop",
        "app.routes.analyze_relationship_graph",
    )

    _RISK_ASSESSMENT_KEYS = {
        "risk_score",
        "risk_level",
        "verdict",
        "verdict_reason",
        "evidence_sufficiency",
        "assessment_state",
        "contributing_indicators",
        "negative_indicators",
        "evidence_summary",
        "recommended_actions",
        "limitations",
    }

    def setUp(self):
        self.client = create_app().test_client()
        self.network_mocks = {}
        for target in self._NETWORK_TARGETS:
            patcher = patch(target)
            self.network_mocks[target] = patcher.start()
            self.addCleanup(patcher.stop)

    def assert_no_network_modules_called(self):
        for target, mock in self.network_mocks.items():
            with self.subTest(target=target):
                mock.assert_not_called()

    def assert_bad_request(self, response):
        self.assertEqual(response.status_code, 400)
        body = response.get_json()
        self.assertFalse(body["success"])
        self.assertTrue(body["error"])

    def test_lite_returns_analysis_and_complete_risk_assessment(self):
        prediction = {
            "status": "available",
            "label": "phishing",
            "is_phishing": True,
            "disclaimer": "Estimate only."
        }

        with patch("app.routes.predict_url_features", return_value=prediction):
            response = self.client.post(
                "/api/analyze/lite",
                json={"url": "https://example.com/login"}
            )

        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertEqual(
            set(body),
            {"success", "message", "analysis", "risk_assessment"}
        )
        self.assertTrue(body["success"])
        self.assertEqual(
            body["message"],
            "Lightweight assessment completed."
        )
        self.assertEqual(
            set(body["analysis"]),
            {"normalized_url", "hostname", "features", "prediction"}
        )
        self.assertEqual(
            body["analysis"]["normalized_url"],
            "https://example.com/login"
        )
        self.assertEqual(body["analysis"]["hostname"], "example.com")
        self.assertEqual(
            body["analysis"]["features"]["uses_https"],
            1
        )
        self.assertEqual(
            body["analysis"]["features"]["suspicious_keyword_count"],
            1
        )
        self.assertEqual(body["analysis"]["prediction"], prediction)

        risk_assessment = body["risk_assessment"]
        self.assertEqual(
            set(risk_assessment),
            self._RISK_ASSESSMENT_KEYS
        )
        self.assertIsInstance(risk_assessment["risk_score"], int)
        self.assertGreaterEqual(risk_assessment["risk_score"], 0)
        self.assertLessEqual(risk_assessment["risk_score"], 100)
        self.assertNotIn("confidence", risk_assessment)
        expected_state = (
            "inconclusive"
            if risk_assessment["verdict"] == "inconclusive"
            else "conclusive"
        )
        self.assertEqual(
            risk_assessment["assessment_state"],
            expected_state
        )
        self.assert_no_network_modules_called()

    def test_lite_fuses_url_features_prediction_and_brand(self):
        prediction = {
            "status": "available",
            "label": "legitimate",
            "is_phishing": False,
            "disclaimer": "Estimate only."
        }
        assessment_sentinel = {"sentinel": True}

        with patch(
            "app.routes.predict_url_features",
            return_value=prediction,
        ), patch(
            "app.routes.fuse_evidence",
            return_value=assessment_sentinel,
        ) as fuse_mock:
            response = self.client.post(
                "/api/analyze/lite",
                json={"url": "https://example.com/login"}
            )

        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertEqual(body["risk_assessment"], assessment_sentinel)
        self.assertEqual(fuse_mock.call_count, 1)

        fusion_input = fuse_mock.call_args[0][0]
        self.assertEqual(
            set(fusion_input),
            {"analysis", "brand", "dns", "domain", "tls", "html", "relationships", "visual"},
        )
        for skipped_key in ("dns", "domain", "tls", "html", "relationships", "visual"):
            self.assertEqual(fusion_input[skipped_key], {"status": "not_run"})
        self.assertEqual(
            set(fusion_input["analysis"]),
            {"features", "prediction"}
        )
        self.assertEqual(
            fusion_input["analysis"]["features"],
            body["analysis"]["features"]
        )
        self.assertEqual(
            fusion_input["analysis"]["prediction"],
            prediction
        )
        self.assertIsInstance(fusion_input["brand"], dict)
        self.assertEqual(
            fusion_input["brand"]["source"],
            "brand.impersonation"
        )
        self.assert_no_network_modules_called()

    def test_lite_unicode_confusable_brand_can_trigger_warning_verdict(self):
        response = self.client.post(
            "/api/analyze/lite",
            json={"url": "https://gοogle.com/"}
        )

        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        assessment = body["risk_assessment"]
        signal_ids = {
            item["signal_id"]
            for item in assessment["contributing_indicators"]
        }

        self.assertIn(assessment["verdict"], {"suspicious", "high_risk"})
        self.assertEqual(assessment["assessment_state"], "conclusive")
        self.assertIn("brand_unicode_confusable", signal_ids)
        self.assertIn("brand_mixed_scripts", signal_ids)
        self.assert_no_network_modules_called()

    def test_lite_benign_url_stays_inconclusive_without_brand_evidence(self):
        response = self.client.post(
            "/api/analyze/lite",
            json={"url": "https://example.com/"}
        )

        self.assertEqual(response.status_code, 200)
        assessment = response.get_json()["risk_assessment"]
        self.assertEqual(assessment["verdict"], "inconclusive")
        self.assertEqual(assessment["assessment_state"], "inconclusive")
        self.assertEqual(
            assessment["evidence_summary"]["source_statuses"]["brand"],
            "observed"
        )
        self.assert_no_network_modules_called()

    def test_lite_model_unavailable_keeps_assessment_inconclusive(self):
        with patch(
            "app.routes.predict_url_features",
            side_effect=ModelUnavailableError("missing artifact"),
        ):
            response = self.client.post(
                "/api/analyze/lite",
                json={"url": "https://example.com/login"}
            )

        body = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(body["success"])
        self.assertEqual(
            body["analysis"]["prediction"],
            {
                "status": "unavailable",
                "error": "The prediction model is unavailable."
            }
        )
        risk_assessment = body["risk_assessment"]
        self.assertEqual(
            set(risk_assessment),
            self._RISK_ASSESSMENT_KEYS
        )
        self.assertEqual(risk_assessment["verdict"], "inconclusive")
        self.assertEqual(risk_assessment["risk_level"], "inconclusive")
        self.assertEqual(
            risk_assessment["assessment_state"],
            "inconclusive"
        )
        self.assert_no_network_modules_called()

    def test_lite_prediction_error_marks_prediction_unavailable(self):
        with patch(
            "app.routes.predict_url_features",
            side_effect=ModelPredictionError("prediction failed"),
        ):
            response = self.client.post(
                "/api/analyze/lite",
                json={"url": "https://example.com/login"}
            )

        body = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(body["success"])
        self.assertEqual(
            body["analysis"]["prediction"],
            {
                "status": "unavailable",
                "error": "A model prediction could not be generated."
            }
        )
        self.assertEqual(
            set(body["risk_assessment"]),
            self._RISK_ASSESSMENT_KEYS
        )
        self.assert_no_network_modules_called()

    def test_lite_invalid_input_does_not_call_prediction_fusion_or_modules(self):
        with patch("app.routes.predict_url_features") as predict_mock, \
             patch("app.routes.fuse_evidence") as fuse_mock:
            responses = [
                self.client.post(
                    "/api/analyze/lite",
                    data="url=https://example.com",
                    content_type="text/plain"
                ),
                self.client.post(
                    "/api/analyze/lite",
                    data='{"url":',
                    content_type="application/json"
                ),
                self.client.post(
                    "/api/analyze/lite",
                    json=["https://example.com"]
                ),
                self.client.post("/api/analyze/lite", json={}),
            ]
            for value in (None, 42, ["https://example.com"]):
                responses.append(
                    self.client.post(
                        "/api/analyze/lite",
                        json={"url": value}
                    )
                )
            for value in ("", "   "):
                responses.append(
                    self.client.post(
                        "/api/analyze/lite",
                        json={"url": value}
                    )
                )
            for value in (
                "javascript:alert(1)",
                "ftp://example.com",
                "https://",
            ):
                responses.append(
                    self.client.post(
                        "/api/analyze/lite",
                        json={"url": value}
                    )
                )

            for response in responses:
                self.assert_bad_request(response)

            predict_mock.assert_not_called()
            fuse_mock.assert_not_called()

        self.assert_no_network_modules_called()

    def test_lite_normalizes_schemeless_url(self):
        prediction = {
            "status": "available",
            "label": "legitimate",
            "is_phishing": False,
            "disclaimer": "Estimate only."
        }
        with patch(
            "app.routes.predict_url_features",
            return_value=prediction,
        ) as predict_mock:
            response = self.client.post(
                "/api/analyze/lite",
                json={"url": "example.com/login"}
            )

        body = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            body["analysis"]["normalized_url"],
            "https://example.com/login"
        )
        self.assertEqual(body["analysis"]["hostname"], "example.com")
        predict_mock.assert_called_once_with(
            body["analysis"]["features"]
        )
        self.assertEqual(
            set(body["risk_assessment"]),
            self._RISK_ASSESSMENT_KEYS
        )
        self.assert_no_network_modules_called()


if __name__ == "__main__":
    unittest.main()
