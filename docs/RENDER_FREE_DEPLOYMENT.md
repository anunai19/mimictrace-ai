# MimicTrace AI — Stage 11: Render Free Preparation

## Final technical status

**PASS WITH LIMITATIONS** for Render Free compatibility, based on current official Render documentation, repository inspection, local tests, and published-schema checks.

**Actual Render deployment status: BLOCKED / NOT EXECUTED.** No Render account access, authorization, connected-source synchronization, secret-file upload, production key injection, Redis connection test, image build, public URL, HTTPS check, or live request was performed. No production URL is reported. No Git operation, new repository, paid upgrade, public model exposure, model change, or Chrome Web Store action occurred.

This preserves the earlier provider-neutral `docs/PRODUCTION_DEPLOYMENT.md`; it adds a Render-specific path rather than replacing working configuration.

---

## 1. Initial repository and deployment audit

### Local checkout

- Project: `C:\Users\anuna\MimicTrace-AI-RMIPR-Final`.
- Source of truth: local project files.
- Root `.git` directory: **absent**. Therefore committed versus uncommitted changes cannot be determined locally, and no `git status`, `git diff`, `git add`, `git checkout`, `git commit`, `git push`, `git pull`, `git reset`, `git merge`, `git branch`, or `git init` was run.
- Existing GitHub repository, read-only: **`anunai19/mimictrace-ai`**, default branch **`master`**; remote `https://github.com/anunai19/mimictrace-ai`. No repository was created. Local changes are not assumed to be synced.
- Content comparison against remote `master` used remote file listing + SHA-1 blob hashes, not Git. Many pre-existing local/remote differences exist; this session cannot separate earlier user changes from this session's changes because no local Git baseline exists. This session adds only the files listed below and does not repeat completed Stage 10 work.
- No separate Stage 10 report was found inside `docs/`, `reports/`, project root, or `deploy/`. Relevant existing reports inspected include `docs/DEPLOYMENT_READINESS.md`, `docs/DEPLOYMENT.md`, `docs/PRODUCTION_DEPLOYMENT.md`, `docs/ONLINE_DEPLOYMENT.md`, `docs/architecture.md`, `docs/CURRENT_STATUS.md`, `docs/FINAL_AUDIT.md`, `docs/FINAL_TECHNICAL_DOCUMENTATION.md`, `reports/FINAL_COMPLETION_REPORT.md`, `reports/FINAL_EXECUTION_REPORT.md`, `reports/FINAL_RMIPR_COMPLETION_REPORT.md`, `reports/REMAINING_MANUAL_QA.md`, `README.md`, `PROJECT_PROGRESS.md`, `DEVELOPMENT_LOG.md`, `TODO.md`, and historical reports. The Stage 10 report supplied in the preceding session is not a checked-in Stage 10 artifact.

### Existing Stage 10 changes already present

- Root `Dockerfile`, `.dockerignore`, `.env.example`.
- `app/__init__.py`, `gateway/app.py`, safe production checks, production CORS deny-by-default, authentication hardening, Gateway error/schema handling, timeout/rate-limit preservation.
- `gateway/Dockerfile`, `gateway/requirements.txt`, Gunicorn configuration packaging.
- `extension/shared/url-policy.js`, production HTTPS Gateway support, narrow local permissions, `extension/manifest.json`, options/docs.
- `deploy/Dockerfile.online`, `deploy/docker-compose.production.yml`, `deploy/production.env.example`, `deploy/Caddyfile.example`.
- `docs/PRODUCTION_DEPLOYMENT.md`, `docs/DEPLOYMENT_READINESS.md`.
- Backend, Gateway, extension, Frontend, local integration, model, packaging verification from Stage 10.

### Confirmed Render blockers found in Stage 11

1. **Model absent from connected Git checkout.** `models/phishing_url_model.joblib` exists locally but is not remote `master`; `.gitignore` excludes `*.joblib`. Git-connected Render cannot `COPY` it.
2. **Root Dockerfile cannot build on Render Git checkout.** Stage 10 added `COPY models ./models`, re-included `models/phishing_url_model.joblib` in `.dockerignore`, and added build-time `verify_model_artifact('models/phishing_url_model.joblib')`; those cannot verify a model absent from checkout. The root remains suitable for private image/local packaging, not this Render Git path.
3. **Current generic production Dockerfile does not bind Render `$PORT`.** Backend `GUNICORN_BIND`, Gateway `GATEWAY_GUNICORN_BIND`, and Docker `CMD` do not read Render `PORT`; Render expects `0.0.0.0:$PORT`. The Render-specific start script and Gateway command address this without changing application routing.
4. **Provider-neutral Compose does not automatically map to Render.** `deploy/docker-compose.production.yml`, Caddy, and service names are not a Render Blueprint. No assumption was made that Compose works on Render Free.
5. **Private backend networking is paid on Render Free.** Free web services can send private requests to data stores/paid services but cannot receive private network traffic. Selected Free architecture uses backend as a public web service protected by server-side `X-API-Key`, not a private-service claim. No CORS grant compensates for, or weakens, API key auth.
6. **Render Free Key Value is limited.** Free instance has 25 MB RAM, one instance, in-memory only, no persistence, possible restarts/maintenance, connection limit 50. `maxmemoryPolicy=noeviction` prevents eviction but cannot make it persistent; full/unavailable Redis causes application `503`, never disabled rate limiting. One Gateway + one backend share it in the same region.
7. **Render Free has no paid pre-deploy command.** Pre-deploy commands require paid web/private/background services. Model verification moves to `deploy/render_start.sh`, which runs before Gunicorn starts; runtime verification still runs per backend worker. No paid feature is required.
8. **Free-tier runtime constraints.** Free web services: 0.1 CPU / 512 MB RAM, single instance, no persistent disk, no scaling, ephemeral filesystem, no standalone one-off jobs/shell, no attached disk; 15-minute idle spin-down and about one-minute cold start; ephemeral FS lost on restart/redeploy/spin-down; idle services don't consume instance hours while spun down. Workspace shares 750 Free instance hours/month; build pipeline minutes and outbound bandwidth have monthly included amounts and payment/suspension behavior. Render may restart services. No production SLA or persistence is claimed.
9. **Timeout/cold-start mismatch.** Extension timeout is operator-set 250–10,000 ms, default 2,500 ms. Gateway uses 5 s connect + 10 s read. Render Free cold start on one or both services may exceed extension timeout; no retry/false-safe fallback was added. Safe error remains an error, not safe. 
10. **Source sync blocker.** Render can read only source already present in the connected existing repository branch. Local Stage 10 + Stage 11 changes must already be present on that branch by separately authorized source-control work outside this session. Model bytes need not be in Git, but code/config changes do. No Git operation or source upload was performed.

