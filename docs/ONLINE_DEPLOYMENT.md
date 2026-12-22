# MimicTrace AI — LOCAL + ONLINE Backend Integration

Stage 8 prepares one API contract for two public **frontend** configurations. It
does not retrain, replace, publish, deploy, or expose the trained model. No Git
push, merge, reset, public tunnel, production release, or external account action
is performed.

## 1. Mode selection

All values shown for `VITE_*` are **public build-time configuration**, not
secrets. Never put API keys, passwords, tokens, credentials, private model bytes,
or backend-only settings in `VITE_*`. Rebuild after changing them. Hosted
Lovable settings apply to the selected hosted build; they do not change an
already-built bundle.

| Mode | `VITE_MIMICTRACE_MODE` | API base URL | Backend |
|---|---|---|---|
| **LOCAL** (default) | `local` | `VITE_LOCAL_API_BASE_URL=http://127.0.0.1:5000` | Same verified Flask app + original verified `models/phishing_url_model.joblib`, Windows offline, loopback only |
| **ONLINE** | `online` | `VITE_ONLINE_API_BASE_URL=https://<public-https-api-origin>` | Separately hosted hardened backend + **same verified model SHA-256 + unchanged inference** |

`VITE_BACKEND_URL` remains a backwards-compatible alias. Explicit
`VITE_LOCAL_API_BASE_URL` / `VITE_ONLINE_API_BASE_URL` takes precedence.
There is **no mock or simulated result**, no silent mode switch, no
`localhost` production fallback, and no production `http://`. ONLINE rejects
loopback, embedded credentials, query/fragment, non-HTTPS, invalid URLs, and an
unset API base. Invalid mode or configuration leaves the real health check
unsuccessful; the UI shows `BACKEND OFFLINE`, `LOCAL` / `ONLINE`, and an honest
error. `CHECKING CONNECTION`, `BACKEND CONNECTED`, and `BACKEND OFFLINE` reflect
only an actual `GET {apiBaseUrl}/health` response of `200 {"status":"ok"}`;
a failed request is never shown as online. `prediction.status="unavailable"`
means model evidence is absent, not safe.

### Unchanged API contract

- `GET /health` → `{"status":"ok"}`
- `POST /api/analyze` JSON `{ "url": "https://example.com/login" }`
- `POST /api/analyze/lite` JSON `{ "url": "https://example.com/login" }`
- `POST /api/analyze/deeper` JSON `{ "url": "https://example.com/login" }`
  or multipart `url` + optional `logo_crop`
- Success envelopes, nested verdicts, evidence, model output, errors,
  thresholds, fusion, calibration, inference, and disclaimers are unchanged.
- `VITE_BACKEND_URL`, when used, contains an **origin**, not a `/api` path.

## 2. LOCAL Windows PowerShell — offline demonstration

Run in PowerShell. Nothing here creates a public tunnel or binds Flask to a
non-loopback address. Keep the backend on `127.0.0.1`; localhost services are
not a hosted production API.

### Terminal 1 — verified Flask backend

```powershell
cd C:\Users\anuna\MimicTrace-AI-RMIPR-Final

$ModelPath = Join-Path (Get-Location) 'models\phishing_url_model.joblib'
$ExpectedSha256 = 'F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371'
$ActualSha256 = (Get-FileHash -Algorithm SHA256 -Path $ModelPath).Hash
if ($ActualSha256 -ne $ExpectedSha256) { throw "Model SHA-256 mismatch: $ActualSha256" }

# First-time setup only. Do not overwrite or replace an existing model.
if (-not (Test-Path '.\.venv\Scripts\python.exe')) {
    python -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
}

$env:MIMICTRACE_ENV = 'local'
$env:FLASK_HOST = '127.0.0.1'
$env:FLASK_PORT = '5000'
$env:FLASK_DEBUG = '0'
$env:MIMICTRACE_RATE_LIMIT_PER_MINUTE = '0'
Remove-Item Env:MIMICTRACE_MODEL_PATH -ErrorAction SilentlyContinue
Remove-Item Env:MIMICTRACE_CORS_ORIGINS -ErrorAction SilentlyContinue

.\.venv\Scripts\python.exe run.py
```

