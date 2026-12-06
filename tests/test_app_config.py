import os
import unittest
from unittest.mock import patch

from app import create_app


class TestAppConfiguration(unittest.TestCase):

    def test_optional_api_rate_limit_returns_429(self):
        with patch.dict(os.environ, {"MIMICTRACE_RATE_LIMIT_PER_MINUTE": "1"}):
            app = create_app()
            client = app.test_client()

            with patch(
                "app.routes.analyze_url",
                return_value={"hostname": "example.com", "features": {}},
            ), patch(
                "app.routes.predict_url_features",
                return_value={"status": "unavailable"},
            ):
                first = client.post("/api/analyze", json={"url": "https://example.com"})
                second = client.post("/api/analyze", json={"url": "https://example.com"})

            self.assertEqual(first.status_code, 200)
            self.assertEqual(second.status_code, 429)
            self.assertEqual(second.get_json()["success"], False)

    def test_root_page_is_not_rate_limited(self):
        with patch.dict(os.environ, {"MIMICTRACE_RATE_LIMIT_PER_MINUTE": "1"}):
            app = create_app()
            client = app.test_client()
            self.assertEqual(client.get("/").status_code, 200)

    def test_health_endpoint_is_available(self):
        client = create_app().test_client()
        response = client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"status": "ok"})

    def test_security_headers_are_applied(self):
        client = create_app().test_client()
        response = client.get("/health")
        self.assertEqual(response.headers["X-Content-Type-Options"], "nosniff")
        self.assertEqual(response.headers["X-Frame-Options"], "DENY")
        self.assertEqual(response.headers["Referrer-Policy"], "no-referrer")
        self.assertIn("default-src 'self'", response.headers["Content-Security-Policy"])


if __name__ == "__main__":
    unittest.main()
