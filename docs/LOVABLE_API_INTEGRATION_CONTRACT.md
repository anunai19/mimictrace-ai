# MimicTrace AI — Lovable Frontend API Integration Contract

**Source of truth:** `C:\Users\anuna\mimictrace-ai-complete\app\routes.py` (live Flask route implementations), `app/__init__.py`, and the detection/intelligence/models helper modules.  
**Verified against:** live local backend (`python run.py` on `http://127.0.0.1:5000`) with controlled test URLs.  
**Status:** Read-only inspection. No application code, model, threshold, scoring, calibration, or detection logic was modified.

---

## 1. Overview

MimicTrace AI exposes four HTTP endpoints relevant to the Lovable frontend:

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/health` | Liveness / readiness check |
| POST | `/api/analyze` | URL feature extraction + optional ML prediction (no target-site network evidence) |
| POST | `/api/analyze/lite` | Lightweight risk assessment: URL features + optional ML + local brand impersonation + evidence fusion; **no target-site network calls** |
| POST | `/api/analyze/deeper` | Full multi-source assessment: HTML, DNS, TLS certificate, WHOIS/domain, brand, visual logo crop, relationship graph + evidence fusion; accepts JSON or multipart/form-data |

All responses are `application/json`. Every JSON response body is an object. Successful analysis envelopes always include a top-level `success: true` boolean.

### Base URL (local development)
```
http://127.0.0.1:5000
```
The backend binds to `127.0.0.1` by default and must **not** be exposed publicly. See section 10 for hosted Lovable limitations.

---

## 2. Environment variable configuration (recommended)

These variables are read by `app/__init__.py` and `run.py`. Set them before starting the backend.

| Variable | Default | Meaning |
|----------|---------|---------|
| `FLASK_HOST` | `127.0.0.1` | Host the dev server binds to. Keep `127.0.0.1` locally. |
| `FLASK_PORT` | `5000` | Port the dev server listens on. |
| `FLASK_DEBUG` | unset (off) | Enable Flask debug mode only when set to `1`/`true`/`yes`/`on`. |
| `MIMICTRACE_RATE_LIMIT_PER_MINUTE` | `0` | Requests per minute per client IP for `/api/` routes. `0` disables rate limiting. |

**Recommendation for Lovable local development:** run on `127.0.0.1:5000`, leave rate limiting at `0` (or a low value such as `30` during testing), and keep `FLASK_DEBUG` off unless actively debugging.

---

## 3. CORS requirements

**Exact-origin CORS is supported; it is not a wildcard.** `app/__init__.py`
adds `Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`, and
`Access-Control-Allow-Headers`, plus `OPTIONS` preflight responses, only when
the request `Origin` exactly matches `MIMICTRACE_CORS_ORIGINS`. The allowed
methods are `GET, POST, OPTIONS`; `Content-Type` is allowed. `Vary: Origin` is
set; CORS credentials are not enabled. Failed checks receive no allow-origin
header. Existing security headers are retained:

- `Content-Security-Policy`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: no-referrer`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

LOCAL development has known loopback Vite origins; production does not inherit
them when `MIMICTRACE_CORS_ORIGINS` is set. In production
(`MIMICTRACE_ENV=production`, `prod`, or `online`) at least one explicit origin
is required. Entries are comma-separated exact origins; `*`, non-HTTP(S),
credentials, paths, queries/fragments, localhost, and non-HTTPS production
origins are rejected. The actual published Lovable domain must replace any
placeholder. Given preview origin:
`https://id-preview--dbb5c28a-74de-45c8-8ff1-8580eeb71ede.lovable.app`.

**Frontend configuration:** `VITE_MIMICTRACE_MODE=local|online`;
LOCAL uses `VITE_LOCAL_API_BASE_URL=http://127.0.0.1:5000`; ONLINE uses
`VITE_ONLINE_API_BASE_URL=https://<public-api-origin>`. Legacy
`VITE_BACKEND_URL` is an alias. ONLINE requires HTTPS and rejects loopback.
Public `VITE_*` values contain no secrets. No invalid configuration can silently
fall back to mock data or another backend. Vite `MIMICTRACE_DEV_PROXY_TARGET`
remains development-only.

**Alternative:** a hardened same-origin reverse proxy on Lovable can route
`/api/...` and `/health` to the private backend; in that case browser requests
do not need cross-origin CORS. Never expose Flask's development server.
See `ONLINE_DEPLOYMENT.md`.

---

## 4. Endpoint contracts

### 4.1 GET /health

**Purpose:** Confirm the Flask application is running.