No change risks model integrity or detection behavior. Feature extraction, scoring, thresholds, fusion, calibration, verdicts, evidence handling, model bytes, model location defaults, and detection logic are unchanged. `MIMICTRACE_MODEL_PATH` is set only in the Render-specific deployment to the injected secret-file location; runtime integrity verification remains mandatory.

---

## 2. Critical model-delivery investigation

### Required artifact

```text
Local source: models/phishing_url_model.joblib
Render runtime: /etc/secrets/phishing_url_model.joblib
MIMICTRACE_MODEL_PATH=/etc/secrets/phishing_url_model.joblib
```

Required full SHA-256:

```text
F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371
```

- Local artifact size in this checkout: **3,428 bytes**.
- Local pre-Stage-11 hash: match.
- Local post-Stage-11 hash recheck required before actual upload.
- Artifact must remain byte-for-byte unchanged. Do not upload `models/phishing_url_model.original.joblib`, `models/training_runs/...`, a renamed/reserialized copy, or any replacement. Do not retrain, recalibrate, re-export, modify, or replace it. Do not print artifact contents or secrets.
- `models/model_utils.py::EXPECTED_MODEL_SHA256` pins this digest; `verify_model_artifact` checks it; `models/predict_model.py::load_model` verifies **before** `joblib.load`. `predict_url_features` checks exact feature schema. No verification opt-out is used in production.
- Current `render_start.sh` explicitly calls `verify_model_artifact(os.environ["MIMICTRACE_MODEL_PATH"])`, which does not deserialize the model. Runtime `predict_model` then re-verifies before deserialization in each backend worker. Because `WEB_CONCURRENCY=1`, one backend worker is requested; no hidden extra workers are added.
- Verify local SHA-256 before upload and verify SHA-256 again on any provider-side copy/build artifact before use. Verify inside any built image if an image is built. Runtime rejects mismatch; a failed startup/hash check is a failed deployment, not a reason to disable verification.

### Option comparison — current official Render docs checked

Render docs checked: **Deploy for Free**, **Docker on Render**, **Deploy a Prebuilt Docker Image**, **Using Secrets with Docker**, **Environment Variables and Secrets / Secret Files**, **Blueprint Specification**, **Render Key Value**, **Private Services**, **Private Network**, **Web Services**, **Deploys**, **Health Checks**, **Compute Plans**. Current docs were read in this session; no claim relies only on prior memory.

