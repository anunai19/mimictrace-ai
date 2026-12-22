import hmac
import os
import threading
import time
from collections import defaultdict, deque
from urllib.parse import urlsplit

from flask import Flask, jsonify, request
from werkzeug.exceptions import RequestEntityTooLarge
from werkzeug.middleware.proxy_fix import ProxyFix

from detection.visual_analyzer import MAX_LOGO_IMAGE_BYTES

RATE_LIMIT_WINDOW_SECONDS = 60.0

API_KEY_HEADER = "X-API-Key"
RATE_LIMIT_KEY_PREFIX = "mimictrace:ratelimit:"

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


def _get_api_key() -> str:
    """Return the configured production API key, or empty string if unset."""
    return os.getenv("MIMICTRACE_API_KEY", "").strip()


def _get_rate_limit_backend() -> str:
    """Return the Redis connection URL for shared rate limiting, or empty string."""
    return os.getenv("MIMICTRACE_RATE_LIMIT_BACKEND", "").strip()


def _get_trusted_proxy_count() -> int:
    """Return the number of trusted reverse proxies.

    Defaults to 0 (no proxy trust, uses remote_addr directly).
    Only integer values >= 0 are accepted; invalid values fall back to 0.
    """
    raw = os.getenv("MIMICTRACE_TRUSTED_PROXIES", "0").strip()
    try:
        value = int(raw)
    except (TypeError, ValueError):
        return 0
    return max(0, value)


def _constant_time_compare(a: str, b: str) -> bool:
    """Constant-time comparison to prevent timing attacks.

    ``hmac.compare_digest`` rejects non-ASCII strings; compare UTF-8 bytes so
    malformed client credentials receive an authentication failure, not a 500.
    """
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
            "The redis package is required for shared rate limiting. "
            "Install it with: pip install redis"
        ) from error
    return redis_lib.from_url(
        backend_url,
        socket_connect_timeout=2,
        socket_timeout=2,
        decode_responses=True,
    )


def _check_redis_rate_limit(
    redis_client, client_id: str, limit: int
) -> tuple[bool, int | None]:
    """Check rate limit using Redis fixed-window counter with atomic Lua script.

    The Lua script atomically increments the counter and sets expiry
    only on first creation, preventing race conditions between INCR
    and EXPIRE.

    Returns (allowed, retry_after_seconds).
    Raises RedisUnavailableError if Redis is unreachable.
    """
    key = f"{RATE_LIMIT_KEY_PREFIX}{client_id}"
    try:
        current = redis_client.eval(
            _RATE_LIMIT_LUA_SCRIPT, 1, key, int(RATE_LIMIT_WINDOW_SECONDS)
        )
        if current > limit:
            ttl = redis_client.ttl(key)
            retry_after = max(ttl, 1) if ttl and ttl > 0 else int(RATE_LIMIT_WINDOW_SECONDS)
            return False, retry_after
        return True, None
    except Exception as error:
        raise RedisUnavailableError(str(error)) from error


CONTENT_SECURITY_POLICY = (
    "default-src 'self'; "
    "script-src 'self' 'unsafe-inline'; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data:; "
    "font-src 'self' data:; "
    "connect-src 'self'; "
    "object-src 'none'; "
    "base-uri 'self'; "
    "frame-ancestors 'none'; "
    "form-action 'self'"
)


DEFAULT_LOCAL_CORS_ORIGINS = (
    "http://127.0.0.1:5000",
    "http://localhost:5000",
    "http://127.0.0.1:3000",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://localhost:5173",
    "http://127.0.0.1:8080",
    "http://localhost:8080",
)

CORS_ALLOWED_METHODS = "GET, POST, OPTIONS"
CORS_ALLOWED_HEADERS = "Content-Type"


def _is_production() -> bool:
    return os.getenv("MIMICTRACE_ENV", "").strip().lower() in {
        "production",
        "prod",
        "online",
    }


def _is_local_hostname(hostname: str) -> bool:
    normalized = (hostname or "").strip().lower().strip("[]").rstrip(".")
    return (
        normalized == "localhost"
        or normalized == "0.0.0.0"
        or normalized == "::1"
        or normalized.startswith("127.")
        or normalized.endswith(".localhost")
    )


