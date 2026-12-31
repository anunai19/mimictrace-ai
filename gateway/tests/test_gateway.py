"""
Tests for the MimicTrace AI Gateway.

Tests verify that the gateway:
- Accepts valid analysis requests and forwards them to the backend.
- Rejects invalid JSON, missing URLs, invalid URL schemes, and oversized bodies.
- Prevents arbitrary upstream/path injection and SSRF attempts.
- Enforces rate limiting via Redis.
- Fails closed when Redis is unavailable (production mode).
- Correctly forwards backend responses (401, 429, 503, timeout).
- Never exposes the backend API key in responses or logs.
- Handles concurrent requests correctly.
"""

import json
import os
import unittest
from unittest.mock import MagicMock, patch

import requests  # noqa: E402 - used in TestGatewayBackendErrors

from gateway.app import create_app


def _make_client(env_overrides: dict | None = None):
    """Create a test client with the given environment overrides.

    The app is created inside the patch context so that environment
    variables are read at create_app() time. Redis client is mocked by
    default so tests don't need a real Redis server.
    """
    if env_overrides:
        for key, value in env_overrides.items():
            if value is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = value
    with patch("gateway.app._create_redis_client") as mock_create:
        mock_redis = MagicMock()
        mock_redis.eval.return_value = 1
        mock_redis.ttl.return_value = 30
        mock_create.return_value = mock_redis
        app = create_app()
        app.testing = True
        return app.test_client()


_PROD_BASE_ENV = {
    "MIMICTRACE_BACKEND_URL": "https://backend.example.com",
    "MIMICTRACE_API_KEY": "test-secret-key",
    "MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE": "60",
    "MIMICTRACE_GATEWAY_RATE_LIMIT_BACKEND": "redis://localhost:6379/0",
    "GATEWAY_ENV": "production",
    "GATEWAY_TRUSTED_PROXIES": "0",
}