| Option | Render Free? | Model privacy | Build + runtime SHA verification | Redeploy reliability | Paid / external requirement | Decision |
|---|---|---|---|---|---|---|
| **Render secret file injected at runtime** (`/etc/secrets/phishing_url_model.joblib`) | **Supported.** Secret files available at runtime at `/etc/secrets/<filename>`; protected artifact need not enter Git. Combined secret-file size for a service/environment group ≤ **1 MB**; this file is ~3.4 KB. | Protected Render secret-file store; not public Git, public image, frontend, logs, chat. No public artifact URL. | Hash verify at startup + runtime. Build-time verify is impossible because Docker secret-file injection for builds is not used; Free pre-deploy verification is not available, but startup verification runs. Same retained file + same immutable source + same hash can be rechecked. | **Reliable if** byte-identical secret file remains uploaded, `MIMICTRACE_MODEL_PATH` remains correct, secret retrieval succeeds, and hash check passes. Redeploy retrieves injected secret again; no persistent disk needed. Pin source code version; use an immutable image digest only if switching to image-backed deployment. | No paid Render feature or external model store. Render account + secret upload still required. Secret files are plaintext in provider; access controls remain operator responsibility. | **SELECTED** |
| **Build local Docker with model; push private container registry** (`runtime: image` / prebuilt image + registry credential; `FROM` + `COPY`, build-time verify, runtime verify) | **Render Free can pull private images** from supported registries (Docker Hub, GitHub Container Registry, GitLab Container Registry, Google Artifact Registry, AWS ECR) with credentials; image-backed Free web service remains. Private registry itself may have costs. | Private registry repo/image; no Git/public model. Registry image contains model in a private layer; do not make image public; secret scan before push; delete/rotate exposed artifacts if ever exposed (no such action performed). | Build-time SHA verification before push; recheck source + pushed artifact; image build + in-image check + runtime check. Local **Docker unavailable in this session**. | **Reliable with** retained private registry artifact + read-scoped credential + immutable digest + no tag mutation; re-pull on every restart/redeploy/failover. Same model bytes verified again at runtime. | Requires local Docker or trusted build environment + external private registry + registry credential + securely transfer local model + pushed image; no paid Render feature shown, but external requirement. Not minimal Free. | Supported fallback; not selected |
| **Private object storage + secure retrieval** (for example provider-managed private artifact bucket; no real service selected) | Render Free itself doesn't supply this model store. Can fetch at **startup** into ephemeral `/tmp` or `/app/models`, then verify SHA-256, if a supported secure client/tool is added; can fetch at **build** only with a separate BuildKit secret mount + explicit step; secure **build-time retrieval into image** would create private image as above. | Private bucket + least-privilege short-lived read credential; HTTPS only; no public object URL; no secrets in repo/logs/render.yaml. Bucket access remains provider configuration. | Retrieve pinned version; verify SHA-256 after retrieval + at runtime; optional atomic rename only after hash check; verify reproducibility. No silent fallback to another artifact. | **Reliable if** object version is immutable, checksum pinned, credentials retained, retrieval service available, and checksum checked; re-download on every ephemeral restart/deploy. Free ephemeral FS requires retrieval on each start. | Requires external private service + storage + credentials + secure retrieval implementation; possible service charges; no secure practical free option established; not used. | Supported in principle; not selected |
| **Render BuildKit secret mount, then copy secret into image layer** | BuildKit secret mounts are supported for Docker builds on Render; secret files in `.dockerignore` can still be mounted; `required=true` possible. | Secret mount itself isn't persisted, **but any output copied into image layers is persisted**. Private registry/image still required; output image must not be public. | Verify mounted source SHA-256; verify output artifact + runtime. | Reliable if private image + immutable digest retained; rebuild re-fetches secret. | Private registry + Render secret file + careful layer hygiene; no advantage over selected runtime secret for Free Git deployment. | Rejected due avoidable private-image requirement + accidental persistence risk |
| **Public Git / public image / public object URL / unsigned download / checksum-disabled** | Technically reachable in some forms, **forbidden** | Model exposed; no | No meaningful protection | Not acceptable | No external account doesn't make public model safe | **REJECTED** |
| **Render persistent disk + runtime-only secret fetch** | Free web services **cannot attach persistent disk**; paid only. Ephemeral runtime retrieval + SHA check still works on Free; persistent cache isn't needed. | Private source required | Runtime SHA verification + optional cache verification | Disk not reliable/shared on Free | Paid disk not necessary | Not selected |

### Model-delivery conclusion

A **secure and practical Render Free option exists**: upload unchanged `phishing_url_model.joblib` as a **Render secret file**, not Git; inject it at `/etc/secrets`, point `MIMICTRACE_MODEL_PATH` at it, run startup SHA-256 verification, and rely on mandatory pre-deserialization runtime SHA-256 verification. No paid feature or external object store is required; a private registry is an alternative, not a prerequisite. Nothing was silently changed in model location/delivery for existing local, provider-neutral, or `deploy/Dockerfile.online` configurations. Actual upload + verification is blocked externally.

Render itself stores secret files as plaintext, like environment secrets; security depends on provider access controls. Do not print values in Dashboard screenshots, logs, shell output, `render.yaml`, chat, or source. Secret-file injection does not make insecure application code safe.

---

## 3. Render Free architecture selected

```text
Chrome extension
    │ HTTPS POST /analyze  {"url":"..."}; no X-API-Key; no backend key
    ▼
Render Free public web service: mimictrace-ai-gateway
    │ POST /api/analyze/lite
    │ X-API-Key: server-side MIMICTRACE_API_KEY injected by Gateway
    ▼
Render Free public web service: mimictrace-ai-backend   [publicly reachable, API-key protected; not private on Free]
    │ verified read-only injected model at /etc/secrets/phishing_url_model.joblib
    ▼
MimicTrace detection + verified model + evidence fusion (unchanged)

Render Free keyvalue: mimictrace-redis
    ├── Gateway shared rate limits (gateway:ratelimit:...)
    └── Backend shared rate limits (mimictrace:ratelimit:...)

Render infrastructure load balancer
    └── HTTPS termination on generated HTTPS Render URL; HTTP redirects to HTTPS
```

