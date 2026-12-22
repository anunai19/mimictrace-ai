# MimicTrace AI — Production Deployment Preparation

**Status: prepared, not deployed.** No hosting provider, real public domain,
provider credentials, production secret values, DNS control, billing approval,
or explicit public-deployment authorization is available in this repository or
session. No public URL or successful production test is claimed. Local automated
tests and local Gateway→backend tests are separate from production verification.

The safe templates are:

- `deploy/docker-compose.production.yml`
- `deploy/production.env.example`
- `deploy/Caddyfile.example`
- `deploy/Caddyfile` is intentionally **not** created; copy the example only in
  the operator's private checkout when a real `GATEWAY_HOST` exists.
- No populated environment file, private key, generated API key, model replacement,
  or provider configuration is created.

## 1. Required architecture

```text
Chrome extension
    │  POST /analyze  {"url":"https://<destination-host>/..."}
    ▼
Public HTTPS Gateway                         e.g. provider-assigned real hostname
    │  POST /api/analyze/lite  {"url":"..."}
    │  X-API-Key: <server-side secret>
    ▼
Private MimicTrace backend ───────────────► optional private evidence services
    │                                         (not used by /api/analyze/lite)
    ▼
Verified read-only phishing_url_model.joblib

Shared Redis
    ├── Gateway per-client fixed-window rate limits
    └── Backend shared rate limits

Trusted reverse proxy (included Caddy blueprint in Compose)
    └── TLS termination / HTTPS + HSTS; public ports 80/443 only
```

Only Gateway `/analyze` and `/health` are publicly proxied. Gateway `/analyze`
forwards to backend `/api/analyze/lite`, not `/api/analyze`, `/api/analyze/deeper`,
or an extension-supplied upstream URL. The backend destination comes only from
server-side `MIMICTRACE_BACKEND_URL`. Neither backend nor Gateway port is
published in the included Compose blueprint. The extension does not contain a
privileged backend key.

### Minimum services

1. **MimicTrace backend**, built from the repository root `Dockerfile`, with the
   unchanged verified `models/phishing_url_model.joblib`, its Python/scikit-learn
   dependencies, `MIMICTRACE_ENV=production`, `MIMICTRACE_API_KEY`, positive
   `MIMICTRACE_RATE_LIMIT_PER_MINUTE`, and `MIMICTRACE_RATE_LIMIT_BACKEND`.
2. **MimicTrace Gateway**, built from `gateway/Dockerfile`, with `GATEWAY_ENV=production`,
   private `MIMICTRACE_BACKEND_URL`, the **same server-side** `MIMICTRACE_API_KEY`,
   positive `MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE`, and
   `MIMICTRACE_GATEWAY_RATE_LIMIT_BACKEND`.
3. **Redis**, reachable only on the trusted private network. Separate logical
   databases `0` and `1` in the included blueprint are not a security boundary;
   use provider-native isolation/authentication when required. Both rate limiters
   must remain enabled. No localhost production URLs.
4. **HTTPS reverse proxy / load balancer**, with a real registered public
   hostname and DNS pointing to it. Public traffic terminates TLS at this proxy;
   Gateway itself need not terminate TLS. If anything other than Caddy is used,
   forward only `/analyze` and `/health`, preserve request/response bodies and
   safe errors, enforce an 8 KiB request cap, set sane timeouts, sanitize inbound
   `X-Forwarded-*`, and match `MIMICTRACE_TRUSTED_PROXIES` to verified hop count.
5. **Image build/storage**, in a trusted environment. The included blueprint
   packages the verified model **inside the private backend image**; it does not
   fetch an unverified model. If private registry storage is used, push only to a
   private registry. Never expose model bytes in `extension/`, `frontend/public`,
   public `public/`, built web assets, logs, or committed configuration. No secret
   is placed in any Dockerfile or image layer.

### What is not required

- **No CORS origin** is required for Chrome extension → Gateway → backend.
  Leave `MIMICTRACE_CORS_ORIGINS` empty. Do not add a frontend origin merely
  because production validation no longer requires one. If a separate browser
  caller is added, list only exact HTTPS origins. No CORS credentials are enabled.
- **No application database**, persistent upload directory, dataset directory,
  model volume, or user-data volume. `/api/analyze/lite` keeps no persistent
  application records. The read-only model is supplied in the image. No training
  or model re-export is part of deployment.
- **No `VITE_*` backend secret**, backend key in extension storage, or browser
  API key. The Gateway holds `MIMICTRACE_API_KEY` server-side.