The original verified backend virtual environment may instead be used without
copying or changing the model; `C:\Users\anuna\mimictrace-ai-complete` is an
original reference, not something this task modifies. If reusing it, invoke
`C:\Users\anuna\mimictrace-ai-complete\.venv\Scripts\python.exe run.py` with
`(Get-Location)` still set to the **unified working copy**.

### Terminal 2 — LOCAL Lovable frontend

```powershell
cd C:\Users\anuna\MimicTrace-AI-RMIPR-Final\frontend

$env:VITE_MIMICTRACE_MODE = 'local'
$env:VITE_LOCAL_API_BASE_URL = 'http://127.0.0.1:5000'
Remove-Item Env:VITE_ONLINE_API_BASE_URL -ErrorAction SilentlyContinue
Remove-Item Env:VITE_BACKEND_URL -ErrorAction SilentlyContinue

# Bun 1.4+ (or npm run dev only for a separately verified npm-installed copy).
bun run dev
```

The checked-in `.env.local` also selects LOCAL + `http://127.0.0.1:5000`; it
contains no secrets. In another PowerShell window, verify the real backend:

```powershell
Invoke-RestMethod -Method Get -Uri 'http://127.0.0.1:5000/health'

$Body = @{ url = 'https://example.com/login' } | ConvertTo-Json
Invoke-RestMethod `
  -Method Post `
  -Uri 'http://127.0.0.1:5000/api/analyze/lite' `
  -ContentType 'application/json' `
  -Body $Body
```

The `prediction` object must report `status = 'available'` when the verified
model loaded; `label` is a real backend model estimate. `status = 'unavailable'`
is not an inference success. Do not treat `success = $true`, a low score, or
`likely_safe` as proof that a website is safe. Stop with `Ctrl+C`; no original
file or trained artifact needs to be removed.

## 3. ONLINE configuration preparation (no deployment)

### Frontend build

```powershell
cd C:\Users\anuna\MimicTrace-AI-RMIPR-Final\frontend

$env:VITE_MIMICTRACE_MODE = 'online'
$env:VITE_ONLINE_API_BASE_URL = 'https://api.example.com'  # replace with actual HTTPS API origin
Remove-Item Env:VITE_LOCAL_API_BASE_URL -ErrorAction SilentlyContinue
Remove-Item Env:VITE_BACKEND_URL -ErrorAction SilentlyContinue

bun run build
```

Set shell variables only for this build or use the hosting provider's **public**
environment configuration. `api.example.com` is a placeholder, never a secret;
it is not a claimed live endpoint. ONLINE must not contain `127.0.0.1`,
`localhost`, `0.0.0.0`, `::1`, `http://`, `VITE_*KEY`, `VITE_*SECRET`,
`VITE_*TOKEN`, or `VITE_*PASSWORD`. Lovable public build variables:
`VITE_MIMICTRACE_MODE=online`, `VITE_ONLINE_API_BASE_URL=https://<api-origin>`;
leave `VITE_BACKEND_URL` unset unless intentionally using its legacy alias.
Do not disconnect or resynchronize Lovable. No production URL is hardcoded.

### Lovable domain and CORS

Given Lovable preview origin (not assumed to be the published domain):

```text
https://id-preview--dbb5c28a-74de-45c8-8ff1-8580eeb71ede.lovable.app
```

On the backend set `MIMICTRACE_CORS_ORIGINS` to comma-separated **exact HTTPS
origins**, replacing `<actual-published-lovable-domain>`; include the origin
above only if that origin is one of the frontend origins being tested. Do not
use `*`, `http`, `localhost`, credentials in an origin, or a trailing API path.
The known preview domain is not a claim that production publishing happened.

```powershell
# Backend-only example for a separately approved hosting environment:
$env:MIMICTRACE_ENV = 'production'
$env:MIMICTRACE_CORS_ORIGINS = 'https://<actual-published-lovable-domain>,https://id-preview--dbb5c28a-74de-45c8-8ff1-8580eeb71ede.lovable.app'
```

### Hardened backend requirements