- Chrome extension → **HTTPS Render Gateway** → backend; **protected model**.
- No custom domain. Render-provided `https://<actual-render-gateway>.onrender.com`; no invented hostname. Backend Render-provided `https://<actual-render-backend>.onrender.com`; no invented hostname.
- **Backend + Gateway = two Free web services**, in same region, plus **one Free Render Key Value**. Backend remains publicly reachable on Free but all `/api/*` requires backend API key in production; `/health` intentionally remains public. No backend API key reaches extension.
- No `<all_urls>`, CORS wildcard, localhost production URL, arbitrary upstream destination, arbitrary backend path, or extension-supplied key.
- `MIMICTRACE_CORS_ORIGINS=""`. No CORS needed for Chrome extension → Gateway → backend. Do not add a frontend origin. Optional separate browser callers would require exact HTTPS origins, not wildcard.
- Gateway `MIMICTRACE_BACKEND_URL` is populated by Render `fromService` referencing backend `RENDER_EXTERNAL_URL`, not localhost and not an invented URL. It points to public backend on Free because private backend cannot receive private network traffic. Backend API key protects `/api/*`.
- Gateway has fixed server-side destination + `/api/analyze/lite`; it cannot forward `/api/analyze`, `/api/analyze/deeper`, arbitrary paths, or user-chosen backend. Response schemas + safe errors + size/timeout limits remain unchanged.
- `MIMICTRACE_API_KEY` generated/set securely in provider; **same matching value on backend + Gateway only**; no value in repo, render.yaml, logs, extension, chat. Requirement `sync:false` on both services; no `VITE_*`.
- Free instance sleep/cold starts are operational limitations, not permission to disable auth/rate limiting or claim reliable real-time checking. No retries or fallback safe verdict added.

### Production environment

**Backend `mimictrace-ai-backend`.** `MIMICTRACE_ENV=production`; `MIMICTRACE_API_KEY` secret; `MIMICTRACE_MODEL_PATH=/etc/secrets/phishing_url_model.joblib`; `MIMICTRACE_RATE_LIMIT_PER_MINUTE` positive (`30` in safe blueprint); `MIMICTRACE_RATE_LIMIT_BACKEND` from Render Key Value `connectionString`; `MIMICTRACE_CORS_ORIGINS=""`; `MIMICTRACE_TRUSTED_PROXIES="0"` until verified; `WEB_CONCURRENCY="1"`; `GUNICORN_TIMEOUT="60"`; `PORT` Render-provided; `PYTHONDONTWRITEBYTECODE=1`; `PYTHONUNBUFFERED=1`. No `GUNICORN_BIND`; Render-specific start binds `0.0.0.0:${PORT}`. No `MIMICTRACE_MODEL_SHA256` override. No persistent app data. `MIMICTRACE_MODEL_PATH` names secret-file location, not a public URL.

**Gateway `mimictrace-ai-gateway`.** `GATEWAY_ENV=production`; `MIMICTRACE_API_KEY` matching backend secret; `MIMICTRACE_BACKEND_URL` from backend `RENDER_EXTERNAL_URL`; `MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE` positive (`30` in safe blueprint); `MIMICTRACE_GATEWAY_RATE_LIMIT_BACKEND` from Render Key Value `connectionString`; `MIMICTRACE_TRUSTED_PROXIES="0"` until verified; `GATEWAY_WEB_CONCURRENCY="1"`; `GATEWAY_GUNICORN_TIMEOUT="60"`; `PORT` Render-provided; `GATEWAY_GUNICORN_BIND` not used because `dockerCommand` binds `0.0.0.0:${PORT}`. No `MIMICTRACE_GATEWAY_TRUSTED_PROXIES`. No local CORS secret.

**Render Key Value `mimictrace-redis`.** `plan=free`; `region=oregon` (same region as services); `ipAllowList=[]` private-only; `maxmemoryPolicy=noeviction`; `persistenceMode="off"` required on Free; no public Redis; no secrets in render.yaml; connection URL injected server-side. Both rate limiters use shared atomic `INCR` + `EXPIRE`, fixed 60-second windows. Backend keys begin `mimictrace:ratelimit:`; Gateway keys begin `gateway:ratelimit:`. No production rate-limit disable. Redis unavailable / unset / error / eviction-pressure / restart-loss scenarios must not produce access; requests return safe `503`. `429` includes `Retry-After` when supplied. On Free restarts rate-limit counters can reset; this is a limitation, not fail-open. Backend + Gateway rate limits are independent. No app monthly quota claims.

### Trusted proxy

Render web services sit behind Render infrastructure; inbound HTTPS is terminated and forwarded. Public Gateway must remain HTTPS. Current safe render.yaml leaves `MIMICTRACE_TRUSTED_PROXIES=0`. **Do not blindly set `1`.** Set Gateway hop count to `1` only after verifying actual Render `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Forwarded-Host`, and untrusted-header sanitization, with no additional trusted proxy. With no trusted proxy correction, per-client Gateway rate limiting keys on proxy address. Backend receives Gateway, not original Chrome client; backend source-IP rate limiting is an additional cap. Backend `MIMICTRACE_TRUSTED_PROXIES` remains `0` because Gateway doesn't forward original client X-Forwarded-For. Render native-runtime `FORWARDED_ALLOW_IPS=*` in Render docs does not automatically establish application trust; this Docker app reads `MIMICTRACE_TRUSTED_PROXIES`. No other trusted proxy is inserted.

### Health / readiness

