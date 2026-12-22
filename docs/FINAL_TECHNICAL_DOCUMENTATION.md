# MimicTrace AI — Final Technical Documentation

**Working copy:** `C:\Users\anuna\mimictrace-ai-complete`  
**Scope:** local college demonstration and research prototype, not production security software  
**Backend origin:** `http://127.0.0.1:5000`  
**Model artifacts are read-only for this project:** no retraining or threshold changes are part of the final workflow.

## 1. Project overview

MimicTrace AI is a Flask + local-JavaScript web application and Manifest V3 browser extension for **website-impersonation and phishing indication**. It accepts a URL, validates and normalizes it, extracts ten deterministic URL features, optionally applies a hash-verified local logistic-regression model, collects bounded evidence in lightweight or deeper mode, and produces an explainable heuristic assessment.

The result is **not a guarantee of safety or maliciousness**. `likely_safe` means limited support for no observed indicators under the implemented checks, not proof. `inconclusive`, `unavailable`, `error`, `not_run`, backend failure, timeout, invalid response, or insufficient evidence must never be shown as safe. Suspicious and high-risk results require user attention; the extension warns after navigation and does not pre-block the first request.

## 2. Implemented features

### Web application

- Flask application factory in `app/__init__.py`.
- Dashboard at `GET /`.
- `GET /health` returning `{"status":"ok"}`.
- `POST /api/analyze` — URL normalization, ten-feature extraction, optional local model prediction.
- `POST /api/analyze/lite` — lightweight fused assessment with no target-site network retrieval.
- `POST /api/analyze/deeper` — bounded HTML, DNS, WHOIS/domain, TLS, brand, optional visual, and relationship evidence plus fusion.
- JSON request validation, size limits, sanitized errors, optional per-process API rate limiting, and security headers.
- Professional dark dashboard, responsive layout, loading states, errors, evidence cards, relationship view, risk explanation, recommended actions, limitations, report copying, and raw JSON. Static decorative dashboard elements are not live telemetry.
- No client-side `innerHTML` injection; untrusted text is rendered as text.
- Frontend assets are vendored locally. No CDN is required.
- No persistent evidence database is implemented.

### Detection and AI

- `detection.url_analyzer.analyze_url`.
- Fixed ten-feature order: `url_length`, `hostname_length`, `path_length`, `dot_count`, `hyphen_count`, `at_symbol_count`, `digit_count`, `uses_https`, `uses_ip_address`, `suspicious_keyword_count`.
- Scheme-less input is normalized to `https://`; root `/` and empty root path are equivalent; non-root paths remain distinct; HTTP/HTTPS only; malformed/out-of-range ports rejected; dangerous schemes rejected.
- `StandardScaler` → `LogisticRegression(class_weight="balanced", max_iter=1000, random_state=42, C=1.0, solver="lbfgs")`.
- Fixed model label mapping `0=legitimate`, `1=phishing`; source UCI labels `0=phishing`, `1=legitimate` are inverted correctly.
- Model is loaded lazily after SHA-256 verification; invalid hash, missing artifact, invalid schema, or inference error produces unavailable prediction without converting missing evidence to safe.
- `models.train_model` exists, but this project’s final workflow **does not retrain**. Training requires explicit approval and is not needed for demonstration.
- Evidence records use `observed`, `unavailable`, `error`, `not_run`, JSON-safe observations, and uncertainty lists.
- `detection.evidence_fusion.fuse_evidence` combines positive/negative indicators, removes duplicate signals, applies group caps, clamps 0–100, computes evidence sufficiency, verdict, verdict reason, recommended actions, and limitations.
- Risk levels: `low` 0–24, `moderate` 25–49, `high` 50–74, `critical` 75–100, or `inconclusive`. Verdicts: `likely_safe`, `low_concern`, `suspicious`, `high_risk`, `inconclusive`.
- `likely_safe` requires observed HTML and sufficient evidence; it is never emitted for failed, unavailable, or insufficient checks.
- `risk_score` is not probability; there is no calibrated `confidence` output.
- Text brand analysis uses a small local catalog (Google, Microsoft, Apple, Amazon, PayPal), incomplete Unicode confusable mappings, token and one-edit checks; runtime brand registration is in-memory only. Resemblance is not ownership or affiliation.
- Visual analysis uses static PNG/JPEG logo crop, bounded image processing, 64-bit pHash/dHash, calibrated local thresholds, asset integrity verification, and own-brand-only MimicTrace AI catalog. No third-party brand coverage; no visual evidence from merely fetching a website screenshot.
- Browser-extension `likely_safe`/`low_concern` are quiet; `suspicious`/`high_risk` notify and show interstitial; inconclusive/failed show `?` and safety unknown; informed **Proceed anyway** is available on suspicious warning; true pre-navigation blocking is not implemented.