def _validated_cors_origin(raw_origin: str, *, production: bool) -> str:
    origin = raw_origin.strip()
    if origin == "*":
        raise ValueError("MIMICTRACE_CORS_ORIGINS must not contain '*'.")

    try:
        parsed = urlsplit(origin)
        hostname = parsed.hostname or ""
        has_credentials = parsed.username is not None or parsed.password is not None
        # Accessing port forces urllib to reject malformed or out-of-range ports.
        parsed.port
    except ValueError as error:
        raise ValueError("A configured CORS origin is not a valid origin.") from error

    if parsed.scheme.lower() not in {"http", "https"} or not parsed.netloc:
        raise ValueError("CORS origins must be absolute HTTP(S) origins.")
    if has_credentials:
        raise ValueError("CORS origins must not contain usernames or passwords.")
    if parsed.path not in {"", "/"} or parsed.query or parsed.fragment:
        raise ValueError("CORS origins must not contain paths, queries, or fragments.")
    if production:
        if parsed.scheme.lower() != "https":
            raise ValueError("Production CORS origins must use HTTPS.")
        if _is_local_hostname(hostname):
            raise ValueError("Production CORS origins must not point to localhost.")

    # Browser Origin headers have no trailing slash. Accept it in configuration
    # only when it denotes the origin root, then match an exact origin later.
    return origin.rstrip("/")


def _cors_origins() -> list[str]:
    raw = os.getenv("MIMICTRACE_CORS_ORIGINS", "").strip()
    production = _is_production()

    if not raw:
        if production:
            # The verified production architecture is Chrome extension ->
            # HTTPS Gateway -> backend. Browser access to this backend is not
            # required, so no CORS origins need to be granted. An explicitly
            # configured allowlist remains supported for optional callers.
            return []
        return list(DEFAULT_LOCAL_CORS_ORIGINS)

    origins: list[str] = []
    for item in raw.split(","):
        if not item.strip():
            continue
        origin = _validated_cors_origin(item, production=production)
        if origin not in origins:
            origins.append(origin)

    if not origins:
        raise ValueError("MIMICTRACE_CORS_ORIGINS did not contain any origins.")
    return origins


def _apply_security_headers(response):
    response.headers.setdefault("Content-Security-Policy", CONTENT_SECURITY_POLICY)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=()",
    )
    return response


def _rate_limit_from_environment() -> int:
    raw = os.getenv("MIMICTRACE_RATE_LIMIT_PER_MINUTE", "0")
    try:
        value = int(raw)
    except (TypeError, ValueError):
        return 0
    return max(0, value)