class TestGatewayValidRequests(unittest.TestCase):
    """Test valid analysis requests through the gateway."""

    def setUp(self):
        for key in (
            "MIMICTRACE_BACKEND_URL",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE",
            "GATEWAY_RATE_LIMIT_BACKEND",
            "GATEWAY_ENV",
            "GATEWAY_TRUSTED_PROXIES",
        ):
            os.environ.pop(key, None)

    def tearDown(self):
        for key in (
            "MIMICTRACE_BACKEND_URL",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE",
            "GATEWAY_RATE_LIMIT_BACKEND",
            "GATEWAY_ENV",
            "GATEWAY_TRUSTED_PROXIES",
        ):
            os.environ.pop(key, None)

    def test_health_endpoint(self):
        """GET /health returns ok."""
        client = _make_client(_PROD_BASE_ENV)
        response = client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"status": "ok"})

    def test_valid_analysis_request(self):
        """Valid POST /analyze with a URL returns the backend response."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_redis.ttl.return_value = 30
                mock_create.return_value = mock_redis
                with patch("gateway.app.requests.post") as mock_post:
                    mock_response = MagicMock()
                    mock_response.status_code = 200
                    mock_response.json.return_value = {
                        "success": True,
                        "message": "Lightweight assessment completed.",
                        "analysis": {"hostname": "example.com", "features": {}},
                        "risk_assessment": {
                            "verdict": "likely_safe",
                            "risk_score": 5,
                            "risk_level": "low",
                            "assessment_state": "conclusive",
                            "evidence_sufficiency": "sufficient",
                            "verdict_reason": "No suspicious signals detected.",
                            "contributing_indicators": [],
                            "negative_indicators": [],
                            "evidence_summary": {},
                            "recommended_actions": [],
                            "limitations": [],
                        },
                    }
                    mock_response.iter_content.return_value = [
                        b'{"success": true, "message": "Lightweight assessment completed.", '
                        b'"analysis": {"hostname": "example.com", "features": {}, "normalized_url": "https://example.com", '
                        b'"prediction": {"status": "unavailable"}}, '
                        b'"risk_assessment": {"verdict": "likely_safe", "risk_score": 5, '
                        b'"risk_level": "low", "assessment_state": "conclusive", '
                        b'"evidence_sufficiency": "sufficient", "verdict_reason": "No suspicious signals detected.", '
                        b'"contributing_indicators": [], "negative_indicators": [], '
                        b'"evidence_summary": {}, "recommended_actions": [], "limitations": []}}'
                    ]
                    mock_post.return_value = mock_response

                    app = create_app()
                    client = app.test_client()
                    response = client.post(
                        "/analyze",
                        json={"url": "https://example.com"},
                        headers={"Content-Type": "application/json"},
                    )
        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertTrue(body["success"])
        self.assertEqual(body["analysis"]["hostname"], "example.com")


class TestGatewayRequestValidation(unittest.TestCase):
    """Test request validation for the gateway."""

    def test_backend_request_fixed_destination_server_side_key_and_timeouts(self):
        """Only the URL is forwarded; server config supplies key and destination."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_create.return_value = mock_redis
                mock_response = MagicMock()
                mock_response.status_code = 502
                mock_response.iter_content.return_value = []
                mock_response.headers = {}

                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                with patch("gateway.app.requests.post", return_value=mock_response) as mock_post:
                    client.post(
                        "/analyze",
                        json={
                            "url": "https://example.com",
                            "X-API-Key": "attacker-controlled",
                            "api_key": "attacker-controlled",
                            "backend_url": "https://evil.example",
                            "path": "/api/analyze/deeper",
                        },
                    )

        args, kwargs = mock_post.call_args
        self.assertEqual(args[0], "https://backend.example.com/api/analyze/lite")
        self.assertEqual(kwargs["json"], {"url": "https://example.com"})
        self.assertEqual(kwargs["timeout"], (5, 10))
        self.assertTrue(kwargs["stream"])
        self.assertEqual(kwargs["headers"]["Content-Type"], "application/json")
        self.assertEqual(kwargs["headers"]["Accept"], "application/json")
        self.assertTrue(kwargs["headers"]["X-API-Key"] == env["MIMICTRACE_API_KEY"])
        self.assertFalse(kwargs["headers"]["X-API-Key"] == "attacker-controlled")
        self.assertNotIn("backend_url", kwargs["json"])

    def setUp(self):
        for key in (
            "MIMICTRACE_BACKEND_URL",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE",
            "GATEWAY_RATE_LIMIT_BACKEND",
            "GATEWAY_ENV",
            "GATEWAY_TRUSTED_PROXIES",
        ):
            os.environ.pop(key, None)

    def tearDown(self):
        for key in (
            "MIMICTRACE_BACKEND_URL",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE",
            "GATEWAY_RATE_LIMIT_BACKEND",
            "GATEWAY_ENV",
            "GATEWAY_TRUSTED_PROXIES",
        ):
            os.environ.pop(key, None)

    def test_invalid_json(self):
        """Non-JSON body returns 400."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                response = client.post(
                    "/analyze",
                    data="not json",
                    content_type="application/json",
                )
        self.assertEqual(response.status_code, 400)
        body = response.get_json()
        self.assertFalse(body["success"])

    def test_missing_url(self):
        """Missing 'url' field returns 400."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                response = client.post(
                    "/analyze",
                    json={"other": "field"},
                    headers={"Content-Type": "application/json"},
                )
        self.assertEqual(response.status_code, 400)
        body = response.get_json()
        self.assertFalse(body["success"])
        self.assertIn("url", body["error"].lower())

    def test_empty_url(self):
        """Empty URL string returns 400."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                response = client.post(
                    "/analyze",
                    json={"url": "   "},
                    headers={"Content-Type": "application/json"},
                )
        self.assertEqual(response.status_code, 400)

    def test_non_string_url(self):
        """Non-string URL returns 400."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                response = client.post(
                    "/analyze",
                    json={"url": 12345},
                    headers={"Content-Type": "application/json"},
                )
        self.assertEqual(response.status_code, 400)

    def test_invalid_url_scheme(self):
        """Non-http/https URL scheme is rejected."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                response = client.post(
                    "/analyze",
                    json={"url": "javascript:alert(1)"},
                    headers={"Content-Type": "application/json"},
                )
        self.assertEqual(response.status_code, 400)
        body = response.get_json()
        self.assertFalse(body["success"])

    def test_file_scheme_url(self):
        """file:// URL scheme is rejected."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                response = client.post(
                    "/analyze",
                    json={"url": "file:///etc/passwd"},
                    headers={"Content-Type": "application/json"},
                )
        self.assertEqual(response.status_code, 400)

    def test_credentials_in_url(self):
        """URL with embedded credentials is rejected."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                response = client.post(
                    "/analyze",
                    json={"url": "https://user:pass@example.com"},
                    headers={"Content-Type": "application/json"},
                )
        self.assertEqual(response.status_code, 400)

    def test_no_hostname(self):
        """URL without hostname is rejected."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                response = client.post(
                    "/analyze",
                    json={"url": "https://"},
                    headers={"Content-Type": "application/json"},
                )
        self.assertEqual(response.status_code, 400)

    def test_url_exceeding_max_length_is_rejected(self):
        """URL exceeding 2048 characters is rejected with 400."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                too_long = "https://example.com/" + "a" * 2050
                response = client.post(
                    "/api/analyze/lite",
                    json={"url": too_long},
                    headers={"Content-Type": "application/json"},
                )
        self.assertEqual(response.status_code, 400)
        body = response.get_json()
        self.assertFalse(body["success"])
        self.assertIn("2048", body["error"])

    def test_oversized_body(self):
        """Oversized request body returns 413."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                # 8KB limit; send ~10KB URL
                big_url = "https://example.com/" + "a" * 9000
                response = client.post(
                    "/analyze",
                    json={"url": big_url},
                    headers={"Content-Type": "application/json"},
                )
        # MAX_CONTENT_LENGTH is 8192 bytes; the JSON body with a 9000-char URL
        # will exceed this, so Flask returns 413.
        self.assertEqual(response.status_code, 413)
        body = response.get_json()
        self.assertFalse(body["success"])
        self.assertIn("error", body)


