import unittest

from detection.url_analyzer import analyze_url


class TestURLAnalyzer(unittest.TestCase):

    def test_valid_https_url(self):
        result = analyze_url("https://example.com")

        self.assertEqual(result["hostname"], "example.com")
        self.assertEqual(result["features"]["uses_https"], 1)

    def test_url_with_login_path(self):
        result = analyze_url("https://example.com/login")

        self.assertEqual(
            result["features"]["suspicious_keyword_count"], 1
        )

    def test_ip_address_detection(self):
        result = analyze_url("http://192.0.2.1/login")

        self.assertEqual(
            result["features"]["uses_ip_address"], 1
        )

    def test_empty_url(self):
        with self.assertRaises(ValueError):
            analyze_url("")

    def test_invalid_url(self):
        with self.assertRaises(ValueError):
            analyze_url("https://")

    def test_http_url(self):
        result = analyze_url("http://example.com")

        self.assertEqual(result["features"]["uses_https"], 0)



    def test_arbitrary_schemeless_url_normalizes_to_https(self):
        result = analyze_url("cs.stanford.edu/courses/cs101/")
        self.assertEqual(result["hostname"], "cs.stanford.edu")
        self.assertEqual(result["normalized_url"], "https://cs.stanford.edu/courses/cs101/")
        self.assertEqual(result["features"]["uses_https"], 1)

    def test_ecommerce_url_with_query_params(self):
        result = analyze_url("https://shop.electronics-store.com/checkout?item=99281&promo=cyber&currency=USD")
        self.assertEqual(result["hostname"], "shop.electronics-store.com")
        self.assertEqual(result["features"]["hyphen_count"], 1)
        self.assertGreater(result["features"]["url_length"], 50)

    def test_subdomain_and_dot_count(self):
        result = analyze_url("https://auth.api.staging.portal.example.org/")
        self.assertEqual(result["hostname"], "auth.api.staging.portal.example.org")
        self.assertEqual(result["features"]["dot_count"], 5)

    def test_non_standard_port_url(self):
        result = analyze_url("http://internal-portal.local:8080/dashboard")
        self.assertEqual(result["hostname"], "internal-portal.local")
        self.assertEqual(result["features"]["uses_https"], 0)

    def test_malformed_or_out_of_range_port_is_rejected(self):
        for bad_url in (
            "https://example.com:not-a-port",
            "https://example.com:99999",
            "https://example.com:",
            "https://example.com:80abc",
        ):
            with self.subTest(url=bad_url):
                with self.assertRaises(ValueError):
                    analyze_url(bad_url)

    def test_internationalized_punycode_domain(self):
        result = analyze_url("https://xn--e1afmkfd.xn--p1ai/path")
        self.assertEqual(result["hostname"], "xn--e1afmkfd.xn--p1ai")
        self.assertEqual(result["features"]["uses_https"], 1)

    def test_disallowed_schemes_raise_value_error(self):
        for bad_url in ("ftp://ftp.example.com", "javascript:alert(1)", "data:text/html,test", "file:///etc/passwd"):
            with self.subTest(url=bad_url):
                with self.assertRaises(ValueError):
                    analyze_url(bad_url)

    def test_url_with_at_symbol_flagged(self):
        result = analyze_url("https://legit-brand.com@evil-phish.net/login")
        self.assertGreater(result["features"]["at_symbol_count"], 0)
        self.assertGreater(result["features"]["suspicious_keyword_count"], 0)


if __name__ == "__main__":
    unittest.main()
