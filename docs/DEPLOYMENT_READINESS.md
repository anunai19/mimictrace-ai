# Deployment Readiness — Local vs Public

**Current status: local college demonstration READY WITH CAVEATS; public production deployment BLOCKED / NOT VERIFIED. No deployment or DNS publication was performed.**

## 1. Verified local state

- Flask `create_app`, `run.py`, `wsgi.py`, `app`, `detection`, `intelligence`, `models`, `app/static`, `app/templates`; local backend `http://127.0.0.1:5000`.
- `GET /health`; baseline and regression tests; controlled local extension; `http://127.0.0.1:5000` extension origin.
- `requirements*.txt`, `Dockerfile`, `.dockerignore`, `gunicorn.conf.py`, `Procfile`, `wsgi:app`, `Gunicorn` optional; not built/run in this environment.
- Existing `.gitignore`; no secrets committed; `.env` ignored; no repository Git metadata used; no push.
- Security headers, request limits, `CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, SSRF controls, hash-verified model, no raw internal errors.
- Existing model `F498...` preserved; original `80B646...`; dataset `0A639...`.
- `docs/DEPLOYMENT.md`, `docs/FINAL_TECHNICAL_DOCUMENTATION.md`, `docs/FINAL_DEMONSTRATION_GUIDE.md`.

## 2. Domain and `mimictrace.ai` investigation

**Previous issue reproduced locally on 2026-12-06:** `mimictrace.ai` has no DNS name in current environment.

Commands:

```powershell
Resolve-DnsName mimictrace.ai
Resolve-DnsName www.mimictrace.ai
.\.venv\Scripts\python.exe -c "import socket; print(socket.getaddrinfo('mimictrace.ai', 443))"
```

Observed:

- `Resolve-DnsName mimictrace.ai` → `DNS name does not exist`, `DNS_ERROR_RCODE_NAME_ERROR`, exit 1;
- `Resolve-DnsName www.mimictrace.ai` → same `DNS_ERROR_RCODE_NAME_ERROR`, exit 1;
- Python `socket.getaddrinfo` → `socket.gaierror`, `[Errno 11001] getaddrinfo failed`, exit 1.
- No output/no address on silent DNS check. No fabricated IP, certificate, host, or domain ownership.

### No domain configuration in project

Search found no DNS server, `CNAME`, A/AAAA, `www`, TLS, reverse-proxy, hosting, `mimictrace.ai` backend, or deployment configuration that would create a public name. `mimictrace.ai` appears only as **own-brand canonical visual-catalog metadata** (`detection/reference_catalog/manifest.json`, rebuild tool defaults, docs) and in historical controlled-demo docs. It is not proof of public web hosting. The local application remains `127.0.0.1:5000`. `mimictrace.ai` controlled visual test does not require DNS; use `https://example.com` for target-site network evidence.

### What is externally blocked

Cannot prove domain registration, owner control, registrar state, authoritative nameservers, DNS propagation, public origin, TLS certificate, or production HTTPS without authorized external access and current evidence. These are **not code failures**. Nothing was published. No production backend `http://mimictrace.ai`, `https://mimictrace.ai`, remote extension origin, or unverified DNS record is introduced.

### Exact steps when authorized (not performed)

1. Owner confirms exact `mimictrace.ai`, registration, registrar, owner/org, intended apex/www, production host and canonical origin. Confirm or rebuild own-brand visual catalog if domain differs; do not assume `mimictrace.ai`.
2. Select approved hosting; do not expose Gunicorn directly publicly; put trusted reverse proxy/load balancer in front; use Linux/container or Windows WSGI server; bind backend privately; don't expose port 5000 publicly.
3. In registrar authoritative DNS, point apex `mimictrace.ai` and/or `www.mimictrace.ai` to provider-approved origin. Use `A`/`AAAA` for supplied public IP or provider-approved `CNAME`/ALIAS/ANAME according host; **no IP invented**. No `mimictrace.ai` backend unless separately designed; app itself remains local in this project. Verify no conflicting `CAA`, wildcard, NS, `CNAME` apex.
4. Wait propagation; verify from second network:
   ```powershell
   Resolve-DnsName mimictrace.ai -Type A
   Resolve-DnsName mimictrace.ai -Type AAAA
   Resolve-DnsName www.mimictrace.ai
   Resolve-DnsName mimictrace.ai -Type NS
   Resolve-DnsName mimictrace.ai -Type CNAME
   ```