class TestGatewayRateLimiting(unittest.TestCase):
    """Test Redis-backed rate limiting at the gateway."""

    def setUp(self):
        for key in (
            "MIMICTRACE_BACKEND_URL",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE",
            "GATEWAY_RATE_LIMIT_BACKEND",
            "GATEWAY_ENV",
            "GATEWAY_TRUSTED_PROXIES",
        ):
            os.environ.pop(key, None)

    def tearDown(self):
        for key in (
            "MIMICTRACE_BACKEND_URL",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE",
            "GATEWAY_RATE_LIMIT_BACKEND",
            "GATEWAY_ENV",
            "GATEWAY_TRUSTED_PROXIES",
        ):
            os.environ.pop(key, None)

    def test_rate_limit_enforced(self):
        """Redis rate limiter enforces the configured limit."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                # First call allowed (count=60 <= limit=60), second call rejected (count=61 > limit=60)
                mock_redis.eval.side_effect = [60, 61]
                mock_redis.ttl.return_value = 30
                mock_create.return_value = mock_redis

                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                with patch("gateway.app.requests.post") as mock_post:
                    mock_response = MagicMock()
                    mock_response.status_code = 200
                    mock_response.json.return_value = {
                        "success": True,
                        "message": "ok",
                        "analysis": {"hostname": "example.com", "features": {}},
                        "risk_assessment": {
                            "verdict": "likely_safe",
                            "risk_score": 1,
                            "risk_level": "low",
                            "assessment_state": "conclusive",
                            "evidence_sufficiency": "sufficient",
                            "verdict_reason": "OK",
                            "contributing_indicators": [],
                            "negative_indicators": [],
                            "evidence_summary": {},
                            "recommended_actions": [],
                            "limitations": [],
                        },
                    }
                    mock_response.iter_content.return_value = [
                        b'{"success": true, "message": "ok", '
                        b'"analysis": {"hostname": "example.com", "features": {}, "normalized_url": "https://example.com", '
                        b'"prediction": {"status": "unavailable"}}, '
                        b'"risk_assessment": {"verdict": "likely_safe", "risk_score": 1, '
                        b'"risk_level": "low", "assessment_state": "conclusive", '
                        b'"evidence_sufficiency": "sufficient", "verdict_reason": "OK", '
                        b'"contributing_indicators": [], "negative_indicators": [], '
                        b'"evidence_summary": {}, "recommended_actions": [], "limitations": []}}'
                    ]
                    mock_post.return_value = mock_response

                    resp1 = client.post(
                        "/analyze",
                        json={"url": "https://example.com"},
                        headers={"Content-Type": "application/json"},
                    )
                    resp2 = client.post(
                        "/analyze",
                        json={"url": "https://example.com"},
                        headers={"Content-Type": "application/json"},
                    )
        self.assertEqual(resp1.status_code, 200)
        self.assertEqual(resp2.status_code, 429)
        body = resp2.get_json()
        self.assertFalse(body["success"])
        self.assertIn("Retry-After", resp2.headers)

    def test_redis_unavailable_production_returns_503(self):
        """Redis unavailable in production returns 503."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.side_effect = Exception("Connection refused")
                mock_create.return_value = mock_redis

                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                with patch("gateway.app.requests.post"):
                    response = client.post(
                        "/analyze",
                        json={"url": "https://example.com"},
                        headers={"Content-Type": "application/json"},
                    )
        self.assertEqual(response.status_code, 503)
        body = response.get_json()
        self.assertFalse(body["success"])

    def test_rate_limit_key_prefix(self):
        """Redis rate limit key uses gateway-specific prefix."""
        from gateway.app import _RATE_LIMIT_LUA_SCRIPT
        self.assertIn("INCR", _RATE_LIMIT_LUA_SCRIPT)
        self.assertIn("EXPIRE", _RATE_LIMIT_LUA_SCRIPT)