- `GET /health` backend + Gateway returns `200 {"status":"ok"}`; Render `healthCheckPath=/health`; `/health` is **liveness**, not proof model + Redis + backend + inference work.
- `render_start.sh` model hash verification runs at startup. `predict_model` verifies model hash before load. A live harmless `POST /analyze` through Gateway verifying schema + `analysis.prediction`, risk output, and no false-safe error is required. Verify Gateway→backend `401` with missing/invalid key and success with matching key without printing key; verify no extension key; verify Redis `PING`, shared counters, outage + recovery; verify model SHA-256; verify public HTTPS; verify safe `400`, `401`, `429`, `503`, `504`, `502`, `413`, invalid response, timeout, backend unavailable, rate recovery; verify `Retry-After`. Check secrets in Render logs/responses/extension package.
- `GET /health` remains available to Render while idle; first inbound request after spin-down wakes service. Health check doesn't eliminate cold starts.

### Persistent storage / memory

- Application needs no persistent scan database, user-data volume, uploads, logo store, dataset, or writable model. Model secret file is read-only intent; Docker deployment would mount read-only if supported; no persistent disk selected on Free. Ephemeral FS need not contain model because secret injection restores it.
- Model bytes themselves are tiny; **runtime RAM is not**. Local single-process check (not Render Free measurement): **RSS idle 43.9 MiB; app created 152.1 MiB; after real `/api/analyze/lite` + verified prediction 163.8 MiB**. This only suggests further Render Free testing; it isn't a guarantee. No invented Render memory measurement. Keep `WEB_CONCURRENCY=1`, test actual Render RSS + concurrent requests, then choose plan/memory only after measured peak + headroom. 512 MB Free cannot be assumed sufficient under production load. No persistent app storage backup needed because none exists. Render Key Value Free cannot persist; no claim rate-limit history survives restart. Caddy/Render TLS state in provider-neutral docs irrelevant here.

### What Free cannot satisfy

Render Free is useful for evaluation, not guaranteed production availability. No paid plan selected. No claim all "production-ready" requirements (HA, persistent rate-limit state, backups, monitoring retention, SLA, private backend, provider-level restrictions, always-on cold starts, strict capacity) are met on Free. Core production security checks in code remain enabled. Official Render says Free instances are not for production applications; this report calls result **PASS WITH LIMITATIONS**, not unconditional production certification.

---

## 4. Render-specific files added (no unrelated refactor)

| File | Reason |
|---|---|
| `render.yaml` | Safe Render Blueprint: two Free web services + Free Key Value; existing repo; no secrets; production checks; rate limits; shared Redis; secret-file model path; correct Docker paths/contexts; Render `PORT`; Render-generated backend URL; no custom domain. **Not synced/deployed.** |
| `deploy/Dockerfile.render` | Render Free Git-Docker backend image that omits model bytes from Git, copies only required backend/model code, installs existing pinned production requirements, and runs `render_start.sh`. Does not alter root `Dockerfile`. No model artifact, env secret, API key, Redis URL, or generated secret. |
| `deploy/render_start.sh` | Verify `MIMICTRACE_MODEL_PATH` SHA-256 before startup; bind Gunicorn to `0.0.0.0:${PORT:-10000}`; preserve existing `gunicorn.conf.py`; no secret printing; no model deserialization in preflight. Runtime still verifies before `joblib.load`. |
| `docs/RENDER_FREE_DEPLOYMENT.md` | Stage 11 audit, evidence, model-delivery comparison, official-doc verification, selected architecture, exact environment/setup, Free limitations, test results, blockers, next actions. |

### Existing files inspected

- `Dockerfile`, `deploy/Dockerfile.online`, `gateway/Dockerfile`, `Procfile`, `gateway/Procfile`, `gunicorn.conf.py`, `gateway/gunicorn.conf.py`, `.dockerignore`, `.gitignore`, `.env.example`, `deploy/*`, `wsgi.py`, `run.py`, `requirements.txt`, `requirements-prod.txt`, `requirements-dev.txt`, `gateway/requirements.txt`, `gateway/app.py`, backend `app/__init__.py`, `app/routes.py`, model `models/predict_model.py`, `models/model_utils.py`, `models/model_utils.EXPECTED_MODEL_SHA256`, packaging, docs.
- Chrome `extension/manifest.json`, `extension/shared/protocol.js`, `extension/shared/url-policy.js`, `extension/background/api-client.js`, `extension/background/service-worker.js`, `extension/background/navigation-monitor.js`, `extension/ui/options.*`, `extension/README.md`, `extension/tests/*`, `extension/package.json`.
- Production artifacts `models/phishing_url_model.joblib`, `models/phishing_url_model.original.joblib`, `models/training_runs/...`; only hash reads, no model writes.
- Environment names (not secret values), existing `.env.example`, `frontend/.env.example`, existing `frontend/.env.local`, no root `.env` created; no secret values printed. Existing environment files/assets untouched.
- No Frontend source changed; Frontend regression tested only.

### Existing files intentionally not modified

`app/routes.py`, `app/__init__.py`, `detection/*`, `intelligence/*`, `models/phishing_url_model.joblib`, `models/phishing_url_model.original.joblib`, `models/training_runs/*`, `models/predict_model.py`, `models/model_utils.py`, `models/train_model.py`, `frontend/*`, existing `.env`, `.env.local`, `.env.example`, root `Dockerfile`, `deploy/docker-compose.production.yml`, `deploy/Dockerfile.online`, `deploy/Caddyfile.example`, `docs/PRODUCTION_DEPLOYMENT.md`, tests unrelated to Stage 11. No unrelated cleanup, backups, user file removal, generated cache removal, or formatting rewrite.

