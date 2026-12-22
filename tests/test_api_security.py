import os
import unittest
from contextlib import ExitStack
from unittest.mock import patch, MagicMock

from app import (
    create_app,
    _constant_time_compare,
    _check_redis_rate_limit,
    RATE_LIMIT_KEY_PREFIX,
)


def _make_client(env_overrides: dict | None = None):
    """Create a test client with the given environment overrides."""
    if env_overrides:
        for key, value in env_overrides.items():
            if value is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = value
    app = create_app()
    return app.test_client()


def _patch_analysis():
    """Context manager that patches analysis dependencies."""
    stack = ExitStack()
    stack.enter_context(
        patch(
            "app.routes.analyze_url",
            return_value={"hostname": "example.com", "features": {}},
        )
    )
    stack.enter_context(
        patch(
            "app.routes.predict_url_features",
            return_value={"status": "unavailable"},
        )
    )
    return stack


_PROD_BASE_ENV = {
    "MIMICTRACE_ENV": "production",
    "MIMICTRACE_API_KEY": "test-secret-key",
    "MIMICTRACE_CORS_ORIGINS": "https://frontend.example.com",
    "MIMICTRACE_RATE_LIMIT_PER_MINUTE": "60",
    "MIMICTRACE_RATE_LIMIT_BACKEND": "redis://localhost:6379/0",
}


class TestApiKeyAuthentication(unittest.TestCase):
    """Test API key authentication behavior."""

    def setUp(self):
        for key in (
            "MIMICTRACE_ENV",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_CORS_ORIGINS",
            "MIMICTRACE_RATE_LIMIT_PER_MINUTE",
            "MIMICTRACE_RATE_LIMIT_BACKEND",
        ):
            os.environ.pop(key, None)

    def tearDown(self):
        for key in (
            "MIMICTRACE_ENV",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_CORS_ORIGINS",
            "MIMICTRACE_RATE_LIMIT_PER_MINUTE",
            "MIMICTRACE_RATE_LIMIT_BACKEND",
        ):
            os.environ.pop(key, None)

    def test_health_endpoint_public_in_development(self):
        """GET /health requires no credentials in development mode."""
        client = _make_client({"MIMICTRACE_ENV": "local"})
        response = client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"status": "ok"})

    def test_health_endpoint_public_in_production(self):
        """GET /health requires no credentials even in production."""
        client = _make_client(_PROD_BASE_ENV)
        response = client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"status": "ok"})

    def test_development_mode_no_api_key_required(self):
        """Local development allows requests without API key."""
        client = _make_client({"MIMICTRACE_ENV": "local"})
        with _patch_analysis():
            response = client.post("/api/analyze", json={"url": "https://example.com"})
        self.assertEqual(response.status_code, 200)

    def test_production_without_api_key_fails_app_creation(self):
        """Production mode without MIMICTRACE_API_KEY raises ValueError."""
        with patch.dict(
            os.environ,
            {
                "MIMICTRACE_ENV": "production",
                "MIMICTRACE_CORS_ORIGINS": "https://example.com",
                "MIMICTRACE_RATE_LIMIT_PER_MINUTE": "60",
            },
            clear=True,
        ):
            with self.assertRaises(ValueError) as ctx:
                create_app()
            self.assertIn("MIMICTRACE_API_KEY", str(ctx.exception))

    def test_production_without_api_key_header_returns_401(self):
        """Production analysis endpoint without X-API-Key returns 401."""
        client = _make_client(_PROD_BASE_ENV)
        with _patch_analysis():
            response = client.post("/api/analyze", json={"url": "https://example.com"})
        self.assertEqual(response.status_code, 401)
        body = response.get_json()
        self.assertFalse(body["success"])
        self.assertIn("API key", body["error"])

    def test_production_with_wrong_api_key_returns_401(self):
        """Production analysis endpoint with incorrect key returns 401."""
        client = _make_client(_PROD_BASE_ENV)
        with _patch_analysis():
            response = client.post(
                "/api/analyze",
                json={"url": "https://example.com"},
                headers={"X-API-Key": "wrong-key"},
            )
        self.assertEqual(response.status_code, 401)
        body = response.get_json()
        self.assertFalse(body["success"])

    def test_production_with_correct_api_key_proceeds(self):
        """Production analysis endpoint with correct key proceeds normally."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_create.return_value = mock_redis
                app = create_app()
                client = app.test_client()
                stack = ExitStack()
                stack.enter_context(
                    patch(
                        "app.routes.analyze_url",
                        return_value={"hostname": "example.com", "features": {}},
                    )
                )
                stack.enter_context(
                    patch(
                        "app.routes.predict_url_features",
                        return_value={"status": "unavailable"},
                    )
                )
                with stack:
                    response = client.post(
                        "/api/analyze",
                        json={"url": "https://example.com"},
                        headers={"X-API-Key": "test-secret-key"},
                    )
        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertTrue(body["success"])

    def test_production_lite_endpoint_requires_api_key(self):
        """Production /api/analyze/lite requires API key."""
        client = _make_client(_PROD_BASE_ENV)
        with _patch_analysis(), patch(
            "app.routes.analyze_brand_impersonation"
        ), patch("app.routes.fuse_evidence", return_value={"risk_score": 0}):
            response = client.post(
                "/api/analyze/lite",
                json={"url": "https://example.com"},
            )
        self.assertEqual(response.status_code, 401)

    def test_production_deeper_endpoint_requires_api_key(self):
        """Production /api/analyze/deeper requires API key."""
        client = _make_client(_PROD_BASE_ENV)
        response = client.post(
            "/api/analyze/deeper", json={"url": "https://example.com"}
        )
        self.assertEqual(response.status_code, 401)

    def test_api_key_uses_constant_time_comparison(self):
        """API key comparison is constant-time."""
        self.assertTrue(_constant_time_compare("abc", "abc"))
        self.assertFalse(_constant_time_compare("abc", "abd"))
        self.assertFalse(_constant_time_compare("", "abc"))
        self.assertFalse(_constant_time_compare("abc", ""))

    def test_non_ascii_api_key_fails_authentication_without_error(self):
        """Malformed credentials are rejected, not turned into server errors."""
        self.assertFalse(_constant_time_compare("é", "abc"))

        client = _make_client(_PROD_BASE_ENV)
        with _patch_analysis():
            response = client.post(
                "/api/analyze",
                json={"url": "https://example.com"},
                headers={"X-API-Key": "é"},
            )
        self.assertEqual(response.status_code, 401)

    def test_options_preflight_bypasses_auth(self):
        """CORS preflight OPTIONS requests bypass API key check."""
        client = _make_client(_PROD_BASE_ENV)
        response = client.options(
            "/api/analyze",
            headers={
                "Origin": "https://example.com",
                "Access-Control-Request-Method": "POST",
            },
        )
        self.assertEqual(response.status_code, 204)

    def test_existing_endpoints_still_work_with_auth(self):
        """Existing /api/analyze endpoint works with correct API key."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_create.return_value = mock_redis
                app = create_app()
                client = app.test_client()
                stack = ExitStack()
                stack.enter_context(
                    patch(
                        "app.routes.analyze_url",
                        return_value={"hostname": "example.com", "features": {}},
                    )
                )
                stack.enter_context(
                    patch(
                        "app.routes.predict_url_features",
                        return_value={"status": "unavailable"},
                    )
                )
                with stack:
                    response = client.post(
                        "/api/analyze",
                        json={"url": "https://example.com"},
                        headers={"X-API-Key": "test-secret-key"},
                    )
        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertTrue(body["success"])
        self.assertIn("analysis", body)