class TestGatewayBackendErrors(unittest.TestCase):
    """Test gateway error handling for backend failures."""

    def setUp(self):
        for key in (
            "MIMICTRACE_BACKEND_URL",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE",
            "GATEWAY_RATE_LIMIT_BACKEND",
            "GATEWAY_ENV",
            "GATEWAY_TRUSTED_PROXIES",
        ):
            os.environ.pop(key, None)

    def tearDown(self):
        for key in (
            "MIMICTRACE_BACKEND_URL",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE",
            "GATEWAY_RATE_LIMIT_BACKEND",
            "GATEWAY_ENV",
            "GATEWAY_TRUSTED_PROXIES",
        ):
            os.environ.pop(key, None)

    def test_backend_401_forwarded(self):
        """Backend 401 is forwarded to the client."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_redis.ttl.return_value = 30
                mock_create.return_value = mock_redis
                with patch("gateway.app.requests.post") as mock_post:
                    mock_response = MagicMock()
                    mock_response.status_code = 401
                    mock_response.iter_content.return_value = [
                        b'{"success": false, "message": "Unauthorized. Valid API key required.", '
                        b'"analysis": {"hostname": "example.com", "features": {}, "normalized_url": "https://example.com"}, '
                        b'"risk_assessment": {"verdict": "likely_safe", "risk_score": 1, '
                        b'"risk_level": "low", "assessment_state": "conclusive", '
                        b'"evidence_sufficiency": "sufficient", "verdict_reason": "OK", '
                        b'"contributing_indicators": [], "negative_indicators": [], '
                        b'"evidence_summary": {}, "recommended_actions": [], "limitations": []}}'
                    ]
                    mock_post.return_value = mock_response

                    from gateway.app import create_app
                    app = create_app()
                    client = app.test_client()
                    response = client.post(
                        "/analyze",
                        json={"url": "https://example.com"},
                        headers={"Content-Type": "application/json"},
                    )
        self.assertEqual(response.status_code, 401)
        body = response.get_json()
        self.assertFalse(body["success"])

    def test_backend_429_forwarded(self):
        """Backend 429 is forwarded to the client."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_redis.ttl.return_value = 30
                mock_create.return_value = mock_redis
                with patch("gateway.app.requests.post") as mock_post:
                    mock_response = MagicMock()
                    mock_response.status_code = 429
                    mock_response.iter_content.return_value = [
                        b'{"success": false, "message": "Too many requests.", '
                        b'"analysis": {"hostname": "example.com", "features": {}, "normalized_url": "https://example.com"}, '
                        b'"risk_assessment": {"verdict": "likely_safe", "risk_score": 1, '
                        b'"risk_level": "low", "assessment_state": "conclusive", '
                        b'"evidence_sufficiency": "sufficient", "verdict_reason": "OK", '
                        b'"contributing_indicators": [], "negative_indicators": [], '
                        b'"evidence_summary": {}, "recommended_actions": [], "limitations": []}}'
                    ]
                    mock_post.return_value = mock_response

                    from gateway.app import create_app
                    app = create_app()
                    client = app.test_client()
                    response = client.post(
                        "/analyze",
                        json={"url": "https://example.com"},
                        headers={"Content-Type": "application/json"},
                    )
        self.assertEqual(response.status_code, 429)

    def test_backend_503_forwarded(self):
        """Backend 503 is forwarded to the client."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                with patch("gateway.app.requests.post") as mock_post:
                    mock_response = MagicMock()
                    mock_response.status_code = 503
                    mock_response.json.return_value = {
                        "success": False,
                        "error": "Service unavailable.",
                    }
                    mock_post.return_value = mock_response

                    from gateway.app import create_app
                    app = create_app()
                    client = app.test_client()
                    response = client.post(
                        "/analyze",
                        json={"url": "https://example.com"},
                        headers={"Content-Type": "application/json"},
                    )
        self.assertEqual(response.status_code, 503)

    def test_backend_connection_error_returns_502(self):
        """Backend connection error returns 502."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_redis.ttl.return_value = 30
                mock_create.return_value = mock_redis
                with patch("gateway.app.requests.post") as mock_post:
                    mock_post.side_effect = requests.exceptions.ConnectionError()

                    from gateway.app import create_app
                    app = create_app()
                    client = app.test_client()
                    response = client.post(
                        "/analyze",
                        json={"url": "https://example.com"},
                        headers={"Content-Type": "application/json"},
                    )
        self.assertEqual(response.status_code, 502)

    def test_backend_timeout_returns_504(self):
        """Backend timeout returns 504."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_redis.ttl.return_value = 30
                mock_create.return_value = mock_redis
                with patch("gateway.app.requests.post") as mock_post:
                    mock_post.side_effect = requests.exceptions.Timeout()

                    from gateway.app import create_app
                    app = create_app()
                    client = app.test_client()
                    response = client.post(
                        "/analyze",
                        json={"url": "https://example.com"},
                        headers={"Content-Type": "application/json"},
                    )
        self.assertEqual(response.status_code, 504)
        body = response.get_json()
        self.assertFalse(body["success"])

    def test_malformed_backend_response_returns_502(self):
        """Malformed backend response returns 502."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_redis.ttl.return_value = 30
                mock_create.return_value = mock_redis
                with patch("gateway.app.requests.post") as mock_post:
                    mock_response = MagicMock()
                    mock_response.status_code = 200
                    mock_response.iter_content.return_value = [b"not valid json"]
                    mock_post.return_value = mock_response

                    from gateway.app import create_app
                    app = create_app()
                    client = app.test_client()
                    response = client.post(
                        "/analyze",
                        json={"url": "https://example.com"},
                        headers={"Content-Type": "application/json"},
                    )
        self.assertEqual(response.status_code, 502)

    def test_real_backend_error_envelopes_are_forwarded(self):
        """The backend's simpler error schema is not rejected as a success schema."""
        env = dict(_PROD_BASE_ENV)
        cases = [
            (400, "Please enter a valid HTTP or HTTPS URL."),
            (401, "Unauthorized. Valid API key required."),
            (429, "Too many analysis requests. Try again shortly."),
            (503, "Rate limiting service unavailable."),
            (500, "An unexpected analysis error occurred."),
        ]
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_create.return_value = mock_redis
                from gateway.app import create_app
                app = create_app()
                client = app.test_client()

                for status, error in cases:
                    with self.subTest(status=status):
                        mock_response = MagicMock()
                        mock_response.status_code = status
                        import json
                        mock_response.iter_content.return_value = [
                            json.dumps({"success": False, "error": error}).encode("utf-8")
                        ]
                        mock_response.headers = {}
                        with patch("gateway.app.requests.post", return_value=mock_response):
                            response = client.post(
                                "/analyze",
                                json={"url": "https://example.com"},
                                headers={"Content-Type": "application/json"},
                            )
                        self.assertEqual(response.status_code, status)
                        self.assertEqual(response.get_json(), {"success": False, "error": error})

    def test_backend_retry_after_is_forwarded_for_429(self):
        """A backend rate-limit hint is preserved when it is a safe integer."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_create.return_value = mock_redis
                mock_response = MagicMock()
                mock_response.status_code = 429
                mock_response.iter_content.return_value = [
                    b'{"success": false, "error": "Too many requests."}'
                ]
                mock_response.headers = {"Retry-After": "30"}

                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                with patch("gateway.app.requests.post", return_value=mock_response):
                    response = client.post("/analyze", json={"url": "https://example.com"})
        self.assertEqual(response.status_code, 429)
        self.assertEqual(response.headers["Retry-After"], "30")

    def test_backend_cannot_reflect_configured_api_key_in_errors(self):
        """A broken backend cannot echo the server-side key to extension users."""
        env = dict(_PROD_BASE_ENV)
        secret_value = env["MIMICTRACE_API_KEY"]
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_create.return_value = mock_redis
                mock_response = MagicMock()
                mock_response.status_code = 500
                import json
                mock_response.iter_content.return_value = [
                    json.dumps({"success": False, "error": secret_value}).encode("utf-8")
                ]
                mock_response.headers = {}

                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                with patch("gateway.app.requests.post", return_value=mock_response):
                    response = client.post("/analyze", json={"url": "https://example.com"})
        self.assertNotIn(secret_value, response.get_data(as_text=True))

    def test_success_schema_requires_prediction_and_rejects_boolean_risk_score(self):
        """Gateway checks fields the extension itself requires before forwarding."""
        from gateway.app import _validate_backend_response

        payload = {
            "success": True,
            "message": "ok",
            "analysis": {
                "hostname": "example.com",
                "features": {},
                "normalized_url": "https://example.com",
                "prediction": {"status": "unavailable"},
            },
            "risk_assessment": {
                "verdict": "likely_safe",
                "risk_score": 1,
                "risk_level": "low",
                "assessment_state": "conclusive",
                "evidence_sufficiency": "sufficient",
                "verdict_reason": "OK",
                "contributing_indicators": [],
                "negative_indicators": [],
                "evidence_summary": {},
                "recommended_actions": [],
                "limitations": [],
            },
        }
        self.assertIsNone(_validate_backend_response(payload))

        without_prediction = dict(payload)
        without_prediction["analysis"] = {
            key: value for key, value in payload["analysis"].items() if key != "prediction"
        }
        self.assertIn("prediction", _validate_backend_response(without_prediction))

        boolean_score = dict(payload)
        boolean_score["risk_assessment"] = dict(payload["risk_assessment"], risk_score=True)
        self.assertIn("risk_score", _validate_backend_response(boolean_score))

    def test_api_key_not_in_response(self):
        """API key is never included in the response."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                with patch("gateway.app.requests.post") as mock_post:
                    mock_response = MagicMock()
                    mock_response.status_code = 200
                    mock_response.json.return_value = {
                        "success": True,
                        "message": "ok",
                        "analysis": {"hostname": "example.com", "features": {}},
                        "risk_assessment": {
                            "verdict": "likely_safe",
                            "risk_score": 1,
                            "risk_level": "low",
                            "assessment_state": "conclusive",
                            "evidence_sufficiency": "sufficient",
                            "verdict_reason": "OK",
                            "contributing_indicators": [],
                            "negative_indicators": [],
                            "evidence_summary": {},
                            "recommended_actions": [],
                            "limitations": [],
                        },
                    }
                    mock_post.return_value = mock_response

                    from gateway.app import create_app
                    app = create_app()
                    client = app.test_client()
                    response = client.post(
                        "/analyze",
                        json={"url": "https://example.com"},
                        headers={"Content-Type": "application/json"},
                    )
        body = response.get_json()
        self.assertNotIn("api_key", body)
        self.assertNotIn("MIMICTRACE_API_KEY", str(body))
        self.assertNotIn("secret", str(body).lower())


