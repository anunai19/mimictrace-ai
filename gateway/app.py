"""
MimicTrace AI Gateway — Secure backend proxy for the browser extension.

The gateway receives analysis requests from the browser extension over HTTPS,
validates them, applies rate limiting, and forwards them to the private
MimicTrace backend using a server-side API key.

The gateway NEVER accepts an upstream URL, backend host, backend path, or API
key from the extension request. The backend destination is fixed via the
MIMICTRACE_BACKEND_URL environment variable.

Environment variables:
  MIMICTRACE_BACKEND_URL   Base URL of the private MimicTrace backend (required in production)
  MIMICTRACE_API_KEY       Backend API key (required in production)
  MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE  Requests per minute per client IP (required in production)
  MIMICTRACE_GATEWAY_RATE_LIMIT_BACKEND   Redis connection URL for shared rate limiting (required in production)
  MIMICTRACE_TRUSTED_PROXIES   Number of trusted reverse proxy hops (default: 0)
  GATEWAY_ENV                    "production" to enable production mode
"""

import hmac
import json
import os
import threading
import time
from collections import defaultdict, deque
from urllib.parse import urlsplit

import requests
from flask import Flask, jsonify, request
from werkzeug.exceptions import RequestEntityTooLarge
from werkzeug.middleware.proxy_fix import ProxyFix


# ── Configuration helpers ──────────────────────────────────────────────────

def _get_backend_url() -> str:
    """Return the backend base URL, or empty string if unset."""
    return os.getenv("MIMICTRACE_BACKEND_URL", "").strip().rstrip("/")


def _get_api_key() -> str:
    """Return the backend API key, or empty string if unset."""
    return os.getenv("MIMICTRACE_API_KEY", "").strip()


def _get_rate_limit_per_minute() -> int:
    """Return the per-client-IP rate limit, or 0 if unset."""
    raw = os.getenv("MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE", "0")
    try:
        return max(0, int(raw))
    except (TypeError, ValueError):
        return 0


def _get_rate_limit_backend() -> str:
    """Return the Redis connection URL for shared rate limiting, or empty string."""
    return os.getenv("MIMICTRACE_GATEWAY_RATE_LIMIT_BACKEND", "").strip()


def _get_trusted_proxy_count() -> int:
    """Return the number of trusted reverse proxies (default 0)."""
    raw = os.getenv("MIMICTRACE_TRUSTED_PROXIES", "0").strip()
    try:
        return max(0, int(raw))
    except (TypeError, ValueError):
        return 0


def _is_production() -> bool:
    return os.getenv("GATEWAY_ENV", "").strip().lower() in {
        "production",
        "prod",
        "online",
    }


def _is_local_hostname(hostname: str) -> bool:
    """Return whether a hostname can only address a local machine."""
    normalized = (hostname or "").strip().lower().strip("[]").rstrip(".")
    return (
        normalized == "localhost"
        or normalized == "0.0.0.0"
        or normalized == "::1"
        or normalized.startswith("127.")
        or normalized.endswith(".localhost")
    )


# ── Helpers ────────────────────────────────────────────────────────────────

def _constant_time_compare(a: str, b: str) -> bool:
    """Constant-time comparison to prevent timing attacks."""
    return hmac.compare_digest(a.encode("utf-8"), b.encode("utf-8"))


def _create_redis_client(backend_url: str):
    """Create a Redis client from a connection URL.

    Returns None if no backend URL is configured.
    Raises ValueError if the redis package is not installed.
    """
    if not backend_url:
        return None
    try:
        import redis as redis_lib
    except ImportError as error:
        raise ValueError(
            "The redis package is required for gateway rate limiting. "
            "Install it with: pip install redis"
        ) from error
    return redis_lib.from_url(
        backend_url,
        socket_connect_timeout=2,
        socket_timeout=2,
        decode_responses=True,
    )


def _validate_production_backend_url(backend_url: str) -> None:
    """Reject local, credentialed, or malformed production backend targets."""
    try:
        parsed = urlsplit(backend_url)
        hostname = parsed.hostname or ""
        has_credentials = parsed.username is not None or parsed.password is not None
        parsed.port
    except ValueError as error:
        raise ValueError(
            "MIMICTRACE_BACKEND_URL must be a valid backend origin."
        ) from error

    if parsed.scheme.lower() not in {"http", "https"} or not hostname:
        raise ValueError(
            "MIMICTRACE_BACKEND_URL must be an absolute HTTP(S) backend URL."
        )
    if has_credentials:
        raise ValueError("MIMICTRACE_BACKEND_URL must not contain credentials.")
    if _is_local_hostname(hostname):
        raise ValueError(
            "MIMICTRACE_BACKEND_URL must not point to localhost in production."
        )


MAX_URL_LENGTH = 2048


def _validate_url(url: str) -> tuple[bool, str | None]:
    """Validate that URL is http/https with hostname, no credentials, within length limit.

    Returns (is_valid, error_message_or_None).
    """
    if len(url) > MAX_URL_LENGTH:
        return False, f"URL must be {MAX_URL_LENGTH} characters or fewer."
    try:
        parsed = urlsplit(url)
        if parsed.scheme not in ("http", "https"):
            return False, "URL must use HTTP or HTTPS scheme."
        if not parsed.hostname:
            return False, "URL must include a hostname."
        if parsed.username or parsed.password:
            return False, "URL must not contain credentials."
        return True, None
    except Exception:
        return False, "Invalid URL."


