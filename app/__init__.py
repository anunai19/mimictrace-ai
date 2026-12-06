import os
import threading
import time
from collections import defaultdict, deque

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

    @app.after_request
    def add_security_headers(response):
        return _apply_security_headers(response)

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