def create_app():
    app = Flask(__name__)

    # Configure trusted reverse proxies for client IP resolution.
    # Defaults to 0 trusted proxies (remote_addr used directly).
    # Set MIMICTRACE_TRUSTED_PROXIES to the number of trusted proxy hops
    # in front of this app (e.g., 1 for Render, Nginx, Cloudflare).
    num_trusted_proxies = _get_trusted_proxy_count()
    if num_trusted_proxies > 0:
        app.wsgi_app = ProxyFix(
            app.wsgi_app,
            x_for=num_trusted_proxies,
            x_proto=1,
            x_host=1,
        )

    app.config["MAX_CONTENT_LENGTH"] = MAX_LOGO_IMAGE_BYTES + 64 * 1024
    app.config["RATE_LIMIT_PER_MINUTE"] = _rate_limit_from_environment()
    app.config["CORS_ORIGINS"] = _cors_origins()
    app.config["API_KEY"] = _get_api_key()
    app.config["IS_PRODUCTION"] = _is_production()
    app.config["RATE_LIMIT_BACKEND"] = _get_rate_limit_backend()

    if app.config["IS_PRODUCTION"] and not app.config["API_KEY"]:
        raise ValueError(
            "MIMICTRACE_API_KEY is required in production. "
            "Set it to a strong random value (e.g. openssl rand -hex 32)."
        )

    if app.config["IS_PRODUCTION"] and app.config["RATE_LIMIT_PER_MINUTE"] <= 0:
        raise ValueError(
            "MIMICTRACE_RATE_LIMIT_PER_MINUTE must be greater than 0 in "
            "production. Rate limiting is required for production "
            "deployments. Set it to a positive integer (requests/minute)."
        )

    if (
        app.config["IS_PRODUCTION"]
        and app.config["RATE_LIMIT_PER_MINUTE"] > 0
        and not app.config["RATE_LIMIT_BACKEND"]
    ):
        raise ValueError(
            "MIMICTRACE_RATE_LIMIT_BACKEND is required in production "
            "when rate limiting is enabled. Set a Redis connection URL, "
            "e.g. redis://localhost:6379/0."
        )

    app.config["REDIS_CLIENT"] = _create_redis_client(
        app.config["RATE_LIMIT_BACKEND"]
    )

    @app.after_request
    def add_security_headers(response):
        return _apply_security_headers(response)

    @app.after_request
    def add_cors_headers(response):
        origin = request.headers.get("Origin", "").strip()
        normalized_origin = origin.rstrip("/")
        response.vary.add("Origin")

        if normalized_origin and normalized_origin in app.config["CORS_ORIGINS"]:
            response.headers["Access-Control-Allow-Origin"] = origin
            if request.method == "OPTIONS":
                response.headers["Access-Control-Allow-Methods"] = CORS_ALLOWED_METHODS
                response.headers["Access-Control-Allow-Headers"] = CORS_ALLOWED_HEADERS
                response.headers["Access-Control-Max-Age"] = "600"
                response.vary.add("Access-Control-Request-Method")
                response.vary.add("Access-Control-Request-Headers")

        return response

    @app.before_request
    def handle_cors_preflight():
        if request.method == "OPTIONS" and (
            request.path == "/health" or request.path.startswith("/api/")
        ):
            return app.response_class(status=204)
        return None

    @app.before_request
    def enforce_api_authentication():
        """Require API key for analysis endpoints in production.

        GET /health remains publicly accessible.
        Local development (non-production) does not require a key.
        """
        if not app.config["IS_PRODUCTION"]:
            return None

        if request.path == "/health":
            return None

        if request.path.startswith("/api/"):
            configured_key = app.config["API_KEY"]
            provided_key = request.headers.get(API_KEY_HEADER, "")
            if not _constant_time_compare(provided_key, configured_key):
                return jsonify({
                    "success": False,
                    "error": "Unauthorized. Valid API key required.",
                }), 401

        return None

    @app.get("/health")
    def health():
        return jsonify({"status": "ok"}), 200

    @app.errorhandler(RequestEntityTooLarge)
    def handle_request_too_large(_error):
        return jsonify({
            "success": False,
            "error": "Request body exceeds the allowed size.",
        }), 413

    @app.before_request
    def enforce_api_rate_limit():
        """Enforce shared rate limit on /api/* endpoints.

        Uses Redis when configured; fails closed in production if Redis
        is unavailable. Preserves per-worker limiter in development.
        """
        if not request.path.startswith("/api/"):
            return None

        limit = app.config["RATE_LIMIT_PER_MINUTE"]
        if not limit:
            return None

        client = request.remote_addr or "unknown"
        redis_client = app.config["REDIS_CLIENT"]

        if redis_client is not None:
            try:
                allowed, retry_after = _check_redis_rate_limit(
                    redis_client, client, limit
                )
            except RedisUnavailableError:
                if app.config["IS_PRODUCTION"]:
                    return jsonify({
                        "success": False,
                        "error": "Rate limiting service unavailable.",
                    }), 503
                return None

            if not allowed:
                response = jsonify({
                    "success": False,
                    "error": "Too many analysis requests. Try again shortly.",
                })
                response.status_code = 429
                response.headers["Retry-After"] = str(retry_after)
                return response
            return None

        # No Redis backend configured.
        if app.config["IS_PRODUCTION"]:
            # Production without Redis: fail closed.
            return jsonify({
                "success": False,
                "error": "Rate limiting not available.",
            }), 503

        # Development: preserve existing per-worker limiter behavior.
        # Buckets and lock are closure variables so they persist across requests.
        if not hasattr(enforce_api_rate_limit, "_buckets"):
            enforce_api_rate_limit._buckets = defaultdict(deque)
            enforce_api_rate_limit._bucket_lock = threading.Lock()
        buckets = enforce_api_rate_limit._buckets
        bucket_lock = enforce_api_rate_limit._bucket_lock
        now = time.monotonic()
        with bucket_lock:
            hits = buckets[client]
            while hits and now - hits[0] >= RATE_LIMIT_WINDOW_SECONDS:
                hits.popleft()
            if len(hits) >= limit:
                return jsonify({
                    "success": False,
                    "error": "Too many analysis requests. Try again shortly.",
                }), 429
            hits.append(now)
        return None

    from app.routes import main
    app.register_blueprint(main)

    return app