| Item | Detail |
|------|--------|
| Method / Route | `GET /health` |
| Required headers | None |
| Request body | None |
| Required fields | None |
| Optional fields | None |
| Success response (200) | `{"status": "ok"}` |
| Error responses | None defined (Flask/Werkzeug may return 404/405 for wrong method) |
| Status codes | 200 |
| Dependencies | None. No model, no network, no rate limiting (route is not under `/api/`). |

**Verified example response:**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{"status":"ok"}
```

---

### 4.2 POST /api/analyze

**Purpose:** Extract URL features and run the optional local ML prediction. Does **not** contact the target site (no HTML, DNS, TLS, WHOIS).

| Item | Detail |
|------|--------|
| Method / Route | `POST /api/analyze` |
| Required headers | `Content-Type: application/json` |
| Request body | JSON object |
| Required fields | `url` (string, non-empty) |
| Optional fields | None |
| URL validation | Must be `http://` or `https://`; schemeless input is prefixed with `https://`; `javascript:`, `data:`, `mailto:`, `file:`, `vbscript`, `about:` rejected; malformed ports rejected |
| Success response (200) | `{"success": true, "message": "URL features extracted successfully.", "analysis": {...}}` |
| `analysis` object | `{ "normalized_url": str, "hostname": str, "features": {...}, "prediction": {...} }` |
| `features` object | `{ "url_length": int, "hostname_length": int, "path_length": int, "dot_count": int, "hyphen_count": int, "at_symbol_count": int, "digit_count": int, "uses_https": int (0/1), "uses_ip_address": int (0/1), "suspicious_keyword_count": int }` |
| `prediction` (model available) | `{ "status": "available", "label": "legitimate" \| "phishing", "is_phishing": bool, "disclaimer": str }` |
| `prediction` (model unavailable) | `{ "status": "unavailable", "error": "The prediction model is unavailable." }` |
| `prediction` (model error) | `{ "status": "unavailable", "error": "A model prediction could not be generated." }` |
| Error response (400) | `{"success": false, "error": "<message>}` |
| Error response (500) | `{"success": false, "error": "An unexpected analysis error occurred."}` |
| Error response (413) | `{"success": false, "error": "Request body exceeds the allowed size."}` (global handler) |
| Status codes | 200, 400, 413, 500 |
| Dependencies | Local ML model artifact (`models/phishing_url_model.joblib`) is **optional**: prediction degrades gracefully to `status: "unavailable"` when the artifact is missing or fails hash verification. No target-site network access. |

**Verified example success response** (POST `/api/analyze`, body `{"url":"https://example.com/login"}`):

```json
{
  "success": true,
  "message": "URL features extracted successfully.",
  "analysis": {
    "features": {
      "at_symbol_count": 0,
      "digit_count": 0,
      "dot_count": 1,
      "hostname_length": 11,
      "hyphen_count": 0,
      "path_length": 6,
      "suspicious_keyword_count": 1,
      "url_length": 25,
      "uses_https": 1,
      "uses_ip_address": 0
    },
    "hostname": "example.com",
    "normalized_url": "https://example.com/login",
    "prediction": {
      "disclaimer": "This model output is an estimate, not a guaranteed security verdict.",
      "is_phishing": true,
      "label": "phishing",
      "status": "available"
    }
  }
}
```

**Verified example error responses:**

```http
# Invalid scheme
POST /api/analyze  {"url":"javascript:alert(1)"}
HTTP/1.1 400
{"success":false,"error":"Please enter a valid HTTP or HTTPS URL."}

# Missing url field
POST /api/analyze  {}
HTTP/1.1 400
{"success":false,"error":"A URL is required."}

# Non-JSON body
POST /api/analyze  Content-Type: text/plain  body="url=https://example.com"
HTTP/1.1 400
{"success":false,"error":"Request body must be valid JSON."}
```

---

### 4.3 POST /api/analyze/lite

**Purpose:** Lightweight risk assessment without any target-site network evidence. Used for fast, local-first screening.

| Item | Detail |
|------|--------|
| Method / Route | `POST /api/analyze/lite` |
| Required headers | `Content-Type: application/json` |
| Request body | JSON object |
| Required fields | `url` (string, non-empty) |
| Optional fields | None |
| URL validation | Same as `/api/analyze` |
| Success response (200) | `{"success": true, "message": "Lightweight assessment completed.", "analysis": {...}, "risk_assessment": {...}}` |
| `analysis` object | Same structure as `/api/analyze`: `{ normalized_url, hostname, features, prediction }` |
| `risk_assessment` object | See section 5 (full schema) |
| Network dependencies | **None.** `fetch_html`, `lookup_dns`, `lookup_domain_registration`, `analyze_tls_certificate`, `analyze_logo_crop`, and `analyze_relationship_graph` are not called. Brand impersonation is local and deterministic. |
| Error response (400) | `{"success": false, "error": "<message>}` |
| Error response (500) | `{"success": false, "error": "An unexpected analysis error occurred."}` |
| Error response (413) | `{"success": false, "error": "Request body exceeds the allowed size."}` |
| Status codes | 200, 400, 413, 500 |
| Dependencies | Local ML model optional (graceful degradation). Local brand catalog (5 built-in brands). No target-site network access. |

