# Current verified status — completion working copy

This document supersedes stale counts, hashes, and “placeholder” claims in the
historical progress logs and execution reports. It describes the state of this
working copy after the completion pass, including the single-brand MimicTrace
AI visual catalog.

The original archive at
`C:\Users\anuna\OneDrive\Documents\mimictrace-ai.zip` was not modified.

## Verification performed

| Check | Command / method | Result |
|---|---|---|
| Python suite | `.venv\Scripts\python.exe -m pytest -q --cache-clear` | **434 passed, 2 skipped, 169 subtests passed** in 4.86s |
| Extension suite | `node --test extension/tests` | **69 passed, 0 failed, 0 skipped** in 0.51s |
| Model artifact | SHA-256 read-only comparison | Production artifact and training-run artifact both `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371` |
| Deeper endpoint smoke test | Flask test client against `https://example.com` | HTTP 200; `html`, `dns`, `domain`, `tls`, `brand`, `visual`, `relationships` evidence keys returned |
| Own-brand catalog | `tools/rebuild_brand_visual_catalog.py --domain mimictrace.ai` | 1 brand, 3 original generated mark variants, asset-backed and calibrated manifest |
| Controlled visual match | Analyzer run on each brand asset | All 3 assets produce `match` for `MimicTrace AI` |
| Controlled visual no-match | Analyzer run on blank and solid-red images | Both produce `no_match`, no candidate brand |
| Deeper endpoint with brand asset | Multipart upload with patched network lookups | `visual.status="observed"`, `match_result.status="match"`, `visual_brand_match` fusion signal present |
| Empty catalog behaviour | Unit tests with an explicitly patched empty catalog | `status="unavailable"`, `availability="empty_catalog"`, `match_result=None`, no risk contribution |
| Health endpoint | Flask test client `GET /health` | HTTP 200, `{"status": "ok"}` |
| Security headers | Flask test client response assertions | CSP, `nosniff`, `DENY`, `no-referrer`, and permissions policy present |
| Manual Edge QA (selected scenarios) | Owner manual observation, 2026-12-03 | Four scenarios passed: rapid redirect, internal-page exclusions, two-tab isolation, invalid-origin rejection; browser version not recorded; broader coverage incomplete |
| Gunicorn config | Local config evaluation with Python | `bind=0.0.0.0:5000`, `workers=2`, `timeout=60`; full Gunicorn runtime not available on this Windows host |

The two skipped Python tests are the suite's existing intentional skips; no
test failures remain in this working copy.

## Visual catalog state

The shipped catalog covers only the project owner's own brand:

- brand: `MimicTrace AI`
- canonical domain: `mimictrace.ai` — **confirm or change this**
- mode: `asset_backed`
- calibration status: `calibrated`
- calibration method: `local_own_brand_calibration`
- thresholds: pHash 12, dHash 6, combined 14, distinct margin 1
- generated source assets: `detection/reference_catalog/brand_source_assets/`
- catalog copies: `detection/reference_catalog/assets/mimictrace_ai/`

The assets are generated from simple geometric shapes. They do not copy or
represent any third-party trademark. The thresholds were chosen only from this
generated mark set: same-brand combined distances are at most 10, while the
blank/solid/colour-shape negative samples are at least 49. These are not
universal thresholds and must not be reused for other brands without
recalibration.

A wordmark asset was explored but excluded because its structure was as
different from the mark as the negative samples. Including it would have
required thresholds that could accept unrelated images.

Regenerate the catalog with:

```powershell
python tools/rebuild_brand_visual_catalog.py --domain mimictrace.ai
```

## Completed code-level changes

- `models/model_utils.py` owns the pinned model SHA-256 and a reusable
  `verify_model_artifact()` helper.
- `models/predict_model.py` verifies the pinned hash **before** `joblib.load`.
  Synthetic tests may opt out explicitly with `expected_sha256=None`.
- `models/evaluate_external.py` reuses the single pinned constant.
- `detection/visual_catalog.py` supports validated local calibration
  thresholds and exposes `compute_asset_hashes()` for the build tool.
- `detection/visual_analyzer.py` emits an explicit calibrated `match_result`
  with `match`/`no_match`, distances, thresholds, and distinct-margin metadata.
- `detection/evidence_fusion.py` scores a calibrated visual match once, maps
  the `visually_resembles_brand` graph edge to the same signal, and adds an
  honesty limitation to the assessment.
- `intelligence/relationship_graph.py` only creates a visual edge for an
  explicit match verdict.
- `tools/build_visual_catalog.py` builds an asset-backed, calibrated manifest
  from owner-supplied PNG/JPEG assets without network fetching.
- `tools/generate_brand_visual_assets.py` and
  `tools/rebuild_brand_visual_catalog.py` generate the original MimicTrace AI
  mark assets and manifest.
- `run.py` is debug-off by default and binds to loopback; `wsgi.py` provides a
  production WSGI entry point.
- `app/__init__.py` adds optional per-client API rate limiting via
  `MIMICTRACE_RATE_LIMIT_PER_MINUTE` (disabled by default), a `GET /health`
  endpoint, and baseline security headers.
- Added `wsgi.py`, `gunicorn.conf.py`, `Procfile`, `requirements-prod.txt`,
  `Dockerfile`, `.dockerignore`, and `docs/DEPLOYMENT.md` for service-style
  deployment. The Docker image was not built here because Docker CLI is not
  installed in this environment.
- Frontend Tailwind, Three.js, fonts, and icon fonts are vendored under
  `app/static/vendor/`; the app no longer makes CDN requests at page load.
- `requirements.txt` is fully pinned, includes `joblib`, and removes unused
  runtime packages `beautifulsoup4` and `networkx`. `requirements-dev.txt`
  contains test-only tooling.

## Remaining owner-dependent work

1. **Confirm the canonical domain.** The catalog currently uses
   `mimictrace.ai`. If your real domain differs, run the rebuild command with
   the correct domain.
2. **Optional: add a real wordmark.** Supply an approved MimicTrace AI
   wordmark and a dedicated negative image set, then recalibrate. Do not reuse
   the mark-only thresholds for a structurally different wordmark.
3. **Browser extension manual QA.** Four selected scenarios passed manually on
   2026-12-03: rapid-redirect handling, browser-internal URL exclusions,
   two-tab isolation, and invalid-origin rejection. The browser version was
   not recorded for these checks. Broader manual coverage,
   failed/inconclusive-result handling, and the remaining unchecked items in
   `extension/tests/manual-checklist.md` and
   `reports/REMAINING_MANUAL_QA.md` still require human verification.
4. **Production deployment choices.** Deployment scaffolding is present, but
   you must still choose the host, TLS termination, persistent rate limiting if
   needed, centralized logging, restart policy, and backup/rotation policy for
   the model artifact. The optional in-process rate limit is per process only.

## Honest capability statement

Text-based brand analysis covers a small built-in catalog plus a runtime
registration API. Visual analysis currently covers only the MimicTrace AI
own-brand mark. It has no third-party brand coverage. Visual similarity is
structural evidence and does not establish impersonation, ownership,
authorization, or malicious intent. Risk scores remain heuristic signal
strength, not probabilities.
