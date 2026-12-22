import pytest

from app import create_app


LOVABLE_PREVIEW_ORIGIN = (
    "https://id-preview--dbb5c28a-74de-45c8-8ff1-8580eeb71ede.lovable.app"
)


def make_client(monkeypatch, *, origins=None, production=False):
    monkeypatch.delenv("MIMICTRACE_CORS_ORIGINS", raising=False)
    monkeypatch.delenv("MIMICTRACE_ENV", raising=False)
    monkeypatch.delenv("MIMICTRACE_API_KEY", raising=False)
    monkeypatch.delenv("MIMICTRACE_RATE_LIMIT_PER_MINUTE", raising=False)
    monkeypatch.delenv("MIMICTRACE_RATE_LIMIT_BACKEND", raising=False)
    if origins is not None:
        monkeypatch.setenv("MIMICTRACE_CORS_ORIGINS", origins)
    if production:
        monkeypatch.setenv("MIMICTRACE_ENV", "production")
        monkeypatch.setenv("MIMICTRACE_API_KEY", "test-cors-key")
        monkeypatch.setenv("MIMICTRACE_RATE_LIMIT_PER_MINUTE", "60")
        monkeypatch.setenv("MIMICTRACE_RATE_LIMIT_BACKEND", "redis://localhost:6379/0")
    app = create_app()
    app.testing = True
    return app.test_client()


def test_local_cors_preflight_allows_content_type_from_known_vite_origin(monkeypatch):
    client = make_client(monkeypatch)

    response = client.options(
        "/api/analyze",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )

    assert response.status_code == 204
    assert response.headers["Access-Control-Allow-Origin"] == "http://localhost:5173"
    assert response.headers["Access-Control-Allow-Methods"] == "GET, POST, OPTIONS"
    assert response.headers["Access-Control-Allow-Headers"] == "Content-Type"
    assert "Origin" in response.headers["Vary"]
    assert "Access-Credentials" not in response.headers
    assert "Access-Control-Allow-Credentials" not in response.headers


def test_health_get_includes_cors_header_only_for_an_allowed_origin(monkeypatch):
    client = make_client(monkeypatch)

    allowed = client.get("/health", headers={"Origin": "http://127.0.0.1:5173"})
    disallowed = client.get("/health", headers={"Origin": "https://evil.example"})

    assert allowed.status_code == 200
    assert allowed.get_json() == {"status": "ok"}
    assert allowed.headers["Access-Control-Allow-Origin"] == "http://127.0.0.1:5173"
    assert disallowed.status_code == 200
    assert "Access-Control-Allow-Origin" not in disallowed.headers


def test_disallowed_preflight_does_not_grant_cors(monkeypatch):
    client = make_client(monkeypatch)

    response = client.options(
        "/api/analyze/lite",
        headers={
            "Origin": "https://evil.example",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )

    assert response.status_code == 204
    assert "Access-Control-Allow-Origin" not in response.headers
    assert "Access-Control-Allow-Methods" not in response.headers
    assert "Access-Control-Allow-Headers" not in response.headers


def test_configured_production_origin_for_actual_lovable_domain(monkeypatch):
    client = make_client(
        monkeypatch,
        origins=LOVABLE_PREVIEW_ORIGIN,
        production=True,
    )

    response = client.options(
        "/api/analyze/deeper",
        headers={
            "Origin": LOVABLE_PREVIEW_ORIGIN,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.headers["Access-Control-Allow-Origin"] == LOVABLE_PREVIEW_ORIGIN
    assert "Access-Control-Allow-Origin" not in client.options(
        "/api/analyze/deeper",
        headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "POST"},
    ).headers


@pytest.mark.parametrize(
    "origins",
    [
        "*",
        "http://api.example.com",
        "https://user:pass@api.example.com",
        "https://api.example.com/path",
        "https://api.example.com?x=1",
        "not-an-origin",
        "https://localhost",
        "https://127.0.0.1",
    ],
)
def test_production_rejects_unsafe_origins(monkeypatch, origins):
    with pytest.raises(ValueError):
        make_client(monkeypatch, origins=origins, production=True)


def test_production_without_cors_origins_denies_cross_origin(monkeypatch):
    """Extension-only production does not need a browser CORS allowlist."""
    client = make_client(monkeypatch, production=True)

    response = client.options(
        "/api/analyze/lite",
        headers={
            "Origin": "https://untrusted.example",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )

    assert response.status_code == 204
    assert "Access-Control-Allow-Origin" not in response.headers
    assert "Access-Control-Allow-Methods" not in response.headers
    assert "Access-Control-Allow-Headers" not in response.headers


def test_local_accepts_comma_separated_exact_origins_and_rejects_wildcard(monkeypatch):
    client = make_client(
        monkeypatch,
        origins="http://localhost:5173, https://docs.example.com/",
    )
    assert client.get(
        "/health", headers={"Origin": "https://docs.example.com"}
    ).headers["Access-Control-Allow-Origin"] == "https://docs.example.com"

    with pytest.raises(ValueError, match="must not contain"):
        make_client(monkeypatch, origins="http://localhost:5173,*")