def _get_client_ip() -> str:
    """Return the client IP, respecting trusted proxy configuration."""
    return request.remote_addr or "unknown"


def _check_rate_limit(
    redis_client_instance, client_id: str, limit: int
) -> tuple[bool, int | None]:
    """Check rate limit using Redis fixed-window counter with atomic Lua script.

    The Lua script atomically increments the counter and sets expiry
    only on first creation, preventing race conditions between INCR
    and EXPIRE.

    Returns (allowed, retry_after_seconds).
    Raises RedisUnavailableError if Redis is unreachable.
    """
    key = f"gateway:ratelimit:{client_id}"
    try:
        current = redis_client_instance.eval(
            _RATE_LIMIT_LUA_SCRIPT, 1, key, RATE_LIMIT_WINDOW_SECONDS
        )
        if current > limit:
            ttl = redis_client_instance.ttl(key)
            retry_after = max(ttl, 1) if ttl and ttl > 0 else RATE_LIMIT_WINDOW_SECONDS
            return False, retry_after
        return True, None
    except Exception as error:
        raise RedisUnavailableError(str(error)) from error


def _backend_error_message(data, fallback: str) -> str:
    """Return a bounded, client-safe error message from a backend response."""
    if isinstance(data, dict):
        for key in ("error", "message"):
            value = data.get(key)
            if isinstance(value, str) and value.strip():
                return value.strip()[:500]
    return fallback


def _validate_backend_response(data: dict) -> str | None:
    """Validate the backend /api/analyze/lite response schema.

    Returns None if valid, or an error message string if invalid.
    """
    if not isinstance(data, dict):
        return "Backend response must be a JSON object."

    # Top-level fields
    if "success" not in data or not isinstance(data["success"], bool):
        return "Backend response missing 'success' field."

    if "message" not in data or not isinstance(data["message"], str):
        return "Backend response missing 'message' field."

    if "analysis" not in data or not isinstance(data["analysis"], dict):
        return "Backend response missing 'analysis' object."

    analysis = data["analysis"]
    if "normalized_url" not in analysis or not isinstance(analysis["normalized_url"], str):
        return "Backend response missing 'analysis.normalized_url'."
    if "hostname" not in analysis or not isinstance(analysis["hostname"], str):
        return "Backend response missing 'analysis.hostname'."
    if "features" not in analysis or not isinstance(analysis["features"], dict):
        return "Backend response missing 'analysis.features'."
    if "prediction" not in analysis:
        return "Backend response missing 'analysis.prediction'."

    risk_assessment = data.get("risk_assessment")
    if not isinstance(risk_assessment, dict):
        return "Backend response missing 'risk_assessment' object."

    required_risk_fields = [
        "verdict", "risk_score", "risk_level", "assessment_state",
        "evidence_sufficiency", "verdict_reason", "contributing_indicators",
        "negative_indicators", "evidence_summary", "recommended_actions", "limitations",
    ]
    for field in required_risk_fields:
        if field not in risk_assessment:
            return f"Backend response missing 'risk_assessment.{field}'."

    if isinstance(risk_assessment["risk_score"], bool) or not isinstance(risk_assessment["risk_score"], int):
        return "Backend response 'risk_assessment.risk_score' must be an integer."
    if not isinstance(risk_assessment["verdict"], str):
        return "Backend response 'risk_assessment.verdict' must be a string."
    if not isinstance(risk_assessment["risk_level"], str):
        return "Backend response 'risk_assessment.risk_level' must be a string."
    if not isinstance(risk_assessment["assessment_state"], str):
        return "Backend response 'risk_assessment.assessment_state' must be a string."
    if not isinstance(risk_assessment["evidence_sufficiency"], str):
        return "Backend response 'risk_assessment.evidence_sufficiency' must be a string."
    if not isinstance(risk_assessment["verdict_reason"], str):
        return "Backend response 'risk_assessment.verdict_reason' must be a string."
    if not isinstance(risk_assessment["contributing_indicators"], list):
        return "Backend response 'risk_assessment.contributing_indicators' must be a list."
    if not isinstance(risk_assessment["negative_indicators"], list):
        return "Backend response 'risk_assessment.negative_indicators' must be a list."
    if not isinstance(risk_assessment["evidence_summary"], dict):
        return "Backend response 'risk_assessment.evidence_summary' must be a dict."
    if not isinstance(risk_assessment["recommended_actions"], list):
        return "Backend response 'risk_assessment.recommended_actions' must be a list."
    if not isinstance(risk_assessment["limitations"], list):
        return "Backend response 'risk_assessment.limitations' must be a list."

    return None


# ── Constants ──────────────────────────────────────────────────────────────

