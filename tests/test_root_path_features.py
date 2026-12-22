import unittest

from detection.url_analyzer import analyze_url
from models.predict_model import load_model, predict_url_features


ROOT_PAIRS = (
    ("https://example.com", "https://example.com/"),
    ("https://www.google.com", "https://www.google.com/"),
    ("https://www.wikipedia.org", "https://www.wikipedia.org/"),
    ("https://www.microsoft.com", "https://www.microsoft.com/"),
)

DANGEROUS_URLS = (
    "javascript:alert(1)",
    "data:text/html,test",
    "mailto:someone@example.com",
    "file:///etc/passwd",
    "vbscript:msgbox(1)",
    "about:blank",
    "ftp://ftp.example.com",
)


class TestRootPathFeatures(unittest.TestCase):

    def test_root_variants_have_identical_features(self):
        for plain, slash in ROOT_PAIRS:
            with self.subTest(url=plain):
                left = analyze_url(plain)
                right = analyze_url(slash)

                self.assertEqual(left["features"], right["features"])
                self.assertEqual(left["normalized_url"], right["normalized_url"])
                self.assertEqual(left["hostname"], right["hostname"])
                self.assertEqual(left["features"]["path_length"], 0)

    def test_root_variants_have_identical_predictions(self):
        for plain, slash in ROOT_PAIRS:
            with self.subTest(url=plain):
                plain_features = analyze_url(plain)["features"]
                slash_features = analyze_url(slash)["features"]

                self.assertEqual(
                    predict_url_features(plain_features),
                    predict_url_features(slash_features)
                )

    def test_non_root_paths_remain_distinct(self):
        root = analyze_url("https://example.com/")["features"]
        login = analyze_url("https://example.com/login")["features"]
        login_slash = analyze_url("https://example.com/login/")["features"]

        self.assertEqual(root["path_length"], 0)
        self.assertEqual(login["path_length"], len("/login"))
        self.assertEqual(login_slash["path_length"], len("/login/"))
        self.assertNotEqual(root["path_length"], login["path_length"])
        self.assertNotEqual(login["path_length"], login_slash["path_length"])
        self.assertNotEqual(root["url_length"], login["url_length"])

    def test_query_strings_are_still_represented(self):
        root = analyze_url("https://example.com/")["features"]
        query = analyze_url("https://example.com/?q=12345")["features"]

        self.assertEqual(query["path_length"], 0)
        self.assertEqual(query["digit_count"], 5)
        self.assertGreater(query["url_length"], root["url_length"])

    def test_schemeless_root_uses_https_and_matches_explicit_root(self):
        schemeless = analyze_url("example.com")
        explicit = analyze_url("https://example.com/")

        self.assertEqual(schemeless["normalized_url"], "https://example.com")
        self.assertEqual(schemeless["features"]["uses_https"], 1)
        self.assertEqual(schemeless["features"], explicit["features"])

    def test_dangerous_schemes_still_rejected(self):
        for bad_url in DANGEROUS_URLS:
            with self.subTest(url=bad_url):
                with self.assertRaises(ValueError):
                    analyze_url(bad_url)

    def test_feature_order_matches_model_metadata(self):
        features = analyze_url("https://example.com")["features"]
        artifact = load_model()

        self.assertEqual(len(features), 10)
        self.assertTrue(all(isinstance(value, int) for value in features.values()))
        self.assertEqual(list(features.keys()), artifact["feature_names"])

    def test_model_label_mapping_and_classes_remain_correct(self):
        artifact = load_model()

        self.assertEqual(
            artifact["dataset"]["model_label_mapping"],
            {"0": "legitimate", "1": "phishing"}
        )
        classifier = artifact["model"].named_steps["classifier"]
        self.assertEqual(list(classifier.classes_), [0, 1])


if __name__ == "__main__":
    unittest.main()