### Security boundaries

- Only HTTP/HTTPS target URLs; dangerous schemes rejected.
- `detection.destination_safety` rejects invalid destinations, credentials in target URLs, private/loopback/link-local/reserved/multicast/unspecified addresses, non-public DNS answers, unsafe redirects, and DNS rebinding; validated addresses are pinned for outbound connections.
- Deeper HTML requires HTTPS on port 443; bounded redirects, no script execution, no raw page return, no form submission; max body/tag/header sizes; ten-second HTML deadline; worker cleanup; Windows Job Object on supported Windows path.
- DNS maximum five-second shared deadline and bounded records; TXT values redacted; WHOIS subprocess, bounded response, five-second deadline, allowlisted fields; TLS verified trust store, no verification bypass, five-second deadline.
- Logo max 5 MiB, 4096×4096, 12M decoded pixels, static PNG/JPEG only; no external image fetch; internal errors sanitized.
- Concurrent deeper analysis limited per process; browser extension has timeout; optional API rate limit is per process.
- Model is not loaded unless hash matches pinned SHA-256; model provenance is preserved.
- No application-level user authentication is implemented; local-only operation is not internet production security.

## 3. System architecture

```text
User
 ├─ Web dashboard (app/templates + app/static)
 └─ Edge/Chrome MV3 extension (extension/)
        │
        ▼
Flask app (app.create_app)
  ├─ app/routes.py
  │   ├─ POST /api/analyze
  │   ├─ POST /api/analyze/lite
  │   └─ POST /api/analyze/deeper
  ├─ security headers, size limits, optional rate limit, GET /health
  │
  ├─ detection/
  │   ├─ url_analyzer.py           ten URL features
  │   ├─ destination_safety.py     SSRF/public destination validation
  │   ├─ html_fetcher.py           bounded HTTPS retrieval
  │   ├─ html_analyzer.py          static HTML indicators
  │   ├─ brand_analyzer.py         local text brand checks
  │   ├─ visual_analyzer.py        image validation + pHash/dHash
  │   ├─ visual_catalog.py         asset integrity + calibration
  │   ├─ evidence.py               EvidenceRecord
  │   └─ evidence_fusion.py        heuristic risk assessment
  │
  ├─ intelligence/
  │   ├─ dns_lookup.py             A/AAAA/MX/NS/TXT
  │   ├─ domain_lookup.py          bounded WHOIS
  │   ├─ certificate_analysis.py   verified TLS summary
  │   └─ relationship_graph.py     bounded evidence graph
  │
  └─ models/
      ├─ predict_model.py          hash-verified inference
      ├─ model_utils.py            feature/dataset utilities
      ├─ train_model.py            optional approved training, not used
      └─ provenance.py             training provenance
```

### Request flow