RATE_LIMIT_WINDOW_SECONDS = 60
MAX_REQUEST_BODY_SIZE = 8192  # 8 KB — sufficient for { "url": "..." }
MAX_LOGO_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB optional logo crop limit
MAX_MULTIPART_BODY_SIZE = MAX_LOGO_UPLOAD_BYTES + 64 * 1024  # 5 MB + multipart overhead
_ALLOWED_LOGO_MIMES = frozenset({"image/png", "image/jpeg"})
MAX_RESPONSE_BODY_SIZE = 65536  # 64 KB — sufficient for backend Lite/Standard response
MAX_DEEPER_RESPONSE_BODY_SIZE = 524288  # 512 KB — sufficient for Deeper multi-source evidence
REQUEST_TIMEOUT_SECONDS = 10
DEEPER_REQUEST_TIMEOUT_SECONDS = 55  # Aligned below 60s frontend/gunicorn limit
CONNECT_TIMEOUT_SECONDS = 5

LITE_ENDPOINT_PATH = "/api/analyze/lite"
STANDARD_ENDPOINT_PATH = "/api/analyze"
DEEPER_ENDPOINT_PATH = "/api/analyze/deeper"


def _validate_standard_response(data: dict) -> str | None:
    """Validate backend /api/analyze (Standard) response schema."""
    if not isinstance(data, dict):
        return "Backend response must be a JSON object."
    if "success" not in data or not isinstance(data["success"], bool):
        return "Backend response missing 'success' field."
    if "message" not in data or not isinstance(data["message"], str):
        return "Backend response missing 'message' field."
    if "analysis" not in data or not isinstance(data["analysis"], dict):
        return "Backend response missing 'analysis' object."
    analysis = data["analysis"]
    for field in ("normalized_url", "hostname"):
        if field not in analysis or not isinstance(analysis[field], str):
            return f"Backend response missing 'analysis.{field}'."
    if "features" not in analysis or not isinstance(analysis["features"], dict):
        return "Backend response missing 'analysis.features'."
    if "prediction" not in analysis:
        return "Backend response missing 'analysis.prediction'."
    return None


def _validate_deeper_response(data: dict) -> str | None:
    """Validate backend /api/analyze/deeper (Deeper) response schema."""
    if not isinstance(data, dict):
        return "Backend response must be a JSON object."
    if "success" not in data or not isinstance(data["success"], bool):
        return "Backend response missing 'success' field."
    if "message" not in data or not isinstance(data["message"], str):
        return "Backend response missing 'message' field."
    if "evidence" not in data or not isinstance(data["evidence"], dict):
        return "Backend response missing 'evidence' object."
    risk_assessment = data.get("risk_assessment")
    if not isinstance(risk_assessment, dict):
        return "Backend response missing 'risk_assessment' object."
    required_risk_fields = [
        "verdict", "risk_score", "risk_level", "assessment_state",
        "evidence_sufficiency", "verdict_reason", "contributing_indicators",
        "negative_indicators", "evidence_summary", "recommended_actions", "limitations",
    ]
    for field in required_risk_fields:
        if field not in risk_assessment:
            return f"Backend response missing 'risk_assessment.{field}'."
    if isinstance(risk_assessment["risk_score"], bool) or not isinstance(risk_assessment["risk_score"], int):
        return "Backend response 'risk_assessment.risk_score' must be an integer."
    return None

# Lua script for atomic rate-limit counter with expiry.
# Atomically increments the counter and sets expiry only on first creation,
# preventing race conditions between INCR and EXPIRE.
_RATE_LIMIT_LUA_SCRIPT = """
local current = redis.call('INCR', KEYS[1])
if current == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return current
"""


class RedisUnavailableError(Exception):
    """Raised when the Redis rate-limit backend cannot be reached."""
    pass


# ── Flask application factory ──────────────────────────────────────────────