---

## 5. Conditional setup — operator actions, not performed

1. **Verify source.** Ensure every required code/config change, including `render.yaml`, `deploy/Dockerfile.render`, `deploy/render_start.sh`, and this doc, is already present on the **existing** repository's connected branch. No Git commands. Connect Render to existing `anunai19/mimictrace-ai`; do not create another repo. Confirm no accidental secrets or model bytes in source control. Source `master` currently lacks `render.yaml`; source synchronization requires separate explicit action outside this session.
2. **Verify model.** PowerShell:
   ```powershell
   $Expected='F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371'
   $Actual=(Get-FileHash -Algorithm SHA256 -LiteralPath models\phishing_url_model.joblib).Hash
   if ($Actual -cne $Expected) { throw 'Model SHA-256 mismatch' }
   ```
   Compare only digest, not model contents. Re-run after. Preserve byte-for-byte artifact.
3. **Render Free Blueprint.** With separate provider authorization + explicit public-deployment authorization, Render Dashboard → New Blueprint → existing repo `render.yaml`, choose **Free**; create no paid service. Both web services + Key Value in same region. Or create equivalent services manually. Confirm plan `free`, `numInstances=1`, `WEB_CONCURRENCY=1`, `GATEWAY_WEB_CONCURRENCY=1`, no disk, no custom domain, no `<all_urls>`. `render blueprints validate render.yaml` if Render CLI v2.7+ is separately installed + authorized; **not run here**.
4. **Secrets.** In provider secret UI only (never chat/terminal output/source):
   - `MIMICTRACE_API_KEY` on backend + Gateway, matching strong random value generated inside provider secure mechanism or transferred securely; no user-pasted value in chat.
   - Backend secret file `phishing_url_model.joblib`, byte-identical upload; name exactly `phishing_url_model.joblib`, mounted at `/etc/secrets/phishing_url_model.joblib`; combined secret-file capacity check including other secrets ≤1 MB. Keep no secret files in Git/public assets.
   - `MIMICTRACE_MODEL_PATH=/etc/secrets/phishing_url_model.joblib`.
   - `MIMICTRACE_RATE_LIMIT_PER_MINUTE`, `MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE`, `MIMICTRACE_RATE_LIMIT_BACKEND`, `MIMICTRACE_GATEWAY_RATE_LIMIT_BACKEND` as needed; blueprint injects Render Key Value `connectionString`. Never set rate limit to `0`, `sync:false` key as blank forever, invalid value, or `MIMICTRACE_GATEWAY_TRUSTED_PROXIES`.
   - No secrets in render.yaml `value`, `generateValue`, Docker `ARG`, `ENV`, `COPY`, image layer, build log, app log, or `VITE_*`. `sync:false` only prompts securely in provider; values must not be pasted here.
5. **Proxy verification.** Confirm Render's forwarded headers + sanitization + actual hop count. Leave `MIMICTRACE_TRUSTED_PROXIES=0` unless verified; set `1` for Gateway only when actual topology requires it. Don't trust `X-Forwarded-For` from arbitrary internet clients. Backend `0`. CORS remains empty for extension-only.
6. **Render URLs.** After actual successful deploy, obtain generated **backend** `RENDER_EXTERNAL_URL` + **Gateway** `RENDER_EXTERNAL_URL`; verify Gateway receives correct backend value; no URL invented. Public Gateway `https://<actual-render-gateway>.onrender.com`. Check generated backend `https://<actual-render-backend>.onrender.com` only inside trusted diagnostics; don't print keys.
7. **Health + live.** `GET https://<actual-render-gateway>.onrender.com/health`. Run harmless `POST https://<actual-render-gateway>.onrender.com/analyze` `{"url":"https://example.com/login"}`. Verify `success`, `message`, `analysis`, `analysis.prediction`, `risk_assessment`, schema, verdict unchanged, `prediction.status`, no key. Test `/health`, `400`, `413`, `429`, `503`, `504`, `502`, safe errors, timeout, Retry-After, Redis down + recover, auth wrong + correct, no key exposure, cold start. Render Free first request after sleep may fail/timeout; don't mark success without actual evidence.
8. **Chrome extension.** Real Chrome + package local + production. Confirm saved `gatewayOrigin=https://<actual-render-gateway>.onrender.com`, matching host permission `https://<actual-render-gateway>.onrender.com/*`, preserve `http://127.0.0.1:8000`, `http://localhost:8000`, `http://127.0.0.1`, `http://localhost`, `http://127.0.0.1:8000`, local `backendOrigin`, no privileged key, narrow permissions, strict CSP, no `<all_urls>`, no backend permission. Rebuild after URL changes; scan ZIP all files. Manual/auto + warnings + interstitial + safe rendering + timeout + rate limit. No Chrome Web Store without separate explicit approval.

---

## 6. Validation in this session

### Re-run required current tests

Final local runs after Stage 11 changes; no Render service was used. All commands run in `C:\Users\anuna\MimicTrace-AI-RMIPR-Final`; actual session `PYTHONPATH` included only temporary test dependencies outside repo where needed. No test result was invented. Existing pre-existing local services were untouched; tests don't require alternate-port checks to rerun.

