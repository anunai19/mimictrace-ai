import unittest
from unittest.mock import patch

import dns.resolver
import requests

from detection.brand_analyzer import (
    BRAND_CATALOG,
    _TLD_EXTRACTOR,
    analyze_brand_impersonation,
    get_registered_brands,
    register_brand_reference,
    reset_brand_catalog,
)
from detection.evidence import EvidenceRecord


class TestBrandAnalyzer(unittest.TestCase):

    def test_catalog_contains_only_approved_canonical_domains(self):
        self.assertEqual(
            BRAND_CATALOG,
            (
                ("Google", "google.com"),
                ("Microsoft", "microsoft.com"),
                ("Apple", "apple.com"),
                ("Amazon", "amazon.com"),
                ("PayPal", "paypal.com"),
            ),
        )

    def test_exact_canonical_domain_and_subdomain_are_catalog_references(self):
        for url in (
            "https://google.com/",
            "https://accounts.google.com/",
        ):
            with self.subTest(url=url):
                record = analyze_brand_impersonation(url)

                self.assertIsInstance(record, EvidenceRecord)
                self.assertEqual(record.status, "observed")
                self.assertEqual(
                    record.observation["matches"][0]["method"],
                    "canonical_domain_or_subdomain",
                )
                self.assertEqual(
                    record.observation["matches"][0]["strength"],
                    "catalog_reference",
                )

    def test_brand_like_subdomain_is_weak_and_boundary_aware(self):
        record = analyze_brand_impersonation("https://google.attacker.com/")

        self.assertEqual(
            record.observation["matches"],
            [{
                "brand": "Google",
                "canonical_domain": "google.com",
                "method": "brand_token_in_subdomain",
                "strength": "weak",
            }],
        )

    def test_supported_confusable_brand_token_in_subdomain_is_weak(self):
        record = analyze_brand_impersonation("https://gοogle.attacker.com/")

        self.assertEqual(
            record.observation["matches"],
            [{
                "brand": "Google",
                "canonical_domain": "google.com",
                "method": "unicode_confusable_token_in_subdomain",
                "strength": "weak",
            }],
        )

    def test_confusable_subdomain_matching_respects_label_boundaries(self):
        record = analyze_brand_impersonation("https://notgοogle.attacker.com/")

        self.assertEqual(record.observation["matches"], [])

    def test_exact_brand_label_on_other_suffix_is_only_a_candidate(self):
        record = analyze_brand_impersonation("https://google.net/")

        self.assertEqual(
            record.observation["matches"][0]["method"],
            "exact_brand_label_different_domain",
        )
        self.assertEqual(
            record.observation["matches"][0]["strength"],
            "moderate",
        )
        self.assertTrue(any("does not prove" in item for item in record.uncertainty))

    def test_single_substitution_and_adjacent_transposition_are_detected(self):
        substitution = analyze_brand_impersonation("https://goog1e.com/")
        transposition = analyze_brand_impersonation("https://goolge.com/")

        self.assertEqual(
            substitution.observation["matches"][0]["method"],
            "single_character_substitution",
        )
        self.assertEqual(
            transposition.observation["matches"][0]["method"],
            "adjacent_transposition",
        )

    def test_one_edit_is_accepted_and_two_edits_are_rejected(self):
        one_edit = analyze_brand_impersonation("https://gooogle.com/")
        two_edits = analyze_brand_impersonation("https://g00gle.com/")

        self.assertEqual(
            one_edit.observation["matches"][0]["method"],
            "single_character_insertion_or_deletion",
        )
        self.assertEqual(two_edits.observation["matches"], [])

    def test_short_brand_names_do_not_use_fuzzy_matching(self):
        record = analyze_brand_impersonation("https://applf.com/")

        self.assertEqual(record.observation["matches"], [])

    def test_unicode_confusable_is_flagged_with_uncertainty(self):
        record = analyze_brand_impersonation("https://gοogle.com/")

        self.assertTrue(record.observation["unicode_present"])
        self.assertTrue(
            record.observation["mixed_scripts_in_registrable_label"]
        )
        self.assertEqual(
            record.observation["matches"][0]["method"],
            "unicode_confusable_skeleton",
        )
        self.assertTrue(any("limited set" in item for item in record.uncertainty))

    def test_unicode_and_punycode_hostnames_normalize_consistently(self):
        unicode_record = analyze_brand_impersonation("https://café.com/")
        punycode_record = analyze_brand_impersonation(
            "https://xn--caf-dma.com/"
        )

        self.assertEqual(
            unicode_record.observation["hostname_ascii"],
            punycode_record.observation["hostname_ascii"],
        )
        self.assertEqual(
            unicode_record.observation["hostname_unicode"],
            punycode_record.observation["hostname_unicode"],
        )
        self.assertTrue(unicode_record.observation["unicode_present"])
        self.assertTrue(punycode_record.observation["unicode_present"])
        self.assertEqual(unicode_record.observation["matches"], [])

    def test_original_unicode_hostname_is_preserved_through_compatibility_mapping(self):
        url = "https://ｇoogle.attacker.com/"
        record = analyze_brand_impersonation(url)

        self.assertEqual(
            record.observation["hostname_submitted"],
            "ｇoogle.attacker.com",
        )
        self.assertEqual(record.observation["hostname_ascii"], "google.attacker.com")
        self.assertTrue(record.observation["unicode_present"])
        self.assertEqual(
            record.observation["matches"][0]["method"],
            "brand_token_in_subdomain",
        )

    def test_nfkc_only_compatibility_character_is_folded_deterministically(self):
        record = analyze_brand_impersonation("https://ℊoogle.attacker.com/")

        self.assertEqual(
            record.observation["hostname_submitted"],
            "ℊoogle.attacker.com",
        )
        self.assertEqual(record.observation["hostname_ascii"], "google.attacker.com")
        self.assertTrue(record.observation["unicode_present"])
        self.assertEqual(
            record.observation["matches"][0]["method"],
            "brand_token_in_subdomain",
        )

    def test_unsupported_confusable_character_is_not_mapped(self):
        record = analyze_brand_impersonation("https://gօogle.attacker.com/")

        self.assertEqual(record.observation["matches"], [])
        self.assertTrue(record.observation["unicode_present"])

    def test_suffix_extractor_failure_returns_safe_error_evidence(self):
        with patch(
            "detection.brand_analyzer._TLD_EXTRACTOR",
            side_effect=RuntimeError("private parser details"),
        ):
            record = analyze_brand_impersonation("https://google.com/")

        self.assertEqual(record.status, "error")
        self.assertEqual(
            record.observation["availability"],
            "registrable_domain_error",
        )
        self.assertEqual(record.observation["matches"], [])
        self.assertNotIn(
            "private parser details",
            str(record.to_dict()),
        )

    def test_ip_literal_and_invalid_input_are_not_brand_matches(self):
        ip_record = analyze_brand_impersonation("https://8.8.8.8/")
        invalid_record = analyze_brand_impersonation("https://")

        self.assertEqual(ip_record.status, "unavailable")
        self.assertEqual(ip_record.observation["availability"], "ip_literal")
        self.assertEqual(invalid_record.status, "error")
        self.assertEqual(
            invalid_record.observation["availability"],
            "invalid_input",
        )
        self.assertEqual(invalid_record.observation["matches"], [])

    def test_serialization_and_analysis_do_not_make_network_requests(self):
        with patch("socket.getaddrinfo", side_effect=AssertionError("DNS access")), \
             patch(
                 "dns.resolver.Resolver",
                 side_effect=AssertionError("DNS access"),
             ), patch(
                 "requests.get",
                 side_effect=AssertionError("HTTP access"),
             ), patch(
                 "requests.sessions.Session.request",
                 side_effect=AssertionError("HTTP access"),
             ):
            record = analyze_brand_impersonation("https://google.com/")

        self.assertEqual(_TLD_EXTRACTOR.suffix_list_urls, ())
        record.to_json()
        self.assertEqual(
            set(record.to_dict()),
            {"source", "observation", "status", "uncertainty"},
        )

    def test_extensible_brand_catalog_registration_and_matching(self):
        try:
            self.assertEqual(len(get_registered_brands()), 6)
            register_brand_reference("Wikipedia", "wikipedia.org")
            self.assertEqual(len(get_registered_brands()), 7)
            self.assertIn(("Wikipedia", "wikipedia.org"), get_registered_brands())

            # Canonical match against the newly registered brand
            rec_canonical = analyze_brand_impersonation("https://en.wikipedia.org/")
            self.assertEqual(rec_canonical.status, "observed")
            self.assertTrue(any(m["brand"] == "Wikipedia" and m["method"] == "canonical_domain_or_subdomain" for m in rec_canonical.observation["matches"]))

            # Impersonation match against the newly registered brand
            rec_impersonation = analyze_brand_impersonation("https://wikipedia-login.net/")
            self.assertEqual(rec_impersonation.status, "observed")
            self.assertTrue(any(m["brand"] == "Wikipedia" and m["method"] == "brand_token_in_registrable_label" for m in rec_impersonation.observation["matches"]))

            # Custom one-off catalog parameter support
            custom_catalog = (("AcmeCorp", "acme-corp.com"),)
            rec_custom = analyze_brand_impersonation("https://acme-corp.com/", catalog=custom_catalog)
            self.assertTrue(any(m["brand"] == "AcmeCorp" for m in rec_custom.observation["matches"]))
        finally:
            reset_brand_catalog()
            self.assertEqual(len(get_registered_brands()), 6)

    def test_flipkark_lookalike_is_detected_without_overclaiming(self):
        record = analyze_brand_impersonation("https://www.flipkark.com")
        self.assertEqual(record.status, "observed")
        self.assertEqual(
            record.observation["matches"],
            [{
                "brand": "Flipkart",
                "canonical_domain": "flipkart.com",
                "method": "single_character_substitution",
                "strength": "moderate",
            }],
        )
        self.assertTrue(any("does not prove" in item for item in record.uncertainty))

    def test_flipkart_canonical_and_distinct_names(self):
        canonical = analyze_brand_impersonation("https://www.flipkart.com/")
        self.assertEqual(canonical.observation["matches"][0]["brand"], "Flipkart")
        self.assertEqual(
            canonical.observation["matches"][0]["method"],
            "canonical_domain_or_subdomain",
        )
        for unrelated in ("https://flipboard.com/", "https://karting.com/"):
            with self.subTest(url=unrelated):
                rec = analyze_brand_impersonation(unrelated)
                self.assertEqual(rec.observation["matches"], [])

    def test_flipkark_evidence_fusion_contributes_risk_with_tls_failure(self):
        from detection.evidence_fusion import fuse_evidence

        brand_record = analyze_brand_impersonation("https://www.flipkark.com").to_dict()
        fused = fuse_evidence({
            "url": {
                "normalized_url": "https://www.flipkark.com/",
                "hostname": "www.flipkark.com",
                "features": {"uses_https": 1},
            },
            "prediction": {
                "status": "available",
                "label": "legitimate",
                "is_phishing": False,
            },
            "brand": brand_record,
            "tls": {
                "source": "tls.certificate",
                "status": "error",
                "observation": {"availability": "connection_failed", "hostname": "www.flipkark.com"},
                "uncertainty": ["The pinned TLS connection could not be completed."],
            },
            "html": {
                "source": "html.static",
                "status": "error",
                "observation": {"availability": "tls_failed"},
                "uncertainty": ["TLS failed."],
            },
        })
        self.assertGreater(fused["risk_score"], 0)
        self.assertEqual(fused["verdict"], "inconclusive")
        self.assertEqual(fused["evidence_summary"]["source_statuses"]["brand"], "observed")
        self.assertEqual(fused["evidence_summary"]["source_statuses"]["tls"], "error")
        self.assertEqual(fused["evidence_summary"]["source_statuses"]["html"], "error")

if __name__ == "__main__":
    unittest.main()
