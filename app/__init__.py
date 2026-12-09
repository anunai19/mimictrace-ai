import os
import threading
import time
from collections import defaultdict, deque
from urllib.parse import urlsplit

from flask import Flask, jsonify, request
from werkzeug.exceptions import RequestEntityTooLarge

from detection.visual_analyzer import MAX_LOGO_IMAGE_BYTES

RATE_LIMIT_WINDOW_SECONDS = 60.0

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
            raise ValueError(
                "MIMICTRACE_CORS_ORIGINS is required in production; "
                "list exact HTTPS frontend origins."
            )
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
    app.config["MAX_CONTENT_LENGTH"] = MAX_LOGO_IMAGE_BYTES + 64 * 1024
    app.config["RATE_LIMIT_PER_MINUTE"] = _rate_limit_from_environment()
    app.config["CORS_ORIGINS"] = _cors_origins()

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

    @app.get("/health")
    def health():
        return jsonify({"status": "ok"}), 200

    @app.errorhandler(RequestEntityTooLarge)
    def handle_request_too_large(_error):
        return jsonify({
            "success": False,
            "error": "Request body exceeds the allowed size.",
        }), 413

    if app.config["RATE_LIMIT_PER_MINUTE"]:
        buckets = defaultdict(deque)
        bucket_lock = threading.Lock()

        @app.before_request
        def enforce_api_rate_limit():
            if not request.path.startswith("/api/"):
                return None

            now = time.monotonic()
            limit = app.config["RATE_LIMIT_PER_MINUTE"]
            client = request.remote_addr or "unknown"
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
