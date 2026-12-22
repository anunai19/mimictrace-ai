# Deployment notes

These notes describe how to run the completed working copy as a service. They
do not deploy it to any host. Choose infrastructure according to your own
security, availability, and budget requirements.

For the Stage 8 **LOCAL Windows offline + hosted ONLINE** frontend/backend
configuration, exact CORS, private model placement, secure backend starter
(`deploy/Dockerfile.online`), Lovable build variables, and remaining external
blockers, see `ONLINE_DEPLOYMENT.md`. ONLINE preparation does not imply that
public hosting or production release has been performed.

## Runtime entry point

Use the WSGI app rather than `run.py`:

```text
wsgi:app
```

`run.py` is for local development only. It binds to `127.0.0.1` by default and
enables Flask debug mode only when `FLASK_DEBUG=1`.

## Local production-style run

On Linux/macOS:

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements-prod.txt
gunicorn --config gunicorn.conf.py wsgi:app
```

On Windows, use a WSGI-capable Windows server or a Linux container. Gunicorn's
runtime worker model is Unix-oriented. `run.py` remains available for local
verification.

## Container build

```powershell
docker build -t mimictrace-ai .
docker run --rm -p 5000:5000 mimictrace-ai
```

The container exposes port 5000 and uses `gunicorn.conf.py`. Check health with:

```powershell
Invoke-RestMethod http://127.0.0.1:5000/health
```

Expected response:

```json
{"status": "ok"}
```

## Configuration

| Setting | Default | Purpose |
|---|---|---|
| `GUNICORN_BIND` | `0.0.0.0:5000` | Bind address for Gunicorn |
| `WEB_CONCURRENCY` | `2` | Gunicorn worker count |
| `GUNICORN_TIMEOUT` | `60` | Worker timeout in seconds |
| `MIMICTRACE_RATE_LIMIT_PER_MINUTE` | `0` | Optional per-client API limit; `0` disables it |

The built-in rate limit is per process and in memory. With multiple workers or
containers, use a shared reverse-proxy or gateway rate limiter for consistent
limits.

## Before exposing to the internet

1. Terminate TLS at a trusted reverse proxy or load balancer; do not expose
   Gunicorn directly on a public interface.
2. Confirm the `mimictrace.ai` canonical domain is correct, or rebuild the
   own-brand visual catalog with your real domain. See
   `detection/reference_catalog/README.md`.
3. Confirm the model artifact hash is still
   `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`.
   Runtime loading refuses any other hash.
4. Keep the dataset archive off the production image unless evaluation tooling
   is intentionally deployed.
5. Add centralized logging, backup/rotation for the model artifact, and a
   restart policy.
6. Finish the real-browser checks in `reports/REMAINING_MANUAL_QA.md`.

## Verification after deployment

```powershell
Invoke-RestMethod http://<host>/health
```

Then exercise `/api/analyze` and `/api/analyze/deeper` with controlled inputs.
Do not interpret risk scores as probabilities. The application reports
heuristic signal strength and uncertainty, not a guarantee.