1. Validate JSON/form and URL; reject invalid input before analysis.
2. Normalize URL and extract ten features.
3. `/api/analyze`: return features + optional model prediction.
4. `/api/analyze/lite`: add local brand evidence and run `fuse_evidence`; no target-site fetch.
5. `/api/analyze/deeper`: safely gather each evidence source; isolate source failures; optional bounded logo; build relationship graph; rerun URL model if possible; fuse.
6. Return evidence statuses and risk fields; render text safely; missing evidence never becomes safe.

## 4. Technology stack

- Python 3.12 in this working copy (`Python 3.12.10` observed); training provenance records Python 3.13.9 for the original artifact.
- Flask 3.1.3, Werkzeug 3.1.9, Jinja2, local HTML/CSS/JavaScript.
- scikit-learn 1.9.1, NumPy 2.5.5 pinned, pandas 3.1.1, joblib 1.6.0.
- dnspython 2.9.2, python-whois 0.9.6, tldextract 5.4.0, certifi 2026.11.20, Pillow 13.0.0.
- requests/urllib/certifi supporting libraries; local vendored Tailwind browser bundle, Three.js r125, fonts, Material Symbols.
- Node 18+ for extension tests; Microsoft Edge or Chromium MV3; Node 26.13.1 observed.
- Optional production WSGI: Gunicorn 27.0.1 on Unix/Linux/container, not native Windows Gunicorn runtime.
- No Node dependencies for extension.
- See `requirements.txt`, `requirements-dev.txt`, `requirements-prod.txt`, `Dockerfile`, `gunicorn.conf.py`, `Procfile`.
- Source-code licence is not finalized; dataset licence is separate.

## 5. Installation on Windows PowerShell

Use beginner-friendly commands. Do not run Git or model training.

```powershell
cd C:\Users\anuna\mimictrace-ai-complete
```

### Existing working copy

```powershell
.\.venv\Scripts\python.exe --version
node --version
.\.venv\Scripts\python.exe -m pip check
```

### New virtual environment

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
```

No external dataset download is needed for local demonstration. The production model artifact is already present. If pip cannot reach a package index, use the existing `.venv`; do not replace model artifacts.

### Model integrity check (read-only)

```powershell
Get-FileHash -Algorithm SHA256 .\models\phishing_url_model.joblib
Get-FileHash -Algorithm SHA256 .\models\phishing_url_model.original.joblib
Get-FileHash -Algorithm SHA256 .\models\training_runs\f460ed90-86d6-4c87-a60a-107f3bcf7ecb\phishing_url_model.joblib
Get-FileHash -Algorithm SHA256 .\datasets\raw\phiusiil_phishing_url_dataset.zip
```

Expected production model: `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`  
Expected original backup: `80B646B4AE1B90EE2A80D0214D2A175A05B0E75562FF1FD85D26AE32CD4FEE3E`  
Expected dataset: `0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A`

## 6. Local startup

### Backend

```powershell
cd C:\Users\anuna\mimictrace-ai-complete
.\.venv\Scripts\python.exe run.py
```

Default: `http://127.0.0.1:5000`, debug off. Keep this PowerShell window open. `FLASK_DEBUG=1` is optional but not needed. `FLASK_HOST`/`FLASK_PORT` are optional; changing port breaks the required extension default. The extension backend origin must remain `http://127.0.0.1:5000`.

### Health and app

Second PowerShell window:

```powershell
Invoke-RestMethod http://127.0.0.1:5000/health
Start-Process http://127.0.0.1:5000
```

### API smoke test

```powershell
$body = @{ url = 'https://example.com' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:5000/api/analyze -ContentType application/json -Body $body | ConvertTo-Json -Depth 8
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:5000/api/analyze/lite -ContentType application/json -Body $body | ConvertTo-Json -Depth 10
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:5000/api/analyze/deeper -ContentType application/json -Body $body | ConvertTo-Json -Depth 12
```

### Stop

In backend window press `Ctrl+C`. Identify and stop only your own process if port 5000 is occupied:

```powershell
Get-NetTCPConnection -LocalPort 5000 -State Listen
Get-Process -Id <PID>
Stop-Process -Id <PID>
```

## 7. API contract

### `POST /api/analyze`

Request: JSON object `{"url":"https://example.com"}`. `Content-Type: application/json`; `url` required, string, non-empty. Scheme-less host accepted and HTTPS added. Returns `success`, `message`, `analysis.normalized_url`, `analysis.hostname`, `analysis.features`, `analysis.prediction`. It does not return a full `risk_assessment`. Model failure returns prediction `status="unavailable"` without removing features.

### `POST /api/analyze/lite`

Same validation. No target-site network evidence. Returns `success`, `message`, `analysis`, `risk_assessment`. `analysis.prediction` can be available/unavailable. Complete risk fields: `risk_score`, `risk_level`, `verdict`, `verdict_reason`, `evidence_sufficiency`, `assessment_state`, `contributing_indicators`, `negative_indicators`, `evidence_summary`, `recommended_actions`, `limitations`. No `confidence`.

### `POST /api/analyze/deeper`

JSON object or multipart with one `url` and optional one `logo_crop`. Returns `success`, `message`, `evidence`, `risk_assessment`. Evidence keys `html`, `dns`, `domain`, `tls`, `brand`, `visual`, `relationships`. DNS keys `A`, `AAAA`, `MX`, `NS`, `TXT`. Individual source failure does not fail whole request; fusion failure returns explicit inconclusive risk assessment. Source failure is not safe. `GET` not supported on POST routes.

### Errors

- `400` invalid JSON/object/URL/multipart/image; `413` request/image too large; `429` rate limited; `500` unexpected; `503` deeper analysis busy; model unavailable handled separately. No raw internal error/stack/path leakage. `GET /health` independent.

## 8. Browser extension (Edge / Chromium)

### Load unpacked

1. Start backend on `http://127.0.0.1:5000`.
2. `edge://extensions` (or `chrome://extensions`).
3. Developer mode on.
4. **Load unpacked** → `C:\Users\anuna\mimictrace-ai-complete\extension`.
5. Verify `manifest.json`, no service-worker error, options backend `http://127.0.0.1:5000`, timeout 2500, automatic checks on, warnings on.
6. Reload extension after editing.

Manifest V3, no content scripts, no page DOM/cookie/credential/form collection, no broad `<all_urls>`, no production backend. Permissions `storage`, `tabs`, `notifications`; local host permissions `http://127.0.0.1:5000/*` and `http://localhost:5000/*`; default `127.0.0.1`. `http://127.0.0.1:5000` is required; no unverified remote backend. Timeouts 250–10000 ms; backend local only.

### Tests

```powershell
node --test extension\tests\*.test.mjs
```

### Controlled suspicious demo (never real malicious site)

Stop Flask on 5000, then:

```powershell
node extension\tests\mock-lite-server.mjs --enable-mimictrace-local-mock
```

Open only harmless `http://127.0.0.1:5001/...` pages, not API `5000`. Fixtures: `likely-safe`, `low-concern`, `suspicious`, `high-risk`, `inconclusive`, `failed`. Ctrl+C then restart Flask.

## 9. Testing

```powershell
cd C:\Users\anuna\mimictrace-ai-complete
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m pytest -q --cache-clear
node --test extension\tests\*.test.mjs
node --check app\static\js\script.js
```

Current final counts are recorded in `reports/FINAL_COMPLETION_REPORT.md`. Baseline before changes: Python 434 passed, 2 skipped, 169 subtests; extension 69 passed. Two skipped tests are existing Windows symlink-privilege tests; they are not passed. No tests are hidden or removed. Controlled tests use mocks/synthetic fixtures only for extension UI; production detection tests are not replaced by dummy code.

## 10. Final demonstration