- **No local development removal.** The repository extension still accepts
  `http://127.0.0.1:8000` / `http://localhost:8000`, defaults there, and needs a
  local Gateway at `http://127.0.0.1:8000`. Local Gateway needs a local backend
  at `http://127.0.0.1:5000`, normally with no production key.

### Production validation added

- Production backend does not require CORS when there are no browser callers;
  when `MIMICTRACE_CORS_ORIGINS` is empty, no cross-origin reads are granted.
- Production Gateway rejects malformed, credentialed, local, or non-HTTP(S)
  backend URLs. `http://` is accepted only for a private, non-local backend host
  (for example Compose's `http://mimictrace-backend:5000`); `https://` can be
  used when the private hop itself needs TLS. The **public Gateway** remains
  HTTPS. No localhost production fallback exists.
- Invalid client credentials, including malformed non-ASCII values, are rejected
  as authentication failures rather than server errors.
- Gateway error responses (`{success:false,error}`) are forwarded separately
  from success schemas; successful responses still require the full
  extension-compatible schema. Backend `Retry-After` is propagated for integer
  429 rate-limit responses. `Retry-After`, rate-limit `429`, unavailable `503`,
  timeout `504`, invalid `400`, authentication `401`, and backend `502` errors
  remain safe errors, never safe verdicts. Oversized Gateway requests return
  JSON `413`. Backend response size and Gateway timeouts remain bounded.
- Container Gateway packaging includes Gunicorn configuration and binary.
- Root backend image packaging explicitly includes only the runtime model and
  required model modules, verifies SHA-256 at image build, and retains runtime
  SHA-256 verification before model deserialization. Other models, originals,
  training runs, caches, tests, docs, extension files, env files, and datasets
  are not required.

### Security invariants

- `MIMICTRACE_ENV=production` / `GATEWAY_ENV=production`.
- `MIMICTRACE_API_KEY` is required, random, high entropy, shared only by trusted
  backend + Gateway server-side configuration, rotated on compromise, and never
  echoed, logged, printed, committed, or sent to the extension. Backend
  comparison uses constant-time digest comparison.
- Backend production `/api/*` requires `X-API-Key`; `/health` remains publicly
  reachable for health checks. Gateway `/analyze` does not ask the extension for
  a backend key. `/health` returns only `{"status":"ok"}`; it is a liveness check,
  not proof that Redis or model inference works.
- No `FLASK_DEBUG`, no Flask development server, no `debug=1`, no `*` CORS, no
  disabled production authentication, no disabled production rate limiting, no
  insecure HTTP production destination, no localhost production URL.
- Security headers remain in place. At public HTTPS, add/retain proxy HSTS as in
  `Caddyfile.example`. CSP `unsafe-inline` findings in the separate backend
  homepage are not changed by this deployment; extension pages retain strict CSP.
- **Trusted proxies default to `0`.** Do not set `MIMICTRACE_TRUSTED_PROXIES`
  until the actual public proxy count and header sanitization are verified.
  Included Caddy in front of Gateway would require Gateway count `1` only when
  Caddy itself has no untrusted upstream proxy; backend remains `0`. Without
  trusted-proxy correction, per-client Gateway rate limits key on the proxy
  address. Backend receives requests from Gateway, not the original browser;
  backend rate limits are an additional source-IP cap, while Gateway provides
  per-client limits. Neither is disabled.
- **Rate limiting:** production uses shared Redis fixed windows. Backend keys
  begin `mimictrace:ratelimit:`; Gateway keys begin `gateway:ratelimit:`. Redis
  unavailable or unset fails closed with `503`; invalid limits do not turn rate
  limiting off in production. Retry-After on `429` is preserved when supplied.
  Set backend and Gateway limits independently after measuring legitimate load.
- **HTTPS:** public clients use HTTPS Gateway `/analyze`; HTTP must not be exposed
  as production. Proxy HTTP→HTTPS redirect, retain TLS verification, do not share
  private keys in source. Trusted private Gateway→backend HTTP is allowed only on
  a controlled private network; use private HTTPS if that hop is untrusted.

## 2. Required environment (names, never values in source)

### Backend (`mimictrace-backend`)

| Variable | Required / safe value |
|---|---|
| `MIMICTRACE_ENV=production` | required |
| `MIMICTRACE_API_KEY` | required secret; set in provider secret manager; no example value |
| `MIMICTRACE_RATE_LIMIT_PER_MINUTE` | required positive integer; `0` invalid in production |
| `MIMICTRACE_RATE_LIMIT_BACKEND` | required reachable `redis://` / `rediss://` URL; private; credentials only inside provider secret value; no localhost |
| `MIMICTRACE_CORS_ORIGINS` | empty for extension-only; optional comma-separated exact HTTPS origins; no `*`, HTTP, localhost, credentials, path/query/fragment |
| `MIMICTRACE_TRUSTED_PROXIES` | `0` unless verified; number of trusted proxy hops |
| `MIMICTRACE_MODEL_PATH=/app/models/phishing_url_model.joblib` | unchanged verified artifact; read-only; do not point to `phishing_url_model.original.joblib` |
| `GUNICORN_BIND=0.0.0.0:5000` | container-internal listen only; no public port publishing; `0.0.0.0` is not a destination URL |
| `WEB_CONCURRENCY` | start at `1`; increase only after RSS/load testing; shared Redis remains required |
| `GUNICORN_TIMEOUT` | actual; choose after measuring; no invented value |

The actual `graceful_timeout` in `gunicorn.conf.py` is `30`; this repository
provides no environment override for it. Use `GUNICORN_TIMEOUT=60` initially
only as a candidate for testing, not as a production claim.

### Gateway (`mimictrace-gateway`)

| Variable | Required / safe value |
|---|---|
| `GATEWAY_ENV=production` | required |
| `MIMICTRACE_BACKEND_URL` | required private backend base URL; no localhost; no embedded credentials; no public extension-controlled destination; Compose uses `http://mimictrace-backend:5000`; standalone use actual private `http://` or `https://` backend |
| `MIMICTRACE_API_KEY` | required server-side secret; must match backend; never `VITE_*`, never extension |
| `MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE` | required positive integer; `0` invalid in production |
| `MIMICTRACE_GATEWAY_RATE_LIMIT_BACKEND` | required reachable Redis URL; private; no localhost production |
| `MIMICTRACE_TRUSTED_PROXIES` | `0` unless verified hop count; shared name reads integer count, not a boolean |
| `GATEWAY_GUNICORN_BIND=0.0.0.0:8000` | container-internal listen only |
| `GATEWAY_WEB_CONCURRENCY` | start at `1`; shared Redis still required |
| `GATEWAY_GUNICORN_TIMEOUT` | actual Gunicorn timeout setting; choose after testing; align proxy timeout with Gateway timeout `5 + 10`, not claim tested |

**Do not set `MIMICTRACE_GATEWAY_TRUSTED_PROXIES`.** Current code reads
`MIMICTRACE_TRUSTED_PROXIES`. Backend and Gateway are separate processes and can
receive different verified values.

### Reverse proxy

| Variable | Requirement |
|---|---|
| `GATEWAY_HOST` | actual registered public hostname only, no scheme/path/port; DNS + TLS + inbound 80/443; no `localhost`, `127.0.0.1`, `example.com`, or invented domain |
| `MIMICTRACE_CORS_ORIGINS` | not needed for included extension-only package |

No model-hash override, threshold, calibration, scoring, fusion, verdict,
feature-extraction, timeout-weakening, authentication-weakening, or CORS `*`
configuration is supported or added.

## 3. Model artifact verification

Required source artifact (never modify it):

```text
models/phishing_url_model.joblib
```

Required full SHA-256, uppercase or lowercase hexadecimal:

```text
F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371
```

PowerShell preflight (prints the model digest, not any secret):

```powershell
$ModelPath = 'models\phishing_url_model.joblib'
$Expected = 'F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371'
$Actual = (Get-FileHash -Algorithm SHA256 -Path $ModelPath).Hash
if ($Actual -cne $Expected) { throw 'Model SHA-256 mismatch' }
```

The code checks `EXPECTED_MODEL_SHA256`, computes SHA-256, and refuses to call
`joblib.load` on mismatch. Image build verifies it; each backend worker verifies
it again before deserializing. `models/phishing_url_model.original.joblib` is not
the runtime artifact and does not match the required hash. No model retraining,
replacement, modification, or re-export is performed. Back up the verified file
without changing it; restore only a byte-identical copy with matching hash.

## 4. Build and run blueprint (operator action; not executed here)

Prerequisites that cannot be supplied by this repository: approved provider and
region; explicit public-deployment authorization; real registered `GATEWAY_HOST`;
DNS; inbound 80/443; TLS reachability; image registry; private secret storage;
Redis; adequate memory; outbound policy if other endpoints are added; provider
health checks; monitoring; backups; budgeting. Confirm current provider terms
and Chrome requirements at adoption time; no provider is selected.

```powershell
# Run from repository root. Values must come from private shell/provider secrets;
# never paste secret values into chat or commit a populated env file.
Copy-Item deploy\Caddyfile.example deploy\Caddyfile   # operator action; not done
Copy-Item deploy\production.env.example <private-env-file> # then fill privately

docker compose `
  -f deploy\docker-compose.production.yml `
  --env-file <private-env-file> `
  up -d --build
```

Do **not** run `docker compose config` with secrets in a shared terminal; it can
render secret values. Do not echo `MIMICTRACE_API_KEY`, Redis URLs containing
passwords, environment dumps, generated keys, or logs containing them. Review
`.dockerignore`, `.gitignore`, `.env`, provider logs, shell history, and image
scans without printing secret values. Build context must remain repository root
for backend; Gateway Compose context is `gateway/`.

A provider-neutral equivalent needs the same services and variables. Do not run
any Git commit/push/pull/branch/reset/merge operation, retrain, or publish Chrome.

## 5. Health and live verification checklist

After separate authorization and a real HTTPS URL exists:

1. `GET https://<real-gateway-domain>/health` returns `200 {"status":"ok"}`;
   confirm certificate validity, DNS, HSTS, HTTP→HTTPS, no direct public backend
   or Gateway plain-HTTP listener, security headers, and public host restrictions.
2. Backend `GET /health` is checked inside the trusted network. `/health` alone
   is insufficient; verify Redis `PING`, private backend reachability, model
   SHA-256 **in the final built image**, read-only model mount/image permissions,
   and no secrets in image layers.
3. Gateway→backend authentication: from inside the trusted network, verify a
   request without `X-API-Key` and with an invalid key receives `401`, and a
   request with the server-side matching key reaches backend. Do not print the
   key. Verify extension traffic contains no `X-API-Key`, `MIMICTRACE_API_KEY`,
   Redis URL, backend URL secret, or other credential. `X-API-Key` on backend is
   for Gateway, not extension.
4. Live `POST https://<real-gateway-domain>/analyze` with harmless
   `{"url":"https://example.com/login"}`; verify `success=true`, `message`,
   `analysis.normalized_url`, `analysis.hostname`, `analysis.features`,
   `analysis.prediction`, `risk_assessment`, required lists/objects/strings,
   integer `risk_score` 0–100, verdict/risk levels unchanged, no unexpected
   fields reliance, and no target-site credentials. Test `prediction.status`.
5. Schema/error compatibility: invalid JSON, non-object, missing/empty/non-string
   URL, malformed URL, unsupported scheme, embedded credentials, extra proxy
   target attempts, invalid UTF-8/JSON, `413`, `429` + `Retry-After`, `400`,
   `401`, `503`, `504`, `502`, backend `500`, backend invalid response, backend
   oversized response, timeout, backend unavailable, and rate-limit recovery.
   Errors are `{success:false,error}`, never `success=true`, `likely_safe`, or
   `low_concern`; safe backend messages remain safe.
6. Rate limiting: verify production cannot start with unset/`0`/invalid limits
   or missing Redis; verify per-client `429`, `Retry-After`, fixed-window reset,
   shared counts across workers, Redis-down `503`, Redis recovery, key expiry,
   trusted proxy correctness, no client spoofing, no secrets in Redis keys.
   Both backend and Gateway limits are active. Keep Redis private.
7. Request/response limits: Gateway `MAX_REQUEST_BODY_SIZE=8192`,
   `MAX_RESPONSE_BODY_SIZE=65536`, connect timeout `5`, read timeout `10`;
   backend URL-only Lite request; backend maximum content limit unchanged;
   extension maximum timeout; proxy timeout. Confirm no unbounded reads.
8. Chrome final checks in real Chrome, not just Node: package; load unpacked;
   local Gateway + backend; set production HTTPS origin; add matching host
   permission; test automatic + manual checks; warning/interstitial; safe
   rendering; settings persistence; timeout; rate limit; no secrets; no target
   site content; no privileged key. Chrome Web Store submission/publication
   requires separate explicit approval.

### Hosting memory, persistent storage, operations

- No memory minimum is invented. Measure per-worker **RSS**, not just Python
  heap, at idle and after real `/api/analyze/lite` calls; scikit-learn, pandas,
  model loading, and OS baseline count. Start one backend worker; set provider
  memory above measured peak + headroom; test concurrency before increasing
  `WEB_CONCURRENCY`. Gateway can use lower memory but has separate container
  overhead. Redis has separate memory/storage requirements; no fixed capacity is
  claimed. Model file itself is small; runtime libraries are not.
- Backend needs no persistent application data. Model is read-only. Redis rate
  limiter state can expire; production rate limiting fails closed while Redis is
  unavailable. Included Compose enables Redis AOF and a `mimictrace-redis-data`
  volume but **does not require** preserving rate-limit counters for correctness;
  provider-managed persistent Redis may be used. Caddy certificate/data volumes
  are `mimictrace-caddy-data`, `mimictrace-caddy-config`.
- Chrome uses extension `storage.sync` for non-secret settings and
  `storage.session` for short-lived results/interstitials; no backend persistent
  storage. No user dataset, database, upload, logo, or model persistence.
- Configure restart policy, rollback to a previously verified image (same model
  hash/code unless a separate approved change exists), least privilege, outbound
  network restrictions, secret rotation, backups only for actual persistent
  services, monitoring, safe logs without request secrets, retention, incident
  response, provider quotas, and scaling with shared Redis.

## 6. Chrome extension production package

Repo: `extension/`. Manifest V3; currently no production URL is inserted. Keep
repository default `gatewayOrigin=http://127.0.0.1:8000`, local host permissions,
and tests. Production package only after a real HTTPS Gateway URL exists.

```powershell
node --test extension/tests/*.test.mjs
```

Package **only**:

```text
manifest.json
background/
shared/
ui/
```

Place `manifest.json` at ZIP root. Exclude `tests/`, `package.json`, `README.md`,
docs, caches, env files, source maps not needed, and every secret. Before
submission scan all packaged files (including icons and binary assets) for
`MIMICTRACE_API_KEY`, `X-API-Key` values, bearer tokens, private keys,
`http://localhost`, `http://127.0.0.1`, unintended `http://`, placeholder or
invented domains, model files, and dataset content. Check minimum permissions:
`storage`, `tabs`, `notifications`; local Gateway permissions retained if local
testing remains; add only `https://<real-gateway-domain>/*` for production;
never `<all_urls>`, `*`, backend permissions, content scripts, webRequest,
declarativeNetRequest, externally connectable, or broad hosts. CSP stays
`script-src 'self'; object-src 'self';`. All rendering remains `textContent`.

For a real production build, copy the package, add exactly matching host
permission, keep local permissions only if desired, set saved **Gateway origin**
to `https://<real-gateway-domain>`, retest local + production, and rebuild after
URL changes. Do not publish to Chrome Web Store without explicit approval.

### Existing local browser checks

See `extension/tests/manual-checklist.md`. Real Chrome verification in this
session: **NOT EXECUTED**. Chrome automation is unavailable. Node tests and local
Gateway→backend tests are not a substitute.

## 7. Blocked external actions

Finish all safe local work; the remaining steps are exactly:

1. Choose and explicitly authorize an approved hosting provider; select region;
   grant only required account access; approve any billing; supply deployment
   repository/image registry if required; choose actual Gateway hostname; verify
   no conflicting DNS; provide provider secret names and populate
   `MIMICTRACE_API_KEY`, Redis credentials/URL, `MIMICTRACE_BACKEND_URL` only if
   standalone, `GATEWAY_HOST`, and any provider-required certificate/DNS secret
   in the provider secret manager; set `GATEWAY_ENV`, `MIMICTRACE_ENV`, positive
   backend + Gateway rate limits, reachable private Redis URLs, model artifact
   verified at `/app/models/phishing_url_model.joblib`, and verified trusted
   proxy count. Keep `MIMICTRACE_CORS_ORIGINS` empty unless adding separate
   browser callers. No secret values are requested in chat.
2. Build in trusted infrastructure; verify model SHA-256 in final image; scan
   image and extension for secrets/model exposure; provision private backend;
   provision shared Redis; provision HTTPS reverse proxy + DNS + certificate;
   configure provider health checks; memory after measurement; restart/rollback;
   logs/monitoring/backups; outbound restrictions; explicit production release.
3. Run section 5 against actual HTTPS Gateway; run real Chrome checks; obtain
   separate explicit Chrome Web Store approval only if submission/publication
   is wanted.