5. Obtain trusted TLS cert for actual hostnames; require HTTPS; redirect HTTP→HTTPS at proxy; don't disable verification; inspect cert. `http://127.0.0.1:5000` remains local only; current MV3 extension allows local Gateway testing and production HTTPS Gateway origins; a matching production host permission and real URL are still required, and no production domain is configured.
6. Set environment (no secrets in source/docs; never print key); restrict outbound network; enable firewall; no `FLASK_DEBUG=1`; `PYTHONDONTWRITEBYTECODE=1`; `PYTHONUNBUFFERED=1`.
7. Deploy frozen artifact `wsgi:app`; no retraining; verify hash `F498...`; no dataset in production image unless eval tooling intentionally included; backup/restore model + config; restart policy; rollback; centralized logs; monitoring; health; rate limit shared; no credentials in URLs; authorization/authentication; CSRF/session design if added; persistent data rights/backup; GDPR/privacy/terms.
8. `Invoke-RestMethod https://mimictrace.ai/health`; `/api/analyze`, `/api/analyze/lite`, `/api/analyze/deeper` controlled only; verify headers, timeouts, inconclusive not safe; full extension tests; no real phishing targets; then explicit authorization to publish. **Not performed.**

## 3. Production security settings and compatibility

### Flask/local

- `app.__init__` `MAX_CONTENT_LENGTH`, `MIMICTRACE_RATE_LIMIT_PER_MINUTE` default `0`, per-client in-memory per process; use shared proxy limiter multi-worker; `RATE_LIMIT_WINDOW_SECONDS=60`.
- `run.py` `FLASK_HOST=127.0.0.1`, `FLASK_PORT=5000`, `FLASK_DEBUG=false` default. Not production hosting.
- CSP currently `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`. `unsafe-inline` noted; no external CDN. Further hardening not claimed.
- `X-Frame-Options DENY`, no-referrer, no sniff, camera/mic/geolocation disabled. No HSTS in app; proxy HTTPS/HSTS recommended, not implemented.
- Local app/frontend same origin; no app CORS grant. Extension uses local Gateway `127.0.0.1`/`localhost` port 8000; production HTTPS Gateway origins are supported. `connect-src self` app; extension Gateway host permissions. No `<all_urls>`. No production compatible remote Gateway origin is configured.
- `mimictrace.ai` HTTPS production would need trusted TLS; no insecure remote production is inferred. `normalizeGatewayOrigin` accepts production HTTPS Gateway origins; legacy `normalizeBackendOrigin` remains local-only and does not route extension analysis. No real production URL is configured.

### Environment

| Setting | Current/default | Production note |
|---|---|---|
| `FLASK_HOST` | `127.0.0.1` | local only; production proxy separate |
| `FLASK_PORT` | `5000` | local backend; extension uses Gateway port 8000 |
| `FLASK_DEBUG` | off | never enable publicly |
| `GUNICORN_BIND` | `0.0.0.0:5000` | bind private; proxy; no direct internet; Gunicorn Unix |
| `WEB_CONCURRENCY` | `2` | resource test; shared limiter |
| `GUNICORN_TIMEOUT` | `60` | must exceed bounded evidence chain; test |
| `MIMICTRACE_RATE_LIMIT_PER_MINUTE` | `0` | per-process; shared recommended |
| `PYTHONDONTWRITEBYTECODE` | optional `1` | |
| `PYTHONUNBUFFERED` | `1` Docker | logs |
| `PORT` | no app reading | provider proxy may map; don't assume |
| model/dataset | pinned local | no retrain; hash verify |
| `PATH`/CA cert | system + certifi | verified trust; no bypass |
| secrets/keys | none needed local | never put in docs/repo/URL; no secret created |

Safe templates include `.env.example`, `deploy/production.env.example`, and `deploy/docker-compose.production.yml`; no populated secrets are committed. Production authentication and rate limiting are required; no model hash/threshold/scoring override is supported. No external production backend was introduced.

### Container

`Dockerfile python:3.12-slim`, `wsgi:app`, `gunicorn`, `EXPOSE 5000`, health; `.dockerignore` excludes `.env*`, tests/docs/extension/datasets, caches, originals, and other models; it explicitly re-includes `models/phishing_url_model.joblib`; image build verifies SHA-256. `requirements-prod`. No push. Gunicorn on Windows not supported; use Linux container. **Source inspection updated; image build/test not executed here because Docker is unavailable.**

## 4. DNS externally blocked checklist

Required user actions: owner/registrar access; domain registration; NS; DNS records; TLS; hosting; security; no task-level publish. If external command fails due network/firewall/auth, record exact output; don't bypass. No `mimictrace.ai` DNS modification was made. **Current exact blocker: `NXDOMAIN` / `DNS_ERROR_RCODE_NAME_ERROR`, no local domain config, no hosting, no authorization.**

## 5. Remaining manual verification

Recorded earlier automated Edge + selected manual QA not repeated in this session; see `reports/REMAINING_MANUAL_QA.md`. Final fresh Edge smoke after docs recommended; no claim full production. `docs/FINAL_AUDIT.md` lists current test status. No public end-to-end `mimictrace.ai` test possible due NXDOMAIN. No Docker build, Gunicorn runtime, TLS, HA, backup/restore, security audit, or production load test in this session.