- **HTTPS** public API on its own origin; trusted TLS termination; no Flask
  development server; production WSGI (`wsgi:app`, Gunicorn in a Linux
  container) behind an authenticated control plane where needed and a trusted
  reverse proxy; no public `FLASK_DEBUG`; keep `MIMICTRACE_ENV=production`.
- Same-origin reverse proxy is an alternative to cross-origin CORS. If used,
  proxy only `/health`, `/api/analyze`, `/api/analyze/lite`, and
  `/api/analyze/deeper`; do not expose Flask administration or file routes;
  preserve request/response bodies and safe errors. Backend `MIMICTRACE_CORS_ORIGINS`
  need not include Lovable if requests are same-origin on Lovable.
- Private backend storage for `phishing_url_model.joblib`, read-only where
  supported, never `frontend/public`, `public`, built assets, logs, notebooks,
  dataset bundles, or Git. Its full SHA-256 **must** remain
  `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`.
  `MIMICTRACE_MODEL_PATH` may name the private server path; leave empty only if
  `models/phishing_url_model.joblib` is the private server artifact. The pinned
  `EXPECTED_MODEL_SHA256` cannot be disabled; missing, replaced, or mismatched
  artifacts make `prediction` unavailable. No synthetic test artifacts.
- Same verified model artifact and unmodified `predict_url_features`, URL
  analysis, evidence fusion, thresholds, calibration, disclaimers, and endpoint
  contracts. Each backend worker verifies artifact hash before deserializing;
  avoid unverified joblib sources.
- `MIMICTRACE_RATE_LIMIT_PER_MINUTE` (positive value, e.g. `30`; `0` disables
  only the optional in-process limiter); production shared gateway/proxy rate
  limiting, request-size caps, concurrency `_DEEPER_ANALYSIS_SLOTS`, timeouts,
  retries with backoff, monitoring, audit logs without secrets, backups,
  restart policy, restricted outbound network for Deeper, SSRF safeguards,
  authentication if risk requires it, least privilege, secrets in hosting
  secret stores only. Secrets are not required by current routes; **never** use
  a `VITE_*` secret. `Content-Type` CORS preflight is supported; no CORS
  credentials are enabled.

### Container preparation (not built or published here)

A non-public-artifact starter exists at `deploy/Dockerfile.online`. It copies
backend code only and expects the verified `.joblib` at
`/app/models/phishing_url_model.joblib` in **private read-only backend storage**;
it sets `MIMICTRACE_MODEL_PATH`. `MIMICTRACE_CORS_ORIGINS`, hosting secrets,
and domain configuration remain runtime server-side environment variables.

For a separately approved future Linux container build, the operator would need
to supply an image name, copy the verified artifact only into private backend
storage, run `docker build -f deploy/Dockerfile.online -t mimictrace-ai-online .`,
then run it behind HTTPS with `MIMICTRACE_ENV=production`,
`MIMICTRACE_CORS_ORIGINS`, `MIMICTRACE_MODEL_PATH`, `WEB_CONCURRENCY`, and
`GUNICORN_TIMEOUT`. It intentionally does not `EXPOSE` a public port or run a
deploy command. The existing `Dockerfile` is unchanged. The original root
`.dockerignore` excludes environment files; use it with care because the
existing `Dockerfile`, unlike `Dockerfile.online`, copies `models`. This does
not copy model files into frontend output, but confirms ONLINE operators must
choose `Dockerfile.online` for minimal private backend storage.

## Required hosting environment variables

### Private backend