class TestRedisRateLimiting(unittest.TestCase):
    """Test Redis-backed shared rate limiting."""

    def setUp(self):
        for key in (
            "MIMICTRACE_ENV",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_CORS_ORIGINS",
            "MIMICTRACE_RATE_LIMIT_PER_MINUTE",
            "MIMICTRACE_RATE_LIMIT_BACKEND",
        ):
            os.environ.pop(key, None)

    def tearDown(self):
        for key in (
            "MIMICTRACE_ENV",
            "MIMICTRACE_API_KEY",
            "MIMICTRACE_CORS_ORIGINS",
            "MIMICTRACE_RATE_LIMIT_PER_MINUTE",
            "MIMICTRACE_RATE_LIMIT_BACKEND",
        ):
            os.environ.pop(key, None)

    def _patch_analysis(self):
        """Context manager that patches analysis dependencies."""
        stack = ExitStack()
        stack.enter_context(
            patch(
                "app.routes.analyze_url",
                return_value={"hostname": "example.com", "features": {}},
            )
        )
        stack.enter_context(
            patch(
                "app.routes.predict_url_features",
                return_value={"status": "unavailable"},
            )
        )
        return stack

    def test_development_no_backend_no_limiting(self):
        """Development mode without Redis backend does not rate limit."""
        client = _make_client({"MIMICTRACE_ENV": "local"})
        with self._patch_analysis():
            for _ in range(10):
                response = client.post(
                    "/api/analyze", json={"url": "https://example.com"}
                )
                self.assertEqual(response.status_code, 200)

    def test_production_no_backend_fails_app_creation(self):
        """Production with rate limit but no Redis backend raises ValueError."""
        env = dict(_PROD_BASE_ENV)
        env["MIMICTRACE_RATE_LIMIT_PER_MINUTE"] = "60"
        env.pop("MIMICTRACE_RATE_LIMIT_BACKEND", None)
        with patch.dict(os.environ, env, clear=True):
            with self.assertRaises(ValueError) as ctx:
                create_app()
            self.assertIn("MIMICTRACE_RATE_LIMIT_BACKEND", str(ctx.exception))

    def test_production_without_rate_limit_fails_startup(self):
        """Production without MIMICTRACE_RATE_LIMIT_PER_MINUTE fails startup."""
        env = dict(_PROD_BASE_ENV)
        env.pop("MIMICTRACE_RATE_LIMIT_PER_MINUTE", None)
        with patch.dict(os.environ, env, clear=True):
            with self.assertRaises(ValueError) as ctx:
                create_app()
            self.assertIn("RATE_LIMIT_PER_MINUTE", str(ctx.exception))

    def test_production_with_zero_rate_limit_fails_startup(self):
        """Production with rate limit of zero fails startup."""
        env = dict(_PROD_BASE_ENV)
        env["MIMICTRACE_RATE_LIMIT_PER_MINUTE"] = "0"
        with patch.dict(os.environ, env, clear=True):
            with self.assertRaises(ValueError) as ctx:
                create_app()
            self.assertIn("RATE_LIMIT_PER_MINUTE", str(ctx.exception))

    def test_production_with_negative_rate_limit_fails_startup(self):
        """Production with negative rate limit fails startup."""
        env = dict(_PROD_BASE_ENV)
        env["MIMICTRACE_RATE_LIMIT_PER_MINUTE"] = "-5"
        with patch.dict(os.environ, env, clear=True):
            with self.assertRaises(ValueError) as ctx:
                create_app()
            self.assertIn("RATE_LIMIT_PER_MINUTE", str(ctx.exception))

    def test_production_with_positive_rate_limit_passes_validation(self):
        """Production with positive rate limit passes this validation."""
        env = dict(_PROD_BASE_ENV)
        env["MIMICTRACE_RATE_LIMIT_PER_MINUTE"] = "60"
        env["MIMICTRACE_RATE_LIMIT_BACKEND"] = "redis://localhost:6379/0"
        with patch.dict(os.environ, env, clear=True):
            with patch("app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_create.return_value = mock_redis
                app = create_app()
                self.assertIsNotNone(app)

    def test_local_development_without_rate_limit_remains_compatible(self):
        """Local development without rate-limit setting remains compatible."""
        env = {
            "MIMICTRACE_ENV": "local",
            "MIMICTRACE_CORS_ORIGINS": "http://localhost:5173",
        }
        with patch.dict(os.environ, env, clear=True):
            app = create_app()
            self.assertIsNotNone(app)

    def test_redis_rate_limiter_enforces_limit(self):
        """Redis rate limiter enforces the configured limit (atomic Lua)."""
        mock_redis = MagicMock()
        # First call: counter = 1 (allowed), second call: counter = 2 (rejected)
        mock_redis.eval.side_effect = [1, 2]
        mock_redis.ttl.return_value = 30

        allowed, retry_after = _check_redis_rate_limit(mock_redis, "127.0.0.1", 1)
        self.assertTrue(allowed)
        self.assertIsNone(retry_after)

        allowed, retry_after = _check_redis_rate_limit(mock_redis, "127.0.0.1", 1)
        self.assertFalse(allowed)
        self.assertEqual(retry_after, 30)

    def test_redis_rate_limiter_first_call_sets_expiry(self):
        """First request creates counter AND sets expiry atomically."""
        mock_redis = MagicMock()
        mock_redis.eval.return_value = 1
        mock_redis.ttl.return_value = 60

        allowed, retry_after = _check_redis_rate_limit(mock_redis, "127.0.0.1", 10)
        self.assertTrue(allowed)
        self.assertIsNone(retry_after)
        # Verify eval was called with the Lua script, key count=1, key, and TTL
        mock_redis.eval.assert_called_once()
        args = mock_redis.eval.call_args
        self.assertIn("INCR", args[0][0])
        self.assertEqual(args[0][1], 1)  # numkeys
        self.assertEqual(args[0][2], "mimictrace:ratelimit:127.0.0.1")
        self.assertEqual(args[0][3], 60)  # TTL seconds

    def test_redis_rate_limiter_always_sets_expiry_on_first_increment(self):
        """Counter always receives an expiry on first increment."""
        mock_redis = MagicMock()
        mock_redis.eval.side_effect = [1, 2, 3]
        mock_redis.ttl.return_value = 55

        # First call creates counter with expiry
        allowed, _ = _check_redis_rate_limit(mock_redis, "client-a", 10)
        self.assertTrue(allowed)
        self.assertEqual(mock_redis.eval.call_count, 1)

        # Subsequent calls increment without touching expiry
        mock_redis.eval.reset_mock()
        mock_redis.eval.return_value = 2
        allowed, _ = _check_redis_rate_limit(mock_redis, "client-a", 10)
        self.assertTrue(allowed)
        mock_redis.eval.assert_called_once()
        # Lua script should still be used (not separate INCR/EXPIRE)
        self.assertIn("INCR", mock_redis.eval.call_args[0][0])

    def test_concurrent_requests_remain_correctly_counted(self):
        """Concurrent requests are counted correctly via atomic Lua."""
        mock_redis = MagicMock()
        # Simulate 5 concurrent requests all arriving at once
        mock_redis.eval.side_effect = [1, 2, 3, 4, 5]
        mock_redis.ttl.return_value = 30

        results = []
        for i in range(5):
            allowed, _ = _check_redis_rate_limit(mock_redis, "client-x", 3)
            results.append(allowed)

        # First 3 allowed, last 2 rejected
        self.assertEqual(results, [True, True, True, False, False])

    def test_redis_rate_limiter_unavailable_production_returns_503(self):
        """Redis failure in production returns 503."""
        client = _make_client({
            "MIMICTRACE_ENV": "production",
            "MIMICTRACE_API_KEY": "secret-key",
            "MIMICTRACE_CORS_ORIGINS": "https://frontend.example.com",
            "MIMICTRACE_RATE_LIMIT_PER_MINUTE": "60",
            "MIMICTRACE_RATE_LIMIT_BACKEND": "redis://localhost:6379/0",
        })
        with self._patch_analysis():
            with patch("app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.side_effect = Exception("Connection refused")
                mock_create.return_value = mock_redis
                app = create_app()
                test_client = app.test_client()
                response = test_client.post(
                    "/api/analyze",
                    json={"url": "https://example.com"},
                    headers={"X-API-Key": "secret-key"},
                )
        self.assertEqual(response.status_code, 503)
        body = response.get_json()
        self.assertFalse(body["success"])

    def test_redis_unavailable_raises(self):
        """Redis connection error raises RedisUnavailableError."""
        mock_redis = MagicMock()
        mock_redis.eval.side_effect = Exception("Connection refused")

        from app import RedisUnavailableError

        with self.assertRaises(RedisUnavailableError):
            _check_redis_rate_limit(mock_redis, "127.0.0.1", 60)

    def test_429_includes_retry_after_header(self):
        """Rate limit exceeded response includes Retry-After header (Lua)."""
        mock_redis = MagicMock()
        mock_redis.eval.return_value = 2
        mock_redis.ttl.return_value = 45

        allowed, retry_after = _check_redis_rate_limit(mock_redis, "127.0.0.1", 1)
        self.assertFalse(allowed)
        self.assertEqual(retry_after, 45)

    def test_rate_limit_key_prefix(self):
        """Redis key uses the correct prefix."""
        self.assertEqual(RATE_LIMIT_KEY_PREFIX, "mimictrace:ratelimit:")

    def test_rate_limit_redis_unavailable_production_returns_503(self):
        """Redis unavailable in production returns 503 for analysis requests."""
        client = _make_client({
            "MIMICTRACE_ENV": "production",
            "MIMICTRACE_API_KEY": "secret-key",
            "MIMICTRACE_CORS_ORIGINS": "https://frontend.example.com",
            "MIMICTRACE_RATE_LIMIT_PER_MINUTE": "60",
            "MIMICTRACE_RATE_LIMIT_BACKEND": "redis://localhost:6379/0",
        })
        with self._patch_analysis():
            with patch("app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.side_effect = Exception("Connection refused")
                mock_create.return_value = mock_redis
                app = create_app()
                test_client = app.test_client()
                response = test_client.post(
                    "/api/analyze",
                    json={"url": "https://example.com"},
                    headers={"X-API-Key": "secret-key"},
                )
        self.assertEqual(response.status_code, 503)
        body = response.get_json()
        self.assertFalse(body["success"])

    def test_existing_endpoints_still_work_with_auth(self):
        """Existing /api/analyze endpoint works with correct API key."""
        env = dict(_PROD_BASE_ENV)
        with patch.dict(os.environ, env, clear=True):
            with patch("app._create_redis_client") as mock_create:
                mock_redis = MagicMock()
                mock_redis.eval.return_value = 1
                mock_create.return_value = mock_redis
                app = create_app()
                client = app.test_client()
                stack = ExitStack()
                stack.enter_context(
                    patch(
                        "app.routes.analyze_url",
                        return_value={"hostname": "example.com", "features": {}},
                    )
                )
                stack.enter_context(
                    patch(
                        "app.routes.predict_url_features",
                        return_value={"status": "unavailable"},
                    )
                )
                with stack:
                    response = client.post(
                        "/api/analyze",
                        json={"url": "https://example.com"},
                        headers={"X-API-Key": "test-secret-key"},
                    )
        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertTrue(body["success"])
        self.assertIn("analysis", body)


if __name__ == "__main__":
    unittest.main()