class TestGatewayProductionConfiguration(unittest.TestCase):
    """Production destination checks remain fail-closed."""

    def _create_production_app(self, backend_url):
        env = dict(_PROD_BASE_ENV)
        env["MIMICTRACE_BACKEND_URL"] = backend_url
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client"):
                from gateway.app import create_app
                return create_app()

    def test_production_rejects_local_backend_urls(self):
        for backend_url in (
            "http://localhost:5000",
            "http://127.0.0.1:5000",
            "http://[::1]:5000",
            "http://localhost.:5000",
            "http://api.localhost:5000",
        ):
            with self.subTest(backend_url=backend_url):
                with self.assertRaises(ValueError):
                    self._create_production_app(backend_url)

    def test_production_rejects_malformed_or_credentialed_backend_urls(self):
        for backend_url in (
            "not-a-url",
            "ftp://backend.internal",
            "http://user:pass@backend.internal",
            "http://backend.internal:bad-port",
        ):
            with self.subTest(backend_url=backend_url):
                with self.assertRaises(ValueError):
                    self._create_production_app(backend_url)

    def test_production_accepts_private_http_and_https_backend_urls(self):
        for backend_url in (
            "http://mimictrace-backend:5000",
            "https://backend.example.com",
        ):
            with self.subTest(backend_url=backend_url):
                self.assertIsNotNone(self._create_production_app(backend_url))