**Verified example success response** (POST `/api/analyze/lite`, body `{"url":"https://example.com/login"}`):

```json
{
  "success": true,
  "message": "Lightweight assessment completed.",
  "analysis": {
    "features": {
      "at_symbol_count": 0,
      "digit_count": 0,
      "dot_count": 1,
      "hostname_length": 11,
      "hyphen_count": 0,
      "path_length": 6,
      "suspicious_keyword_count": 1,
      "url_length": 25,
      "uses_https": 1,
      "uses_ip_address": 0
    },
    "hostname": "example.com",
    "normalized_url": "https://example.com/login",
    "prediction": {
      "disclaimer": "This model output is an estimate, not a guaranteed security verdict.",
      "is_phishing": true,
      "label": "phishing",
      "status": "available"
    }
  },
  "risk_assessment": {
    "assessment_state": "inconclusive",
    "contributing_indicators": [
      {"description": "URL contains phishing-associated keywords", "signal_id": "url_some_suspicious_keywords"},
      {"description": "Machine learning model estimates this URL as phishing", "signal_id": "ml_predicts_phishing"}
    ],
    "evidence_sufficiency": "limited",
    "evidence_summary": {
      "negative_signal_count": 1,
      "positive_signal_count": 2,
      "source_statuses": {
        "brand": "observed",
        "dns": "not_observed",
        "domain": "not_run",
        "html": "not_run",
        "relationships": "not_run",
        "tls": "not_run",
        "visual": "not_run"
      }
    },
    "limitations": [
      "Risk scores are heuristic estimates of signal strength, not probabilities.",
      "This assessment is based on static evidence collected at analysis time and may not reflect real-time changes.",
      "The absence of negative indicators does not confirm a website is safe.",
      "Signals may have benign explanations; human judgment is required.",
      "Only limited evidence was collected. Critical analysis sources are unavailable or unreachable.",
      "HTML analysis was unavailable or did not complete. Page content could not be inspected for credential forms, cross-domain submissions, or impersonation indicators. Absence of HTML telemetry does not indicate safety."
    ],
    "negative_indicators": [
      {"description": "No brand impersonation signals detected", "signal_id": "no_brand_matches"}
    ],
    "recommended_actions": [
      "Evidence is insufficient to verify the authenticity of this website. Do not enter credentials until verified.",
      "Check if the website domain is spelled correctly and verify the server status."
    ],
    "risk_level": "inconclusive",
    "risk_score": 18,
    "verdict": "inconclusive",
    "verdict_reason": "Critical infrastructure telemetry (e.g. DNS, TLS, or WHOIS) was unreachable or unavailable. The target website could not be conclusively assessed."
  }
}
```

Note: because `/api/analyze/lite` collects no target-site evidence, `evidence_sufficiency` is typically `"limited"` and the verdict is frequently `"inconclusive"` — even for benign URLs. A `likely_safe` verdict is **not** produced by lite without HTML coverage (see verdict rules in section 6).

---

### 4.4 POST /api/analyze/deeper

**Purpose:** Full multi-source assessment with target-site infrastructure evidence and an optional uploaded logo crop.

| Item | Detail |
|------|--------|
| Method / Route | `POST /api/analyze/deeper` |
| Required headers | `Content-Type: application/json` **or** `Content-Type: multipart/form-data` |
| Request body (JSON) | `{"url": "string"}` |
| Request body (multipart) | Form field `url` (required, exactly one); optional file field `logo_crop` (exactly one, PNG or JPEG, max 5 MB) |
| Required fields | `url` (string, non-empty) |
| Optional fields | `logo_crop` file (multipart only) |
| URL validation | Same as `/api/analyze`. URL is normalized (schemeless → `https://`, trailing `/` path stripped). |
| Success response (200) | `{"success": true, "message": "Deeper analysis completed.", "evidence": {...}, "risk_assessment": {...}}` |
| `evidence` object | `{ html, dns, domain, tls, brand, visual, relationships }` (section 4.4.1) |
| `risk_assessment` object | See section 5 (full schema) |
| Error response (400) | `{"success": false, "error": "<message>}` — includes invalid multipart structure, invalid/missing URL, invalid logo image |
| Error response (413) | Request body/logo exceeds size limit |
| Error response (503) | `{"success": false, "error": "Deeper analysis is busy. Please try again shortly."}` when both analysis slots are in use |
| Error response (500) | `{"success": false, "error": "An unexpected deeper analysis error occurred."}` |
| Status codes | 200, 400, 413, 503, 500 |
| Dependencies | **Yes, several.** Target-site HTTPS access on port 443 (HTML), DNS resolution, WHOIS lookup, TLS certificate handshake, local brand catalog, local ML model (optional), visual catalog (optional, for logo crop). Module failures are sanitized: individual evidence sources report `status: "error"`/`"unavailable"` rather than failing the whole request. |