| Variable | Required? | Secret? | Purpose / safe value |
|---|---|---|---|
| `MIMICTRACE_ENV` | production: yes | no | `production`; `local` only for local testing |
| `MIMICTRACE_CORS_ORIGINS` | production cross-origin: **yes** | no | exact comma-separated HTTPS origins, actual Lovable domain + preview if needed; never `*` |
| `MIMICTRACE_MODEL_PATH` | if not at `models/phishing_url_model.joblib` | no (path itself; protect directory) | private read-only artifact; full pinned SHA-256; `/app/models/phishing_url_model.joblib` in container |
| `MIMICTRACE_RATE_LIMIT_PER_MINUTE` | recommended | no | per-client baseline; shared proxy in production |
| `GUNICORN_BIND` | container/reverse proxy | no | container listen address; do not publish port directly; TLS reverse proxy in front |
| `GUNICORN_TIMEOUT` | recommended | no | worker timeout; Deeper allows up to 60s frontend timeout; align proxy timeout |
| `WEB_CONCURRENCY` | recommended | no | worker count; shared rate limiting if >1 |
| `MIMICTRACE_MODEL_SHA256` | no | no | not supported; hash `F498A0D2…4371` is pinned and cannot be weakened |
| `FLASK_DEBUG` | production: no | no | `0`; never enable reloader/debug |
| `FLASK_HOST`, `FLASK_PORT` | LOCAL only | no | `127.0.0.1`, `5000`; production uses Gunicorn/proxy |
| Secrets | no current app secret required | backend-only if ever added | never `VITE_*`; any added secret stays in the hosting secret store, not Git or logs |

### Hosted frontend (public `VITE_*`, no secrets)

| Variable | Required? | Purpose |
|---|---|---|
| `VITE_MIMICTRACE_MODE` | yes | `online` |
| `VITE_ONLINE_API_BASE_URL` | yes unless same-origin proxy | public `https://` API origin; no localhost |
| `VITE_BACKEND_URL` | no | legacy alias; `VITE_ONLINE_API_BASE_URL` wins |
| `VITE_LOCAL_API_BASE_URL` | no | LOCAL only; ignored in ONLINE |
| `MIMICTRACE_DEV_PROXY_TARGET` | no | Vite development only; never hosted production |

## Remaining external blockers / exact remaining steps

1. **Confirm Lovable production origin.** The supplied origin is a preview;
   obtain the actual published Lovable domain from the external Lovable account
   or published project. Do not disconnect/re-sync Git. Replace
   `<actual-published-lovable-domain>` in backend CORS with that exact HTTPS
   origin (and remove preview origins if not needed).
2. **Provide approved private hosted backend.** Choose a secure HTTPS host;
   confirm account access, region, TLS, secrets, private read-only artifact
   storage, outbound network, rate limiting, logs, backups, and production
   release approval. No external account is available here and nothing is
   deployed or published.
3. **Place original verified model in private backend storage.** Copy the
   unchanged `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`
   artifact only into backend storage, verify full SHA-256 on the host, keep it
   read-only, set `MIMICTRACE_MODEL_PATH`; do **not** copy it into any Lovable
   or Vite public directory. Do not replace it with `phishing_url_model.original.joblib`.
4. **Set backend runtime.** `MIMICTRACE_ENV=production`, exact
   `MIMICTRACE_CORS_ORIGINS`, `MIMICTRACE_MODEL_PATH`,
   `MIMICTRACE_RATE_LIMIT_PER_MINUTE`, `GUNICORN_BIND`, `WEB_CONCURRENCY`,
   `GUNICORN_TIMEOUT`, `FLASK_DEBUG=0`; terminate HTTPS and rate limiting at
   trusted infrastructure. Store any hosting secrets server-side only.
5. **Set frontend runtime.** `VITE_MIMICTRACE_MODE=online`,
   `VITE_ONLINE_API_BASE_URL=https://<public-api-origin>`; unset local/legacy
   URLs; no `VITE_*` secrets; rebuild from a verified checkout; choose a
   same-origin proxy instead if preferred. Rebuild whenever these change.
6. **Verify after separate authorization.** `GET /health`; real Standard,
   Quick/Lite, Deeper, and optional logo requests; `prediction.status="available"`
   + actual inference output; verdict/evidence fidelity; CORS preflight `OPTIONS`
   with `Origin` + `Access-Control-Request-Method` + `Content-Type`, allowed vs
   disallowed origin; disallowed methods/origins; rate limiting; oversized
   payloads; timeout; offline; backend `prediction.status="unavailable"`;
   online/offline accuracy; no `localhost`; no secrets in bundles; no model
   exposure; model SHA-256 unchanged. Test LOCAL against the verified Flask
   backend and actual selected ONLINE backend. Only then report end-to-end.