1. `python -m pytest -q tests`
2. `python -m pytest -q gateway/tests`
3. `node --test extension/tests/*.test.mjs`
4. `npm test --silent` in `frontend/`
5. `python -m pip check`
6. Model SHA-256 before + after + required `F498...` compare.
7. Render Blueprint **published JSON Schema** per-service checks + root key inspection; `render.yaml` YAML parse. **Render CLI `render blueprints validate` NOT EXECUTED**; full root `jsonschema` checker hit evaluated-annotation behavior, but per-service `serverService`, `serverService`, `redisServer` checks passed against downloaded current schema. This is not Render-side validation.
8. `render_start.sh` **shell syntax PASS**; real startup `verify_model_artifact` against `models/phishing_url_model.joblib` **PASS**; argument construction **PASS** (`--config gunicorn.conf.py wsgi:app --bind 0.0.0.0:12345`, with test `PORT=12345`) using a temporary Gunicorn stub. **Actual Gunicorn startup NOT EXECUTED**; no Docker; no injected secret-file test on Render; no POSIX `sh` on `PATH`, but Git for Windows `C:\Program Files\Git\bin\sh.exe` was used. This is not a Render test.
9. **Docker build + in-image SHA NOT EXECUTED**; Docker unavailable. Render image build NOT EXECUTED. No secret scan of actual provider image; source package scan from Stage 10 + inspection; no model exposure occurred.
10. **Real Redis integration NOT EXECUTED**; no Redis server/Render Key Value. Unit + injected failure tests are not real Redis integration. No `Lua` script test against Valkey/Redis. `noeviction` + `persistenceMode=off` are configuration, not tested Free instance behavior.
11. **Local backend + Gateway integration** from Stage 10 remains evidence; no Render integration. 
12. **Chrome verification NOT EXECUTED** in real Chrome; Node package tests + packaging verification are not browser testing. No claim historical Edge/Chrome testing proves this Stage 11 Render package.
13. **Render health + live end-to-end NOT EXECUTED**; no HTTPS/public URLs.

### Final test counts

Exact current-session results; historical Stage 10 baselines are not substituted. Failures: **0** in every suite below. Final test run date: **2026-12-11**.

- Backend `python -m pytest -q tests`: **483 passed, 2 skipped, 173 subtests passed**. Skips: two Windows directory-symlink tests in `tests/test_train_model.py`, `WinError 1314` because required symlink privilege isn't held. Production model untouched.
- Gateway `python -m pytest -q gateway/tests`: **30 passed, 16 subtests passed; 0 skipped**.
- Chrome extension `node --test extension/tests/*.test.mjs`: **71 passed; 0 failed; 0 skipped**. Node tests aren't Chrome testing.
- Frontend optional `npm test --silent` (`frontend/`): **4 test files passed; 74 tests passed; 0 failed; 0 skipped**.
- `python -m pip check`: **No broken requirements found.**
- Model SHA-256 before + after Stage 11 + final recheck: **match `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`**; 3,428 bytes. No model write.
- `render.yaml` YAML + per-service current Render JSON Schema checks: **PASS**; Render CLI + Render-side validation **NOT EXECUTED**.
- `render_start.sh`: shell syntax **PASS**; real `verify_model_artifact` **PASS**; `PORT` + arguments **PASS with stub**; actual Gunicorn **NOT EXECUTED**.

---

## 7. Security / production readiness

### Verified in source + local tests

- Production `MIMICTRACE_ENV=production`, `GATEWAY_ENV=production`; no production localhost; no local development removal; no public `FLASK_DEBUG`; Gunicorn not Flask dev server; no arbitrary CORS `*`; no privileged key in extension; Gateway injects `X-API-Key`; backend production API key required + constant-time check; server-side secrets; no secrets in render.yaml or Dockerfile.
- Public Gateway HTTPS generated by Render; no custom domain; no insecure public HTTP; no backend key in responses; safe errors; response validation; request limits; timeout; rate limiting + shared Redis fail-closed; trusted proxies default `0`; security headers retained; CSP strict in extension; safe `textContent`.
- Model SHA-256 pinned + checked at startup + runtime; no `joblib` in public Git/frontend/extension; secret-file delivery not public; no `phishing_url_model.original`; no training; read-only intent; no model relocation silently changed.
- No app persistent data created; no disk required; Redis only rate-limit storage; Free Key Value limitations explicit. 
- No hidden provider CORS/frontend/proxy/secrets changes; no unrelated refactor.

### Not proven on Render Free

Actual source sync, image build + in-image hash, provider secret-file injection + permissions, provider `/etc/secrets` location + retained artifact + redeploy retrieval, actual `PORT` + process start + memory + CPU + cold starts + spin-down + restarts, Valkey/Redis Lua + `noeviction` + shared atomic limits + restart/failure + monthly limits, private proxy `X-Forwarded-*`, Render public HTTPS + DNS + TLS + domain restrictions, production auth + invalid-key + Redis + backend + Gateway testing, request/response + error + rate + cold-start E2E, real Chrome, provider monitoring/backups/rollback/quotas/cost controls, Free disclaimer that Free isn't intended for production. No paid plan or external service provisioned.

---

## 8. Remaining blockers — exact next actions

### Blocked external actions