#### 4.4.1 Evidence object structure (deeper)

Top-level `evidence` always contains these keys:

| Key | Type | Description |
|-----|------|-------------|
| `html` | object | EvidenceRecord: static HTML inspection |
| `dns` | object | Map of record types `A`, `AAAA`, `MX`, `NS`, `TXT` → EvidenceRecord |
| `domain` | object | EvidenceRecord: WHOIS/domain registration |
| `tls` | object | EvidenceRecord: TLS certificate |
| `brand` | object | EvidenceRecord: brand impersonation comparison |
| `visual` | object | EvidenceRecord: logo crop visual analysis (`not_run` if no image uploaded) |
| `relationships` | object | EvidenceRecord: relationship graph |

**Every EvidenceRecord serializes to:** `{ "source": str, "observation": object, "status": str, "uncertainty": [str] }` where `status` ∈ {`"observed"`, `"unavailable"`, `"error"`, `"not_run"}`.

**Verified example success response** (POST `/api/analyze/deeper`, body `{"url":"https://example.com"}`) — truncated for readability, showing real values from the live backend:

```json
{
  "success": true,
  "message": "Deeper analysis completed.",
  "evidence": {
    "brand": {
      "observation": {
        "availability": "available",
        "hostname_ascii": "example.com",
        "hostname_submitted": "example.com",
        "hostname_unicode": "example.com",
        "matches": [],
        "mixed_scripts_in_registrable_label": false,
        "registrable_domain": "example.com",
        "unicode_present": false
      },
      "source": "brand.impersonation",
      "status": "observed",
      "uncertainty": [
        "The catalog contains five manually selected canonical domains and has no aliases.",
        "Catalog entries are not independently verified; resemblance does not establish ownership or affiliation.",
        "Similarity is heuristic and does not prove phishing or impersonation.",
        "Unicode confusable handling uses NFKC and a limited set of mapped characters; coverage is incomplete."
      ]
    },
    "dns": {
      "A": {
        "observation": {
          "addresses": ["104.20.23.154", "172.66.147.243"],
          "answer_count": 2,
          "availability": "available",
          "record_type": "A",
          "truncated": false
        },
        "source": "dns.a",
        "status": "observed",
        "uncertainty": ["DNS answers may vary by resolver, network, and observation time."]
      },
      "AAAA": { ... status: "observed", availability: "available", ... },
      "MX": { ... status: "observed", ... },
      "NS": { ... status: "observed", ... },
      "TXT": { ... status: "observed", availability: "available", data_redacted: true, ... }
    },
    "domain": {
      "observation": {
        "availability": "available",
        "creation_date": "1995-08-14T04:00:00+00:00",
        "creation_date_timezone": "offset_known",
        "domain": "example.com",
        "expiration_date": "2027-08-13T04:00:00+00:00",
        "expiration_date_timezone": "offset_known",
        "field_issues": [],
        "registrar": "RESERVED-Internet Assigned Numbers Authority"
      },
      "source": "domain.whois",
      "status": "observed",
      "uncertainty": [
        "Registration data may be privacy-protected, incomplete, or stale.",
        "Domain age alone does not establish whether a site is malicious or legitimate."
      ]
    },
    "html": {
      "observation": { "availability": "http_status", "redirect_count": 0 },
      "source": "html.static",
      "status": "unavailable",
      "uncertainty": [
        "The page did not return a successful HTML response.",
        "No page code was executed and no raw response content was returned."
      ]
    },
    "relationships": {
      "observation": {
        "availability": "available",
        "edges": [ ... ],
        "nodes": [ ... ],
        "truncated": false
      },
      "source": "relationship.graph",
      "status": "observed",
      "uncertainty": [ "Relationships describe evidence from this analysis only; ..." ]
    },
    "tls": {
      "observation": {
        "availability": "verified",
        "hostname": "example.com",
        "not_after": "Feb 22 23:53:08 2027 GMT",
        "not_before": "Nov 24 23:48:34 2026 GMT",
        "subject_alt_names": { "dns": ["example.com","*.example.com"], "ip": [] },
        "verification": "verified"
      },
      "source": "tls.certificate",
      "status": "observed",
      "uncertainty": [ "Certificate metadata describes the observed endpoint and may change." ]
    },
    "visual": {
      "observation": { "availability": "no_image_uploaded", "input_type": "user_uploaded_logo_crop" },
      "source": "visual.logo_crop",
      "status": "not_run",
      "uncertainty": [ ... ]
    }
  },
  "risk_assessment": {
    "assessment_state": "conclusive",
    "contributing_indicators": [
      {"description": "URL contains phishing-associated keywords", "signal_id": "url_some_suspicious_keywords"},
      {"description": "Machine learning model estimates this URL as phishing", "signal_id": "ml_predicts_phishing"}
    ],
    "evidence_sufficiency": "sufficient",
    "evidence_summary": {
      "negative_signal_count": 3,
      "positive_signal_count": 2,
      "source_statuses": {
        "brand": "observed",
        "dns": "observed",
        "domain": "observed",
        "html": "unavailable",
        "relationships": "observed",
        "tls": "observed",
        "visual": "not_run"
      }
    },
    "limitations": [ "Risk scores are heuristic estimates ...", ... ],
    "negative_indicators": [
      {"description": "No brand impersonation signals detected", "signal_id": "no_brand_matches"},
      {"description": "Domain has been registered for more than two years", "signal_id": "domain_established"},
      {"description": "TLS certificate is valid and verified", "signal_id": "tls_verified"}
    ],
    "recommended_actions": [ "No immediate action required. Continue to verify website identity through official channels." ],
    "risk_level": "low",
    "risk_score": 0,
    "verdict": "low_concern",
    "verdict_reason": "Minor or isolated anomalies observed; overall threat indicators remain low."
  }
}
```

**Verified example error responses (deeper):**

```http
# Invalid multipart image
POST /api/analyze/deeper  multipart: url=..., logo_crop=<not an image>
HTTP/1.1 400
{"success":false,"error":"The upload must be a valid static PNG or JPEG logo crop."}

# Deeper analysis busy (both slots in use)
HTTP/1.1 503
{"success":false,"error":"Deeper analysis is busy. Please try again shortly."}

# Invalid URL
POST /api/analyze/deeper  {"url":"https://"}
HTTP/1.1 400
{"success":false,"error":"Please enter a valid HTTP or HTTPS URL."}
```

---

## 5. Risk assessment schema (lite & deeper)

The `risk_assessment` object is produced by `detection/evidence_fusion.py::fuse_evidence`. It is **not** a probability; the score is a heuristic 0–100 signal-strength estimate.

| Field | Type | Description |
|-------|------|-------------|
| `risk_score` | int | 0–100, clamped. Not a probability. |
| `risk_level` | str | `low` (0–24), `moderate` (25–49), `high` (50–74), `critical` (75–100), or `inconclusive` |
| `verdict` | str | One of: `likely_safe`, `low_concern`, `suspicious`, `high_risk`, `inconclusive` |
| `verdict_reason` | str | Human-readable explanation |
| `evidence_sufficiency` | str | `sufficient` (≥4 observed sources), `partial` (2–3), `limited` (0–1) |
| `assessment_state` | str | `"conclusive"` or `"inconclusive"` (matches verdict) |
| `contributing_indicators` | list | `[{"signal_id": str, "description": str}]` — positive risk signals |
| `negative_indicators` | list | `[{"signal_id": str, "description": str}]` — reassuring signals |
| `evidence_summary` | object | `{ "source_statuses": {...}, "positive_signal_count": int, "negative_signal_count": int }` |
| `recommended_actions` | list[str] | Actionable guidance, varies by verdict/score |
| `limitations` | list[str] | Honest caveats about the assessment |

### 5.1 Verdict values (exact set)

| Verdict | Meaning | Frontend must NOT treat as safe |
|---------|---------|---------------------------------|
| `likely_safe` | Multi-source evidence observed, no impersonation/deceptive indicators, HTML inspected | — |
| `low_concern` | Minor/isolated anomalies, low threat indicators | — |
| `suspicious` | Suspicious structural, brand impersonation, or form-redirect signals (score ≥ 50 or critical signal) | — |
| `high_risk` | High cumulative risk score; multiple severe indicators (score ≥ 75) | — |
| `inconclusive` | Evidence insufficient to certify safety | **Never** present as safe |

**Rule:** Never describe an `inconclusive` or failed scan as safe. `inconclusive` means "could not be conclusively assessed" — the frontend should show a neutral/uncertain state and advise verification, never a reassuring "safe" badge.

### 5.2 Verdict decision rules (from `fuse_evidence`)

- Score ≥ 75 → `high_risk`
- Score ≥ 50, or any critical suspicious signal (`brand_unicode_confusable`, `brand_mixed_scripts`, `html_cross_domain_form`) → `suspicious`
- Evidence sufficiency `limited` → `inconclusive`
- Score ≥ 25 or any positive signal → `low_concern`
- Score 0 with sufficient sufficiency **and** HTML observed → `likely_safe`
- Score 0 with sufficient sufficiency but HTML **not** observed → `inconclusive` (HTML coverage required before a reassuring verdict)
- Score 0, sufficiency not sufficient, with `tls_verified` or `domain_established` negative signal:
  - HTML observed → `likely_safe`
  - HTML not observed → `inconclusive`
- Otherwise → `low_concern`

When the verdict is `inconclusive`, `risk_level` is forced to `"inconclusive"` and `assessment_state` is `"inconclusive"`.

---

## 6. Response handling rules (frontend)

| Condition | Backend signal | Frontend handling |
|-----------|---------------|-------------------|
| `likely_safe` | `verdict == "likely_safe"` | Lowest concern; still advise official-channel verification. |
| `low_concern` | `verdict == "low_concern"` | Minor anomalies; no alarm, but verify domain. |
| `suspicious` | `verdict == "suspicious"` | Exercise extreme caution; verify through official channel. |
| `high_risk` | `verdict == "high_risk"` | Do not submit credentials; close and navigate directly. |
| `inconclusive` | `verdict == "inconclusive"` | **Not safe.** Evidence insufficient. Advise verification; do not enter credentials. |
| Missing evidence | Evidence record `status` == `"unavailable"` or `"not_run"` | Treat that source as absent; rely on `evidence_sufficiency` and `verdict`. |
| Failed analysis (single source) | Evidence record `status` == `"error"` | Individual source failed; whole request may still succeed (200). Inspect `uncertainty` array. |
| Backend error | HTTP 500, `{"success": false, "error": "..."}` | Retry or surface generic error; do not infer safety. |
| Invalid URL | HTTP 400 with specific `error` message | Prompt user to correct the URL. |
| Timeout conditions | Evidence `availability` == `"timeout"` or source `status` == `"error"` | Source timed out; treat as missing evidence, not as safe. |
| Rate limited | HTTP 429 (`"Too many analysis requests..."`) | Back off and retry later. |
| Deeper busy | HTTP 503 (`"Deeper analysis is busy..."`) | Retry shortly. |
| Body/logo too large | HTTP 413 | Reduce payload or logo size. |

**Critical:** `success: true` does **not** mean the website is safe. It means the request was processed. Always read `risk_assessment.verdict` (deeper/lite) before displaying any safety indicator.

---

## 7. Frontend-to-backend field mapping

| Lovable frontend field | Backend field | Endpoint | Notes |
|------------------------|---------------|----------|-------|
| URL to analyze | `url` (request body) | all POST `/api/*` | Required string |
| — | `normalized_url` | analyze, lite, deeper | Backend-normalized URL |
| — | `hostname` | analyze, lite, deeper | Lowercased hostname |
| URL features | `features.*` | analyze, lite, deeper | 10 integer features |
| ML prediction | `analysis.prediction` | analyze, lite, deeper | `status` may be `"unavailable"` |
| Overall verdict | `risk_assessment.verdict` | lite, deeper | One of 5 values |
| Risk score | `risk_assessment.risk_score` | lite, deeper | 0–100 int, not probability |
| Risk level | `risk_assessment.risk_level` | lite, deeper | low/moderate/high/critical/inconclusive |
| Verdict reason | `risk_assessment.verdict_reason` | lite, deeper | Human-readable |
| Positive signals | `risk_assessment.contributing_indicators[*].signal_id` | lite, deeper | e.g. `ml_predicts_phishing` |
| Negative signals | `risk_assessment.negative_indicators[*].signal_id` | lite, deeper | e.g. `tls_verified` |
| Evidence sufficiency | `risk_assessment.evidence_sufficiency` | lite, deeper | sufficient/partial/limited |
| Source availability | `evidence.<key>.status` | deeper | observed/unavailable/error/not_run |
| HTML status | `evidence.html.status` | deeper | Required for `likely_safe` |
| TLS status | `evidence.tls.status.observation.availability` | deeper | `verified` needed for some negative signals |
| Logo crop upload | `logo_crop` (multipart file) | deeper | Optional PNG/JPEG ≤ 5 MB |
| Recommended actions | `risk_assessment.recommended_actions[*]` | lite, deeper | Display to user |
| Limitations | `risk_assessment.limitations[*]` | lite, deeper | Display as caveats |

---

## 8. Endpoint selection guidance for Lovable

| Use case | Recommended endpoint | Why |
|----------|---------------------|-----|
| Quick local-first scan (no network to target) | `POST /api/analyze/lite` | No target-site DNS/TLS/WHOIS/HTML calls; includes brand + fusion. |
| Feature extraction only | `POST /api/analyze` | Returns features + optional prediction; no risk assessment. |
| Full forensic assessment | `POST /api/analyze/deeper` | All evidence sources + logo crop; slower, network-dependent. |
| Health check before calling API | `GET /health` | Confirms backend is up. |

For a Lovable integration, `/api/analyze/lite` is the safest default because it introduces no target-site network latency or failure modes. Use `/api/analyze/deeper` only when the user explicitly requests a deeper report and can tolerate network-dependent delays and partial/unavailable evidence.

---

## 9. Local development connection instructions

1. Open PowerShell in `C:\Users\anuna\mimictrace-ai-complete`.
2. Start the backend (localhost only):
   ```powershell
   C:\Users\anuna\mimictrace-ai-complete\.venv\Scripts\python.exe run.py
   ```
   It binds to `http://127.0.0.1:5000` by default. Override with `FLASK_HOST`/`FLASK_PORT` if needed.
3. Verify health:
   ```powershell
   curl http://127.0.0.1:5000/health
   # → {"status":"ok"}
   ```
4. Call an analysis endpoint with a controlled URL:
   ```powershell
   curl -X POST http://127.0.0.1:5000/api/analyze/lite -H "Content-Type: application/json" -d '{"url":"https://example.com"}'
   ```
5. Stop the server with `Ctrl+C` when done. **Do not expose this service publicly** — it is a development server bound to loopback.

Run the test suite (optional, read-only):
```powershell
C:\Users\anuna\mimictrace-ai-complete\.venv\Scripts\python.exe -m pytest -q
```

---

## 10. Hosted Lovable deployment limitations

- **Backend is localhost-only.** `run.py` binds to `127.0.0.1` by default and uses Flask's development server ("Do not use it in a production deployment"). A hosted Lovable frontend cannot reach `127.0.0.1:5000` of the developer's machine.
- **No public exposure.** Do not tunnel, port-forward, or publish the backend to the internet without first adding production hardening (WSGI server, CORS, authentication, rate limiting, TLS). The project itself notes it is not production-ready.
- **CORS requires explicit configuration.** Exact-origin CORS is implemented but no production origin is enabled by a hardcoded localhost default. Set `MIMICTRACE_CORS_ORIGINS` to the actual HTTPS Lovable origin or use a hardened same-origin proxy. Hosted Lovable still cannot reach a backend on a developer's loopback computer.
- **Target-site network access required for `/api/analyze/deeper`.** The backend itself performs DNS/TLS/WHOIS/HTML fetches to the analyzed domain. In a hosted environment, outbound network restrictions may cause these sources to return `status: "error"`/`"unavailable"`, pushing verdicts toward `inconclusive`.
- **ML model artifact optional.** If `models/phishing_url_model.joblib` is missing or fails SHA-256 verification, `prediction.status` becomes `"unavailable"`; analysis continues gracefully.
- **Visual catalog limited.** The shipped visual catalog covers only the MimicTrace AI own-brand mark (`mimictrace.ai` by default). Logo-crop matching against third-party brands will not produce matches.

**Deployment recommendation:** For a hosted Lovable app, run a dedicated backend instance (production WSGI, e.g. Gunicorn via `wsgi:app`) reachable by the frontend through a same-origin proxy, with `MIMICTRACE_RATE_LIMIT_PER_MINUTE` set to a sane value, and keep the Flask dev server out of production.

---

## 11. Testing checklist

- [ ] `GET /health` returns `200` and `{"status": "ok"}`.
- [ ] `POST /api/analyze` with valid URL returns `200`, `success: true`, `analysis.features` present, `analysis.prediction` either available or unavailable.
- [ ] `POST /api/analyze` with `{"url": ""}` returns `400` `{"success": false, "error": "Please enter a URL."}`.
- [ ] `POST /api/analyze` with `{"url": "javascript:..."}` returns `400` `Please enter a valid HTTP or HTTPS URL.`.
- [ ] `POST /api/analyze` with non-JSON body returns `400` `Request body must be valid JSON.`.
- [ ] `POST /api/analyze` with missing `url` returns `400` `A URL is required.`.
- [ ] `POST /api/analyze/lite` returns `200` with both `analysis` and `risk_assessment`; no target-site network modules are called.
- [ ] `POST /api/analyze/lite` verdict is one of: `likely_safe`, `low_concern`, `suspicious`, `high_risk`, `inconclusive`.
- [ ] `POST /api/analyze/lite` with model unavailable still returns `200` with `prediction.status == "unavailable"`.
- [ ] `POST /api/analyze/deeper` (JSON) returns `200` with `evidence` (html, dns, domain, tls, brand, visual, relationships) and `risk_assessment`.
- [ ] `POST /api/analyze/deeper` evidence records each have `{source, observation, status, uncertainty}` with status in {observed, unavailable, error, not_run}.
- [ ] `POST /api/analyze/deeper` with no logo upload → `evidence.visual.status == "not_run"`.
- [ ] `POST /api/analyze/deeper` with invalid multipart image → `400` `The upload must be a valid static PNG or JPEG logo crop.`.
- [ ] `POST /api/analyze/deeper` with both slots busy → `503` `Deeper analysis is busy. Please try again shortly.`.
- [ ] `inconclusive` verdict is never rendered as safe by the frontend.
- [ ] HTTP 500/429/413 error envelopes are handled without treating them as scan results.
- [ ] Frontend runs behind a same-origin proxy or CORS is configured (cross-origin direct calls blocked).

---

## 12. Files inspected

- `C:\Users\anuna\mimictrace-ai-complete\app\routes.py` — route implementations for `/health`, `/api/analyze`, `/api/analyze/lite`, `/api/analyze/deeper`
- `C:\Users\anuna\mimictrace-ai-complete\app\routes.py.bak` — older version (reference only; not used for contract)
- `C:\Users\anuna\mimictrace-ai-complete\app\__init__.py` — app factory, security headers, rate limiting, `/health` route
- `C:\Users\anuna\mimictrace-ai-complete\run.py` — dev server entry, host/port/debug env config
- `C:\Users\anuna\mimictrace-ai-complete\detection\url_analyzer.py` — `analyze_url`, URL validation, feature extraction
- `C:\Users\anuna\mimictrace-ai-complete\detection\evidence.py` — `EvidenceRecord`, allowed statuses
- `C:\Users\anuna\mimictrace-ai-complete\detection\evidence_fusion.py` — `fuse_evidence`, verdict/risk logic, signal weights
- `C:\Users\anuna\mimictrace-ai-complete\models\predict_model.py` — `predict_url_features`, model load/availability
- `C:\Users\anuna\mimictrace-ai-complete\detection\brand_analyzer.py` — `analyze_brand_impersonation`
- `C:\Users\anuna\mimictrace-ai-complete\detection\html_analyzer.py` — `analyze_html_document`
- `C:\Users\anuna\mimictrace-ai-complete\detection\html_fetcher.py` — `fetch_html`, HTMLFetchResult
- `C:\Users\anuna\mimictrace-ai-complete\detection\visual_analyzer.py` — `analyze_logo_crop`, image limits
- `C:\Users\anuna\mimictrace-ai-complete\intelligence\certificate_analysis.py` — `analyze_tls_certificate`
- `C:\Users\anuna\mimictrace-ai-complete\intelligence\dns_lookup.py` — `lookup_dns`
- `C:\Users\anuna\mimictrace-ai-complete\intelligence\domain_lookup.py` — `lookup_domain_registration`
- `C:\Users\anuna\mimictrace-ai-complete\intelligence\relationship_graph.py` — `analyze_relationship_graph`
- `C:\Users\anuna\mimictrace-ai-complete\tests\test_routes.py` — route behavior and expected response shapes
- `C:\Users\anuna\mimictrace-ai-complete\README.md` — endpoint list and setup

---

**Generated document location:** `C:\Users\anuna\mimictrace-ai-complete\docs\LOVABLE_API_INTEGRATION_CONTRACT.md`

**Verification:** All four endpoints were started locally via `.\\.venv\\Scripts\\python.exe run.py` on `http://127.0.0.1:5000` and exercised with `curl` against controlled test URLs (`https://example.com`, `https://example.com/login`, invalid schemes, missing/empty URLs, non-JSON bodies, invalid multipart images). Actual response bodies from the live backend are quoted above. The backend was stopped after testing and was not exposed publicly. No application code, model, threshold, scoring, calibration, or detection logic was modified.