See `docs/FINAL_DEMONSTRATION_GUIDE.md` for 12-step guide. No real malicious website target. Normal `https://example.com`; own mark; reserved `.invalid`; controlled local mock. Explain heuristic score, source statuses, inconclusive, no pre-nav, no production. Do not use `mimictrace.ai` for network evidence unless DNS verified; current local `Resolve-DnsName mimictrace.ai` returns `DNS_ERROR_RCODE_NAME_ERROR`. `mimictrace.ai` remains own-brand canonical metadata, not live production domain.

## 11. Known limitations

- Research prototype, no independent external/temporal/live validation; no measured real-world accuracy; no IEEE acceptance; no production deployment.
- No `mimictrace.ai` DNS resolution in current environment; no hosting/TLS certificate/DNS records configured; no authorization to publish.
- ML only ten URL features, no calibrated probability; risk score heuristic; source evidence not infallible; false positives/false negatives possible; no universal phishing detection.
- External DNS/WHOIS/TLS/HTTPS depend on network, target, resolver, registry, certificates, and time; bounded timeouts do not guarantee response; no offline target-site evidence in lite.
- Static HTML only; no JavaScript execution, computed CSS, dynamic rendering, screenshots, or form submission; 1 MiB HTML bound; partial/truncated evidence possible.
- SSRF protections not substitute for network sandbox; no raw page persistence; no guarantee target site is safe.
- Small brand catalog; incomplete Unicode; own-brand visual only; no third-party logos; visual match not impersonation proof; no image-from-URL screenshot.
- No persistent history, global metrics, user accounts, audit database, or production evidence storage; runtime brand registration not persisted.
- Extension no pre-navigation blocking; initial request can occur; notification permission/OS settings; per-tab results session scoped; user can proceed after warning.
- Extension only local backend; no remote production; no browser-internal pages; no guarantee Edge versions beyond recorded tests.
- `mimictrace.ai` canonical domain must be confirmed; optional production reverse proxy/TLS/rate limiting/logging not validated; `Gunicorn` not native Windows; `CSP` currently allows inline config script/style.
- `mimictrace.ai` and other historical docs contain stale claims; use this file, `docs/CURRENT_STATUS.md`, `docs/FINAL_AUDIT.md`, and `reports/FINAL_COMPLETION_REPORT.md`.
- **Experiment A PENDING**; no candidate result, no `δ_F1`, no FP budget, no fold rule, no preregistration, no supervisor approval. `models.evaluate_external` synthetic tests are not external evidence.
- Source license unfinalized; training provenance timestamps `observed_unattested`; original model history has conflicting stale docs; current pinned artifact is source of truth.
- `docs/ieee_paper` existing artifacts preserved; new draft not submission-ready; no official venue requirements/author email checked.

## 12. Future improvements (not implemented)

Persistent evidence store; independent external/temporal validation; calibrated probabilities with separate protocol; broader brand catalogs/Unicode; third-party visual reference sets; dynamic sandboxed rendering; production authentication/authorization; shared rate limiting; centralized logs; backups; production TLS/DNS/hosting; full browser regression; Experiment A after signed addendum; `models.evaluate_external` after rights-cleared data; IEEE venue formatting; source licensing. No detection changes implied.

## 13. References within project

`README.md`, `docs/CURRENT_STATUS.md`, `docs/architecture.md`, `app/routes.py`, `app/__init__.py`, `detection/*`, `intelligence/*`, `models/*`, `extension/README.md`, `extension/manifest.json`, `datasets/README.md`, `docs/research_notes.md`, `docs/stage_2_*`, `docs/DEPLOYMENT.md`, `docs/DEPLOYMENT_READINESS.md`, `docs/EXPERIMENT_A_STATUS.md`, `docs/FINAL_AUDIT.md`, `docs/FINAL_DEMONSTRATION_GUIDE.md`, `docs/ieee_paper/`, `reports/FINAL_COMPLETION_REPORT.md`. Historical reports are not rewritten.