1. **Render account + access + explicit authorization.** Confirm existing Render workspace, permissions, region, source connection to **existing `anunai19/mimictrace-ai`**, branch containing Stage 10 + Stage 11 source, Free plan eligibility + remaining Free instance hours/pipeline/bandwidth + no unwanted billing, monthly limits, no paid features, explicit public-deployment approval. No account created.
2. **Source availability.** Make already-prepared local changes available on connected repo branch **outside this session**. No `git add`, commit, push, pull, checkout, branch, merge, reset, init, or repo creation. Model need not be pushed; source config must be.
3. **Protected model delivery.** Re-verify local SHA-256; upload byte-identical `models/phishing_url_model.joblib` as private Render secret file `phishing_url_model.joblib`; ensure combined secret files ≤1 MB; keep `/etc/secrets/phishing_url_model.joblib`; ensure no `.original`, training copy, public model, accidental `COPY`, logs, or chat exposure; verify provider-side redeploy retrieval + SHA. No value printing.
4. **Production secrets.** Securely set matching server-side `MIMICTRACE_API_KEY` on backend + Gateway. `sync:false` is not a value. No secret in chat. Securely supply any provider-required credentials; no actual `MIMICTRACE_API_KEY`, Redis password/URL, registry token, certificate key, or provider token values requested in chat. `MIMICTRACE_RATE_LIMIT_BACKEND`, `MIMICTRACE_GATEWAY_RATE_LIMIT_BACKEND`, `MIMICTRACE_BACKEND_URL`, `MIMICTRACE_MODEL_PATH`, `MIMICTRACE_CORS_ORIGINS`, `MIMICTRACE_TRUSTED_PROXIES`, `MIMICTRACE_RATE_LIMIT_PER_MINUTE`, `MIMICTRACE_GATEWAY_RATE_LIMIT_PER_MINUTE`, `GATEWAY_ENV`, `MIMICTRACE_ENV`, `PORT`, `WEB_CONCURRENCY`, `GATEWAY_WEB_CONCURRENCY`, `GUNICORN_TIMEOUT`, `GATEWAY_GUNICORN_TIMEOUT` are actual setting names, not permission to invent values.
5. **Render Key Value.** Provision Free Render Key Value in same region, private `ipAllowList=[]`, `noeviction`, Free `persistenceMode=off`, inject `connectionString`, verify Valkey/Redis `PING`, `EVAL` Lua `INCR` + `EXPIRE`, key expiry, shared `429`, `Retry-After`, `503` on outage + fail-closed + recovery + restart reset + memory/full + monthly + Free limitations. No real Redis test performed. Don't turn limiting off. A paid persistent instance would require separate provider authorization + cost review, not selected.
6. **Render services + PORT + proxy.** Deploy backend + Gateway Free web services, one instance each, same region, no disk, `PORT` binding, `WEB_CONCURRENCY=1`, `GATEWAY_WEB_CONCURRENCY=1`, correct Docker `CMD` + `dockerCommand`, backend URL + health checks, HTTPS + no custom domain. Verify trusted proxy hop count + `X-Forwarded-*` + no spoofing + per-client vs shared rate caps. Backend public on Free + API key + restrictive CORS + no private-service claim. No process was started on Render.
7. **Build + model + resources.** Trusted provider Docker build + image inspection + secret scan + in-image/runtime SHA + no model in Git; verify startup logs safe + no secrets; verify actual per-worker memory + CPU + cold starts + real requests + bandwidth/pipeline + rate + outbound + scaling + restarts + restore + rollback + monitoring + backups relevant + provider logs + Free spin-down + instance-hour exhaustion. Local RSS numbers aren't Render evidence. No paid upgrade.
8. **Production + Chrome verification.** Run section 5. Only then report actual service status + generated HTTPS URLs + test evidence. Chrome requires real browser + actual matching host permission + production Gateway + no secrets + package. Separate Chrome Web Store explicit approval.

### Final status labels

- Render Free technical compatibility: **PASS WITH LIMITATIONS**.
- Safe Render configuration + secure model-delivery plan + source changes: **PASS** (prepared only).
- Actual Render Free deployment + production verification: **BLOCKED**.
- Render Docker/Redis/Render CLI validation: **NOT EXECUTED**.
- Real Chrome verification: **NOT EXECUTED**.
- Chrome Web Store: **NOT EXECUTED**; separate approval required.
- Unconditional Free-tier production readiness: **BLOCKED** by Free limits + external verification, not by required model confidentiality; secure practical Free model delivery exists.

### One exact next action

**Provide explicit Render Free deployment authorization + access to the existing `anunai19/mimictrace-ai` repo + a separately synchronized source branch containing Stage 10 + Stage 11; choose an existing Free Render workspace/region; authorize provisioning two Free web services + one Free private Key Value; securely upload the byte-identical verified `phishing_url_model.joblib` secret file and matching `MIMICTRACE_API_KEY` in provider secrets; keep `MIMICTRACE_MODEL_PATH=/etc/secrets/phishing_url_model.joblib`, `MIMICTRACE_ENV=production`, `GATEWAY_ENV=production`, positive backend + Gateway rate limits + injected Redis, `WEB_CONCURRENCY=1`, `GATEWAY_WEB_CONCURRENCY=1`, verified proxy setting; then run sections 5–8.** No secrets should be pasted into chat or printed.