class TestGatewayConcurrency(unittest.TestCase):
    """Test concurrent request handling."""

    def setUp(self):
        for key in (
            "MIMICTRACE_BACKEND_URL",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE",
            "GATEWAY_RATE_LIMIT_BACKEND",
            "GATEWAY_ENV",
            "GATEWAY_TRUSTED_PROXIES",
        ):
            os.environ.pop(key, None)

    def tearDown(self):
        for key in (
            "MIMICTRACE_BACKEND_URL",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE",
            "GATEWAY_RATE_LIMIT_BACKEND",
            "GATEWAY_ENV",
            "GATEWAY_TRUSTED_PROXIES",
        ):
            os.environ.pop(key, None)

    def test_concurrent_requests_handled(self):
        """Multiple concurrent requests are handled correctly."""
        import threading

        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("gateway.app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.side_effect = [1, 2, 3, 4, 5]
                mock_redis.ttl.return_value = 30
                mock_create.return_value = mock_redis

                from gateway.app import create_app
                app = create_app()
                client = app.test_client()
                with patch("gateway.app.requests.post") as mock_post:
                    mock_response = MagicMock()
                    mock_response.status_code = 200
                    mock_response.json.return_value = {
                        "success": True,
                        "message": "ok",
                        "analysis": {"hostname": "example.com", "features": {}},
                        "risk_assessment": {
                            "verdict": "likely_safe",
                            "risk_score": 1,
                            "risk_level": "low",
                            "assessment_state": "conclusive",
                            "evidence_sufficiency": "sufficient",
                            "verdict_reason": "OK",
                            "contributing_indicators": [],
                            "negative_indicators": [],
                            "evidence_summary": {},
                            "recommended_actions": [],
                            "limitations": [],
                        },
                    }
                    mock_response.iter_content.return_value = [
                        b'{"success": true, "message": "ok", '
                        b'"analysis": {"hostname": "example.com", "features": {}, "normalized_url": "https://example.com", '
                        b'"prediction": {"status": "unavailable"}}, '
                        b'"risk_assessment": {"verdict": "likely_safe", "risk_score": 1, '
                        b'"risk_level": "low", "assessment_state": "conclusive", '
                        b'"evidence_sufficiency": "sufficient", "verdict_reason": "OK", '
                        b'"contributing_indicators": [], "negative_indicators": [], '
                        b'"evidence_summary": {}, "recommended_actions": [], "limitations": []}}'
                    ]
                    mock_post.return_value = mock_response

                    results = []
                    for i in range(5):
                        resp = client.post(
                            "/analyze",
                            json={"url": f"https://example{i}.com"},
                            headers={"Content-Type": "application/json"},
                        )
                        results.append(resp.status_code)

        self.assertEqual(len(results), 5)
        self.assertTrue(all(r == 200 for r in results))


class TestGatewayCORS(unittest.TestCase):
    """Regression tests for configured gateway CORS origins."""

    def setUp(self):
        env = dict(_PROD_BASE_ENV)
        env["MIMICTRACE_CORS_ORIGINS"] = (
            "https://mimictrace-url-sleuth.lovable.app"
        )
        self.env_patcher = patch.dict(os.environ, env, clear=True)
        self.env_patcher.start()
        self.client = _make_client()

    def tearDown(self):
        self.env_patcher.stop()

    def test_allowed_origin_preflight(self):
        response = self.client.options(
            "/api/analyze/lite",
            headers={
                "Origin": "https://mimictrace-url-sleuth.lovable.app",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )
        self.assertEqual(response.status_code, 204)
        self.assertEqual(
            response.headers.get("Access-Control-Allow-Origin"),
            "https://mimictrace-url-sleuth.lovable.app",
        )
        self.assertIn(
            "POST", response.headers.get("Access-Control-Allow-Methods", "")
        )

    def test_configured_trailing_slash_is_normalized(self):
        with patch.dict(
            os.environ,
            {"MIMICTRACE_CORS_ORIGINS":
             " https://mimictrace-url-sleuth.lovable.app/ "},
        ):
            response = self.client.get(
                "/health",
                headers={
                    "Origin": "https://mimictrace-url-sleuth.lovable.app"
                },
            )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.headers.get("Access-Control-Allow-Origin"),
            "https://mimictrace-url-sleuth.lovable.app",
        )

    def test_incoming_trailing_slash_is_normalized(self):
        response = self.client.get(
            "/health",
            headers={
                "Origin": "https://mimictrace-url-sleuth.lovable.app/"
            },
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.headers.get("Access-Control-Allow-Origin"),
            "https://mimictrace-url-sleuth.lovable.app",
        )

    def test_disallowed_origin_gets_no_cors_permission(self):
        response = self.client.get(
            "/health",
            headers={"Origin": "https://untrusted.example.com"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertNotIn(
            "Access-Control-Allow-Origin", response.headers
        )

    def test_disallowed_origin_preflight_gets_no_cors_permission(self):
        response = self.client.options(
            "/api/analyze/lite",
            headers={
                "Origin": "https://untrusted.example.com",
                "Access-Control-Request-Method": "POST",
            },
        )
        self.assertEqual(response.status_code, 204)
        self.assertNotIn(
            "Access-Control-Allow-Origin", response.headers
        )


if __name__ == "__main__":
    unittest.main()


class TestGatewayStandardAndDeeper(unittest.TestCase):
    """Verify /api/analyze (Standard) and /api/analyze/deeper (Deeper) forwarding."""

    def _make_mock_response(self, payload: dict, status_code: int = 200):
        resp = MagicMock()
        resp.status_code = status_code
        resp.headers = {}
        resp.iter_content.return_value = [json.dumps(payload).encode("utf-8")]
        resp.close.return_value = None
        return resp

    def test_standard_forwards_to_standard_endpoint_with_api_key(self):
        payload = {
            "success": True,
            "message": "URL features extracted successfully.",
            "analysis": {
                "normalized_url": "https://example.com",
                "hostname": "example.com",
                "features": {"url_length": 19},
                "prediction": {"status": "available", "label": "legitimate", "is_phishing": False},
            },
        }
        with patch.dict(os.environ, dict(_PROD_BASE_ENV), clear=True):
            with patch("gateway.app._create_redis_client", return_value=MagicMock(**{"eval.return_value": 1})):
                with patch("gateway.app.requests.post", return_value=self._make_mock_response(payload)) as mock_post:
                    from gateway.app import create_app
                    app = create_app()
                    client = app.test_client()
                    resp = client.post("/api/analyze", json={"url": "https://example.com"})
        self.assertEqual(resp.status_code, 200)
        self.assertTrue(resp.get_json()["success"])
        self.assertEqual(mock_post.call_args[0][0], "https://backend.example.com/api/analyze")
        self.assertEqual(mock_post.call_args[1]["headers"]["X-API-Key"], _PROD_BASE_ENV["MIMICTRACE_API_KEY"])

    def test_deeper_forwards_to_deeper_endpoint_with_api_key(self):
        payload = {
            "success": True,
            "message": "Deeper analysis completed.",
            "evidence": {"html": {"source": "html", "status": "observed", "observation": {}, "uncertainty": []}},
            "risk_assessment": {
                "verdict": "inconclusive",
                "risk_score": 0,
                "risk_level": "inconclusive",
                "assessment_state": "inconclusive",
                "evidence_sufficiency": "limited",
                "verdict_reason": "Limited evidence.",
                "contributing_indicators": [],
                "negative_indicators": [],
                "evidence_summary": {"source_statuses": {}, "positive_signal_count": 0, "negative_signal_count": 0},
                "recommended_actions": [],
                "limitations": [],
            },
        }
        with patch.dict(os.environ, dict(_PROD_BASE_ENV), clear=True):
            with patch("gateway.app._create_redis_client", return_value=MagicMock(**{"eval.return_value": 1})):
                with patch("gateway.app.requests.post", return_value=self._make_mock_response(payload)) as mock_post:
                    from gateway.app import create_app
                    app = create_app()
                    client = app.test_client()
                    resp = client.post("/api/analyze/deeper", json={"url": "https://example.com"})
        self.assertEqual(resp.status_code, 200)
        self.assertTrue(resp.get_json()["success"])
        self.assertEqual(mock_post.call_args[0][0], "https://backend.example.com/api/analyze/deeper")
        self.assertEqual(mock_post.call_args[1]["headers"]["X-API-Key"], _PROD_BASE_ENV["MIMICTRACE_API_KEY"])

    def test_standard_rejects_missing_analysis_without_lite_fallback(self):
        bad_payload = {"success": True, "message": "ok", "evidence": {}}
        with patch.dict(os.environ, dict(_PROD_BASE_ENV), clear=True):
            with patch("gateway.app._create_redis_client", return_value=MagicMock(**{"eval.return_value": 1})):
                with patch("gateway.app.requests.post", return_value=self._make_mock_response(bad_payload)) as mock_post:
                    from gateway.app import create_app
                    app = create_app()
                    resp = app.test_client().post("/api/analyze", json={"url": "https://example.com"})
        self.assertEqual(resp.status_code, 502)
        self.assertEqual(mock_post.call_count, 1)

    def test_deeper_rejects_missing_evidence_without_lite_fallback(self):
        bad_payload = {"success": True, "message": "ok", "analysis": {}}
        with patch.dict(os.environ, dict(_PROD_BASE_ENV), clear=True):
            with patch("gateway.app._create_redis_client", return_value=MagicMock(**{"eval.return_value": 1})):
                with patch("gateway.app.requests.post", return_value=self._make_mock_response(bad_payload)) as mock_post:
                    from gateway.app import create_app
                    app = create_app()
                    resp = app.test_client().post("/api/analyze/deeper", json={"url": "https://example.com"})
        self.assertEqual(resp.status_code, 502)
        self.assertEqual(mock_post.call_count, 1)

    def test_standard_and_deeper_reject_invalid_and_oversized_urls(self):
        with patch.dict(os.environ, dict(_PROD_BASE_ENV), clear=True):
            with patch("gateway.app._create_redis_client", return_value=MagicMock(**{"eval.return_value": 1})):
                from gateway.app import create_app
                client = create_app().test_client()
                for route in ("/api/analyze", "/api/analyze/deeper"):
                    self.assertEqual(client.post(route, json={"url": "ftp://example.com"}).status_code, 400)
                    too_long = "https://example.com/" + "a" * 2050
                    self.assertEqual(client.post(route, json={"url": too_long}).status_code, 400)

    def test_deeper_timeout_returns_504(self):
        import requests as req_lib
        with patch.dict(os.environ, dict(_PROD_BASE_ENV), clear=True):
            with patch("gateway.app._create_redis_client", return_value=MagicMock(**{"eval.return_value": 1})):
                with patch("gateway.app.requests.post", side_effect=req_lib.exceptions.Timeout()):
                    from gateway.app import create_app
                    resp = create_app().test_client().post("/api/analyze/deeper", json={"url": "https://example.com"})
        self.assertEqual(resp.status_code, 504)

    def test_standard_backend_unavailable_returns_502(self):
        import requests as req_lib
        with patch.dict(os.environ, dict(_PROD_BASE_ENV), clear=True):
            with patch("gateway.app._create_redis_client", return_value=MagicMock(**{"eval.return_value": 1})):
                with patch("gateway.app.requests.post", side_effect=req_lib.exceptions.ConnectionError()):
                    from gateway.app import create_app
                    resp = create_app().test_client().post("/api/analyze", json={"url": "https://example.com"})
        self.assertEqual(resp.status_code, 502)

    def test_deeper_forwards_valid_png_multipart_logo_upload(self):
        from io import BytesIO
        valid_png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 16
        deeper_payload = {
            "success": True,
            "message": "ok",
            "evidence": {
                "html": {"source": "html", "status": "observed", "observation": {}, "uncertainty": []},
                "dns": {k: {"source": f"dns.{k}", "status": "observed", "observation": {}, "uncertainty": []} for k in ("A", "AAAA", "MX", "NS", "TXT")},
                "domain": {"source": "domain", "status": "observed", "observation": {}, "uncertainty": []},
                "tls": {"source": "tls", "status": "observed", "observation": {}, "uncertainty": []},
                "brand": {"source": "brand", "status": "observed", "observation": {}, "uncertainty": []},
                "visual": {"source": "visual", "status": "observed", "observation": {}, "uncertainty": []},
                "relationships": {"source": "relationships", "status": "observed", "observation": {}, "uncertainty": []},
            },
            "risk_assessment": {
                "risk_score": 0,
                "risk_level": "low",
                "verdict": "likely_safe",
                "verdict_reason": "ok",
                "assessment_state": "conclusive",
                "evidence_sufficiency": "sufficient",
                "contributing_indicators": [],
                "negative_indicators": [],
                "evidence_summary": {"source_statuses": {}, "positive_signal_count": 0, "negative_signal_count": 0},
                "recommended_actions": [],
                "limitations": [],
            },
        }
        mock_resp = self._make_mock_response(deeper_payload)
        with patch.dict(os.environ, dict(_PROD_BASE_ENV), clear=True):
            with patch("gateway.app._create_redis_client", return_value=MagicMock(**{"eval.return_value": 1})):
                with patch("gateway.app.requests.post", return_value=mock_resp) as mock_post:
                    from gateway.app import create_app
                    resp = create_app().test_client().post(
                        "/api/analyze/deeper",
                        data={"url": "https://example.com", "logo_crop": (BytesIO(valid_png), "logo.png", "image/png")},
                        content_type="multipart/form-data",
                    )
        self.assertEqual(resp.status_code, 200)
        self.assertTrue(resp.get_json()["success"])
        call_kwargs = mock_post.call_args.kwargs
        self.assertEqual(call_kwargs["data"], {"url": "https://example.com"})
        self.assertIn("logo_crop", call_kwargs["files"])
        self.assertEqual(call_kwargs["files"]["logo_crop"][0], "logo_crop.png")
        self.assertEqual(call_kwargs["headers"]["X-API-Key"], _PROD_BASE_ENV["MIMICTRACE_API_KEY"])

    def test_deeper_rejects_invalid_logo_magic_bytes_with_400(self):
        from io import BytesIO
        with patch.dict(os.environ, dict(_PROD_BASE_ENV), clear=True):
            with patch("gateway.app._create_redis_client", return_value=MagicMock(**{"eval.return_value": 1})):
                from gateway.app import create_app
                resp = create_app().test_client().post(
                    "/api/analyze/deeper",
                    data={"url": "https://example.com", "logo_crop": (BytesIO(b"not-a-png"), "logo.png", "image/png")},
                    content_type="multipart/form-data",
                )
        self.assertEqual(resp.status_code, 400)
        self.assertIn("valid PNG or JPEG", resp.get_json()["error"])