def create_app():
    app = Flask(__name__)

    # Read configuration from environment
    backend_url = _get_backend_url()
    api_key = _get_api_key()
    rate_limit_per_minute = _get_rate_limit_per_minute()
    rate_limit_backend = _get_rate_limit_backend()
    num_trusted_proxies = _get_trusted_proxy_count()
    is_production = _is_production()

    # Production safety checks
    if is_production:
        if not backend_url:
            raise ValueError(
                "MIMICTRACE_BACKEND_URL is required in production. "
                "Set it to the private backend HTTP(S) origin."
            )
        _validate_production_backend_url(backend_url)
        if not api_key:
            raise ValueError(
                "MIMICTRACE_API_KEY is required in production. "
                "Set it to a strong random value (e.g. openssl rand -hex 32)."
            )
        if rate_limit_per_minute <= 0:
            raise ValueError(
                "MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE must be greater than 0 in "
                "production. Rate limiting is required for production deployments."
            )
        if not rate_limit_backend:
            raise ValueError(
                "MIMICTRACE_GATEWAY_RATE_LIMIT_BACKEND is required in production "
                "when rate limiting is enabled. Set a Redis connection URL, "
                "e.g. redis://localhost:6379/0."
            )

    # Configure trusted reverse proxies for client IP resolution.
    # Defaults to 0 trusted proxies (remote_addr used directly).
    # Set MIMICTRACE_TRUSTED_PROXIES to the number of trusted proxy hops
    # in front of this app (e.g., 1 for Render, Nginx, Cloudflare).
    if num_trusted_proxies > 0:
        app.wsgi_app = ProxyFix(
            app.wsgi_app,
            x_for=num_trusted_proxies,
            x_proto=1,
            x_host=1,
        )

    # Request body size limit (8 KB — sufficient for { "url": "..." })
    app.config["MAX_CONTENT_LENGTH"] = MAX_MULTIPART_BODY_SIZE

    @app.before_request
    def _enforce_json_body_limit():
        is_deeper_multipart = (
            request.path == DEEPER_ENDPOINT_PATH
            and request.method == "POST"
            and (request.mimetype or "").startswith("multipart/")
        )
        if not is_deeper_multipart and (request.content_length or 0) > MAX_REQUEST_BODY_SIZE:
            return jsonify({
                "success": False,
                "error": "Request body too large."
            }), 413

    # Store configuration in app config
    app.config["BACKEND_URL"] = backend_url
    app.config["API_KEY"] = api_key
    app.config["RATE_LIMIT_PER_MINUTE"] = rate_limit_per_minute
    app.config["IS_PRODUCTION"] = is_production
    app.config["RATE_LIMIT_BACKEND"] = rate_limit_backend

    # Create Redis client for shared rate limiting
    app.config["REDIS_CLIENT"] = _create_redis_client(rate_limit_backend)

    @app.after_request
    def add_security_headers(response):
        # CORS headers
        origin = request.headers.get("Origin")
        normalized_origin = origin.strip().rstrip("/") if origin else None

        # Normalize configured origins to avoid trailing-slash mismatches.
        raw = os.getenv("MIMICTRACE_CORS_ORIGINS", "").strip()
        cors_origins = [
            value.strip().rstrip("/")
            for value in raw.split(",")
            if value.strip()
        ]

        origin_allowed = bool(
            normalized_origin and normalized_origin in cors_origins
        )

        if request.method == "OPTIONS":
            response.status_code = 204
            if origin_allowed:
                response.headers["Access-Control-Allow-Origin"] = normalized_origin
                response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
                response.headers["Access-Control-Allow-Headers"] = "Content-Type"
                response.headers["Vary"] = "Origin"
            else:
                response.headers.pop("Access-Control-Allow-Origin", None)
                response.headers.pop("Access-Control-Allow-Methods", None)
                response.headers.pop("Access-Control-Allow-Headers", None)
                response.headers.pop("Vary", None)
        else:
            if origin_allowed:
                response.headers.setdefault(
                    "Access-Control-Allow-Origin", normalized_origin
                )
                response.headers["Vary"] = "Origin"
            else:
                response.headers.pop("Access-Control-Allow-Origin", None)
                response.headers.pop("Vary", None)

        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        return response

    @app.route("/health", methods=["GET"])
    def health():
        return jsonify({"status": "ok"}), 200

    @app.errorhandler(RequestEntityTooLarge)
    def handle_request_too_large(_error):
        return jsonify({
            "success": False,
            "error": "Request body exceeds the allowed size.",
        }), 413

    @app.route("/analyze", methods=["POST"])
    def analyze():
        """Proxy analysis requests to the MimicTrace backend.

        The extension sends { "url": "..." } and the gateway forwards it to
        the configured backend URL with the server-side API key.

        The gateway NEVER accepts an upstream URL, backend host, backend path,
        or API key from the extension request. The backend destination is
        fixed via the MIMICTRACE_BACKEND_URL environment variable.
        """
        # Content type check
        if not request.is_json:
            return jsonify({
                "success": False,
                "error": "Request body must be valid JSON."
            }), 400

        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({
                "success": False,
                "error": "Request body must be a JSON object."
            }), 400

        if "url" not in data:
            return jsonify({
                "success": False,
                "error": "A URL is required."
            }), 400

        url = data["url"]
        if not isinstance(url, str):
            return jsonify({
                "success": False,
                "error": "The URL must be a string."
            }), 400

        if not url.strip():
            return jsonify({
                "success": False,
                "error": "Please enter a URL."
            }), 400

        # Validate URL scheme and structure
        is_valid, error_msg = _validate_url(url.strip())
        if not is_valid:
            return jsonify({"success": False, "error": error_msg}), 400

        # Rate limiting
        limit = app.config["RATE_LIMIT_PER_MINUTE"]
        if limit > 0:
            client_id = _get_client_ip()
            redis_client_instance = app.config["REDIS_CLIENT"]

            if redis_client_instance is not None:
                try:
                    allowed, retry_after = _check_rate_limit(
                        redis_client_instance, client_id, limit
                    )
                    if not allowed:
                        return jsonify({
                            "success": False,
                            "error": "Too many requests. Try again shortly."
                        }), 429, {"Retry-After": str(retry_after)}
                except RedisUnavailableError:
                    if app.config["IS_PRODUCTION"]:
                        return jsonify({
                            "success": False,
                            "error": "Rate limiting service unavailable."
                        }), 503
                    # Development: fail open
                    pass
            else:
                if app.config["IS_PRODUCTION"]:
                    return jsonify({
                        "success": False,
                        "error": "Rate limiting not available."
                    }), 503

        # Call the backend — never forward the URL as a proxy target.
        # The backend URL is fixed via MIMICTRACE_BACKEND_URL.
        try:
            backend_response = requests.post(
                f"{app.config['BACKEND_URL']}{LITE_ENDPOINT_PATH}",
                json={"url": url.strip()},
                headers={
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "X-API-Key": app.config["API_KEY"],
                },
                timeout=(CONNECT_TIMEOUT_SECONDS, REQUEST_TIMEOUT_SECONDS),
                stream=True,
            )
        except requests.exceptions.Timeout:
            return jsonify({
                "success": False,
                "error": "Backend request timed out."
            }), 504
        except requests.exceptions.ConnectionError:
            return jsonify({
                "success": False,
                "error": "Backend unavailable."
            }), 502
        except requests.exceptions.RequestException:
            return jsonify({
                "success": False,
                "error": "Backend request failed."
            }), 502

        # Read response body in chunks with size limit to prevent
        # unbounded memory growth from a malicious or broken backend.
        body_chunks = []
        total_size = 0
        try:
            for chunk in backend_response.iter_content(chunk_size=8192):
                total_size += len(chunk)
                if total_size > MAX_RESPONSE_BODY_SIZE:
                    backend_response.close()
                    return jsonify({
                        "success": False,
                        "error": "Backend response too large."
                    }), 502
                body_chunks.append(chunk)
            backend_response.close()
            body = b"".join(body_chunks)
        except Exception:
            backend_response.close()
            return jsonify({
                "success": False,
                "error": "Backend request failed."
            }), 502

        status_code = backend_response.status_code
        is_success_status = isinstance(status_code, int) and 200 <= status_code < 300
        error_status = status_code if isinstance(status_code, int) and 400 <= status_code < 600 else 502
        fallback = f"Backend returned HTTP {status_code}." if status_code else "Backend returned an error."

        # Error responses from the private backend have a smaller, separate
        # schema ({success: false, error}); never require a success envelope.
        try:
            backend_data = json.loads(body)
        except (ValueError, TypeError):
            if not is_success_status:
                return jsonify({
                    "success": False,
                    "error": _backend_error_message(None, fallback),
                }), error_status
            return jsonify({
                "success": False,
                "error": "Backend returned invalid response."
            }), 502

        if not isinstance(backend_data, dict):
            if not is_success_status:
                return jsonify({
                    "success": False,
                    "error": fallback,
                }), error_status
            return jsonify({
                "success": False,
                "error": "Backend returned invalid response format."
            }), 502

        if not is_success_status:
            error_message = _backend_error_message(backend_data, fallback)
            configured_key = app.config.get("API_KEY", "")
            if configured_key and configured_key in error_message:
                error_message = fallback
            response = jsonify({
                "success": False,
                "error": error_message,
            })
            response.status_code = error_status
            retry_after = backend_response.headers.get("Retry-After", "")
            if str(retry_after).isdigit():
                response.headers["Retry-After"] = str(retry_after)
            return response

        if backend_data.get("success") is not True:
            error_message = _backend_error_message(
                backend_data, "Backend reported an unsuccessful analysis."
            )
            configured_key = app.config.get("API_KEY", "")
            if configured_key and configured_key in error_message:
                error_message = "Backend reported an unsuccessful analysis."
            return jsonify({
                "success": False,
                "error": error_message,
            }), 502

        # Validate backend success response schema
        validation_error = _validate_backend_response(backend_data)
        if validation_error:
            return jsonify({
                "success": False,
                "error": validation_error,
            }), 502

        # Successful responses are already in the extension-compatible shape.
        return jsonify(backend_data), status_code

    @app.route("/api/analyze/lite", methods=["POST"])
    def analyze_lite():
        """Proxy lightweight analysis requests to the MimicTrace backend.

        The extension sends { "url": "..." } and the gateway forwards it to
        the configured backend URL with the server-side API key.

        The gateway NEVER accepts an upstream URL, backend host, backend path,
        or API key from the extension request. The backend destination is
        fixed via the MIMICTRACE_BACKEND_URL environment variable.
        """
        # Content type check
        if not request.is_json:
            return jsonify({
                "success": False,
                "error": "Request body must be valid JSON."
            }), 400

        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({
                "success": False,
                "error": "Request body must be a JSON object."
            }), 400

        if "url" not in data:
            return jsonify({
                "success": False,
                "error": "A URL is required."
            }), 400

        url = data["url"]
        if not isinstance(url, str):
            return jsonify({
                "success": False,
                "error": "The URL must be a string."
            }), 400

        if not url.strip():
            return jsonify({
                "success": False,
                "error": "Please enter a URL."
            }), 400

        # Validate URL scheme and structure
        is_valid, error_msg = _validate_url(url.strip())
        if not is_valid:
            return jsonify({"success": False, "error": error_msg}), 400

        # Rate limiting
        limit = app.config["RATE_LIMIT_PER_MINUTE"]
        if limit > 0:
            client_id = _get_client_ip()
            redis_client_instance = app.config["REDIS_CLIENT"]

            if redis_client_instance is not None:
                try:
                    allowed, retry_after = _check_rate_limit(
                        redis_client_instance, client_id, limit
                    )
                    if not allowed:
                        return jsonify({
                            "success": False,
                            "error": "Too many requests. Try again shortly."
                        }), 429, {"Retry-After": str(retry_after)}
                except RedisUnavailableError:
                    if app.config["IS_PRODUCTION"]:
                        return jsonify({
                            "success": False,
                            "error": "Rate limiting service unavailable."
                        }), 503
                    # Development: fail open
                    pass
            else:
                if app.config["IS_PRODUCTION"]:
                    return jsonify({
                        "success": False,
                        "error": "Rate limiting not available."
                    }), 503

        # Call the backend — never forward the URL as a proxy target.
        # The backend URL is fixed via MIMICTRACE_BACKEND_URL.
        try:
            backend_response = requests.post(
                f"{app.config['BACKEND_URL']}{LITE_ENDPOINT_PATH}",
                json={"url": url.strip()},
                headers={
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "X-API-Key": app.config["API_KEY"],
                },
                timeout=(CONNECT_TIMEOUT_SECONDS, REQUEST_TIMEOUT_SECONDS),
                stream=True,
            )
        except requests.exceptions.Timeout:
            return jsonify({
                "success": False,
                "error": "Backend request timed out."
            }), 504
        except requests.exceptions.ConnectionError:
            return jsonify({
                "success": False,
                "error": "Backend unavailable."
            }), 502
        except requests.exceptions.RequestException:
            return jsonify({
                "success": False,
                "error": "Backend request failed."
            }), 502

        # Read response body in chunks with size limit to prevent
        # unbounded memory growth from a malicious or broken backend.
        body_chunks = []
        total_size = 0
        try:
            for chunk in backend_response.iter_content(chunk_size=8192):
                total_size += len(chunk)
                if total_size > MAX_RESPONSE_BODY_SIZE:
                    backend_response.close()
                    return jsonify({
                        "success": False,
                        "error": "Backend response too large."
                    }), 502
                body_chunks.append(chunk)
            backend_response.close()
            body = b"".join(body_chunks)
        except Exception:
            backend_response.close()
            return jsonify({
                "success": False,
                "error": "Backend request failed."
            }), 502

        status_code = backend_response.status_code
        is_success_status = isinstance(status_code, int) and 200 <= status_code < 300
        error_status = status_code if isinstance(status_code, int) and 400 <= status_code < 600 else 502
        fallback = f"Backend returned HTTP {status_code}." if status_code else "Backend returned an error."

        # Error responses from the private backend have a smaller, separate
        # schema ({success: false, error}); never require a success envelope.
        try:
            backend_data = json.loads(body)
        except (ValueError, TypeError):
            if not is_success_status:
                return jsonify({
                    "success": False,
                    "error": _backend_error_message(None, fallback),
                }), error_status
            return jsonify({
                "success": False,
                "error": "Backend returned invalid response."
            }), 502

        if not isinstance(backend_data, dict):
            if not is_success_status:
                return jsonify({
                    "success": False,
                    "error": fallback,
                }), error_status
            return jsonify({
                "success": False,
                "error": "Backend returned invalid response format."
            }), 502

        if not is_success_status:
            error_message = _backend_error_message(backend_data, fallback)
            configured_key = app.config.get("API_KEY", "")
            if configured_key and configured_key in error_message:
                error_message = fallback
            response = jsonify({
                "success": False,
                "error": error_message,
            })
            response.status_code = error_status
            retry_after = backend_response.headers.get("Retry-After", "")
            if str(retry_after).isdigit():
                response.headers["Retry-After"] = str(retry_after)
            return response

        if backend_data.get("success") is not True:
            error_message = _backend_error_message(
                backend_data, "Backend reported an unsuccessful analysis."
            )
            configured_key = app.config.get("API_KEY", "")
            if configured_key and configured_key in error_message:
                error_message = "Backend reported an unsuccessful analysis."
            return jsonify({
                "success": False,
                "error": error_message,
            }), 502

        # Validate backend success response schema
        validation_error = _validate_backend_response(backend_data)
        if validation_error:
            return jsonify({
                "success": False,
                "error": validation_error,
            }), 502

        # Successful responses are already in the extension-compatible shape.
        return jsonify(backend_data), status_code

    def _forward_json_analysis(
        endpoint_path: str,
        validator,
        timeout_seconds: int = REQUEST_TIMEOUT_SECONDS,
        max_response_bytes: int = MAX_RESPONSE_BODY_SIZE,
    ):
        """Validate request, enforce rate limit, and forward JSON {url} to backend."""
        if not request.is_json:
            return jsonify({
                "success": False,
                "error": "Request body must be valid JSON."
            }), 400

        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({
                "success": False,
                "error": "Request body must be a JSON object."
            }), 400

        if "url" not in data:
            return jsonify({
                "success": False,
                "error": "A URL is required."
            }), 400

        url = data["url"]
        if not isinstance(url, str):
            return jsonify({
                "success": False,
                "error": "The URL must be a string."
            }), 400

        if not url.strip():
            return jsonify({
                "success": False,
                "error": "Please enter a URL."
            }), 400

        is_valid, error_msg = _validate_url(url.strip())
        if not is_valid:
            return jsonify({"success": False, "error": error_msg}), 400

        limit = app.config["RATE_LIMIT_PER_MINUTE"]
        if limit > 0:
            client_id = _get_client_ip()
            redis_client_instance = app.config["REDIS_CLIENT"]
            if redis_client_instance is not None:
                try:
                    allowed, retry_after = _check_rate_limit(
                        redis_client_instance, client_id, limit
                    )
                    if not allowed:
                        return jsonify({
                            "success": False,
                            "error": "Too many requests. Try again shortly."
                        }), 429, {"Retry-After": str(retry_after)}
                except RedisUnavailableError:
                    if app.config["IS_PRODUCTION"]:
                        return jsonify({
                            "success": False,
                            "error": "Rate limiting service unavailable."
                        }), 503
            elif app.config["IS_PRODUCTION"]:
                return jsonify({
                    "success": False,
                    "error": "Rate limiting not available."
                }), 503

        try:
            backend_response = requests.post(
                f"{app.config['BACKEND_URL']}{endpoint_path}",
                json={"url": url.strip()},
                headers={
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "X-API-Key": app.config["API_KEY"],
                },
                timeout=(CONNECT_TIMEOUT_SECONDS, timeout_seconds),
                stream=True,
            )
        except requests.exceptions.Timeout:
            return jsonify({
                "success": False,
                "error": "Backend request timed out."
            }), 504
        except requests.exceptions.ConnectionError:
            return jsonify({
                "success": False,
                "error": "Backend unavailable."
            }), 502
        except requests.exceptions.RequestException:
            return jsonify({
                "success": False,
                "error": "Backend request failed."
            }), 502

        body_chunks = []
        total_size = 0
        try:
            for chunk in backend_response.iter_content(chunk_size=8192):
                total_size += len(chunk)
                if total_size > max_response_bytes:
                    backend_response.close()
                    return jsonify({
                        "success": False,
                        "error": "Backend response too large."
                    }), 502
                body_chunks.append(chunk)
            backend_response.close()
            body = b"".join(body_chunks)
        except Exception:
            backend_response.close()
            return jsonify({
                "success": False,
                "error": "Backend request failed."
            }), 502

        status_code = backend_response.status_code
        is_success_status = isinstance(status_code, int) and 200 <= status_code < 300
        error_status = status_code if isinstance(status_code, int) and 400 <= status_code < 600 else 502
        fallback = f"Backend returned HTTP {status_code}." if status_code else "Backend returned an error."

        try:
            backend_data = json.loads(body)
        except (ValueError, TypeError):
            if not is_success_status:
                return jsonify({
                    "success": False,
                    "error": _backend_error_message(None, fallback),
                }), error_status
            return jsonify({
                "success": False,
                "error": "Backend returned invalid response."
            }), 502

        if not isinstance(backend_data, dict):
            if not is_success_status:
                return jsonify({"success": False, "error": fallback}), error_status
            return jsonify({
                "success": False,
                "error": "Backend returned invalid response format."
            }), 502

        if not is_success_status:
            error_message = _backend_error_message(backend_data, fallback)
            configured_key = app.config.get("API_KEY", "")
            if configured_key and configured_key in error_message:
                error_message = fallback
            response = jsonify({"success": False, "error": error_message})
            response.status_code = error_status
            retry_after = backend_response.headers.get("Retry-After", "")
            if str(retry_after).isdigit():
                response.headers["Retry-After"] = str(retry_after)
            return response

        if backend_data.get("success") is not True:
            error_message = _backend_error_message(
                backend_data, "Backend reported an unsuccessful analysis."
            )
            configured_key = app.config.get("API_KEY", "")
            if configured_key and configured_key in error_message:
                error_message = "Backend reported an unsuccessful analysis."
            return jsonify({"success": False, "error": error_message}), 502

        validation_error = validator(backend_data)
        if validation_error:
            return jsonify({"success": False, "error": validation_error}), 502

        return jsonify(backend_data), status_code

    @app.route("/api/analyze", methods=["POST"])
    def analyze_standard():
        """Proxy Standard URL analysis requests to backend /api/analyze."""
        return _forward_json_analysis(
            STANDARD_ENDPOINT_PATH,
            _validate_standard_response,
            timeout_seconds=REQUEST_TIMEOUT_SECONDS,
            max_response_bytes=MAX_RESPONSE_BODY_SIZE,
        )

    def _validate_logo_upload(upload):
        mimetype = (upload.mimetype or "").lower()
        if mimetype not in _ALLOWED_LOGO_MIMES:
            return None, "Choose a PNG or JPEG logo crop."
        data = upload.read(MAX_LOGO_UPLOAD_BYTES + 1)
        if not data:
            return None, "Choose a non-empty logo crop."
        if len(data) > MAX_LOGO_UPLOAD_BYTES:
            return None, "Logo crop must be 5 MB or smaller."
        is_png = mimetype == "image/png" and data.startswith(b"\x89PNG\r\n\x1a\n")
        is_jpeg = mimetype == "image/jpeg" and data.startswith(b"\xff\xd8\xff")
        if not (is_png or is_jpeg):
            return None, "Uploaded logo crop does not match a valid PNG or JPEG image."
        safe_name = "logo_crop.png" if is_png else "logo_crop.jpg"
        return (safe_name, data, mimetype), None

    def _forward_deeper_multipart():
        form = request.form
        multipart_files = request.files
        if set(form.keys()) != {"url"} or len(form.getlist("url")) != 1:
            return jsonify({
                "success": False,
                "error": "Multipart requests must contain one URL and one optional logo crop."
            }), 400
        file_keys = set(multipart_files.keys())
        uploads = multipart_files.getlist("logo_crop")
        if file_keys - {"logo_crop"} or len(uploads) > 1:
            return jsonify({
                "success": False,
                "error": "Upload at most one optional logo crop."
            }), 400

        url = form.get("url")
        if not isinstance(url, str) or not url.strip():
            return jsonify({"success": False, "error": "Please enter a URL."}), 400

        is_valid, error_msg = _validate_url(url.strip())
        if not is_valid:
            return jsonify({"success": False, "error": error_msg}), 400

        files_payload = None
        if uploads:
            logo_tuple, logo_err = _validate_logo_upload(uploads[0])
            if logo_err:
                return jsonify({"success": False, "error": logo_err}), 400
            files_payload = {"logo_crop": logo_tuple}

        limit = app.config["RATE_LIMIT_PER_MINUTE"]
        if limit > 0:
            client_id = _get_client_ip()
            redis_client_instance = app.config["REDIS_CLIENT"]
            if redis_client_instance is not None:
                try:
                    allowed, retry_after = _check_rate_limit(
                        redis_client_instance, client_id, limit
                    )
                    if not allowed:
                        return jsonify({
                            "success": False,
                            "error": "Too many requests. Try again shortly."
                        }), 429, {"Retry-After": str(retry_after)}
                except RedisUnavailableError:
                    if app.config["IS_PRODUCTION"]:
                        return jsonify({
                            "success": False,
                            "error": "Rate limiting service unavailable."
                        }), 503
            elif app.config["IS_PRODUCTION"]:
                return jsonify({
                    "success": False,
                    "error": "Rate limiting not available."
                }), 503

        try:
            backend_response = requests.post(
                f"{app.config['BACKEND_URL']}{DEEPER_ENDPOINT_PATH}",
                data={"url": url.strip()},
                files=files_payload,
                headers={
                    "Accept": "application/json",
                    "X-API-Key": app.config["API_KEY"],
                },
                timeout=(CONNECT_TIMEOUT_SECONDS, DEEPER_REQUEST_TIMEOUT_SECONDS),
                stream=True,
            )
        except requests.exceptions.Timeout:
            return jsonify({
                "success": False,
                "error": "Backend request timed out."
            }), 504
        except requests.exceptions.ConnectionError:
            return jsonify({
                "success": False,
                "error": "Backend unavailable."
            }), 502
        except requests.exceptions.RequestException:
            return jsonify({
                "success": False,
                "error": "Backend request failed."
            }), 502

        body_chunks = []
        total_size = 0
        try:
            for chunk in backend_response.iter_content(chunk_size=8192):
                total_size += len(chunk)
                if total_size > MAX_DEEPER_RESPONSE_BODY_SIZE:
                    backend_response.close()
                    return jsonify({
                        "success": False,
                        "error": "Backend response too large."
                    }), 502
                body_chunks.append(chunk)
            backend_response.close()
            body = b"".join(body_chunks)
        except Exception:
            backend_response.close()
            return jsonify({
                "success": False,
                "error": "Backend request failed."
            }), 502

        status_code = backend_response.status_code
        is_success_status = isinstance(status_code, int) and 200 <= status_code < 300
        error_status = status_code if isinstance(status_code, int) and 400 <= status_code < 600 else 502
        fallback = f"Backend returned HTTP {status_code}." if status_code else "Backend returned an error."

        try:
            backend_data = json.loads(body)
        except (ValueError, TypeError):
            if not is_success_status:
                return jsonify({
                    "success": False,
                    "error": _backend_error_message(None, fallback),
                }), error_status
            return jsonify({
                "success": False,
                "error": "Backend returned invalid response."
            }), 502

        if not isinstance(backend_data, dict):
            if not is_success_status:
                return jsonify({"success": False, "error": fallback}), error_status
            return jsonify({
                "success": False,
                "error": "Backend returned invalid response format."
            }), 502

        if not is_success_status:
            error_message = _backend_error_message(backend_data, fallback)
            configured_key = app.config.get("API_KEY", "")
            if configured_key and configured_key in error_message:
                error_message = fallback
            response = jsonify({"success": False, "error": error_message})
            response.status_code = error_status
            retry_after = backend_response.headers.get("Retry-After", "")
            if str(retry_after).isdigit():
                response.headers["Retry-After"] = str(retry_after)
            return response

        if backend_data.get("success") is not True:
            error_message = _backend_error_message(
                backend_data, "Backend reported an unsuccessful analysis."
            )
            configured_key = app.config.get("API_KEY", "")
            if configured_key and configured_key in error_message:
                error_message = "Backend reported an unsuccessful analysis."
            return jsonify({"success": False, "error": error_message}), 502

        validation_error = _validate_deeper_response(backend_data)
        if validation_error:
            return jsonify({"success": False, "error": validation_error}), 502

        return jsonify(backend_data), status_code

    @app.route("/api/analyze/deeper", methods=["POST"])
    def analyze_deeper():
        """Proxy Deeper multi-source analysis requests to backend /api/analyze/deeper."""
        if request.mimetype and request.mimetype.startswith("multipart/"):
            return _forward_deeper_multipart()
        return _forward_json_analysis(
            DEEPER_ENDPOINT_PATH,
            _validate_deeper_response,
            timeout_seconds=DEEPER_REQUEST_TIMEOUT_SECONDS,
            max_response_bytes=MAX_DEEPER_RESPONSE_BODY_SIZE,
        )

    return app


# ── Module-level app for WSGI servers (gunicorn) ──────────────────────────

app = create_app()


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8000, debug=False)